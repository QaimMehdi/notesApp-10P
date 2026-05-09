import { supabase } from '../config/supabase.js';

const resolveAppUser = async (authUser) => {
  const email = authUser.email?.toLowerCase();

  const { data: linkedUser, error: linkedUserError } = await supabase
    .from('users')
    .select('id, email, full_name, auth_user_id')
    .eq('auth_user_id', authUser.id)
    .single();

  if (linkedUser) {
    return linkedUser;
  }

  if (linkedUserError && linkedUserError.code !== 'PGRST116') {
    throw linkedUserError;
  }

  if (email) {
    const { data: emailUser, error: emailUserError } = await supabase
      .from('users')
      .select('id, email, full_name, auth_user_id')
      .eq('email', email)
      .single();

    if (emailUser) {
      if (!emailUser.auth_user_id) {
        const { error: updateError } = await supabase
          .from('users')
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
  const { data: createdUser, error: insertError } = await supabase
    .from('users')
    .insert([{
      email,
      full_name: fullName,
      auth_user_id: authUser.id
    }])
    .select('id, email, full_name, auth_user_id')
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
          message: 'invalid or expired token'
        });
      }

      if (!data?.user) {
        return res.status(401).json({
          success: false,
          message: 'invalid or expired token'
        });
      }

      try {
        const appUser = await resolveAppUser(data.user);
        req.user = {
          userId: appUser.id,
          authUserId: data.user.id,
          email: data.user.email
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
        message: 'invalid or expired token'
      });
    });
};
