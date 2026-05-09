import logger from '../config/logger.js';
import { signup, signin, getUserById } from '../services/authService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// signup controller
export const signupController = asyncHandler(async (req, res) => {
  const { email, password, fullName } = req.body;

  const result = await signup(email, password, fullName);

  res.status(201).json({
    success: true,
    message: 'signup successful',
    data: {
      user: result.user,
      token: result.token
    }
  });
});

// signin controller
export const signinController = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await signin(email, password);

  res.status(200).json({
    success: true,
    message: 'signin successful',
    data: {
      user: result.user,
      token: result.token
    }
  });
});

// get current user
export const getCurrentUserController = asyncHandler(async (req, res) => {
  const user = await getUserById(req.user.userId);

  res.status(200).json({
    success: true,
    data: user
  });
});
