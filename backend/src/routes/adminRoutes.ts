import { Router, type Response } from 'express';
import { FieldValue, requireFirestore } from '../config/firebaseAdmin.js';
import { verifyAdminToken, type AuthenticatedAdminRequest } from '../middleware/authMiddleware.js';
import { parseGoogleDriveLink, sanitizeExternalUrl } from '../utils/driveParser.js';

const router = Router();

// Protect every route in /api/admin/* with Firebase ID token + ADMIN_EMAIL verification
router.use(verifyAdminToken);

const DOC_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;
const ALLOWED_AVAILABILITY_STATES = new Set(['available', 'selective', 'unavailable']);
const ALLOWED_MESSAGE_STATUSES = new Set(['New', 'Contacted', 'Closed']);

function serializeTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return null;
}

function normalizeStringArray(input: unknown, maxItems: number, maxLen = 240): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

// PUT /api/admin/settings — Parse Drive link and update site_settings/general
router.put('/settings', async (req: AuthenticatedAdminRequest, res: Response) => {
  const body = req.body ?? {};
  const resumeDriveUrl = typeof body.resumeDriveUrl === 'string' ? body.resumeDriveUrl.trim() : '';
  const resumeVersion = typeof body.resumeVersion === 'string' ? body.resumeVersion.trim() : '';
  const availabilityStatus =
    typeof body.availabilityStatus === 'string' ? body.availabilityStatus.trim() : '';
  const availabilityState =
    typeof body.availabilityState === 'string' ? body.availabilityState.trim() : 'available';

  if (availabilityStatus.length < 1 || availabilityStatus.length > 120) {
    res.status(400).json({ error: 'availabilityStatus must be 1–120 characters.' });
    return;
  }

  if (!ALLOWED_AVAILABILITY_STATES.has(availabilityState)) {
    res.status(400).json({ error: 'availabilityState must be available, selective, or unavailable.' });
    return;
  }

  if (resumeVersion.length < 1 || resumeVersion.length > 40) {
    res.status(400).json({ error: 'resumeVersion must be 1–40 characters.' });
    return;
  }

  let parsedDrive = {
    fileId: '',
    originalUrl: '',
    downloadUrl: '',
    previewUrl: '',
  };

  if (resumeDriveUrl) {
    try {
      parsedDrive = parseGoogleDriveLink(resumeDriveUrl);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid Google Drive URL.',
      });
      return;
    }
  }

  try {
    const db = requireFirestore();
    const settingsRef = db.collection('site_settings').doc('general');
    const existingSnap = await settingsRef.get();
    const existingCount = existingSnap.exists
      ? Number(existingSnap.data()?.resumeDownloadsCount ?? 0)
      : 0;

    const payload = {
      availabilityStatus,
      availabilityState,
      resumeDriveUrl: parsedDrive.originalUrl,
      resumeFileId: parsedDrive.fileId,
      resumeDownloadUrl: parsedDrive.downloadUrl,
      resumePreviewUrl: parsedDrive.previewUrl,
      resumeVersion,
      resumeDownloadsCount: existingCount,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await settingsRef.set(payload, { merge: true });

    res.json({
      ...payload,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[PUT /api/admin/settings] Failed:', error);
    res.status(500).json({ error: 'Failed to update site settings.' });
  }
});

// GET /api/admin/projects — Fetches all projects including drafts for CMS management
router.get('/projects', async (_req: AuthenticatedAdminRequest, res: Response) => {
  try {
    const db = requireFirestore();
    const snapshot = await db.collection('projects').orderBy('displayOrder', 'asc').get();
    const projects = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: serializeTimestamp(data.createdAt),
        updatedAt: serializeTimestamp(data.updatedAt),
      };
    });
    res.json({ projects });
  } catch (error) {
    console.error('[GET /api/admin/projects] Failed:', error);
    res.status(500).json({ error: 'Failed to load projects.' });
  }
});

