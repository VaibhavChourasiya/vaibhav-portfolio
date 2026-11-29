import { ArrowDownRight, CheckCircle2, Clock, Download, Eye, PauseCircle } from 'lucide-react';
import { useState } from 'react';
import { HERO_WORKSPACE_IMAGE } from '../data/fallbackData';
import type { SiteSettings } from '../types/portfolio';

interface HeroProps {
  settings: SiteSettings;
  onDownloadResume: () => void;
  onPreviewResume: () => void;
  isDownloading: boolean;
}

export function Hero({
  settings,
  onDownloadResume,
  onPreviewResume,
  isDownloading,
}: HeroProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const availabilityIcon =
    settings.availabilityState === 'available' ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
    ) : settings.availabilityState === 'selective' ? (
      <Clock className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
    ) : (
      <PauseCircle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
    );

  const availabilityColor =
    settings.availabilityState === 'available'
      ? 'text-emerald-400'
      : settings.availabilityState === 'selective'
        ? 'text-cyan-400'
        : 'text-slate-400';

  return (
    <section id="top" className="pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Two-Column Split Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Typographic Hierarchy & CTAs */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            {/* Live Availability Indicator (Unboxed, Zero-Pill, Semantic Icon + Text) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
              <span className={`inline-flex items-center gap-1.5 font-medium ${availabilityColor}`}>
                {availabilityIcon}
                <span>{settings.availabilityStatus}</span>
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400 font-mono text-xs tabular-nums">
                Resume {settings.resumeVersion}
              </span>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium text-cyan-400 tracking-wide">
                Vaibhav Chourasiya · Full-Stack Web Developer &amp; IT/MIS Specialist
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
                Engineering production ERP systems, commerce platforms &amp; automated MIS workflows.
              </h1>
            </div>

            <p className="text-base sm:text-[17px] text-slate-300 leading-relaxed max-w-2xl">
              I build data-intensive full-stack applications in React, TypeScript, Node.js, MySQL,
              and PostgreSQL—translating complex construction procurement, FIFO inventory ledgers,
              multi-portal e-commerce operations, and executive PDF/Excel reporting into fast,
              dependable software.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onDownloadResume}
                disabled={isDownloading}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{isDownloading ? 'Preparing PDF...' : 'Download Resume (PDF)'}</span>
              </button>

              <button
                type="button"
                onClick={onPreviewResume}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-100 bg-[#111827] hover:bg-slate-800 border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              >
                <Eye className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Preview Resume</span>
              </button>

              <a
                href="#work"
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-300 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Projects</span>
                <ArrowDownRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right Column: Matching-Height Engineering Workspace Frame */}
          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[280px] sm:min-h-[340px] lg:min-h-full rounded-xl overflow-hidden border border-slate-800 bg-[#111827]">
              {!imageFailed ? (
                <img
                  src={HERO_WORKSPACE_IMAGE}
                  alt="Vaibhav Chourasiya engineering workspace displaying modular data visualizations and software architecture"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-between p-8 bg-gradient-to-br from-[#111827] via-[#0F172A] to-[#0B0F19]">
                  <div className="text-xs font-mono text-cyan-400">Systems &amp; MIS Engineering</div>
                  <div className="space-y-2">
                    <p className="text-2xl font-bold text-white">Vaibhav Chourasiya</p>
                    <p className="text-sm text-slate-400">
                      ERP Architecture · Multi-Portal Commerce · Automated Reporting
                    </p>
                  </div>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F19]/85 via-[#0B0F19]/20 to-transparent"
              />
              <div className="absolute bottom-0 inset-x-0 p-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-emerald-300">Primary Focus</p>
                  <p className="text-sm font-medium text-white mt-0.5">
                    ERP Operations, Relational SQL &amp; Automated MIS
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Proof Strip Directly Below Hero Split */}
        <div className="mt-12 pt-8 border-t border-slate-800/90 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">15</p>
            <p className="text-sm font-medium text-slate-200">ERP Modules Shipped</p>
            <p className="text-xs text-slate-400">Procurement, GRN, FIFO &amp; RBAC</p>
          </div>

          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">3</p>
            <p className="text-sm font-medium text-slate-200">Commerce Portals</p>
            <p className="text-xs text-slate-400">Customer, Seller &amp; Admin apps</p>
          </div>

          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-bold text-cyan-400 font-mono tabular-nums">
              PDF + XLS
            </p>
            <p className="text-sm font-medium text-slate-200">Automated MIS Exports</p>
            <p className="text-xs text-slate-400">PDFKit, ExcelJS &amp; Power BI</p>
          </div>

          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-bold text-emerald-400 font-mono tabular-nums">
              {(settings?.resumeDownloadsCount ?? 0).toLocaleString()}
            </p>
            <p className="text-sm font-medium text-slate-200">Resume Downloads</p>
            <p className="text-xs text-slate-400">Tracked live · {settings?.resumeVersion ?? ''}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
