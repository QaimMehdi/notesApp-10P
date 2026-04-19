import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import logger from './config/logger.js';
import { testConnection } from './config/supabase.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/logger.js';

const app = express();
const PORT = process.env.PORT || 3001;

// middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'server is running' });
});

// error handling middleware
app.use(errorHandler);

// initialize and start server
const startServer = async () => {
  try {
    const connected = await testConnection();
    if (!connected) {
      logger.error('cannot start server without database connection');
      process.exit(1);
    }

    app.listen(PORT, () => {
      logger.info(`server started on port ${PORT}`);
    });
  } catch (err) {
    logger.error('failed to start server:', err);
    process.exit(1);
  }
};

startServer();

export default app;
