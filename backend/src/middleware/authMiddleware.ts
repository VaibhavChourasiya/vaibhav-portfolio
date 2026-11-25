import type { NextFunction, Request, Response } from 'express';
import { isFirebaseAdminReady, requireAdminAuth } from '../config/firebaseAdmin.js';

export interface AuthenticatedAdminRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
  };
}

/**
 * Verifies a Firebase Auth ID token supplied in the `Authorization: Bearer <token>`
 * header and ensures the verified email matches `ADMIN_EMAIL` from `.env`.
 */
export async function verifyAdminToken(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isFirebaseAdminReady()) {
    res.status(503).json({
      error: 'Firebase Admin SDK is not configured on this server.',
    });
    return;
  }

  const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredAdminEmail) {
    res.status(500).json({
      error: 'ADMIN_EMAIL environment variable is not configured.',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Missing or malformed Authorization Bearer token.',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({
      error: 'Bearer token is empty.',
    });
    return;
  }

  try {
    const decoded = await requireAdminAuth().verifyIdToken(idToken);
    const tokenEmail = decoded.email?.trim().toLowerCase();

    if (!tokenEmail || decoded.email_verified !== true) {
      res.status(403).json({
        error: 'Admin access requires a verified email address.',
      });
      return;
    }

    if (tokenEmail !== configuredAdminEmail) {
      res.status(403).json({
        error: 'Forbidden: account is not authorized for admin operations.',
      });
      return;
    }

    req.adminUser = {
      uid: decoded.uid,
      email: tokenEmail,
    };
    next();
  } catch (error) {
    console.error('[verifyAdminToken] Token verification failed:', error);
    res.status(401).json({
      error: 'Invalid or expired Firebase ID token.',
    });
  }
}
