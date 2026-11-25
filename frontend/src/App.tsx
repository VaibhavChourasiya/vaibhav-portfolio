import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CaseStudyModal } from './components/CaseStudyModal';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExperienceTimeline } from './components/ExperienceTimeline';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { ProjectsSection } from './components/ProjectsSection';
import { ResumePreviewModal } from './components/ResumePreviewModal';
import { SkillsSection } from './components/SkillsSection';
import {
  FALLBACK_INQUIRIES,
  FALLBACK_PROJECTS,
  FALLBACK_SITE_SETTINGS,
} from './data/fallbackData';
import { fetchPortfolioData, trackResumeDownload } from './services/portfolioApi';
import type {
  ContactMessage,
  DataSourceMode,
  ProjectItem,
  SiteSettings,
} from './types/portfolio';
import { isSafeHttpUrl } from './utils/driveParser';

function getInitialRoute(): 'public' | 'admin' {
  if (typeof window === 'undefined') return 'public';
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'public';
}

function triggerAnchorDownload(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function App() {
  const [route, setRoute] = useState<'public' | 'admin'>(getInitialRoute);
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SITE_SETTINGS);
  const [projects, setProjects] = useState<ProjectItem[]>(FALLBACK_PROJECTS);
  const [dataSource, setDataSource] = useState<DataSourceMode>('fallback');
  const [localInquiries, setLocalInquiries] = useState<ContactMessage[]>(FALLBACK_INQUIRIES);

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [isDownloadingResume, setIsDownloadingResume] = useState(false);

  const loadPortfolio = useCallback(async () => {
    const payload = await fetchPortfolioData();
    setSettings(payload.settings);
    setProjects(payload.projects);
    setDataSource(payload.source);
  }, []);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? 'admin' : 'public');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((nextRoute: 'public' | 'admin') => {
    const nextPath = nextRoute === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleDownloadResume = useCallback(async () => {
    setIsDownloadingResume(true);
    try {
      const result = await trackResumeDownload(settings);
      setSettings((prev) => ({
        ...prev,
        resumeDownloadsCount: result.resumeDownloadsCount,
        resumeDownloadUrl: result.resumeDownloadUrl || prev.resumeDownloadUrl,
      }));

      const targetUrl = result.resumeDownloadUrl || settings.resumeDownloadUrl;
      if (isSafeHttpUrl(targetUrl)) {
        triggerAnchorDownload(targetUrl);
      } else {
        // When no Google Drive PDF URL has been configured yet, open the printable resume sheet modal
        setResumeModalOpen(true);
      }
    } finally {
      setIsDownloadingResume(false);
    }
  }, [settings]);

  const handleInquirySubmitted = useCallback((inquiry: ContactMessage) => {
    setLocalInquiries((prev) => [inquiry, ...prev]);
  }, []);

  return (
    <ErrorBoundary>
      {route === 'admin' ? (
        <AdminDashboard
          settings={settings}
          projects={projects}
          localInquiries={localInquiries}
          dataSource={dataSource}
          onExitAdmin={() => navigateTo('public')}
          onSettingsUpdated={setSettings}
          onProjectsUpdated={setProjects}
          onPreviewResume={() => setResumeModalOpen(true)}
          onRefreshPublic={loadPortfolio}
        />
      ) : (
        <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
          <Navbar
            onNavigateAdmin={() => navigateTo('admin')}
            onDownloadResume={handleDownloadResume}
            isDownloading={isDownloadingResume}
          />

          <main className="flex-1">
            <Hero
              settings={settings}
              onDownloadResume={handleDownloadResume}
              onPreviewResume={() => setResumeModalOpen(true)}
              isDownloading={isDownloadingResume}
            />
            <ProjectsSection projects={projects} onSelectProject={setSelectedProject} />
            <SkillsSection />
            <ExperienceTimeline />
            <ContactSection onInquirySubmitted={handleInquirySubmitted} />
          </main>

          <Footer onNavigateAdmin={() => navigateTo('admin')} />

          <CaseStudyModal project={selectedProject} onClose={() => setSelectedProject(null)} />
        </div>
      )}

      <ResumePreviewModal
        isOpen={resumeModalOpen}
        onClose={() => setResumeModalOpen(false)}
        settings={settings}
        projects={projects}
        onDownloadResume={handleDownloadResume}
        isDownloading={isDownloadingResume}
      />
    </ErrorBoundary>
  );
}
