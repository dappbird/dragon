import { Request, Response } from 'express';
import pool from '../../../config/database';
import { asyncHandler } from '../../../middleware/errorHandler';
import DragonModel from '../../../models/Dragon';
import CacheService from '../../../services/CacheService';

// @desc    Create a new dragon
// @route   POST /api/v1/dragons
// @access  Private
export const createDragon = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { name, species, element, rarity } = req.body;
    const userId = req.user!.userId;

    const dragon = await DragonModel.create(client, {
      owner_id: userId,
      name,
      species,
      element,
      rarity,
    });

    // Cache dragon data
    await CacheService.setDragon(dragon.id, dragon);

    res.status(201).json({
      success: true,
      message: 'Dragon created successfully',
      data: dragon,
    });
  } finally {
    client.release();
  }
});

// @desc    Get all dragons for current user
// @route   GET /api/v1/dragons
// @access  Private
export const getMyDragons = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const userId = req.user!.userId;
    const dragons = await DragonModel.findByOwner(client, userId);

    res.status(200).json({
      success: true,
      data: dragons,
    });
  } finally {
    client.release();
  }
});

// @desc    Get dragon by ID
// @route   GET /api/v1/dragons/:id
// @access  Private
export const getDragon = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    // Try cache first
    let dragon = await CacheService.getDragon(id);
    
    if (!dragon) {
      dragon = await DragonModel.findById(client, id);
      
      if (!dragon) {
        res.status(404).json({
          success: false,
          error: 'Dragon not found',
        });
        return;
      }

      // Verify ownership
      if (dragon.owner_id !== userId) {
        res.status(403).json({
          success: false,
          error: 'Access denied',
        });
        return;
      }

      // Cache for next time
      await CacheService.setDragon(id, dragon);
    }

    res.status(200).json({
      success: true,
      data: dragon,
    });
  } finally {
    client.release();
  }
});

// @desc    Update dragon
// @route   PUT /api/v1/dragons/:id
// @access  Private
export const updateDragon = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const { name, level, experience, health, is_active } = req.body;
    const userId = req.user!.userId;

    const dragon = await DragonModel.findById(client, id);
    
    if (!dragon) {
      res.status(404).json({
        success: false,
        error: 'Dragon not found',
      });
      return;
    }

    // Verify ownership
    if (dragon.owner_id !== userId) {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    const updatedDragon = await DragonModel.update(client, id, {
      name,
      level,
      experience,
      health,
      is_active,
    });

    // Update cache
    await CacheService.setDragon(id, updatedDragon);

    res.status(200).json({
      success: true,
      message: 'Dragon updated successfully',
      data: updatedDragon,
    });
  } finally {
    client.release();
  }
});

// @desc    Delete dragon
// @route   DELETE /api/v1/dragons/:id
// @access  Private
export const deleteDragon = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    const dragon = await DragonModel.findById(client, id);
    
    if (!dragon) {
      res.status(404).json({
        success: false,
        error: 'Dragon not found',
      });
      return;
    }

    // Verify ownership
    if (dragon.owner_id !== userId) {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    await DragonModel.delete(client, id);

    // Clear cache
    await CacheService.deleteDragonCache(id);

    res.status(200).json({
      success: true,
      message: 'Dragon deleted successfully',
    });
  } finally {
    client.release();
  }
});

// @desc    Get active dragon
// @route   GET /api/v1/dragons/active
// @access  Private
export const getActiveDragon = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const userId = req.user!.userId;
    const dragon = await DragonModel.findActiveByOwner(client, userId);

    res.status(200).json({
      success: true,
      data: dragon || null,
    });
  } finally {
    client.release();
  }
});

// @desc    Set active dragon
// @route   POST /api/v1/dragons/:id/activate
// @access  Private
export const activateDragon = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    const dragon = await DragonModel.findById(client, id);
    
    if (!dragon) {
      res.status(404).json({
        success: false,
        error: 'Dragon not found',
      });
      return;
    }

    // Verify ownership
    if (dragon.owner_id !== userId) {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    // Deactivate all other dragons
    const allDragons = await DragonModel.findByOwner(client, userId);
    for (const d of allDragons) {
      if (d.id !== id && d.is_active) {
        await DragonModel.update(client, d.id, { is_active: false });
        await CacheService.deleteDragonCache(d.id);
      }
    }

    // Activate this dragon
    const updatedDragon = await DragonModel.update(client, id, { is_active: true });
    await CacheService.setDragon(id, updatedDragon);

    res.status(200).json({
      success: true,
      message: 'Dragon activated successfully',
      data: updatedDragon,
    });
  } finally {
    client.release();
  }
});

export default {
  createDragon,
  getMyDragons,
  getDragon,
  updateDragon,
  deleteDragon,
  getActiveDragon,
  activateDragon,
};
