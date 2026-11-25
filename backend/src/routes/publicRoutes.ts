import { Router, type Request, type Response } from 'express';
import { FieldValue, isFirebaseAdminReady, requireFirestore } from '../config/firebaseAdmin.js';

const router = Router();

const ALLOWED_INQUIRY_TYPES = new Set([
  'Full-Time Role',
  'Freelance / Consulting',
  'Technical Collaboration',
  'General Inquiry',
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serializeTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return null;
}

// GET /api/health — Server status check
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'vaibhav-portfolio-api',
    firebaseConfigured: isFirebaseAdminReady(),
    timestamp: new Date().toISOString(),
  });
});

// GET /api/portfolio — Fetches site_settings/general and ordered published projects
router.get('/portfolio', async (_req: Request, res: Response) => {
  if (!isFirebaseAdminReady()) {
    res.status(503).json({
      error: 'Database service unavailable. Configure Firebase Admin credentials in backend/.env.',
    });
    return;
  }

  try {
    const db = requireFirestore();
    const [settingsSnap, projectsSnap] = await Promise.all([
      db.collection('site_settings').doc('general').get(),
      db.collection('projects').orderBy('displayOrder', 'asc').get(),
    ]);

    const settingsData = settingsSnap.exists ? settingsSnap.data() : null;
    const projects = projectsSnap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: serializeTimestamp(data.createdAt),
          updatedAt: serializeTimestamp(data.updatedAt),
        };
      })
      .filter((project) => (project as { isPublished?: boolean }).isPublished !== false);

    res.json({
      settings: settingsData
        ? {
            ...settingsData,
            updatedAt: serializeTimestamp(settingsData.updatedAt),
          }
        : null,
      projects,
    });
  } catch (error) {
    console.error('[GET /api/portfolio] Failed:', error);
    res.status(500).json({ error: 'Failed to load portfolio data.' });
  }
});

// POST /api/resume/track-download — Atomically increments resumeDownloadsCount and returns active URL
router.post('/resume/track-download', async (_req: Request, res: Response) => {
  if (!isFirebaseAdminReady()) {
    res.status(503).json({ error: 'Database service unavailable.' });
    return;
  }

  try {
    const db = requireFirestore();
    const settingsRef = db.collection('site_settings').doc('general');
    const currentSnap = await settingsRef.get();

    if (!currentSnap.exists) {
      res.status(404).json({ error: 'Site settings not initialized yet.' });
      return;
    }

    await settingsRef.update({
      resumeDownloadsCount: FieldValue.increment(1),
    });

    const updatedSnap = await settingsRef.get();
    const data = updatedSnap.data() ?? {};

    res.json({
      resumeDownloadUrl: data.resumeDownloadUrl ?? '',
      resumePreviewUrl: data.resumePreviewUrl ?? '',
      resumeVersion: data.resumeVersion ?? 'v1.0',
      resumeDownloadsCount: Number(data.resumeDownloadsCount ?? 0),
    });
  } catch (error) {
    console.error('[POST /api/resume/track-download] Failed:', error);
    res.status(500).json({ error: 'Failed to track resume download.' });
  }
});

// POST /api/contact — Validates and saves recruiter/client inquiries into Firestore contact_messages
router.post('/contact', async (req: Request, res: Response) => {
  if (!isFirebaseAdminReady()) {
    res.status(503).json({ error: 'Database service unavailable.' });
    return;
  }

  const body = req.body ?? {};
  const senderName = typeof body.senderName === 'string' ? body.senderName.trim() : '';
  const senderEmail = typeof body.senderEmail === 'string' ? body.senderEmail.trim().toLowerCase() : '';
  const inquiryType = typeof body.inquiryType === 'string' ? body.inquiryType.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (senderName.length < 2 || senderName.length > 100) {
    res.status(400).json({ error: 'Please provide your name (2–100 characters).' });
    return;
  }

  if (senderEmail.length < 5 || senderEmail.length > 160 || !EMAIL_PATTERN.test(senderEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  if (!ALLOWED_INQUIRY_TYPES.has(inquiryType)) {
    res.status(400).json({ error: 'Please select a valid inquiry type.' });
    return;
  }

  if (message.length < 10 || message.length > 2000) {
    res.status(400).json({ error: 'Message must be between 10 and 2000 characters.' });
    return;
  }

  try {
    const db = requireFirestore();
    const docRef = await db.collection('contact_messages').add({
      senderName,
      senderEmail,
      inquiryType,
      message,
      status: 'New',
      createdAt: FieldValue.serverTimestamp(),
    });

    res.status(201).json({
      id: docRef.id,
      status: 'New',
      message: 'Inquiry received successfully.',
    });
  } catch (error) {
    console.error('[POST /api/contact] Failed:', error);
    res.status(500).json({ error: 'Failed to submit inquiry. Please try again.' });
  }
});

export default router;
