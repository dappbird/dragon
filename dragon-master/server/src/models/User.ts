import { PoolClient } from 'pg';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export interface IUser {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
  last_login: Date | null;
  is_active: boolean;
}

export interface IUserCreate {
  username: string;
  email: string;
  password: string;
}

export interface IUserUpdate {
  username?: string;
  email?: string;
  password?: string;
  last_login?: Date;
  is_active?: boolean;
}

export class UserModel {
  // Create a new user
  static async create(client: PoolClient, data: IUserCreate): Promise<IUser> {
    const id = uuidv4();
    const password_hash = await bcrypt.hash(data.password, 10);
    
    const query = `
      INSERT INTO users (id, username, email, password_hash)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await client.query(query, [
      id,
      data.username,
      data.email,
      password_hash,
    ]);
    
    return result.rows[0];
  }

  // Find user by ID
  static async findById(client: PoolClient, id: string): Promise<IUser | null> {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  // Find user by email
  static async findByEmail(client: PoolClient, email: string): Promise<IUser | null> {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await client.query(query, [email]);
    return result.rows[0] || null;
  }

  // Find user by username
  static async findByUsername(client: PoolClient, username: string): Promise<IUser | null> {
    const query = 'SELECT * FROM users WHERE username = $1';
    const result = await client.query(query, [username]);
    return result.rows[0] || null;
  }

  // Update user
  static async update(client: PoolClient, id: string, data: IUserUpdate): Promise<IUser | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.username !== undefined) {
      fields.push(`username = $${paramIndex++}`);
      values.push(data.username);
    }
    if (data.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(data.email);
    }
    if (data.password !== undefined) {
      const password_hash = await bcrypt.hash(data.password, 10);
      fields.push(`password_hash = $${paramIndex++}`);
      values.push(password_hash);
    }
    if (data.last_login !== undefined) {
      fields.push(`last_login = $${paramIndex++}`);
      values.push(data.last_login);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(data.is_active);
    }

    if (fields.length === 0) {
      return await this.findById(client, id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE users
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await client.query(query, values);
    return result.rows[0] || null;
  }

  // Delete user
  static async delete(client: PoolClient, id: string): Promise<boolean> {
    const query = 'DELETE FROM users WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Verify password
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }
}

export default UserModel;
