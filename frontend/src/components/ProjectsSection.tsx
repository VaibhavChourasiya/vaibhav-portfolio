import { ArrowUpRight, Layers } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ProjectItem } from '../types/portfolio';
import { isSafeHttpUrl } from '../utils/driveParser';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

export function ProjectsSection({ projects, onSelectProject }: ProjectsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
    return ['All', ...unique];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return projects;
    return projects.filter((p) => p.category === selectedCategory);
  }, [projects, selectedCategory]);

  return (
    <section id="work" className="py-16 sm:py-20 border-t border-slate-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header + Functional Filter Control */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-emerald-400">01. Selected Work</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Featured Projects &amp; Case Studies
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Production software systems engineered for operational accuracy, relational integrity,
              and automated executive reporting.
            </p>
          </div>

          {categories.length > 2 && (
            <div
              role="tablist"
              aria-label="Filter projects by category"
              className="inline-flex items-center gap-1 p-1 bg-[#111827] border border-slate-800 rounded-lg self-start md:self-auto"
            >
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Projects Grid */}
        {filteredProjects.length === 0 ? (
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-400">
            No published projects found in this category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {filteredProjects.map((project) => {
              const showImage = isSafeHttpUrl(project.imageUrl) && !failedImages[project.id];
              return (
                <article
                  key={project.id}
                  className="group flex flex-col bg-[#111827] border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden transition-colors"
                >
                  {/* Project Preview Image (16:9) */}
                  <div className="relative aspect-video bg-[#0B0F19] overflow-hidden border-b border-slate-800">
                    {showImage ? (
                      <img
                        src={project.imageUrl}
                        alt={`${project.title} — ${project.category} showcase`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#111827] to-[#0B0F19] text-center gap-2">
                        <Layers className="w-7 h-7 text-cyan-400" />
                        <span className="text-sm font-semibold text-white">{project.title}</span>
                        <span className="text-xs text-slate-400">{project.category}</span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111827]/70 via-transparent to-transparent"
                    />
                  </div>

                  {/* Card Body — Zero-Pill Metadata Discipline */}
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono">
                        <span className="text-cyan-400">{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.role}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{project.timeline}</span>
                      </div>

                      <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {project.title}
                      </h3>

                      <p className="text-sm text-slate-300 leading-relaxed">{project.tagline}</p>

                      {/* Clean Key Deliverables */}
                      {(Array.isArray(project.impactMetrics) ? project.impactMetrics : []).length > 0 && (
                        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-300/90 font-medium">
                          {(Array.isArray(project.impactMetrics) ? project.impactMetrics : []).slice(0, 3).map((metric, idx) => (
                            <span key={metric} className="inline-flex items-center gap-3">
                              {idx > 0 && (
                                <span className="text-slate-600" aria-hidden="true">
                                  /
                                </span>
                              )}
                              <span>{metric}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-800/80">
                      {/* Unboxed Tech Stack Line */}
                      <p className="text-xs text-slate-400 font-mono leading-relaxed">
                        {(Array.isArray(project.techStack) ? project.techStack : []).join(' · ')}
                      </p>

                      <div className="flex items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                        >
                          <span>View Case Study</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>

                        <div className="flex items-center gap-4 text-xs font-medium">
                          {isSafeHttpUrl(project.liveUrl) && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap"
                            >
                              Live Demo
                            </a>
                          )}
                          {isSafeHttpUrl(project.repoUrl) && (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap"
                            >
                              Source
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
