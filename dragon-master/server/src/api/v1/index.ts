import express from 'express';
import authRoutes from './routes/auth';
import dragonRoutes from './routes/dragons';

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/dragons', dragonRoutes);

// TODO: Add more routes
// router.use('/inventory', inventoryRoutes);
// router.use('/currencies', currencyRoutes);
// router.use('/battle', battleRoutes);

export default router;
