import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import healthRouter from './routes/healthRoutes';
import v1Router from './routes/v1';

export function createApp(): express.Application {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.clientOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS policy blocked origin: ${origin}`));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        name: 'StayFinder AI API',
        tagline: 'Discover better stays. Plan smarter trips.',
        health: '/api/health',
        v1Health: '/api/v1/health',
      },
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: false,
      },
    });
  });

  app.use('/api/health', healthRouter);
  app.use('/api/v1', v1Router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
