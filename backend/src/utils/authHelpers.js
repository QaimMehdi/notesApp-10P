import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import logger from '../config/logger.js';

// validate email format
const validateEmail = (email) => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

// validate password strength
const validatePassword = (password) => {
  if (password.length < 8) {
    return { valid: false, message: 'password must be at least 8 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'password must contain at least one lowercase letter' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: 'password must contain at least one number' };
  }
  return { valid: true };
};

// hash password
export const hashPassword = async (password) => {
  try {
    const salt = await bcryptjs.genSalt(10);
    return await bcryptjs.hash(password, salt);
  } catch (err) {
    logger.error('error hashing password:', err);
    throw new Error('password hashing failed');
  }
};

// compare password
export const comparePassword = async (password, hash) => {
  try {
    return await bcryptjs.compare(password, hash);
  } catch (err) {
    logger.error('error comparing password:', err);
    throw new Error('password comparison failed');
  }
};

// generate jwt token
export const generateToken = (userId, email) => {
  try {
    const token = jwt.sign(
      { userId, email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
    return token;
  } catch (err) {
    logger.error('error generating token:', err);
    throw new Error('token generation failed');
  }
};

// verify jwt token
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    logger.error('error verifying token:', err.message);
    return null;
  }
};

// validate signup input
export const validateSignup = (email, password, fullName) => {
  const errors = [];

  if (!email || !email.trim()) {
    errors.push('email is required');
  } else if (!validateEmail(email)) {
    errors.push('invalid email format');
  }

  if (!password) {
    errors.push('password is required');
  } else {
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      errors.push(passwordValidation.message);
    }
  }

  if (!fullName || !fullName.trim()) {
    errors.push('full name is required');
  } else if (fullName.trim().length < 2) {
    errors.push('full name must be at least 2 characters');
  }

  return { valid: errors.length === 0, errors };
};

// validate signin input
export const validateSignin = (email, password) => {
  const errors = [];

  if (!email || !email.trim()) {
    errors.push('email is required');
  } else if (!validateEmail(email)) {
    errors.push('invalid email format');
  }

  if (!password) {
    errors.push('password is required');
  }

  return { valid: errors.length === 0, errors };
};
