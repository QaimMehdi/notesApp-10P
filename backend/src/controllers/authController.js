import { signup, signin, getUserById } from '../services/authService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const signupController = asyncHandler(async (req, res) => {
  const { email, password, fullName } = req.body;
  const result = await signup(email, password, fullName);

  return res.status(201).json({
    success: true,
    message: 'user registered successfully',
    data: result
  });
});

export const signinController = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await signin(email, password);

  return res.status(200).json({
    success: true,
    message: 'user signed in successfully',
    data: result
  });
});

export const meController = asyncHandler(async (req, res) => {
  const user = await getUserById(req.user.userId);

  return res.status(200).json({
    success: true,
    message: 'user profile fetched successfully',
    data: user
  });
});
