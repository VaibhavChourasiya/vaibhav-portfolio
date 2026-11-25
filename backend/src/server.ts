import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ensureFirebaseAdminInitialized } from './config/firebaseAdmin.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

// Ensure cached singleton Firebase Admin initialization on boot / serverless cold start
ensureFirebaseAdminInitialized();

const app = express();
const PORT = Number(process.env.PORT || 5000);

function normalizeOrigin(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];

// Build strict CORS allowlist from FRONTEND_URL (and legacy CORS_ORIGIN) + localhost dev origins
const envOrigins = [process.env.FRONTEND_URL, process.env.CORS_ORIGIN]
  .filter((value): value is string => Boolean(value && value.trim()))
  .flatMap((value) => value.split(','))
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = new Set<string>([...LOCAL_DEV_ORIGINS, ...envOrigins]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser / server-to-server health checks with no Origin header
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = normalizeOrigin(origin);
      if (allowedOrigins.has(normalized)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS policy.`));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

// Root status route for quick Vercel deployment verification
app.get('/', (_req: Request, res: Response) => {
  res.json({
    service: 'vaibhav-portfolio-api',
    status: 'ok',
    health: '/api/health',
  });
});

// Mount REST routers
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// 404 fallback
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// Centralized error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Express Error]:', err.message);
  if (err.message.includes('CORS')) {
    res.status(403).json({ error: 'Cross-origin request denied.' });
    return;
  }
  res.status(500).json({ error: 'Internal server error.' });
});

// Only bind a local port when NOT running inside Vercel's serverless runtime
if (process.env.VERCEL !== '1') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio backend API listening on http://0.0.0.0:${PORT}`);
  });
}

export default app;