function validateProjectPayload(body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const rawSlug = typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : slugify(title);
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const tagline = typeof body.tagline === 'string' ? body.tagline.trim() : '';
  const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim() : '';
  const timeline = typeof body.timeline === 'string' ? body.timeline.trim() : '';
  const architectureNotes =
    typeof body.architectureNotes === 'string' ? body.architectureNotes.trim().slice(0, 2000) : '';

  if (title.length < 1 || title.length > 120) throw new Error('Title must be 1–120 characters.');
  if (!SLUG_PATTERN.test(rawSlug)) throw new Error('Slug must use lowercase letters, numbers, and hyphens.');
  if (category.length < 1 || category.length > 60) throw new Error('Category must be 1–60 characters.');
  if (tagline.length < 1 || tagline.length > 240) throw new Error('Tagline must be 1–240 characters.');
  if (summary.length < 1 || summary.length > 1200) throw new Error('Summary must be 1–1200 characters.');
  if (role.length < 1 || role.length > 100) throw new Error('Role must be 1–100 characters.');
  if (timeline.length < 1 || timeline.length > 60) throw new Error('Timeline must be 1–60 characters.');

  const displayOrderNum = Number(body.displayOrder ?? 1);
  if (!Number.isInteger(displayOrderNum) || displayOrderNum < 0 || displayOrderNum > 1000) {
    throw new Error('displayOrder must be an integer between 0 and 1000.');
  }

  return {
    title,
    slug: rawSlug,
    category,
    tagline,
    summary,
    role,
    timeline,
    techStack: normalizeStringArray(body.techStack, 20, 60),
    highlights: normalizeStringArray(body.highlights, 15, 240),
    architectureNotes,
    impactMetrics: normalizeStringArray(body.impactMetrics, 8, 120),
    imageUrl: sanitizeExternalUrl(body.imageUrl),
    liveUrl: sanitizeExternalUrl(body.liveUrl),
    repoUrl: sanitizeExternalUrl(body.repoUrl),
    displayOrder: displayOrderNum,
    featured: Boolean(body.featured),
    isPublished: body.isPublished !== false,
  };
}

// POST /api/admin/projects — Create new project
router.post('/projects', async (req: AuthenticatedAdminRequest, res: Response) => {
  try {
    const validated = validateProjectPayload((req.body ?? {}) as Record<string, unknown>);
    const db = requireFirestore();
    const docRef = db.collection('projects').doc(validated.slug);
    const existing = await docRef.get();
    const targetRef = existing.exists ? db.collection('projects').doc() : docRef;

    await targetRef.set({
      ...validated,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    res.status(201).json({
      id: targetRef.id,
      ...validated,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create project.';
    res.status(400).json({ error: message });
  }
});

// PUT /api/admin/projects/:id — Update existing project
router.put('/projects/:id', async (req: AuthenticatedAdminRequest, res: Response) => {
  const id = req.params.id?.trim() ?? '';
  if (!DOC_ID_PATTERN.test(id)) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }

  try {
    const validated = validateProjectPayload((req.body ?? {}) as Record<string, unknown>);
    const db = requireFirestore();
    const docRef = db.collection('projects').doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    await docRef.update({
      ...validated,
      updatedAt: FieldValue.serverTimestamp(),
    });

    res.json({
      id,
      ...validated,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update project.';
    res.status(400).json({ error: message });
  }
});

// DELETE /api/admin/projects/:id — Delete project
router.delete('/projects/:id', async (req: AuthenticatedAdminRequest, res: Response) => {
  const id = req.params.id?.trim() ?? '';
  if (!DOC_ID_PATTERN.test(id)) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }

  try {
    const db = requireFirestore();
    const docRef = db.collection('projects').doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    await docRef.delete();
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('[DELETE /api/admin/projects/:id] Failed:', error);
    res.status(500).json({ error: 'Failed to delete project.' });
  }
});

// GET /api/admin/messages — Fetch recruiter/client inquiries
router.get('/messages', async (req: AuthenticatedAdminRequest, res: Response) => {
  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  try {
    const db = requireFirestore();
    const snapshot = await db.collection('contact_messages').orderBy('createdAt', 'desc').get();
    let messages = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: serializeTimestamp(data.createdAt),
        updatedAt: serializeTimestamp(data.updatedAt),
      };
    });

    if (statusFilter && ALLOWED_MESSAGE_STATUSES.has(statusFilter)) {
      messages = messages.filter((msg) => (msg as { status?: string }).status === statusFilter);
    }

    res.json({ messages });
  } catch (error) {
    console.error('[GET /api/admin/messages] Failed:', error);
    res.status(500).json({ error: 'Failed to fetch contact messages.' });
  }
});

// PATCH /api/admin/messages/:id — Update inquiry status (New | Contacted | Closed)
router.patch('/messages/:id', async (req: AuthenticatedAdminRequest, res: Response) => {
  const id = req.params.id?.trim() ?? '';
  if (!DOC_ID_PATTERN.test(id)) {
    res.status(400).json({ error: 'Invalid message ID.' });
    return;
  }

  const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  if (!ALLOWED_MESSAGE_STATUSES.has(nextStatus)) {
    res.status(400).json({ error: 'Status must be one of: New, Contacted, Closed.' });
    return;
  }

  try {
    const db = requireFirestore();
    const docRef = db.collection('contact_messages').doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }

    await docRef.update({
      status: nextStatus,
      updatedAt: FieldValue.serverTimestamp(),
    });

    res.json({
      id,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[PATCH /api/admin/messages/:id] Failed:', error);
    res.status(500).json({ error: 'Failed to update message status.' });
  }
});

export default router;
