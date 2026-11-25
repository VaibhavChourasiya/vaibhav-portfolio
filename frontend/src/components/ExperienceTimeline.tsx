import { TIMELINE_ENTRIES } from '../data/fallbackData';

export function ExperienceTimeline() {
  return (
    <section id="experience" className="py-16 sm:py-20 border-t border-slate-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="space-y-2 max-w-2xl mb-10">
          <p className="text-sm font-medium text-emerald-400">03. Background</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            Experience &amp; Education
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Combining hands-on IT &amp; MIS operations, production web development, and a mechanical
            engineering foundation.
          </p>
        </div>

        <div className="divide-y divide-slate-800/90 border-y border-slate-800/90">
          {TIMELINE_ENTRIES.map((entry) => (
            <article
              key={entry.id}
              className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start"
            >
              {/* Left Column: Period & Classification */}
              <div className="lg:col-span-4 space-y-1">
                <p className="text-sm font-mono font-medium text-emerald-400 tabular-nums">
                  {entry.period}
                </p>
                <p className="text-xs font-mono text-slate-400">
                  {entry.type} · {entry.location}
                </p>
              </div>

              {/* Right Column: Role, Organization & Deliverables */}
              <div className="lg:col-span-8 space-y-3">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {entry.role}
                  </h3>
                  <p className="text-sm font-medium text-cyan-400 mt-0.5">{entry.organization}</p>
                </div>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {entry.summary}
                </p>

                <ul className="space-y-2 pt-1">
                  {entry.deliverables.map((item) => (
                    <li
                      key={item}
                      className="text-sm text-slate-400 leading-relaxed pl-4 relative before:content-['–'] before:absolute before:left-0 before:text-emerald-400"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
