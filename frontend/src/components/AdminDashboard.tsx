import {
  ArrowLeft,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Inbox,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { FALLBACK_INQUIRIES } from '../data/fallbackData';
import { ADMIN_EMAIL, auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  adminDeleteProject,
  adminFetchAllProjects,
  adminFetchMessages,
  adminSaveSettings,
  adminSeedInitialPortfolio,
  adminUpdateMessageStatus,
  adminUpsertProject,
  isBackendApiConfigured,
} from '../services/portfolioApi';
import type {
  AvailabilityState,
  ContactMessage,
  DataSourceMode,
  InquiryStatus,
  ProjectItem,
  SiteSettings,
} from '../types/portfolio';
import { isSafeHttpUrl, parseGoogleDriveUrl } from '../utils/driveParser';

interface AdminDashboardProps {
  settings: SiteSettings;
  projects: ProjectItem[];
  localInquiries: ContactMessage[];
  dataSource: DataSourceMode;
  onExitAdmin: () => void;
  onSettingsUpdated: (next: SiteSettings) => void;
  onProjectsUpdated: (next: ProjectItem[]) => void;
  onPreviewResume: () => void;
  onRefreshPublic: () => Promise<void>;
}

type AdminTab = 'config' | 'projects' | 'inbox';

interface ProjectFormState {
  id?: string;
  title: string;
  slug: string;
  category: string;
  role: string;
  timeline: string;
  displayOrder: number;
  tagline: string;
  summary: string;
  techStackText: string;
  highlightsText: string;
  impactMetricsText: string;
  architectureNotes: string;
  imageUrl: string;
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  isPublished: boolean;
}

const EMPTY_PROJECT_FORM: ProjectFormState = {
  title: '',
  slug: '',
  category: 'Enterprise ERP',
  role: 'Lead Full-Stack Engineer',
  timeline: '2026',
  displayOrder: 3,
  tagline: '',
  summary: '',
  techStackText: 'React, TypeScript, Node.js, PostgreSQL',
  highlightsText: '',
  impactMetricsText: '',
  architectureNotes: '',
  imageUrl: '',
  liveUrl: '',
  repoUrl: '',
  featured: true,
  isPublished: true,
};

function projectToForm(project: ProjectItem): ProjectFormState {
  return {
    id: project.id,
    title: project.title ?? '',
    slug: project.slug ?? '',
    category: project.category ?? '',
    role: project.role ?? '',
    timeline: project.timeline ?? '',
    displayOrder: project.displayOrder ?? 1,
    tagline: project.tagline ?? '',
    summary: project.summary ?? '',
    techStackText: (Array.isArray(project.techStack) ? project.techStack : []).join(', '),
    highlightsText: (Array.isArray(project.highlights) ? project.highlights : []).join('\n'),
    impactMetricsText: (Array.isArray(project.impactMetrics) ? project.impactMetrics : []).join('\n'),
    architectureNotes: project.architectureNotes ?? '',
    imageUrl: project.imageUrl ?? '',
    liveUrl: project.liveUrl ?? '',
    repoUrl: project.repoUrl ?? '',
    featured: project.featured ?? false,
    isPublished: project.isPublished ?? true,
  };
}

export function AdminDashboard({
  settings,
  projects,
  localInquiries,
  dataSource,
  onExitAdmin,
  onSettingsUpdated,
  onProjectsUpdated,
  onPreviewResume,
  onRefreshPublic,
}: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(auth?.currentUser ?? null);
  const [authReady, setAuthReady] = useState(!auth);
  const [previewMode, setPreviewMode] = useState(false);

  // Auth form state
  const [emailInput, setEmailInput] = useState(ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Active tab & feedback
  const [activeTab, setActiveTab] = useState<AdminTab>('config');
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Tab 1: Resume & Site Config state
  const [driveUrlInput, setDriveUrlInput] = useState(settings?.resumeDriveUrl ?? '');
  const [resumeVersionInput, setResumeVersionInput] = useState(settings?.resumeVersion ?? '');
  const [availabilityStatusInput, setAvailabilityStatusInput] = useState(
    settings?.availabilityStatus ?? ''
  );
  const [availabilityStateInput, setAvailabilityStateInput] = useState<AvailabilityState>(
    settings?.availabilityState ?? 'available'
  );
  const [savingConfig, setSavingConfig] = useState(false);

  // Tab 2: Projects Manager state
  const [adminProjects, setAdminProjects] = useState<ProjectItem[]>(projects);
  const [editorOpen, setEditorOpen] = useState(false);
  const [projectForm, setProjectForm] = useState<ProjectFormState>(EMPTY_PROJECT_FORM);
  const [savingProject, setSavingProject] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Tab 3: Inquiries Inbox state
  const safeLocalInquiries = Array.isArray(localInquiries) ? localInquiries : [];
  const [messages, setMessages] = useState<ContactMessage[]>(
    safeLocalInquiries.length > 0 ? safeLocalInquiries : FALLBACK_INQUIRIES
  );
  const [inboxFilter, setInboxFilter] = useState<'All' | InquiryStatus>('All');
  const [updatingMsgId, setUpdatingMsgId] = useState<string | null>(null);

  useEffect(() => {
    setDriveUrlInput(settings?.resumeDriveUrl ?? '');
    setResumeVersionInput(settings?.resumeVersion ?? '');
    setAvailabilityStatusInput(settings?.availabilityStatus ?? '');
    setAvailabilityStateInput(settings?.availabilityState ?? 'available');
  }, [settings]);

  useEffect(() => {
    setAdminProjects(projects);
  }, [projects]);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isAuthorizedAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.trim().toLowerCase() === ADMIN_EMAIL
  );

  const canAccessConsole = isAuthorizedAdmin || previewMode;

  useEffect(() => {
    if (!isAuthorizedAdmin || previewMode) return;
    void loadLiveAdminData();
  }, [isAuthorizedAdmin, previewMode]);

  async function loadLiveAdminData() {
    setLoadingAdminData(true);
    setBannerMessage(null);
    try {
      const [fetchedProjects, fetchedMessages] = await Promise.all([
        adminFetchAllProjects(),
        adminFetchMessages(),
      ]);
      const safeProjects = Array.isArray(fetchedProjects) ? fetchedProjects : [];
      const safeMessages = Array.isArray(fetchedMessages) ? fetchedMessages : [];
      if (safeProjects.length > 0) {
        setAdminProjects(safeProjects);
      }
      setMessages(safeMessages);
    } catch (error) {
      setBannerMessage({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Could not load live admin records from Firestore.',
      });
    } finally {
      setLoadingAdminData(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!auth) {
      setAuthError('Firebase Auth is not configured. Use Preview Mode to inspect the dashboard.');
      return;
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedInEmail = cred.user.email?.trim().toLowerCase();
      if (signedInEmail !== ADMIN_EMAIL) {
        setAuthError(
          `Signed in as ${cred.user.email}, which does not match authorized admin ${ADMIN_EMAIL}.`
        );
      }
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google Sign-In popup. Click the popup-blocked icon in your browser address bar to allow popups for this site, or open the app in a full browser tab and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('The Google Sign-In popup was closed before sign-in finished. Please try again.');
      } else if (code === 'auth/cancelled-popup-request') {
        setAuthError('A previous sign-in popup was still pending. Please click Sign in with Google again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not authorized for Firebase Auth yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Google Sign-In failed. Please try again.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleEmailSignIn(event: FormEvent) {
    event.preventDefault();
    if (!auth) {
      setAuthError('Firebase Auth is not configured. Use Preview Mode to explore offline.');
      return;
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      const signedInEmail = cred.user.email?.trim().toLowerCase();
      if (signedInEmail !== ADMIN_EMAIL) {
        setAuthError(`Account ${cred.user.email} is not authorized as admin.`);
      } else if (!cred.user.emailVerified) {
        setAuthError('Please verify your email address before modifying live records.');
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Email sign-in failed.';
      setAuthError(
        msg.includes('operation-not-allowed')
          ? 'Email/Password sign-in is not yet enabled in Firebase Console. Sign in with Google or enable Email/Password under Firebase Console → Authentication → Sign-in method.'
          : msg
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    setPreviewMode(false);
    if (auth?.currentUser) {
      await signOut(auth);
    }
    setUser(null);
  }

  // Live Google Drive URL parsing preview
  const liveDrivePreview = useMemo(() => {
    if (!driveUrlInput.trim()) {
      return { valid: true as const, empty: true as const, parsed: null, error: null };
    }
    try {
      return {
        valid: true as const,
        empty: false as const,
        parsed: parseGoogleDriveUrl(driveUrlInput),
        error: null,
      };
    } catch (error) {
      return {
        valid: false as const,
        empty: false as const,
        parsed: null,
        error: error instanceof Error ? error.message : 'Invalid Drive link',
      };
    }
  }, [driveUrlInput]);

  async function handleSaveConfig(event: FormEvent) {
    event.preventDefault();
    setBannerMessage(null);

    if (!liveDrivePreview.valid) {
      setBannerMessage({ type: 'error', text: liveDrivePreview.error || 'Invalid Google Drive URL.' });
      return;
    }

    setSavingConfig(true);
    try {
      if (previewMode) {
        const parsed = liveDrivePreview.parsed;
        const next: SiteSettings = {
          availabilityStatus: (availabilityStatusInput ?? '').trim(),
          availabilityState: availabilityStateInput ?? 'available',
          resumeDriveUrl: parsed?.originalUrl || '',
          resumeFileId: parsed?.fileId || '',
          resumeDownloadUrl: parsed?.downloadUrl || '',
          resumePreviewUrl: parsed?.previewUrl || '',
          resumeVersion: (resumeVersionInput ?? '').trim(),
          resumeDownloadsCount: settings?.resumeDownloadsCount ?? 0,
          updatedAt: new Date().toISOString(),
        };
        onSettingsUpdated(next);
        setBannerMessage({
          type: 'success',
          text: 'Configuration updated locally in Preview Mode.',
        });
      } else {
        const saved = await adminSaveSettings({
          availabilityStatus: availabilityStatusInput ?? '',
          availabilityState: availabilityStateInput ?? 'available',
          resumeDriveUrl: driveUrlInput ?? '',
          resumeVersion: resumeVersionInput ?? '',
          currentDownloadsCount: settings?.resumeDownloadsCount ?? 0,
        });
        onSettingsUpdated(saved);
        // Do NOT call onRefreshPublic() here — a stale Firestore re-read would
        // overwrite the freshly-saved settings before propagation completes.
        setBannerMessage({
          type: 'success',
          text: 'Site settings and Google Drive resume links saved live.',
        });
      }
    } catch (error) {
      setBannerMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save configuration.',
      });
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleSeedDefaults() {
    if (previewMode) return;
    setLoadingAdminData(true);
    setBannerMessage(null);
    try {
      await adminSeedInitialPortfolio();
      await onRefreshPublic();
      await loadLiveAdminData();
      setBannerMessage({
        type: 'success',
        text: 'Default settings and featured projects synced to live Firestore.',
      });
    } catch (error) {
      setBannerMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to initialize live Firestore.',
      });
    } finally {
      setLoadingAdminData(false);
    }
  }

  function openNewProjectEditor() {
    setProjectForm({
      ...EMPTY_PROJECT_FORM,
      displayOrder: (Array.isArray(adminProjects) ? adminProjects.length : 0) + 1,
    });
    setEditorOpen(true);
  }

  function openEditProjectEditor(project: ProjectItem) {
    setProjectForm(projectToForm(project));
    setEditorOpen(true);
  }

  async function handleSaveProject(event: FormEvent) {
    event.preventDefault();
    setBannerMessage(null);
    setSavingProject(true);

    const payload: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'> = {
      title: (projectForm.title ?? '').trim(),
      slug:
        (projectForm.slug ?? '').trim() ||
        (projectForm.title ?? '')
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, ''),
      category: (projectForm.category ?? '').trim(),
      role: (projectForm.role ?? '').trim(),
      timeline: (projectForm.timeline ?? '').trim(),
      displayOrder: Number(projectForm.displayOrder) || 1,
      tagline: (projectForm.tagline ?? '').trim(),
      summary: (projectForm.summary ?? '').trim(),
      techStack: (projectForm.techStackText ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: (projectForm.highlightsText ?? '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      impactMetrics: (projectForm.impactMetricsText ?? '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      architectureNotes: (projectForm.architectureNotes ?? '').trim(),
      imageUrl: (projectForm.imageUrl ?? '').trim(),
      liveUrl: (projectForm.liveUrl ?? '').trim(),
      repoUrl: (projectForm.repoUrl ?? '').trim(),
      featured: projectForm.featured,
      isPublished: projectForm.isPublished,
    };

    try {
      let saved: ProjectItem;
      if (previewMode) {
        saved = {
          ...payload,
          id: projectForm.id || payload.slug || `proj-${Date.now()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } else {
        saved = await adminUpsertProject(payload, projectForm.id);
      }

      const nextList = projectForm.id
        ? adminProjects.map((p) => (p.id === projectForm.id ? saved : p))
        : [...adminProjects, saved];
      nextList.sort((a, b) => a.displayOrder - b.displayOrder);

      setAdminProjects(nextList);
      onProjectsUpdated(nextList.filter((p) => p.isPublished));
      setEditorOpen(false);
      setBannerMessage({
        type: 'success',
        text: projectForm.id
          ? `Updated "${saved.title}".`
          : `Created project "${saved.title}".`,
      });
    } catch (error) {
      setBannerMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save project.',
      });
    } finally {
      setSavingProject(false);
    }
  }

  async function handleDeleteProject(projectId: string) {
    setBannerMessage(null);
    try {
      if (!previewMode) {
        await adminDeleteProject(projectId);
      }
      const nextList = adminProjects.filter((p) => p.id !== projectId);
      setAdminProjects(nextList);
      onProjectsUpdated(nextList.filter((p) => p.isPublished));
      setConfirmDeleteId(null);
      setBannerMessage({ type: 'success', text: 'Project removed.' });
    } catch (error) {
      setBannerMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to delete project.',
      });
    }
  }

  async function handleStatusChange(messageId: string, nextStatus: InquiryStatus) {
    setUpdatingMsgId(messageId);
    setBannerMessage(null);
    try {
      if (!previewMode) {
        await adminUpdateMessageStatus(messageId, nextStatus);
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status: nextStatus } : m))
      );
      setBannerMessage({
        type: 'success',
        text: `Inquiry marked as ${nextStatus}.`,
      });
    } catch (error) {
      setBannerMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to update inquiry status.',
      });
    } finally {
      setUpdatingMsgId(null);
    }
  }

  const filteredMessages = useMemo(() => {
    if (inboxFilter === 'All') return messages;
    return messages.filter((m) => m.status === inboxFilter);
  }, [messages, inboxFilter]);

  const statusCounts = useMemo(
    () => ({
      All: messages.length,
      New: messages.filter((m) => m.status === 'New').length,
      Contacted: messages.filter((m) => m.status === 'Contacted').length,
      Closed: messages.filter((m) => m.status === 'Closed').length,
    }),
    [messages]
  );

  // Render Sign-In Gate when not authorized and not in Preview Mode
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center p-6 text-sm text-slate-400">
        Checking authentication state...
      </div>
    );
  }

  if (!canAccessConsole) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
        <header className="border-b border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between max-w-6xl w-full mx-auto">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Portfolio</span>
          </button>
          <span className="text-sm font-bold text-white">
            VC<span className="text-emerald-400">.dev</span> Admin
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#111827] border border-slate-800 rounded-xl p-7 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400">
                <Shield className="w-4 h-4" />
                <span>Protected Admin Console</span>
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Admin Sign In</h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Authenticate with Firebase Auth to manage Google Drive resume links, portfolio
                projects, and recruiter inquiries.
              </p>
            </div>

            {/* Google Sign-In Primary */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading || !isFirebaseConfigured}
              className="w-full py-2.5 px-4 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {authLoading ? 'Signing in...' : 'Sign in with Google'}
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-800" />
              <span className="mx-3 text-xs text-slate-500">or Email &amp; Password</span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs text-rose-400 leading-relaxed">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading || !isFirebaseConfigured}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Sign in with Email
              </button>
            </form>

            {/* Offline Preview Mode Toggle */}
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <p className="text-xs text-slate-400">
                Previewing standalone without backend credentials?
              </p>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className="w-full py-2 px-4 text-xs font-medium text-cyan-300 bg-[#0B0F19] hover:bg-slate-800/70 border border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Open Local Preview Mode (Read/Write In-Memory)
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Authorized Admin Console OR Preview Mode
  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-[#0B0F19]/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Portfolio</span>
            </button>
            <span className="text-slate-700" aria-hidden="true">
              /
            </span>
            <h1 className="text-sm sm:text-base font-bold text-white truncate">Admin Console</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-mono text-slate-400">
              {previewMode
                ? 'Local Preview Mode'
                : isBackendApiConfigured()
                  ? `API Bearer · ${user?.email}`
                  : `Live Firestore · ${user?.email}`}
            </span>

            {!previewMode && dataSource === 'fallback' && (
              <button
                type="button"
                onClick={handleSeedDefaults}
                disabled={loadingAdminData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-300 border border-cyan-500/40 hover:border-cyan-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Seed Firestore</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{previewMode ? 'Exit Preview' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Segmented Tab Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div
            role="tablist"
            aria-label="Admin sections"
            className="inline-flex items-center gap-1 p-1 bg-[#111827] border border-slate-800 rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'config'}
              onClick={() => setActiveTab('config')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'config'
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Resume &amp; Site Config</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'projects'}
              onClick={() => setActiveTab('projects')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'projects'
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Projects Manager ({adminProjects.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'inbox'}
              onClick={() => setActiveTab('inbox')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'inbox'
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Inquiries Inbox ({statusCounts.New} new)</span>
            </button>
          </div>

          {!previewMode && (
            <button
              type="button"
              onClick={loadLiveAdminData}
              disabled={loadingAdminData}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              <span>Refresh Data</span>
            </button>
          )}
        </div>

        {/* Status Banner */}
        {bannerMessage && (
          <div
            role="status"
            className={`px-4 py-3 rounded-lg border text-xs font-medium flex items-center justify-between gap-4 ${
              bannerMessage.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{bannerMessage.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: RESUME & SITE CONFIG */}
        {activeTab === 'config' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveConfig}
              className="lg:col-span-8 bg-[#111827] border border-slate-800 rounded-xl p-6 sm:p-7 space-y-6"
            >
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-white">Resume &amp; Availability Config</h2>
                <p className="text-xs text-slate-400">
                  Paste a standard Google Drive share link to automatically generate direct PDF
                  download and iframe preview endpoints.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="drive-url" className="block text-xs font-medium text-slate-300">
                  Google Drive Share Link
                </label>
                <input
                  id="drive-url"
                  type="url"
                  value={driveUrlInput}
                  onChange={(e) => setDriveUrlInput(e.target.value)}
                  placeholder="https://drive.google.com/file/d/1AbCDefGhIJkLmNoPqRsTuVwXyZ/view?usp=sharing"
                  className="w-full px-3.5 py-2.5 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none placeholder:text-slate-600"
                />
                {!liveDrivePreview.valid && (
                  <p className="text-xs text-rose-400">{liveDrivePreview.error}</p>
                )}
              </div>

              {/* Parsed Drive Endpoints Preview */}
              {liveDrivePreview.valid && liveDrivePreview.parsed && (
                <div className="bg-[#0B0F19] border border-slate-800 rounded-lg p-4 space-y-2.5 text-xs font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-400">Extracted File ID:</span>
                    <span className="text-emerald-400">{liveDrivePreview.parsed.fileId}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 block">Direct Download URL:</span>
                    <p className="text-slate-200 break-all">
                      {liveDrivePreview.parsed.downloadUrl}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 block">Iframe Preview URL:</span>
                    <p className="text-slate-200 break-all">
                      {liveDrivePreview.parsed.previewUrl}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="resume-version"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Resume Version Label
                  </label>
                  <input
                    id="resume-version"
                    type="text"
                    required
                    maxLength={40}
                    value={resumeVersionInput}
                    onChange={(e) => setResumeVersionInput(e.target.value)}
                    placeholder="v2026.2"
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="availability-state"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Availability State
                  </label>
                  <select
                    id="availability-state"
                    value={availabilityStateInput}
                    onChange={(e) =>
                      setAvailabilityStateInput(e.target.value as AvailabilityState)
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none"
                  >
                    <option value="available">Available (Open to Roles)</option>
                    <option value="selective">Selective (Consulting / Advisory)</option>
                    <option value="unavailable">Unavailable (Booked)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="availability-status"
                  className="block text-xs font-medium text-slate-300"
                >
                  Live Hero Availability Text
                </label>
                <input
                  id="availability-status"
                  type="text"
                  required
                  maxLength={120}
                  value={availabilityStatusInput}
                  onChange={(e) => setAvailabilityStatusInput(e.target.value)}
                  placeholder="Available for Full-Stack Developer & IT/MIS Roles"
                  className="w-full px-3.5 py-2.5 text-sm text-white bg-[#0B0F19] border border-slate-700 focus:border-emerald-400 rounded-lg outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800">
                <button
                  type="submit"
                  disabled={savingConfig || !liveDrivePreview.valid}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingConfig ? 'Saving...' : 'Save Configuration'}</span>
                </button>

                {liveDrivePreview.parsed && isSafeHttpUrl(liveDrivePreview.parsed.downloadUrl) && (
                  <a
                    href={liveDrivePreview.parsed.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 rounded-lg transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Test Download Link</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={onPreviewResume}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-cyan-300 border border-slate-700 hover:border-cyan-500/60 rounded-lg transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Modal</span>
                </button>
              </div>
            </form>

            {/* Right Sidebar: Live Metrics */}
            <aside className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-mono text-slate-400">Tracked Resume Downloads</p>
                <p className="text-4xl font-bold font-mono text-emerald-400 tabular-nums mt-1">
                  {(settings?.resumeDownloadsCount ?? 0).toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Atomically incremented on each resume download.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Version</span>
                  <span className="font-mono text-white">{settings.resumeVersion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Drive File Linked</span>
                  <span className="font-mono text-cyan-400">
                    {settings.resumeFileId ? 'Yes' : 'Fallback Sheet'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Published Projects</span>
                  <span className="font-mono text-white tabular-nums">
                    {adminProjects.filter((p) => p.isPublished).length}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: PROJECTS MANAGER */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Portfolio Projects Manager</h2>
                <p className="text-xs text-slate-400">
                  Add, edit, reorder, or remove case studies shown on the public portfolio.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewProjectEditor}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
              </button>
            </div>

            {editorOpen && (
              <form
                onSubmit={handleSaveProject}
                className="bg-[#111827] border border-cyan-500/40 rounded-xl p-6 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <h3 className="text-base font-bold text-white">
                    {projectForm.id ? `Edit: ${projectForm.title}` : 'Create New Project'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Title *</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={projectForm.title}
                      onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                      className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Category *</label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={projectForm.category}
                      onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                      className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={projectForm.displayOrder}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          displayOrder: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">URL Slug</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={projectForm.slug}
                      onChange={(e) => setProjectForm({ ...projectForm, slug: e.target.value })}
                      placeholder="auto-generated-from-title"
                      className="w-full px-3 py-2 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Role *</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={projectForm.role}
                      onChange={(e) => setProjectForm({ ...projectForm, role: e.target.value })}
                      className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Timeline *</label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={projectForm.timeline}
                      onChange={(e) => setProjectForm({ ...projectForm, timeline: e.target.value })}
                      className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">Tagline *</label>
                  <input
                    type="text"
                    required
                    maxLength={240}
                    value={projectForm.tagline}
                    onChange={(e) => setProjectForm({ ...projectForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Case Study Summary *
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={1200}
                    value={projectForm.summary}
                    onChange={(e) => setProjectForm({ ...projectForm, summary: e.target.value })}
                    className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Tech Stack (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={projectForm.techStackText}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, techStackText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Cover Image URL (HTTPS or /src/assets/images/...)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={projectForm.imageUrl}
                      onChange={(e) => setProjectForm({ ...projectForm, imageUrl: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Highlights (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={projectForm.highlightsText}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, highlightsText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Impact Metrics (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={projectForm.impactMetricsText}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, impactMetricsText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Architecture Notes
                  </label>
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={projectForm.architectureNotes}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, architectureNotes: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Live Demo URL (optional)
                    </label>
                    <input
                      type="url"
                      maxLength={500}
                      value={projectForm.liveUrl}
                      onChange={(e) => setProjectForm({ ...projectForm, liveUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Repository URL (optional)
                    </label>
                    <input
                      type="url"
                      maxLength={500}
                      value={projectForm.repoUrl}
                      onChange={(e) => setProjectForm({ ...projectForm, repoUrl: e.target.value })}
                      placeholder="https://github.com/..."
                      className="w-full px-3 py-2 text-sm font-mono text-white bg-[#0B0F19] border border-slate-700 rounded-lg outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-800">
                  <div className="flex items-center gap-6 text-xs text-slate-300">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={projectForm.isPublished}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, isPublished: e.target.checked })
                        }
                        className="accent-emerald-400"
                      />
                      <span>Published</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={projectForm.featured}
                        onChange={(e) =>
                          setProjectForm({ ...projectForm, featured: e.target.checked })
                        }
                        className="accent-emerald-400"
                      />
                      <span>Featured</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setEditorOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingProject}
                      className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingProject ? 'Saving...' : 'Save Project'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Projects Table */}
            <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                    <th className="py-3.5 px-5 font-medium">Order</th>
                    <th className="py-3.5 px-5 font-medium">Project</th>
                    <th className="py-3.5 px-5 font-medium">Category</th>
                    <th className="py-3.5 px-5 font-medium">Visibility</th>
                    <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {adminProjects.map((proj) => (
                    <tr key={proj.id} className="hover:bg-slate-800/25 transition-colors">
                      <td className="py-4 px-5 font-mono text-slate-400 tabular-nums">
                        {proj.displayOrder}
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-semibold text-white">{proj.title}</p>
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                          {(Array.isArray(proj.techStack) ? proj.techStack : []).slice(0, 5).join(' · ')}
                        </p>
                      </td>
                      <td className="py-4 px-5 text-xs font-mono text-cyan-400">
                        {proj.category}
                      </td>
                      <td className="py-4 px-5 text-xs font-medium">
                        <span className={proj.isPublished ? 'text-emerald-400' : 'text-slate-500'}>
                          {proj.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProjectEditor(proj)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-200 hover:text-white border border-slate-700 hover:border-slate-500 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {confirmDeleteId === proj.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteProject(proj.id)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-md cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(proj.id)}
                              aria-label={`Delete ${proj.title}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-rose-400 hover:text-rose-300 border border-slate-800 hover:border-rose-500/40 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {adminProjects.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-slate-400">
                        No projects yet. Click &ldquo;Add Project&rdquo; or &ldquo;Seed
                        Firestore&rdquo; to populate.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: INQUIRIES INBOX */}
        {activeTab === 'inbox' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Recruiter &amp; Client Inquiries</h2>
                <p className="text-xs text-slate-400">
                  Review incoming messages and track follow-up status.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter inquiries by status"
                className="inline-flex items-center gap-1 p-1 bg-[#111827] border border-slate-800 rounded-lg self-start"
              >
                {(['All', 'New', 'Contacted', 'Closed'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    role="tab"
                    aria-selected={inboxFilter === status}
                    onClick={() => setInboxFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                      inboxFilter === status
                        ? 'bg-emerald-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {status} ({statusCounts[status]})
                  </button>
                ))}
              </div>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-400">
                No inquiries match the &ldquo;{inboxFilter}&rdquo; filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMessages.map((msg) => (
                  <article
                    key={msg.id}
                    className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h3 className="text-base font-bold text-white">{msg.senderName}</h3>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <a
                            href={`mailto:${msg.senderEmail}`}
                            className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
                          >
                            {msg.senderEmail}
                          </a>
                        </div>
                        <p className="text-xs text-slate-400 font-mono tabular-nums">
                          {msg.inquiryType} · {msg.createdAt ? new Date(
                            typeof (msg.createdAt as unknown) === 'object' && msg.createdAt !== null && 'toDate' in (msg.createdAt as object)
                              ? (msg.createdAt as unknown as { toDate(): Date }).toDate()
                              : msg.createdAt
                          ).toLocaleString() : '—'}
                        </p>
                      </div>

                      {/* Status Control */}
                      <div className="inline-flex items-center gap-1 p-1 bg-[#0B0F19] border border-slate-800 rounded-lg self-start sm:self-auto">
                        {(['New', 'Contacted', 'Closed'] as InquiryStatus[]).map((st) => {
                          const active = msg.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={updatingMsgId === msg.id}
                              onClick={() => handleStatusChange(msg.id, st)}
                              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                                active
                                  ? st === 'New'
                                    ? 'bg-emerald-400 text-slate-950 font-semibold'
                                    : st === 'Contacted'
                                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                                      : 'bg-slate-600 text-white font-semibold'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {msg.message}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
