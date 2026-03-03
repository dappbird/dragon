import { PoolClient } from 'pg';
import { v4 as uuidv4 } from 'uuid';

export interface ICurrency {
  id: string;
  owner_id: string;
  currency_type: string; // 'gold', 'diamond', 'token'
  amount: number;
  created_at: Date;
  updated_at: Date;
}

export interface ICurrencyCreate {
  owner_id: string;
  currency_type: string;
  amount?: number;
}

export interface ICurrencyUpdate {
  amount?: number;
}

export class CurrencyModel {
  // Initialize currency for a user
  static async initialize(client: PoolClient, owner_id: string): Promise<ICurrency[]> {
    const currencies: ICurrency[] = [];
    
    // Initialize default currencies
    const defaultCurrencies = [
      { currency_type: 'gold', amount: 1000 },
      { currency_type: 'diamond', amount: 100 },
      { currency_type: 'token', amount: 0 },
    ];

    for (const curr of defaultCurrencies) {
      const currency = await this.create(client, {
        owner_id,
        currency_type: curr.currency_type,
        amount: curr.amount,
      });
      currencies.push(currency);
    }

    return currencies;
  }

  // Create currency entry
  static async create(client: PoolClient, data: ICurrencyCreate): Promise<ICurrency> {
    const id = uuidv4();
    
    const query = `
      INSERT INTO currencies (id, owner_id, currency_type, amount)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await client.query(query, [
      id,
      data.owner_id,
      data.currency_type,
      data.amount || 0,
    ]);
    
    return result.rows[0];
  }

  // Find currency by owner and type
  static async findByType(client: PoolClient, owner_id: string, currency_type: string): Promise<ICurrency | null> {
    const query = 'SELECT * FROM currencies WHERE owner_id = $1 AND currency_type = $2';
    const result = await client.query(query, [owner_id, currency_type]);
    return result.rows[0] || null;
  }

  // Find all currencies by owner
  static async findByOwner(client: PoolClient, owner_id: string): Promise<ICurrency[]> {
    const query = 'SELECT * FROM currencies WHERE owner_id = $1';
    const result = await client.query(query, [owner_id]);
    return result.rows;
  }

  // Add currency
  static async addCurrency(client: PoolClient, owner_id: string, currency_type: string, amount: number): Promise<ICurrency | null> {
    const currency = await this.findByType(client, owner_id, currency_type);
    
    if (!currency) {
      return await this.create(client, { owner_id, currency_type, amount });
    }
    
    return await this.update(client, currency.id, { amount: currency.amount + amount });
  }

  // Remove currency
  static async removeCurrency(client: PoolClient, owner_id: string, currency_type: string, amount: number): Promise<ICurrency | null> {
    const currency = await this.findByType(client, owner_id, currency_type);
    
    if (!currency) {
      return null;
    }
    
    const newAmount = Math.max(0, currency.amount - amount);
    return await this.update(client, currency.id, { amount: newAmount });
  }

  // Check if user has enough currency
  static async hasEnough(client: PoolClient, owner_id: string, currency_type: string, amount: number): Promise<boolean> {
    const currency = await this.findByType(client, owner_id, currency_type);
    return currency !== null && currency.amount >= amount;
  }

  // Update currency
  static async update(client: PoolClient, id: string, data: ICurrencyUpdate): Promise<ICurrency | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.amount !== undefined) {
      fields.push(`amount = $${paramIndex++}`);
      values.push(data.amount);
    }

    if (fields.length === 0) {
      return await this.findById(client, id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE currencies
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await client.query(query, values);
    return result.rows[0] || null;
  }

  // Find by ID
  static async findById(client: PoolClient, id: string): Promise<ICurrency | null> {
    const query = 'SELECT * FROM currencies WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  // Delete currency
  static async delete(client: PoolClient, id: string): Promise<boolean> {
    const query = 'DELETE FROM currencies WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export default CurrencyModel;
