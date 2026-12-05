import 'dotenv/config';
import SentryConfig from './config/sentry.js';
import * as Sentry from '@sentry/node';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './swagger.js';

// Initialize Sentry early
new SentryConfig();

import express, { Request, Response } from 'express';
import logger from './config/logger.js';
import 'express-async-errors';
import cors from 'cors';
import compression from 'compression';
import routes from './routes/routes.js';
import { errorHandler } from './middlewares/errorMiddleware.js';
import RedisClient from './providers/redis.js';

RedisClient.getInstance().connect().catch((err) => {
  logger.error({ err }, '[Redis] Initial connection failed');
});

const app = express();
const PORT = process.env.PORT || 8000;

// Middlewares
app.use(
  helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production'
      ? {
        directives: {
          defaultSrc: ["'self'"], // allow self-origin resources
          scriptSrc: ["'self'"], // allow self-origin scripts
          styleSrc: ["'self'", "'unsafe-inline'"], // allow self-origin styles and inline styles
          imgSrc: ["'self'", 'data:', 'https:'], // allow self-origin images and data URIs
          connectSrc: ["'self'", 'https:'], // allow self-origin connections and https
          objectSrc: ["'none'"], // disallow objects
          frameAncestors: ["'none'"], // disallow frame ancestors
          upgradeInsecureRequests: [], // upgrade insecure requests
        }
      }
      : false,
    crossOriginEmbedderPolicy: false, // allow cross-origin embedding
    crossOriginResourcePolicy: {
      policy: 'cross-origin', // allow cross-origin resource sharing
    },
    hsts: process.env.NODE_ENV === 'production'
      ? {
        maxAge: 31536000, // 1 year
        includeSubDomains: true, // include subdomains
        preload: true, // allow browser to preload HSTS
      }
      : false,
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin', // only send the origin when the request is same-origin, otherwise send nothing
    },
  })
);
app.use(cors({
  origin: [process.env.CLIENT_URL || ''], // allow client-origin
  credentials: true, // allow cookies to be sent
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], // allow methods
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'], // allow headers
}));
app.use(compression());
app.use(express.json({
  limit: '50mb',
  verify: (req: Request, res: Response, buf: Buffer) => {
    (req as any).rawBody = buf.toString();
  }
})); // allow body limit of 50mb
app.use(express.urlencoded({ limit: '50mb', extended: true })); // allow url-encoded body limit of 50mb

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


app.use('/api', routes);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/', (req: Request, res: Response) => {
  res.send('MenaTube Backend API is running');
});

// Sentry error handler must be registered before custom error handler
if (process.env.NODE_ENV === 'production') {
  Sentry.setupExpressErrorHandler(app);
}

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});