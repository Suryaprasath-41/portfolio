import { useState } from "react";
import { Compass, Flame, Goal, Sparkles } from "lucide-react";
import { usePortfolio } from "../lib/portfolioStore";

export default function AboutJourney() {
  const { state } = usePortfolio();
  const { about, projects } = state;
  const [selectedSlug, setSelectedSlug] = useState(
    projects[0]?.slug ?? ""
  );

  const activeProject =
    projects.find((p) => p.slug === selectedSlug) ?? projects[0];

  return (
    <section
      id="about"
      className="section relative bg-[var(--color-paper)] border-t border-[var(--color-line)]"
    >
      <div className="max-w-[1400px] mx-auto space-y-16">
        {/* About Me */}
        <div>
          <div className="tick text-sky-400 mb-3">— 04 / About &amp; Philosophy</div>
          <h2 className="font-display font-bold text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.04] tracking-tight mb-8">
            Engineer by craft,{" "}
            <span className="text-amber-300">interactive builder</span> by drive.
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 glass-panel rounded-2xl p-6 md:p-8 space-y-4">
              <p className="text-base text-slate-100 leading-relaxed">
                {about.intro}
              </p>
              <p className="text-sm text-slate-300 leading-relaxed">
                {about.journey}
              </p>
              <div className="pt-4 border-t border-white/10">
                <div className="tick text-emerald-300 mb-2">
                  Internship Experience
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {about.experienceSummary}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-4">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.16em] text-amber-300 mb-2">
                  <Flame size={14} /> Creative Philosophy
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {about.philosophy}
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.16em] text-sky-300 mb-2">
                  <Sparkles size={14} /> Focus &amp; Interests
                </div>
                <div className="flex flex-wrap gap-2">
                  {about.interests.map((interest) => (
                    <span
                      key={interest}
                      className="px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 font-mono text-[11px] text-slate-200"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.16em] text-emerald-300 mb-2">
                  <Goal size={14} /> Next Milestone
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {about.goals}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Development Journey Timeline */}
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div className="tick text-emerald-300 mb-2 flex items-center gap-2">
                <Compass size={12} /> 05 / Development Journey Timeline
              </div>
              <h3 className="font-display font-bold text-2xl md:text-3xl text-white">
                From Initial Idea to Final Release
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <label
                htmlFor="journey-project-select"
                className="font-mono text-[10px] uppercase tracking-[.16em] text-slate-400"
              >
                Project Pipeline:
              </label>
              <select
                id="journey-project-select"
                value={activeProject?.slug ?? ""}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#0a1020] border border-sky-400/35 font-mono text-xs text-white focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeProject && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              {activeProject.timeline.map((step, i) => (
                <div
                  key={step.stage}
                  className="glass-panel rounded-xl p-4 border border-white/10 hover:border-sky-400/40 transition-colors relative"
                >
                  <div className="font-mono text-[10px] uppercase tracking-[.18em] text-sky-400 mb-1.5">
                    Stage 0{i + 1}
                  </div>
                  <div className="font-bold text-sm text-white mb-2">
                    {step.stage}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {step.note}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
