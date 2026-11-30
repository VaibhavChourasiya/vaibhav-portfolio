import { Check, ExternalLink, Layers, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectItem } from '../types/portfolio';
import { isSafeHttpUrl } from '../utils/driveParser';

interface CaseStudyModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function CaseStudyModal({ project, onClose }: CaseStudyModalProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const showImage = isSafeHttpUrl(project.imageUrl) && !imageFailed;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#111827] border border-slate-700/80 rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-800 bg-[#0B0F19] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono text-cyan-400">
              {project.category} · {project.role} · {project.timeline}
            </p>
            <h2 id="case-study-title" className="text-lg sm:text-xl font-bold text-white truncate mt-0.5">
              {project.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Case Study Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-8">
          {/* Showcase Media */}
          <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-[#0B0F19]">
            {showImage ? (
              <img
                src={project.imageUrl}
                alt={`${project.title} architectural showcase`}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                <Layers className="w-8 h-8 text-cyan-400" />
                <span className="text-sm font-medium text-white">{project.title}</span>
              </div>
            )}
          </div>

          {/* Impact Metrics Strip */}
          {(Array.isArray(project.impactMetrics) ? project.impactMetrics : []).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-6 border-b border-slate-800">
              {(Array.isArray(project.impactMetrics) ? project.impactMetrics : []).map((metric) => (
                <div key={metric} className="space-y-1">
                  <p className="text-xs font-mono text-emerald-400">Outcome</p>
                  <p className="text-sm font-semibold text-white">{metric}</p>
                </div>
              ))}
            </div>
          )}

          {/* Overview */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Executive Overview</h3>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{project.summary}</p>
          </div>

          {/* Key Engineering Deliverables */}
          {(Array.isArray(project.highlights) ? project.highlights : []).length > 0 && (
            <div className="space-y-3 pt-4 border-t border-slate-800/80">
              <h3 className="text-sm font-semibold text-white">Key Engineering Deliverables</h3>
              <ul className="space-y-2.5">
                {(Array.isArray(project.highlights) ? project.highlights : []).map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-300 leading-relaxed">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* System Architecture Notes */}
          {project.architectureNotes && (
            <div className="space-y-3 pt-4 border-t border-slate-800/80">
              <h3 className="text-sm font-semibold text-white">System Architecture &amp; Data Flow</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{project.architectureNotes}</p>
            </div>
          )}

          {/* Technology Stack & Links */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-slate-400">Technology Stack</p>
              <p className="text-sm text-slate-200 font-mono">{(Array.isArray(project.techStack) ? project.techStack : []).join(' · ')}</p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {isSafeHttpUrl(project.liveUrl) && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Visit Live App</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {isSafeHttpUrl(project.repoUrl) && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Repository</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
