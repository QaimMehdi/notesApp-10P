import express from 'express';
import {
  signupController,
  signinController,
  meController
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/signup', signupController);
router.post('/signin', signinController);
router.get('/me', authenticate, meController);

export default router;
