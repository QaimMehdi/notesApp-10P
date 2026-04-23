import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = 10;

export const hashPassword = async (plainPassword) => bcrypt.hash(plainPassword, SALT_ROUNDS);

export const comparePassword = async (plainPassword, passwordHash) =>
  bcrypt.compare(plainPassword, passwordHash);

export const generateToken = (userId, email) =>
  jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const validateSignup = (email, password, fullName) => {
  const errors = [];

  if (!email || !validateEmail(email)) {
    errors.push('valid email is required');
  }

  if (!password || password.length < 6) {
    errors.push('password must be at least 6 characters');
  }

  if (!fullName || fullName.trim().length < 2) {
    errors.push('full name must be at least 2 characters');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

export const validateSignin = (email, password) => {
  const errors = [];

  if (!email || !validateEmail(email)) {
    errors.push('valid email is required');
  }

  if (!password) {
    errors.push('password is required');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};
