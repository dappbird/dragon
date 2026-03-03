import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool from '../config/database';
import config from '../config/index';
import CacheService from './CacheService';
import UserModel from '../models/User';
import CurrencyModel from '../models/Currency';

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface IAuthPayload {
  userId: string;
  username: string;
  email: string;
}

export class AuthService {
  // Register a new user
  static async register(username: string, email: string, password: string): Promise<IAuthTokens> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Check if username or email already exists
      const existingUser = await UserModel.findByEmail(client, email);
      if (existingUser) {
        throw new Error('Email already registered');
      }

      // Create user
      const user = await UserModel.create(client, {
        username,
        email,
        password,
      });

      // Initialize currencies for new user
      await CurrencyModel.initialize(client, user.id);

      await client.query('COMMIT');

      // Generate tokens
      const tokens = await this.generateTokens(user.id, user.username, user.email);

      // Cache user data
      await CacheService.setUser(user.id, {
        id: user.id,
        username: user.username,
        email: user.email,
      });

      return tokens;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Login user
  static async login(email: string, password: string): Promise<IAuthTokens> {
    const client = await pool.connect();
    
    try {
      // Find user by email
      const user = await UserModel.findByEmail(client, email);
      
      if (!user) {
        throw new Error('Invalid email or password');
      }

      if (!user.is_active) {
        throw new Error('Account is deactivated');
      }

      // Verify password
      const isValidPassword = await UserModel.verifyPassword(password, user.password_hash);
      
      if (!isValidPassword) {
        throw new Error('Invalid email or password');
      }

      // Update last login
      await UserModel.update(client, user.id, { last_login: new Date() });

      // Generate tokens
      const tokens = await this.generateTokens(user.id, user.username, user.email);

      // Cache user data
      await CacheService.setUser(user.id, {
        id: user.id,
        username: user.username,
        email: user.email,
      });

      return tokens;
    } finally {
      client.release();
    }
  }

  // Refresh access token
  static async refreshToken(refreshToken: string): Promise<IAuthTokens> {
    const client = await pool.connect();
    
    try {
      // Verify refresh token
      const payload = jwt.verify(refreshToken, config.refreshToken.secret) as any;
      
      // Check if token is revoked
      const tokenHash = this.hashToken(refreshToken);
      const result = await client.query(
        'SELECT * FROM refresh_tokens WHERE token_hash = $1 AND is_revoked = false AND expires_at > NOW()',
        [tokenHash]
      );

      if (result.rows.length === 0) {
        throw new Error('Invalid or expired refresh token');
      }

      // Get user
      const user = await UserModel.findById(client, payload.userId);
      
      if (!user || !user.is_active) {
        throw new Error('User not found or inactive');
      }

      // Generate new tokens
      return await this.generateTokens(user.id, user.username, user.email);
    } finally {
      client.release();
    }
  }

  // Logout user (revoke refresh tokens)
  static async logout(userId: string, refreshToken?: string): Promise<void> {
    const client = await pool.connect();
    
    try {
      if (refreshToken) {
        // Revoke specific token
        const tokenHash = this.hashToken(refreshToken);
        await client.query(
          'UPDATE refresh_tokens SET is_revoked = true WHERE token_hash = $1',
          [tokenHash]
        );
      } else {
        // Revoke all tokens for user
        await client.query(
          'UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $1',
          [userId]
        );
      }

      // Clear user cache
      await CacheService.deleteUserCache(userId);
    } finally {
      client.release();
    }
  }

  // Generate access and refresh tokens
  private static async generateTokens(userId: string, username: string, email: string): Promise<IAuthTokens> {
    const payload: IAuthPayload = { userId, username, email };

    // Generate access token
    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    // Generate refresh token
    const refreshToken = jwt.sign(payload, config.refreshToken.secret, {
      expiresIn: config.refreshToken.expiresIn,
    });

    // Store refresh token in database
    const client = await pool.connect();
    try {
      const tokenId = uuidv4();
      const tokenHash = this.hashToken(refreshToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      await client.query(
        `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [tokenId, userId, tokenHash, expiresAt]
      );
    } finally {
      client.release();
    }

    return { accessToken, refreshToken };
  }

  // Hash token for storage
  private static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // Verify access token
  static async verifyToken(token: string): Promise<IAuthPayload> {
    try {
      const payload = jwt.verify(token, config.jwt.secret) as IAuthPayload;
      
      // Check cache
      const cachedUser = await CacheService.getUser(payload.userId);
      if (!cachedUser) {
        // Fetch from database and cache
        const client = await pool.connect();
        try {
          const user = await UserModel.findById(client, payload.userId);
          if (user) {
            await CacheService.setUser(payload.userId, {
              id: user.id,
              username: user.username,
              email: user.email,
            });
          }
        } finally {
          client.release();
        }
      }

      return payload;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  // Change password
  static async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const client = await pool.connect();
    
    try {
      const user = await UserModel.findById(client, userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      // Verify old password
      const isValidPassword = await UserModel.verifyPassword(oldPassword, user.password_hash);
      
      if (!isValidPassword) {
        throw new Error('Invalid current password');
      }

      // Update password
      await UserModel.update(client, userId, { password: newPassword });

      // Revoke all refresh tokens
      await client.query(
        'UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $1',
        [userId]
      );
    } finally {
      client.release();
    }
  }
}

export default AuthService;
