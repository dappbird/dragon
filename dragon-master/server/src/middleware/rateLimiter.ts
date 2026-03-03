import rateLimit from 'express-rate-limit';
import config from '../config/index';

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // 15 minutes
  max: config.rateLimit.maxRequests, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests, please try again later.',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Auth rate limiter (stricter)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: {
    success: false,
    error: 'Too many authentication attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Create account rate limiter
export const createAccountLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 account creations per hour
  message: {
    success: false,
    error: 'Too many account creation attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// WebSocket rate limiter (for future use)
export const wsLimiter = {
  windowMs: config.rateLimit.windowMs,
  maxRequests: config.rateLimit.maxRequests,
};

export default {
  apiLimiter,
  authLimiter,
  createAccountLimiter,
};
