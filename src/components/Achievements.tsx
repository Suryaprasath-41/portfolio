import { Award, ExternalLink, GraduationCap, Languages } from "lucide-react";
import { education, languages } from "../lib/content";
import { usePortfolio } from "../lib/portfolioStore";

export default function Achievements() {
  const { state } = usePortfolio();

  return (
    <section
      id="achievements"
      className="section relative bg-[var(--color-cream)] border-t border-[var(--color-line)]"
    >
      <div className="max-w-[1400px] mx-auto space-y-10">
        <div>
          <div className="tick text-amber-300 mb-3">
            — 06 / Achievements, Education &amp; Milestones
          </div>
          <h2 className="font-display font-bold text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.02] tracking-tight">
            Credentials &amp;{" "}
            <span className="text-amber-300">Shipped Milestones</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {state.achievements.map((ach) => (
            <div
              key={ach.id}
              className="glass-panel rounded-2xl p-6 border border-white/10 hover:border-amber-400/40 transition-colors flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 font-mono text-[10px] uppercase tracking-[.14em] text-amber-300">
                  <Award size={11} /> {ach.badge}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {ach.period}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mb-1">{ach.title}</h3>
              <div className="font-mono text-xs text-sky-400 mb-3">
                {ach.issuer}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                {ach.description}
              </p>
              {ach.link && (
                <a
                  href={ach.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[.14em] text-emerald-300 hover:underline"
                >
                  Open Milestone <ExternalLink size={11} />
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 glass-panel rounded-2xl p-6 border border-white/10">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.16em] text-sky-300 mb-4">
              <GraduationCap size={14} /> Academic Foundation
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {education.map((edu) => (
                <div
                  key={edu.school}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-4"
                >
                  <div className="font-mono text-[10px] text-slate-400">
                    {edu.period}
                  </div>
                  <div className="font-bold text-base text-white mt-1">
                    {edu.degree}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">{edu.school}</div>
                  <div className="num text-lg font-bold text-amber-300 mt-2">
                    {edu.score}{" "}
                    <span className="text-[10px] font-normal text-slate-400">
                      {edu.scoreLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 glass-panel rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.16em] text-emerald-300 mb-4">
                <Languages size={14} /> Languages
              </div>
              <div className="flex flex-wrap gap-2">
                {languages.map((lang) => (
                  <span
                    key={lang}
                    className="px-4 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-base font-semibold text-white"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-4">
              Bilingual engineering communication across technical documentation and team collaboration.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
