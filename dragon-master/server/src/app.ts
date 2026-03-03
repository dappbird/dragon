import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { createServer } from 'http';

import config from './config/index';
import logger, { stream } from './config/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';
import apiV1 from './api/v1';
import wsServer from './websocket/WebSocketServer';

// Create Express app
const app = express();

// Create HTTP server
const server = createServer(app);

// Initialize WebSocket
wsServer.init(server);

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging
app.use(morgan('combined', { stream }));

// Rate limiting
app.use('/api', apiLimiter);

// API routes
app.use('/api/v1', apiV1);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    websocket: {
      connected: wsServer.getConnectedCount(),
    },
  });
});

// WebSocket status endpoint
app.get('/ws/status', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      connected: wsServer.getConnectedCount(),
    },
  });
});

// Serve static files (if needed)
app.use(express.static(path.join(__dirname, '../public')));

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    // Close database connections
    const { closePool } = await import('./config/database');
    await closePool();
    
    // Close Redis connection
    const { closeRedis } = await import('./config/redis');
    await closeRedis();
    
    logger.info('Graceful shutdown completed');
    process.exit(0);
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const startServer = () => {
  server.listen(config.server.port, config.server.host, () => {
    logger.info(`Server running on http://${config.server.host}:${config.server.port}`);
    logger.info(`Environment: ${config.server.env}`);
    logger.info(`WebSocket server initialized`);
  });
};

export { app, server };
export default app;

// Start server if running directly
if (require.main === module) {
  startServer();
}
