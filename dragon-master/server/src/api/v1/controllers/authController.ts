import { Request, Response } from 'express';
import { asyncHandler } from '../../../middleware/errorHandler';
import AuthService from '../../../services/AuthService';

// @desc    Register a new user
// @route   POST /api/v1/auth/register
// @access  Public
export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { username, email, password } = req.body;

  const tokens = await AuthService.register(username, email, password);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: tokens,
  });
});

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  const tokens = await AuthService.login(email, password);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: tokens,
  });
});

// @desc    Refresh access token
// @route   POST /api/v1/auth/refresh
// @access  Public
export const refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;

  const tokens = await AuthService.refreshToken(refreshToken);

  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
    data: tokens,
  });
});

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  const userId = req.user!.userId;

  await AuthService.logout(userId, refreshToken);

  res.status(200).json({
    success: true,
    message: 'Logout successful',
  });
});

// @desc    Change password
// @route   PUT /api/v1/auth/password
// @access  Private
export const changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user!.userId;

  await AuthService.changePassword(userId, oldPassword, newPassword);

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
  });
});

// @desc    Get current user info
// @route   GET /api/v1/auth/me
// @access  Private
export const getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = req.user!;

  res.status(200).json({
    success: true,
    data: {
      userId: user.userId,
      username: user.username,
      email: user.email,
    },
  });
});

export default {
  register,
  login,
  refreshToken,
  logout,
  changePassword,
  getMe,
};
