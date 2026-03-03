import { Server, Socket } from 'socket.io';
import http from 'http';
import jwt from 'jsonwebtoken';
import config from '../config/index';
import logger from '../config/logger';

interface AuthPayload {
  userId: string;
  username: string;
  email: string;
}

interface ExtendedSocket extends Socket {
  user?: AuthPayload;
}

export class WebSocketServer {
  private io: Server | null = null;
  private connectedUsers: Map<string, string> = new Map(); // userId -> socketId

  // Initialize WebSocket server
  public init(server: http.Server): void {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || '*',
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
    });

    this.io.use(this.authenticateSocket.bind(this));
    this.setupEventHandlers();

    logger.info('WebSocket server initialized');
  }

  // Socket authentication middleware
  private authenticateSocket(socket: ExtendedSocket, next: (err?: Error) => void): void {
    const token = socket.handshake.auth.token || socket.handshake.query.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const payload = jwt.verify(token as string, config.jwt.secret) as AuthPayload;
      socket.user = payload;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  }

  // Setup event handlers
  private setupEventHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket: ExtendedSocket) => {
      const userId = socket.user?.userId;
      const username = socket.user?.username;

      logger.info(`User connected: ${username} (${userId})`);

      // Store connection
      if (userId) {
        this.connectedUsers.set(userId, socket.id);
        socket.join(`user:${userId}`);
      }

      // Handle dragon events
      socket.on('dragon:update', (data) => this.handleDragonUpdate(socket, data));
      socket.on('dragon:feed', (data) => this.handleDragonFeed(socket, data));
      socket.on('dragon:train', (data) => this.handleDragonTrain(socket, data));

      // Handle battle events
      socket.on('battle:request', (data) => this.handleBattleRequest(socket, data));
      socket.on('battle:accept', (data) => this.handleBattleAccept(socket, data));
      socket.on('battle:action', (data) => this.handleBattleAction(socket, data));

      // Handle chat events
      socket.on('chat:message', (data) => this.handleChatMessage(socket, data));

      // Handle disconnect
      socket.on('disconnect', () => {
        if (userId) {
          this.connectedUsers.delete(userId);
          socket.leave(`user:${userId}`);
        }
        logger.info(`User disconnected: ${username} (${userId})`);
      });

      // Handle errors
      socket.on('error', (error) => {
        logger.error(`Socket error for ${username}:`, error);
      });
    });
  }

  // Handle dragon update
  private handleDragonUpdate(socket: ExtendedSocket, data: any): void {
    logger.info(`Dragon update from ${socket.user?.username}:`, data);
    // TODO: Implement dragon update logic
    socket.emit('dragon:updated', { success: true, data });
  }

  // Handle dragon feed
  private handleDragonFeed(socket: ExtendedSocket, data: any): void {
    logger.info(`Dragon feed from ${socket.user?.username}:`, data);
    // TODO: Implement dragon feed logic
    socket.emit('dragon:fed', { success: true, data });
  }

  // Handle dragon train
  private handleDragonTrain(socket: ExtendedSocket, data: any): void {
    logger.info(`Dragon train from ${socket.user?.username}:`, data);
    // TODO: Implement dragon train logic
    socket.emit('dragon:trained', { success: true, data });
  }

  // Handle battle request
  private handleBattleRequest(socket: ExtendedSocket, data: any): void {
    logger.info(`Battle request from ${socket.user?.username}:`, data);
    // TODO: Implement battle request logic
    socket.emit('battle:request_sent', { success: true, data });
  }

  // Handle battle accept
  private handleBattleAccept(socket: ExtendedSocket, data: any): void {
    logger.info(`Battle accept from ${socket.user?.username}:`, data);
    // TODO: Implement battle accept logic
  }

  // Handle battle action
  private handleBattleAction(socket: ExtendedSocket, data: any): void {
    logger.info(`Battle action from ${socket.user?.username}:`, data);
    // TODO: Implement battle action logic
  }

  // Handle chat message
  private handleChatMessage(socket: ExtendedSocket, data: any): void {
    logger.info(`Chat message from ${socket.user?.username}:`, data);
    // Broadcast to room or specific user
    if (data.room) {
      socket.to(`room:${data.room}`).emit('chat:message', {
        userId: socket.user?.userId,
        username: socket.user?.username,
        message: data.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  // Emit event to specific user
  public emitToUser(userId: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, data);
  }

  // Emit event to room
  public emitToRoom(room: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`room:${room}`).emit(event, data);
  }

  // Broadcast event to all users
  public broadcast(event: string, data: any): void {
    if (!this.io) return;
    this.io.emit(event, data);
  }

  // Get connected users count
  public getConnectedCount(): number {
    return this.connectedUsers.size;
  }

  // Check if user is online
  public isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  // Get IO instance
  public getIO(): Server | null {
    return this.io;
  }
}

// Export singleton instance
export const wsServer = new WebSocketServer();
export default wsServer;
