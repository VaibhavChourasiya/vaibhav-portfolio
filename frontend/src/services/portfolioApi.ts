import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  FALLBACK_INQUIRIES,
  FALLBACK_PROJECTS,
  FALLBACK_SITE_SETTINGS,
} from '../data/fallbackData';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ContactMessage,
  InquiryStatus,
  InquiryType,
  PortfolioPayload,
  ProjectItem,
  SiteSettings,
} from '../types/portfolio';
import { parseGoogleDriveUrl } from '../utils/driveParser';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function serializeTs(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function normalizeSettings(raw: Record<string, unknown> | null | undefined): SiteSettings {
  return {
    availabilityStatus:
      typeof raw?.availabilityStatus === 'string'
        ? raw.availabilityStatus
        : FALLBACK_SITE_SETTINGS.availabilityStatus,
    availabilityState:
      raw?.availabilityState === 'available' ||
      raw?.availabilityState === 'selective' ||
      raw?.availabilityState === 'unavailable'
        ? raw.availabilityState
        : FALLBACK_SITE_SETTINGS.availabilityState,
    resumeDriveUrl:
      typeof raw?.resumeDriveUrl === 'string' ? raw.resumeDriveUrl : '',
    resumeFileId:
      typeof raw?.resumeFileId === 'string' ? raw.resumeFileId : '',
    resumeDownloadUrl:
      typeof raw?.resumeDownloadUrl === 'string' ? raw.resumeDownloadUrl : '',
    resumePreviewUrl:
      typeof raw?.resumePreviewUrl === 'string' ? raw.resumePreviewUrl : '',
    resumeVersion:
      typeof raw?.resumeVersion === 'string'
        ? raw.resumeVersion
        : FALLBACK_SITE_SETTINGS.resumeVersion,
    resumeDownloadsCount:
      typeof raw?.resumeDownloadsCount === 'number' && isFinite(raw.resumeDownloadsCount)
        ? raw.resumeDownloadsCount
        : FALLBACK_SITE_SETTINGS.resumeDownloadsCount,
    updatedAt:
      raw?.updatedAt != null ? serializeTs(raw.updatedAt) : FALLBACK_SITE_SETTINGS.updatedAt,
  };
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('Authentication required. Please sign in as admin.');
  }
  const idToken = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

async function fetchJsonWithTimeout<T>(url: string, init?: RequestInit, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
    }
    return data as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export function isBackendApiConfigured(): boolean {
  return Boolean(API_BASE_URL);
}

/**
 * Loads portfolio settings + published projects.
 * Priority:
 *  1. Express backend (`GET /api/portfolio`) when `VITE_API_BASE_URL` is configured & reachable.
 *  2. Provisioned Firestore Client SDK (`site_settings/general` + published `projects`).
 *  3. Graceful Fallback Mode (`fallbackData.ts`) when offline or collections are not yet seeded.
 */
export async function fetchPortfolioData(): Promise<PortfolioPayload> {
  // Helper: try reading settings from Firestore Client SDK
  async function fetchFirestoreSettings(): Promise<SiteSettings | null> {
    if (!db) return null;
    try {
      const snap = await getDoc(doc(db, 'site_settings', 'general'));
      if (!snap.exists()) return null;
      return normalizeSettings(snap.data() as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  if (API_BASE_URL) {
    try {
      const data = await fetchJsonWithTimeout<{
        settings: Record<string, unknown> | null;
        projects: ProjectItem[];
      }>(`${API_BASE_URL}/api/portfolio`);
      const backendSettings = normalizeSettings(data.settings ?? null);
      // If backend returned empty resumeDriveUrl, prefer Firestore Client SDK value
      let finalSettings = backendSettings;
      if (!backendSettings.resumeDriveUrl) {
        const fsSettings = await fetchFirestoreSettings();
        if (fsSettings?.resumeDriveUrl) {
          finalSettings = fsSettings;
        }
      }
      return {
        settings: finalSettings,
        projects: data.projects?.length ? data.projects : FALLBACK_PROJECTS,
        source: 'backend',
      };
    } catch {
      // Backend unavailable; gracefully fall through to Firestore / fallback data
    }
  }

  if (db) {
    try {
      const [settingsSnap, projectsSnap] = await Promise.all([
        getDoc(doc(db, 'site_settings', 'general')),
        getDocs(query(collection(db, 'projects'), where('isPublished', '==', true))),
      ]);

      const settings: SiteSettings = normalizeSettings(
        settingsSnap.exists() ? (settingsSnap.data() as Record<string, unknown>) : null
      );

      const firestoreProjects: ProjectItem[] = projectsSnap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title ?? ''),
            slug: String(d.slug ?? docSnap.id),
            category: String(d.category ?? 'Full-Stack'),
            tagline: String(d.tagline ?? ''),
            summary: String(d.summary ?? ''),
            role: String(d.role ?? ''),
            timeline: String(d.timeline ?? ''),
            techStack: Array.isArray(d.techStack) ? d.techStack : [],
            highlights: Array.isArray(d.highlights) ? d.highlights : [],
            architectureNotes: String(d.architectureNotes ?? ''),
            impactMetrics: Array.isArray(d.impactMetrics) ? d.impactMetrics : [],
            imageUrl: String(d.imageUrl ?? ''),
            liveUrl: typeof d.liveUrl === 'string' ? d.liveUrl : '',
            repoUrl: typeof d.repoUrl === 'string' ? d.repoUrl : '',
            displayOrder: Number(d.displayOrder ?? 1),
            featured: Boolean(d.featured),
            isPublished: d.isPublished !== false,
            createdAt: serializeTs(d.createdAt),
            updatedAt: serializeTs(d.updatedAt),
          };
        })
        .sort((a, b) => a.displayOrder - b.displayOrder);

      return {
        settings,
        projects: firestoreProjects.length > 0 ? firestoreProjects : FALLBACK_PROJECTS,
        source: settingsSnap.exists() || firestoreProjects.length > 0 ? 'firestore' : 'fallback',
      };
    } catch (error) {
      console.warn('[portfolioApi] Firestore read fell back to local data:', error);
    }
  }

  return {
    settings: FALLBACK_SITE_SETTINGS,
    projects: FALLBACK_PROJECTS,
    source: 'fallback',
  };
}

