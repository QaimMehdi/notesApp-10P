import express from 'express';
import { signupController, signinController, getCurrentUserController } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// public routes
router.post('/signup', signupController);
router.post('/signin', signinController);

// protected routes
router.get('/me', authenticate, getCurrentUserController);

export default router;
