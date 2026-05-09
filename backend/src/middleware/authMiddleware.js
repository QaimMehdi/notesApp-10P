import { supabase, createUserSupabaseClient } from '../config/supabase.js';

const AUTH_USER_ID = 'auth_user_id';
const INVALID_TOKEN_MSG = 'invalid or expired token';
const TABLE_USERS = 'users';
const USER_COLUMNS = 'id, email, full_name, auth_user_id';

// eslint-disable-next-line sonarjs/cognitive-complexity
const resolveAppUser = async (client, authUser) => {
  const email = authUser.email?.toLowerCase();

  const { data: linkedUser, error: linkedUserError } = await client
    .from(TABLE_USERS)
    .select(USER_COLUMNS)
    .eq(AUTH_USER_ID, authUser.id)
    .single();

  if (linkedUser) {
    return linkedUser;
  }

  if (linkedUserError && linkedUserError.code !== 'PGRST116') {
    throw linkedUserError;
  }

  if (email) {
    const { data: emailUser, error: emailUserError } = await client
      .from(TABLE_USERS)
      .select(USER_COLUMNS)
      .eq('email', email)
      .single();

    if (emailUser) {
      if (!emailUser.auth_user_id) {
        const { error: updateError } = await client
          .from(TABLE_USERS)
          .update({ auth_user_id: authUser.id, updated_at: new Date().toISOString() })
          .eq('id', emailUser.id);

        if (updateError) {
          throw updateError;
        }
      }

      return {
        ...emailUser,
        auth_user_id: authUser.id
      };
    }

    if (emailUserError && emailUserError.code !== 'PGRST116') {
      throw emailUserError;
    }
  }

  const fullName = authUser.user_metadata?.full_name || authUser.user_metadata?.fullName || '';
  const { data: createdUser, error: insertError } = await client
    .from(TABLE_USERS)
    .insert([{
      email,
      full_name: fullName,
      auth_user_id: authUser.id
    }])
    .select(USER_COLUMNS)
    .single();

  if (insertError) {
    throw insertError;
  }

  return createdUser;
};

export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'authorization token is required'
    });
  }

  const token = authHeader.split(' ')[1];

  // Use the service role client to validate the token
  // Pass the token to getUser method
  supabase.auth.getUser(token)
    .then(async ({ data, error }) => {
      if (error) {
        console.error('Token validation error:', error);
        return res.status(401).json({
          success: false,
          message: INVALID_TOKEN_MSG
        });
      }

      if (!data?.user) {
        return res.status(401).json({
          success: false,
          message: INVALID_TOKEN_MSG
        });
      }

      try {
        const userClient = createUserSupabaseClient(token);
        const appUser = await resolveAppUser(userClient, data.user);
        req.supabase = userClient;
        req.user = {
          userId: appUser.id,
          authUserId: data.user.id,
          email: data.user.email,
          fullName: appUser.full_name || data.user.user_metadata?.full_name || data.user.user_metadata?.fullName || ''
        };
        return next();
      } catch (resolveError) {
        console.error('Failed to resolve user:', resolveError);
        return res.status(401).json({
          success: false,
          message: 'failed to resolve authenticated user'
        });
      }
    })
    .catch((err) => {
      console.error('Auth middleware error:', err);
      return res.status(401).json({
        success: false,
        message: INVALID_TOKEN_MSG
      });
    });
};
