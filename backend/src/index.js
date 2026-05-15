import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import 'dotenv/config';
import logger from './config/logger.js';
import { testConnection } from './config/supabase.js';
import { initializeSocketIO } from './config/socket.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/logger.js';
import authRoutes from './routes/authRoutes.js';
import notesRoutes from './routes/notesRoutes.js';

const app = express();
app.disable('x-powered-by');

// Create HTTP server so Socket.IO can attach to the same port
const server = createServer(app);

const DEFAULT_PORT = Number(process.env.PORT || 3001);

// middleware
// eslint-disable-next-line sonarjs/cors
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(requestLogger);

// health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'server is running' });
});

// auth routes
app.use('/api/auth', authRoutes);

// notes routes
app.use('/api/notes', notesRoutes);

// error handling middleware
app.use(errorHandler);

const startListening = (initialPort) => {
  const tryListen = (port) => {
    server.listen(port, () => {
      logger.info(`server started on port ${port}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE' && process.env.NODE_ENV === 'development') {
        const nextPort = port + 1;
        logger.warn(`port ${port} is in use, retrying on ${nextPort}`);
        tryListen(nextPort);
        return;
      }

      logger.error('failed to bind server port:', error);
      process.exit(1);
    });
  };

  tryListen(initialPort);
};

// initialize and start server
const startServer = async () => {
  try {
    const connected = await testConnection();
    if (!connected) {
      logger.error('cannot start server without database connection');
      process.exit(1);
    }

    // Initialize Socket.IO on the same HTTP server
    initializeSocketIO(server);

    startListening(DEFAULT_PORT);
  } catch (err) {
    logger.error('failed to start server:', err);
    process.exit(1);
  }
};

startServer();

export default app;

