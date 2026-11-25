import { SKILL_GROUPS } from '../data/fallbackData';

export function SkillsSection() {
  return (
    <section id="skills" className="py-16 sm:py-20 border-t border-slate-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="space-y-2 max-w-2xl mb-10">
          <p className="text-sm font-medium text-emerald-400">02. Technical Stack</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            Full-Stack Engineering &amp; MIS Automation
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            A pragmatic toolkit bridging modern TypeScript web engineering, relational SQL data
            modeling, and executive reporting pipelines.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {SKILL_GROUPS.map((group, groupIndex) => (
            <div
              key={group.id}
              className="bg-[#111827] border border-slate-800 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6"
            >
              <div className="space-y-2">
                <p className="text-xs font-mono text-cyan-400 tabular-nums">
                  0{groupIndex + 1}
                </p>
                <h3 className="text-lg font-bold text-white tracking-tight">{group.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{group.subtitle}</p>
              </div>

              <dl className="divide-y divide-slate-800/80 border-t border-slate-800/80">
                {group.skills.map((skill) => (
                  <div key={skill.name} className="py-3.5 first:pt-4 last:pb-0 space-y-1">
                    <dt className="text-sm font-semibold text-slate-100">{skill.name}</dt>
                    <dd className="text-xs text-slate-400 leading-relaxed">{skill.detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
