import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { Printer, X, ExternalLink, Mail, Phone, MapPin } from "lucide-react";
import { education, languages } from "../lib/content";
import { usePortfolio } from "../lib/portfolioStore";

export default function ResumeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state } = usePortfolio();
  const { profile, social, skills, projects, achievements, about } = state;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, onClose]);

  const resumeProjects = projects.slice(0, 4);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-3 md:p-6 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Resume — Suryaprasath P"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            className="relative w-full max-w-[880px] max-h-[92vh] overflow-y-auto bg-white text-[#0b0b0d] border border-black/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-3.5 bg-[#060913] text-white border-b border-white/10">
              <div className="font-mono text-[11px] uppercase tracking-[.18em] text-sky-400">
                Curriculum Vitae · {profile.name}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-amber-400 text-[#0b0b0d] font-mono text-[11px] font-bold uppercase tracking-[.15em] hover:bg-white transition-colors"
                >
                  <Printer size={13} />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full border border-white/25 flex items-center justify-center hover:bg-white hover:text-[#0b0b0d] transition-colors"
                  aria-label="Close resume"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="resume-printable p-6 sm:p-10 md:p-12 space-y-6 text-[13.5px] leading-relaxed">
              <header className="border-b-2 border-[#0b0b0d] pb-5 text-center">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight uppercase">
                  {profile.name}
                </h2>
                <p className="text-[14px] font-medium text-[#0284c7] mt-1">
                  {profile.role}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-black/75 font-mono">
                  <a href={`mailto:${social.email}`} className="inline-flex items-center gap-1 hover:underline">
                    <Mail size={12} /> {social.email}
                  </a>
                  <span className="inline-flex items-center gap-1">
                    <Phone size={12} /> {social.phone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {social.location}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11.5px] font-mono text-[#0284c7]">
                  <a href={social.portfolio} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    {social.portfolio.replace(/^https?:\/\//, "")} <ExternalLink size={10} />
                  </a>
                  <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    linkedin.com/in/suryaprasath-palaniappan <ExternalLink size={10} />
                  </a>
                  <a href={social.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    github.com/Suryaprasath-41 <ExternalLink size={10} />
                  </a>
                </div>
              </header>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-[.2em] font-bold border-b border-black/20 pb-1 mb-2">
                  Professional Summary
                </h3>
                <p className="text-black/85">{profile.summary}</p>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-[.2em] font-bold border-b border-black/20 pb-1 mb-2">
                  Technical Skills
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {skills.map((group) => (
                    <div key={group.category}>
                      <span className="font-semibold">{group.category}:</span>{" "}
                      <span className="text-black/80">{group.items.join(", ")}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-[.2em] font-bold border-b border-black/20 pb-1 mb-2">
                  Work Experience
                </h3>
                <p className="text-black/85">{about.experienceSummary}</p>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-[.2em] font-bold border-b border-black/20 pb-1 mb-2">
                  Featured Builds &amp; Games
                </h3>
                <div className="space-y-2.5">
                  {resumeProjects.map((p) => (
                    <div key={p.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="font-semibold">
                          {p.title}{" "}
                          <span className="font-mono text-[11px] font-normal text-black/60">
                            — {p.stack.join(", ")}
                          </span>
                        </div>
                      </div>
                      <p className="text-black/80 mt-0.5">{p.description}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="font-mono text-[11px] uppercase tracking-[.2em] font-bold border-b border-black/20 pb-1 mb-2">
                  Education
                </h3>
                <div className="space-y-1.5">
                  {education.map((e) => (
                    <div key={e.school} className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="font-semibold">{e.degree}</span> —{" "}
                        <span className="text-black/80">{e.school}</span>
                      </div>
                      <div className="font-mono text-[11.5px] text-black/70">
                        {e.scoreLabel}: {e.score} | {e.period}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-black/15">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[.15em] font-bold">
                    Achievements:{" "}
                  </span>
                  <span className="text-black/85">
                    {achievements.slice(0, 4).map((a) => `${a.title} (${a.issuer})`).join(" | ")}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[.15em] font-bold">
                    Languages:{" "}
                  </span>
                  <span className="text-black/85">{languages.join(", ")}</span>
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