/**
 * Atomically increments resumeDownloadsCount and returns the active resumeDownloadUrl.
 */
export async function trackResumeDownload(
  currentSettings: SiteSettings
): Promise<{ resumeDownloadUrl: string; resumeDownloadsCount: number }> {
  if (API_BASE_URL) {
    try {
      const res = await fetchJsonWithTimeout<{
        resumeDownloadUrl: string;
        resumeDownloadsCount: number;
      }>(`${API_BASE_URL}/api/resume/track-download`, {
        method: 'POST',
      });
      return {
        resumeDownloadUrl: res.resumeDownloadUrl || currentSettings.resumeDownloadUrl || '',
        resumeDownloadsCount: typeof res.resumeDownloadsCount === 'number' ? res.resumeDownloadsCount : (currentSettings.resumeDownloadsCount ?? 0) + 1,
      };
    } catch {
      // Fall through to Firestore / local fallback
    }
  }

  if (db) {
    try {
      const settingsRef = doc(db, 'site_settings', 'general');
      const snap = await getDoc(settingsRef);
      if (snap.exists()) {
        await updateDoc(settingsRef, {
          resumeDownloadsCount: increment(1),
        });
        const nextCount = Number(snap.data().resumeDownloadsCount ?? 0) + 1;
        return {
          resumeDownloadUrl: String(
            snap.data().resumeDownloadUrl ?? currentSettings.resumeDownloadUrl ?? ''
          ),
          resumeDownloadsCount: nextCount,
        };
      }
    } catch (error) {
      console.warn('[trackResumeDownload] Firestore increment skipped:', error);
    }
  }

  return {
    resumeDownloadUrl: currentSettings.resumeDownloadUrl || '',
    resumeDownloadsCount: (currentSettings.resumeDownloadsCount ?? 0) + 1,
  };
}

