import { PoolClient } from 'pg';
import { v4 as uuidv4 } from 'uuid';

export interface IDragon {
  id: string;
  owner_id: string;
  name: string;
  species: string;
  level: number;
  experience: number;
  health: number;
  max_health: number;
  attack: number;
  defense: number;
  speed: number;
  element: string;
  rarity: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface IDragonCreate {
  owner_id: string;
  name: string;
  species: string;
  element?: string;
  rarity?: string;
}

export interface IDragonUpdate {
  name?: string;
  level?: number;
  experience?: number;
  health?: number;
  max_health?: number;
  attack?: number;
  defense?: number;
  speed?: number;
  is_active?: boolean;
}

export class DragonModel {
  // Create a new dragon
  static async create(client: PoolClient, data: IDragonCreate): Promise<IDragon> {
    const id = uuidv4();
    const now = new Date();
    
    // Default stats based on rarity
    const rarity = data.rarity || 'common';
    const baseStats = this.getBaseStats(rarity);
    
    const query = `
      INSERT INTO dragons (
        id, owner_id, name, species, level, experience,
        health, max_health, attack, defense, speed,
        element, rarity, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;
    
    const result = await client.query(query, [
      id,
      data.owner_id,
      data.name,
      data.species,
      1, // level
      0, // experience
      baseStats.health,
      baseStats.health, // max_health
      baseStats.attack,
      baseStats.defense,
      baseStats.speed,
      data.element || 'neutral',
      rarity,
      true, // is_active
    ]);
    
    return result.rows[0];
  }

  // Get base stats by rarity
  private static getBaseStats(rarity: string): { health: number; attack: number; defense: number; speed: number } {
    const stats: Record<string, any> = {
      common: { health: 100, attack: 10, defense: 10, speed: 10 },
      uncommon: { health: 150, attack: 15, defense: 15, speed: 15 },
      rare: { health: 200, attack: 20, defense: 20, speed: 20 },
      epic: { health: 300, attack: 30, defense: 30, speed: 30 },
      legendary: { health: 500, attack: 50, defense: 50, speed: 50 },
    };
    return stats[rarity] || stats.common;
  }

  // Find dragon by ID
  static async findById(client: PoolClient, id: string): Promise<IDragon | null> {
    const query = 'SELECT * FROM dragons WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  // Find all dragons by owner
  static async findByOwner(client: PoolClient, owner_id: string): Promise<IDragon[]> {
    const query = 'SELECT * FROM dragons WHERE owner_id = $1 ORDER BY level DESC';
    const result = await client.query(query, [owner_id]);
    return result.rows;
  }

  // Find active dragon by owner
  static async findActiveByOwner(client: PoolClient, owner_id: string): Promise<IDragon | null> {
    const query = 'SELECT * FROM dragons WHERE owner_id = $1 AND is_active = true LIMIT 1';
    const result = await client.query(query, [owner_id]);
    return result.rows[0] || null;
  }

  // Update dragon
  static async update(client: PoolClient, id: string, data: IDragonUpdate): Promise<IDragon | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.level !== undefined) {
      fields.push(`level = $${paramIndex++}`);
      values.push(data.level);
    }
    if (data.experience !== undefined) {
      fields.push(`experience = $${paramIndex++}`);
      values.push(data.experience);
    }
    if (data.health !== undefined) {
      fields.push(`health = $${paramIndex++}`);
      values.push(data.health);
    }
    if (data.max_health !== undefined) {
      fields.push(`max_health = $${paramIndex++}`);
      values.push(data.max_health);
    }
    if (data.attack !== undefined) {
      fields.push(`attack = $${paramIndex++}`);
      values.push(data.attack);
    }
    if (data.defense !== undefined) {
      fields.push(`defense = $${paramIndex++}`);
      values.push(data.defense);
    }
    if (data.speed !== undefined) {
      fields.push(`speed = $${paramIndex++}`);
      values.push(data.speed);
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
      UPDATE dragons
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await client.query(query, values);
    return result.rows[0] || null;
  }

  // Delete dragon
  static async delete(client: PoolClient, id: string): Promise<boolean> {
    const query = 'DELETE FROM dragons WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Add experience to dragon
  static async addExperience(client: PoolClient, id: string, exp: number): Promise<IDragon | null> {
    const dragon = await this.findById(client, id);
    if (!dragon) return null;

    const newExp = dragon.experience + exp;
    const expToNextLevel = dragon.level * 100;
    
    let newLevel = dragon.level;
    let remainingExp = newExp;
    
    while (remainingExp >= expToNextLevel * newLevel) {
      newLevel++;
    }
    
    return await this.update(client, id, {
      experience: remainingExp,
      level: newLevel,
    });
  }
}

export default DragonModel;
