import { motion } from "framer-motion";
import { ExternalLink, Gamepad2, Github, Info, Keyboard } from "lucide-react";
import { usePortfolio } from "../lib/portfolioStore";
import type { ProjectItem } from "../lib/content";
import CarArena from "./CarArena";

export default function GameShowcase({
  onSelectProject,
}: {
  onSelectProject: (project: ProjectItem) => void;
}) {
  const { state } = usePortfolio();

  const jumpToSection = (href: string) => {
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const featuredGames = state.projects.filter(
    (p) =>
      p.slug !== "neon-circuit-drive-portfolio" &&
      (p.playableInBrowser ||
        p.category === "Completed Games" ||
        p.category === "2D Games" ||
        p.category === "Game Jams" ||
        p.category === "Prototypes")
  );

  return (
    <section
      id="showcase"
      className="section relative bg-[var(--color-paper)] border-t border-[var(--color-line)] overflow-hidden"
    >
      <div className="absolute inset-0 bg-cyber-grid opacity-55 pointer-events-none" />
      <div className="relative max-w-[1400px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <div>
            <div className="tick text-sky-400 mb-3">
              — 01 / Interactive Game Showcase
            </div>
            <h2 className="font-display font-bold text-[clamp(2rem,4.5vw,3.6rem)] leading-[1.02] tracking-tight">
              Playable <span className="text-sky-400">Car Arena</span> &amp;
              Live Builds
            </h2>
          </div>
          <p className="text-sm text-slate-300 max-w-[460px] leading-relaxed">
            Drive directly through Suryaprasath&apos;s portfolio circuit below, or
            launch deployed interactive builds from the arcade roster.
          </p>
        </div>

        {/* Main Playable Car Game */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <CarArena onInspectSection={jumpToSection} />
        </motion.div>

        {/* Secondary Interactive / Playable Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuredGames.slice(0, 4).map((game) => (
            <div
              key={game.id}
              className="glass-panel rounded-2xl overflow-hidden border border-white/10 hover:border-sky-400/40 transition-colors flex flex-col sm:flex-row"
            >
              <div className="sm:w-48 shrink-0 bg-[#080d1a] relative aspect-[16/10] sm:aspect-auto">
                <img
                  src={game.image}
                  alt={game.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-sky-300 font-mono text-[10px] uppercase tracking-[.14em]">
                  {game.status}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.15em] text-amber-300 mb-1">
                  <Gamepad2 size={12} /> {game.category}
                </div>
                <h3 className="text-lg font-bold text-white mb-1.5">
                  {game.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed mb-3">
                  {game.description}
                </p>

                {game.controlsHint && (
                  <div className="mb-3 px-2.5 py-1.5 rounded bg-white/[0.04] border border-white/10 flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                    <Keyboard size={12} className="shrink-0 text-sky-400" />
                    <span>{game.controlsHint}</span>
                  </div>
                )}

                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  {game.live && (
                    <a
                      href={game.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-400 text-[#040711] font-mono text-[10px] font-bold uppercase tracking-[.14em] hover:bg-amber-400 transition-colors"
                    >
                      Play External Build <ExternalLink size={11} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectProject(game)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/15 font-mono text-[10px] uppercase tracking-[.14em] text-slate-200 hover:border-sky-400/50 transition-colors"
                  >
                    <Info size={11} /> Details
                  </button>
                  {game.github && (
                    <a
                      href={game.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/15 font-mono text-[10px] uppercase tracking-[.14em] text-slate-200 hover:border-white/40 transition-colors"
                    >
                      <Github size={11} /> Code
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
