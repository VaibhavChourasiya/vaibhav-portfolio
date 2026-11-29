import { Download, ExternalLink, FileText, Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import { SKILL_GROUPS, TIMELINE_ENTRIES } from '../data/fallbackData';
import type { ProjectItem, SiteSettings } from '../types/portfolio';
import { isSafeHttpUrl } from '../utils/driveParser';

interface ResumePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  projects: ProjectItem[];
  onDownloadResume: () => void;
  isDownloading: boolean;
}

export function ResumePreviewModal({
  isOpen,
  onClose,
  settings,
  projects,
  onDownloadResume,
  isDownloading,
}: ResumePreviewModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasValidDrivePreview = isSafeHttpUrl(settings.resumePreviewUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#111827] border border-slate-700/80 rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4 bg-[#0B0F19]">
          <div className="min-w-0">
            <h2 id="resume-modal-title" className="text-base font-semibold text-white truncate">
              Vaibhav Chourasiya — Curriculum Vitae
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
            Version {settings?.resumeVersion ?? ''} · {(settings?.resumeDownloadsCount ?? 0).toLocaleString()} downloads
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDownloadResume}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Preparing...' : 'Download PDF'}</span>
            </button>

            {hasValidDrivePreview && (
              <a
                href={settings.resumePreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in Drive</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume preview"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Google Drive Iframe OR Structured Resume Sheet Fallback */}
        <div className="flex-1 overflow-y-auto bg-[#0B0F19]">
          {hasValidDrivePreview ? (
            <div className="w-full h-[72vh] bg-slate-950">
              <iframe
                src={settings.resumePreviewUrl}
                title="Vaibhav Chourasiya Resume PDF Preview"
                className="w-full h-full border-0"
                sandbox="allow-scripts allow-same-origin allow-popups"
              />
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800 text-xs text-slate-400">
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span>
                    Interactive summary preview active. Link a Google Drive PDF in Admin to load the
                    embedded Drive viewer.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 rounded-md transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>

              {/* Clean Resume Document Preview */}
              <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-6 text-sm text-slate-300">
                <div className="border-b border-slate-800 pb-5">
                  <h3 className="text-2xl font-bold text-white">Vaibhav Chourasiya</h3>
                  <p className="text-emerald-400 font-medium mt-1">
                    Full-Stack Web Developer &amp; IT/MIS Specialist
                  </p>
                  <p className="text-xs text-slate-400 mt-2">
                    vaibhavchourasiya1999@gmail.com · Full-Stack ERP &amp; E-Commerce Engineering ·
                    MIS &amp; Reporting Automation
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-mono text-cyan-400 tracking-wide">
                    Key Engineering Projects
                  </h4>
                  {projects.map((proj) => (
                    <div key={proj.id} className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-semibold text-white">{proj.title}</p>
                        <p className="text-xs text-slate-400 font-mono">
                          {proj.role} · {proj.timeline}
                        </p>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{proj.tagline}</p>
                      <p className="text-xs text-slate-400">
                        Stack: {(Array.isArray(proj.techStack) ? proj.techStack : []).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-mono text-cyan-400 tracking-wide">
                    Experience &amp; Education
                  </h4>
                  {TIMELINE_ENTRIES.map((entry) => (
                    <div key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="font-semibold text-white">{entry.role}</span>
                        <span className="text-slate-400"> — {entry.organization}</span>
                      </div>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {entry.period}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-mono text-cyan-400 tracking-wide">
                    Technical Capabilities
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {SKILL_GROUPS.map((group) => (
                      <div key={group.id}>
                        <p className="font-medium text-white text-xs">{group.title}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {group.skills.map((s) => s.name).join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
