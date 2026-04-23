import logger from '../config/logger.js';
import { supabase } from '../config/supabase.js';
import {
  hashPassword,
  comparePassword,
  generateToken,
  validateSignup,
  validateSignin
} from '../utils/authHelpers.js';

// user signup
export const signup = async (email, password, fullName) => {
  try {
    const validation = validateSignup(email, password, fullName);
    if (!validation.valid) {
      const error = new Error(validation.errors.join(', '));
      error.statusCode = 400;
      throw error;
    }

    // check if user already exists
    const { data: existingUser, error: queryError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email.toLowerCase())
      .single();

    if (queryError && queryError.code !== 'PGRST116') {
      logger.error('error checking existing user:', queryError.message);
      const error = new Error('failed to validate existing user');
      error.statusCode = 500;
      throw error;
    }

    if (existingUser) {
      const error = new Error('email already registered');
      error.statusCode = 409;
      throw error;
    }

    // hash password
    const passwordHash = await hashPassword(password);

    // create new user
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert([{
        email: email.toLowerCase(),
        password_hash: passwordHash,
        full_name: fullName.trim()
      }])
      .select('id, email, full_name')
      .single();

    if (insertError) {
      logger.error('error creating user:', insertError.message, insertError.details, insertError.code);
      const error = new Error(insertError.message || 'failed to create user');
      error.statusCode = 500;
      throw error;
    }

    // generate token
    const token = generateToken(newUser.id, newUser.email);

    logger.info(`user signup successful: ${newUser.email}`);

    return {
      success: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.full_name
      },
      token
    };
  } catch (err) {
    logger.error('signup error:', err.message);
    throw err;
  }
};

// user signin
export const signin = async (email, password) => {
  try {
    const validation = validateSignin(email, password);
    if (!validation.valid) {
      const error = new Error(validation.errors.join(', '));
      error.statusCode = 400;
      throw error;
    }

    // find user by email
    const { data: user, error: queryError } = await supabase
      .from('users')
      .select('id, email, full_name, password_hash')
      .eq('email', email.toLowerCase())
      .single();

    if (queryError && queryError.code !== 'PGRST116') {
      logger.error('error fetching user for signin:', queryError.message);
      const error = new Error('failed to process signin');
      error.statusCode = 500;
      throw error;
    }

    if (!user) {
      const error = new Error('invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    // verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      const error = new Error('invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    // generate token
    const token = generateToken(user.id, user.email);

    logger.info(`user signin successful: ${user.email}`);

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name
      },
      token
    };
  } catch (err) {
    logger.error('signin error:', err.message);
    throw err;
  }
};

// get user by id
export const getUserById = async (userId) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, full_name')
      .eq('id', userId)
      .single();

    if (error) {
      logger.error('error fetching user:', error);
      throw new Error('user not found');
    }

    return user;
  } catch (err) {
    logger.error('get user error:', err.message);
    throw err;
  }
};
