import express from 'express';
import * as authController from '../controllers/authController';
import { authenticate } from '../../../middleware/auth';
import {
  registerValidation,
  loginValidation,
  refreshTokenValidation,
  passwordChangeValidation,
} from '../../../middleware/validator';
import { authLimiter, createAccountLimiter } from '../../../middleware/rateLimiter';

const router = express.Router();

// Public routes
router.post('/register', createAccountLimiter, registerValidation, authController.register);
router.post('/login', authLimiter, loginValidation, authController.login);
router.post('/refresh', refreshTokenValidation, authController.refreshToken);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.put('/password', authenticate, passwordChangeValidation, authController.changePassword);
router.get('/me', authenticate, authController.getMe);

export default router;