/**
 * Submits a recruiter/client inquiry via POST /api/contact or direct Firestore create.
 */
export async function submitContactInquiry(payload: {
  senderName: string;
  senderEmail: string;
  inquiryType: InquiryType;
  message: string;
}): Promise<{ id: string; mode: 'backend' | 'firestore' | 'fallback' }> {
  const cleanPayload = {
    senderName: payload.senderName.trim().slice(0, 100),
    senderEmail: payload.senderEmail.trim().toLowerCase().slice(0, 160),
    inquiryType: payload.inquiryType,
    message: payload.message.trim().slice(0, 2000),
  };

  if (API_BASE_URL) {
    try {
      const data = await fetchJsonWithTimeout<{ id: string }>(`${API_BASE_URL}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanPayload),
      });
      return { id: data.id, mode: 'backend' };
    } catch {
      // Fall through to Firestore
    }
  }

  if (db) {
    try {
      const docRef = await addDoc(collection(db, 'contact_messages'), {
        ...cleanPayload,
        status: 'New',
        createdAt: serverTimestamp(),
      });
      return { id: docRef.id, mode: 'firestore' };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'contact_messages');
    }
  }

  return {
    id: `local-${Date.now()}`,
    mode: 'fallback',
  };
}

// ============================================================
// Admin Operations (Bearer Token Backend -> Live Firestore)
// ============================================================

export async function adminSaveSettings(input: {
  availabilityStatus: string;
  availabilityState: SiteSettings['availabilityState'];
  resumeDriveUrl: string;
  resumeVersion: string;
  currentDownloadsCount: number;
}): Promise<SiteSettings> {
  let parsed = {
    fileId: '',
    originalUrl: '',
    downloadUrl: '',
    previewUrl: '',
  };

  if ((input.resumeDriveUrl ?? '').trim()) {
    parsed = parseGoogleDriveUrl(input.resumeDriveUrl);
  }

  if (API_BASE_URL) {
    try {
      const headers = await getBearerHeaders();
      const raw = await fetchJsonWithTimeout<Record<string, unknown>>(`${API_BASE_URL}/api/admin/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          availabilityStatus: (input.availabilityStatus ?? '').trim(),
          availabilityState: input.availabilityState,
          resumeDriveUrl: (input.resumeDriveUrl ?? '').trim(),
          resumeFileId: parsed.fileId,
          resumeDownloadUrl: parsed.downloadUrl,
          resumePreviewUrl: parsed.previewUrl,
          resumeVersion: (input.resumeVersion ?? '').trim(),
        }),
      });
      // Merge locally-parsed Drive fields so a partial backend response never wipes them
      const normalized = normalizeSettings(raw);
      const result: SiteSettings = {
        ...normalized,
        resumeDriveUrl: normalized.resumeDriveUrl || parsed.originalUrl,
        resumeFileId: normalized.resumeFileId || parsed.fileId,
        resumeDownloadUrl: normalized.resumeDownloadUrl || parsed.downloadUrl,
        resumePreviewUrl: normalized.resumePreviewUrl || parsed.previewUrl,
      };
      // Always mirror to client Firestore so incognito/public reads stay in sync
      if (db) {
        try {
          await setDoc(doc(db, 'site_settings', 'general'), {
            availabilityStatus: result.availabilityStatus,
            availabilityState: result.availabilityState,
            resumeDriveUrl: result.resumeDriveUrl,
            resumeFileId: result.resumeFileId,
            resumeDownloadUrl: result.resumeDownloadUrl,
            resumePreviewUrl: result.resumePreviewUrl,
            resumeVersion: result.resumeVersion,
            resumeDownloadsCount: result.resumeDownloadsCount,
            updatedAt: serverTimestamp(),
          }, { merge: true });
        } catch {
          // Mirror failure is non-fatal; backend already saved
        }
      }
      return result;
    } catch {
      // Fall through to Firestore if backend isn't reachable
    }
  }

  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const nextSettings: SiteSettings = normalizeSettings({
    availabilityStatus: (input.availabilityStatus ?? '').trim().slice(0, 120),
    availabilityState: input.availabilityState,
    resumeDriveUrl: parsed.originalUrl,
    resumeFileId: parsed.fileId,
    resumeDownloadUrl: parsed.downloadUrl,
    resumePreviewUrl: parsed.previewUrl,
    resumeVersion: (input.resumeVersion ?? '').trim().slice(0, 40),
    resumeDownloadsCount: Math.max(0, Math.floor(Number(input.currentDownloadsCount ?? 0))),
    updatedAt: new Date().toISOString(),
  });

  try {
    const ref = doc(db, 'site_settings', 'general');
    await setDoc(ref, {
      availabilityStatus: nextSettings.availabilityStatus,
      availabilityState: nextSettings.availabilityState,
      resumeDriveUrl: nextSettings.resumeDriveUrl,
      resumeFileId: nextSettings.resumeFileId,
      resumeDownloadUrl: nextSettings.resumeDownloadUrl,
      resumePreviewUrl: nextSettings.resumePreviewUrl,
      resumeVersion: nextSettings.resumeVersion,
      resumeDownloadsCount: nextSettings.resumeDownloadsCount,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return nextSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/general');
  }
}

export async function adminFetchAllProjects(): Promise<ProjectItem[]> {
  if (API_BASE_URL) {
    try {
      const headers = await getBearerHeaders();
      const data = await fetchJsonWithTimeout<{ projects: ProjectItem[] }>(
        `${API_BASE_URL}/api/admin/projects`,
        { headers }
      );
      return Array.isArray(data.projects) ? data.projects : [];
    } catch {
      // Fall through
    }
  }

  if (!db) return FALLBACK_PROJECTS;

  try {
    const snap = await getDocs(query(collection(db, 'projects'), orderBy('displayOrder', 'asc')));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title ?? ''),
        slug: String(d.slug ?? docSnap.id),
        category: String(d.category ?? 'Full-Stack'),
        tagline: String(d.tagline ?? ''),
        summary: String(d.summary ?? ''),
        role: String(d.role ?? ''),
        timeline: String(d.timeline ?? ''),
        techStack: Array.isArray(d.techStack) ? d.techStack : [],
        highlights: Array.isArray(d.highlights) ? d.highlights : [],
        architectureNotes: String(d.architectureNotes ?? ''),
        impactMetrics: Array.isArray(d.impactMetrics) ? d.impactMetrics : [],
        imageUrl: String(d.imageUrl ?? ''),
        liveUrl: typeof d.liveUrl === 'string' ? d.liveUrl : '',
        repoUrl: typeof d.repoUrl === 'string' ? d.repoUrl : '',
        displayOrder: Number(d.displayOrder ?? 1),
        featured: Boolean(d.featured),
        isPublished: d.isPublished !== false,
        createdAt: serializeTs(d.createdAt),
        updatedAt: serializeTs(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
  return [];
}

export async function adminUpsertProject(
  project: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<ProjectItem> {
  const cleanSlug = ((project.slug || project.title) ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

  const sanitized = {
    title: (project.title ?? '').trim().slice(0, 120),
    slug: cleanSlug || `project-${Date.now()}`,
    category: (project.category ?? '').trim().slice(0, 60),
    tagline: (project.tagline ?? '').trim().slice(0, 240),
    summary: (project.summary ?? '').trim().slice(0, 1200),
    role: (project.role ?? '').trim().slice(0, 100),
    timeline: (project.timeline ?? '').trim().slice(0, 60),
    techStack: (Array.isArray(project.techStack) ? project.techStack : []).map((t) => (t ?? '').trim()).filter(Boolean).slice(0, 20),
    highlights: (Array.isArray(project.highlights) ? project.highlights : []).map((h) => (h ?? '').trim()).filter(Boolean).slice(0, 15),
    architectureNotes: (project.architectureNotes ?? '').trim().slice(0, 2000),
    impactMetrics: (Array.isArray(project.impactMetrics) ? project.impactMetrics : []).map((m) => (m ?? '').trim()).filter(Boolean).slice(0, 8),
    imageUrl: (project.imageUrl ?? '').trim().slice(0, 500),
    liveUrl: (project.liveUrl ?? '').trim().slice(0, 500),
    repoUrl: (project.repoUrl ?? '').trim().slice(0, 500),
    displayOrder: Math.max(0, Math.min(1000, Math.floor(Number(project.displayOrder) || 1))),
    featured: Boolean(project.featured),
    isPublished: Boolean(project.isPublished),
  };

  if (API_BASE_URL) {
    try {
      const headers = await getBearerHeaders();
      const url = existingId
        ? `${API_BASE_URL}/api/admin/projects/${encodeURIComponent(existingId)}`
        : `${API_BASE_URL}/api/admin/projects`;
      return await fetchJsonWithTimeout<ProjectItem>(url, {
        method: existingId ? 'PUT' : 'POST',
        headers,
        body: JSON.stringify(sanitized),
      });
    } catch {
      // Fall through
    }
  }

  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const docId = existingId || sanitized.slug;
  const docRef = doc(db, 'projects', docId);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: docId,
      ...sanitized,
      createdAt: existingSnap.exists()
        ? serializeTs(existingSnap.data().createdAt)
        : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `projects/${docId}`
    );
  }
}

export async function adminDeleteProject(projectId: string): Promise<void> {
  if (API_BASE_URL) {
    try {
      const headers = await getBearerHeaders();
      await fetchJsonWithTimeout(`${API_BASE_URL}/api/admin/projects/${encodeURIComponent(projectId)}`, {
        method: 'DELETE',
        headers,
      });
      return;
    } catch {
      // Fall through
    }
  }

  if (!db) throw new Error('Firestore is not initialized.');

  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${projectId}`);
  }
}

export async function adminFetchMessages(): Promise<ContactMessage[]> {
  if (API_BASE_URL) {
    try {
      const headers = await getBearerHeaders();
      const data = await fetchJsonWithTimeout<{ messages: ContactMessage[] }>(
        `${API_BASE_URL}/api/admin/messages`,
        { headers }
      );
      return Array.isArray(data.messages) ? data.messages : [];
    } catch {
      // Fall through
    }
  }

  if (!db) return FALLBACK_INQUIRIES;

  try {
    const snap = await getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc')));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        senderName: String(d.senderName ?? ''),
        senderEmail: String(d.senderEmail ?? ''),
        inquiryType: (d.inquiryType as InquiryType) || 'General Inquiry',
        message: String(d.message ?? ''),
        status: (d.status as InquiryStatus) || 'New',
        createdAt: serializeTs(d.createdAt),
        updatedAt: d.updatedAt ? serializeTs(d.updatedAt) : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_messages');
  }
  return [];
}

export async function adminUpdateMessageStatus(
  messageId: string,
  status: InquiryStatus
): Promise<void> {
  if (API_BASE_URL) {
    try {
      const headers = await getBearerHeaders();
      await fetchJsonWithTimeout(`${API_BASE_URL}/api/admin/messages/${encodeURIComponent(messageId)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      });
      return;
    } catch {
      // Fall through
    }
  }

  if (!db) throw new Error('Firestore is not initialized.');

  try {
    await updateDoc(doc(db, 'contact_messages', messageId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${messageId}`);
  }
}

export async function adminSeedInitialPortfolio(): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized.');
  await adminSaveSettings({
    availabilityStatus: FALLBACK_SITE_SETTINGS.availabilityStatus,
    availabilityState: FALLBACK_SITE_SETTINGS.availabilityState,
    resumeDriveUrl: FALLBACK_SITE_SETTINGS.resumeDriveUrl,
    resumeVersion: FALLBACK_SITE_SETTINGS.resumeVersion,
    currentDownloadsCount: FALLBACK_SITE_SETTINGS.resumeDownloadsCount,
  });
  for (const project of FALLBACK_PROJECTS) {
    await adminUpsertProject(project, project.id);
  }
}
