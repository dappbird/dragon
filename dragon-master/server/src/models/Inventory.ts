import { PoolClient } from 'pg';
import { v4 as uuidv4 } from 'uuid';

export interface IInventoryItem {
  id: string;
  owner_id: string;
  item_type: string; // 'item', 'dragon', 'material'
  item_id: string; // Reference to the actual item/dragon
  quantity: number;
  created_at: Date;
  updated_at: Date;
}

export interface IInventoryItemCreate {
  owner_id: string;
  item_type: string;
  item_id: string;
  quantity?: number;
}

export interface IInventoryItemUpdate {
  quantity?: number;
}

export class InventoryModel {
  // Add item to inventory
  static async addItem(client: PoolClient, data: IInventoryItemCreate): Promise<IInventoryItem> {
    const id = uuidv4();
    
    // Check if item already exists
    const existing = await this.findByItem(client, data.owner_id, data.item_type, data.item_id);
    
    if (existing) {
      const newQuantity = existing.quantity + (data.quantity || 1);
      return await this.update(client, existing.id, { quantity: newQuantity });
    }
    
    const query = `
      INSERT INTO inventory (id, owner_id, item_type, item_id, quantity)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const result = await client.query(query, [
      id,
      data.owner_id,
      data.item_type,
      data.item_id,
      data.quantity || 1,
    ]);
    
    return result.rows[0];
  }

  // Find item in inventory
  static async findByItem(
    client: PoolClient,
    owner_id: string,
    item_type: string,
    item_id: string
  ): Promise<IInventoryItem | null> {
    const query = `
      SELECT * FROM inventory
      WHERE owner_id = $1 AND item_type = $2 AND item_id = $3
    `;
    const result = await client.query(query, [owner_id, item_type, item_id]);
    return result.rows[0] || null;
  }

  // Find all items by owner
  static async findByOwner(client: PoolClient, owner_id: string): Promise<IInventoryItem[]> {
    const query = 'SELECT * FROM inventory WHERE owner_id = $1 ORDER BY item_type, created_at DESC';
    const result = await client.query(query, [owner_id]);
    return result.rows;
  }

  // Find items by type
  static async findByType(client: PoolClient, owner_id: string, item_type: string): Promise<IInventoryItem[]> {
    const query = 'SELECT * FROM inventory WHERE owner_id = $1 AND item_type = $2';
    const result = await client.query(query, [owner_id, item_type]);
    return result.rows;
  }

  // Update inventory item
  static async update(client: PoolClient, id: string, data: IInventoryItemUpdate): Promise<IInventoryItem | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.quantity !== undefined) {
      fields.push(`quantity = $${paramIndex++}`);
      values.push(data.quantity);
    }

    if (fields.length === 0) {
      return await this.findById(client, id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE inventory
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await client.query(query, values);
    return result.rows[0] || null;
  }

  // Remove item from inventory
  static async removeItem(client: PoolClient, id: string, quantity: number = 1): Promise<boolean> {
    const item = await this.findById(client, id);
    if (!item) return false;

    if (item.quantity <= quantity) {
      return await this.delete(client, id);
    } else {
      await this.update(client, id, { quantity: item.quantity - quantity });
      return true;
    }
  }

  // Find by ID
  static async findById(client: PoolClient, id: string): Promise<IInventoryItem | null> {
    const query = 'SELECT * FROM inventory WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  // Delete inventory item
  static async delete(client: PoolClient, id: string): Promise<boolean> {
    const query = 'DELETE FROM inventory WHERE id = $1';
    const result = await client.query(query, [id]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export default InventoryModel;
