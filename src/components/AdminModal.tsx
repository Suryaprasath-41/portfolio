import { AnimatePresence, motion } from "framer-motion";
import { useState, type FormEvent } from "react";
import {
  Award,
  CheckCircle2,
  FolderPlus,
  Lock,
  LogOut,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  DEFAULT_TIMELINE_STAGES,
  PROJECT_CATEGORIES,
  type ProjectCategory,
  type ProjectItem,
} from "../lib/content";
import { usePortfolio } from "../lib/portfolioStore";
import { signInSupabaseAdmin } from "../lib/supabase";

type AdminTab = "projects" | "skills" | "achievements" | "socials";

const ADMIN_PASSCODE =
  (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined)?.trim() ||
  "sp-admin-2026";

export default function AdminModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    state,
    supabaseEnabled,
    supabaseAccessToken,
    setSupabaseAccessToken,
    addProject,
    updateProject,
    deleteProject,
    updateSkills,
    addAchievement,
    deleteAchievement,
    updateSocial,
    resetToDefaults,
    syncStatus,
  } = usePortfolio();

  const [unlocked, setUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [sbEmail, setSbEmail] = useState("");
  const [sbPassword, setSbPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [tab, setTab] = useState<AdminTab>("projects");

  // Project form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ProjectCategory>("Completed Games");
  const [status, setStatus] = useState<ProjectItem["status"]>("In Development");
  const [description, setDescription] = useState("");
  const [stackText, setStackText] = useState("");
  const [image, setImage] = useState("/uploads/project-cybergame.svg");
  const [screenshotText, setScreenshotText] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [github, setGithub] = useState("");
  const [live, setLive] = useState("");

  // Skill edit state
  const [newSkillGroup, setNewSkillGroup] = useState("");
  const [newSkillItems, setNewSkillItems] = useState("");

  // Achievement form state
  const [achTitle, setAchTitle] = useState("");
  const [achIssuer, setAchIssuer] = useState("");
  const [achPeriod, setAchPeriod] = useState("");
  const [achBadge, setAchBadge] = useState("Milestone");
  const [achDesc, setAchDesc] = useState("");

  // Social form state
  const [socialDraft, setSocialDraft] = useState(state.social);

  const handlePasscodeLogin = (e: FormEvent) => {
    e.preventDefault();
    if (passcodeInput === ADMIN_PASSCODE) {
      setUnlocked(true);
      setAuthError(null);
      setSocialDraft(state.social);
    } else {
      setAuthError("Invalid admin passcode.");
    }
  };

  const handleSupabaseLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    const res = await signInSupabaseAdmin(sbEmail, sbPassword);
    setAuthLoading(false);
    if (res.session) {
      setSupabaseAccessToken(res.session.access_token);
      setUnlocked(true);
      setSocialDraft(state.social);
    } else {
      setAuthError(res.error || "Sign-in failed.");
    }
  };

  const handleCoverUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProject = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    const stack = stackText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const screenshots = screenshotText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = editingId
      ? state.projects.find((p) => p.id === editingId)
      : undefined;

    const nextItem: ProjectItem = {
      id: existing ? existing.id : String(Date.now()),
      slug: title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-"),
      title: title.trim(),
      category,
      tags: [category],
      status,
      stack: stack.length > 0 ? stack : ["TypeScript"],
      description: description.trim(),
      story: existing?.story || description.trim(),
      features: existing?.features || [description.trim()],
      problem: existing?.problem || "Interactive system challenge.",
      solution: existing?.solution || description.trim(),
      architecture: existing?.architecture || (stack.length > 0 ? stack : ["Web Build"]),
      timeline:
        existing?.timeline ||
        DEFAULT_TIMELINE_STAGES.map((stage) => ({
          stage,
          note: `${stage} milestone for ${title.trim()}.`,
        })),
      github: github.trim(),
      live: live.trim(),
      videoUrl: videoUrl.trim() || undefined,
      image: image.trim() || "/uploads/project-cybergame.svg",
      screenshots:
        screenshots.length > 0
          ? screenshots
          : [image.trim() || "/uploads/project-cybergame.svg"],
      accent: existing?.accent ?? "cyan",
      featured: existing?.featured ?? true,
      repoSource: "Admin Dashboard",
    };

    if (existing) {
      updateProject(nextItem);
    } else {
      addProject(nextItem);
    }

    setEditingId(null);
    setTitle("");
    setDescription("");
    setStackText("");
    setScreenshotText("");
    setVideoUrl("");
    setGithub("");
    setLive("");
  };

  const startEditProject = (p: ProjectItem) => {
    setEditingId(p.id);
    setTitle(p.title);
    setCategory(p.category);
    setStatus(p.status);
    setDescription(p.description);
    setStackText(p.stack.join(", "));
    setImage(p.image);
    setScreenshotText(p.screenshots.join(", "));
    setVideoUrl(p.videoUrl || "");
    setGithub(p.github);
    setLive(p.live);
    setTab("projects");
  };

  const handleAddSkillGroup = (e: FormEvent) => {
    e.preventDefault();
    if (!newSkillGroup.trim() || !newSkillItems.trim()) return;
    const items = newSkillItems
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    updateSkills([
      ...state.skills,
      { category: newSkillGroup.trim(), items },
    ]);
    setNewSkillGroup("");
    setNewSkillItems("");
  };

  const handleAddAchievement = (e: FormEvent) => {
    e.preventDefault();
    if (!achTitle.trim() || !achIssuer.trim()) return;
    addAchievement({
      id: `ach-${Date.now()}`,
      title: achTitle.trim(),
      issuer: achIssuer.trim(),
      period: achPeriod.trim() || "2026",
      badge: achBadge.trim() || "Milestone",
      description: achDesc.trim() || achTitle.trim(),
    });
    setAchTitle("");
    setAchIssuer("");
    setAchPeriod("");
    setAchDesc("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-3 md:p-6 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Private Portfolio Admin Dashboard"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            className="relative w-full max-w-[1000px] max-h-[92vh] overflow-y-auto glass-panel rounded-2xl border border-amber-400/35 bg-[#080d1a] p-6 md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10 mb-6">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[.18em] text-amber-300 flex items-center gap-2">
                  <Lock size={13} /> Private Admin Console
                </div>
                <h2 className="text-2xl font-bold text-white mt-1">
                  Manage Games, Skills, Achievements &amp; Links
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {unlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      setUnlocked(false);
                      setSupabaseAccessToken(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 font-mono text-[10px] uppercase tracking-[.14em] text-slate-300 hover:border-rose-400/50"
                  >
                    <LogOut size={12} /> Lock
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:bg-amber-400 hover:text-black transition-colors"
                  aria-label="Close admin console"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {!unlocked ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <form
                  onSubmit={handlePasscodeLogin}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-4"
                >
                  <h3 className="font-bold text-white">Local Admin Passcode</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Unlock local browser persistence (default dev passcode:{" "}
                    <code className="text-amber-300">{ADMIN_PASSCODE}</code>,
                    override via <code className="text-sky-300">VITE_ADMIN_PASSCODE</code>).
                  </p>
                  <input
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter admin passcode"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-400 text-[#040711] font-mono text-xs font-bold uppercase tracking-[.15em]"
                  >
                    Unlock Admin Console
                  </button>
                </form>

                <form
                  onSubmit={handleSupabaseLogin}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-4"
                >
                  <h3 className="font-bold text-white">Supabase Admin Auth</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {supabaseEnabled
                      ? "Sign in with your Supabase Auth account to sync portfolio edits to PostgreSQL."
                      : "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env to enable cloud DB sync."}
                  </p>
                  <input
                    type="email"
                    value={sbEmail}
                    onChange={(e) => setSbEmail(e.target.value)}
                    placeholder="Admin email"
                    disabled={!supabaseEnabled}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-white/15 text-sm text-white disabled:opacity-40"
                  />
                  <input
                    type="password"
                    value={sbPassword}
                    onChange={(e) => setSbPassword(e.target.value)}
                    placeholder="Password"
                    disabled={!supabaseEnabled}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-white/15 text-sm text-white disabled:opacity-40"
                  />
                  <button
                    type="submit"
                    disabled={!supabaseEnabled || authLoading}
                    className="w-full py-2.5 rounded-xl border border-sky-400/40 bg-sky-400/15 font-mono text-xs font-bold uppercase tracking-[.15em] text-sky-200 disabled:opacity-40"
                  >
                    {authLoading ? "Signing in…" : "Sign in via Supabase"}
                  </button>
                </form>

                {authError && (
                  <p className="md:col-span-2 text-xs text-rose-400">{authError}</p>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {/* Status + Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "projects", label: "Projects", icon: FolderPlus },
                        { id: "skills", label: "Skills", icon: Wrench },
                        { id: "achievements", label: "Achievements", icon: Award },
                        { id: "socials", label: "Social Links", icon: Share2 },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-mono text-[11px] uppercase tracking-[.14em] border ${
                          tab === t.id
                            ? "bg-sky-400 text-[#040711] border-sky-400 font-bold"
                            : "border-white/15 text-slate-300"
                        }`}
                      >
                        <t.icon size={13} /> {t.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={resetToDefaults}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-400/35 text-rose-300 font-mono text-[10px] uppercase tracking-[.14em] hover:bg-rose-500/15"
                  >
                    <RotateCcw size={12} /> Reset Defaults
                  </button>
                </div>

                {syncStatus && (
                  <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 text-xs text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 size={14} /> {syncStatus}
                    {supabaseAccessToken ? " (Authenticated)" : ""}
                  </div>
                )}

                {tab === "projects" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={handleSaveProject}
                      className="lg:col-span-6 rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-3"
                    >
                      <h3 className="font-bold text-white">
                        {editingId ? "Edit Project" : "Add New Game / Project"}
                      </h3>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Game or project title"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <select
                          value={category}
                          onChange={(e) =>
                            setCategory(e.target.value as ProjectCategory)
                          }
                          className="px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        >
                          {PROJECT_CATEGORIES.filter((c) => c !== "All").map(
                            (c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            )
                          )}
                        </select>
                        <select
                          value={status}
                          onChange={(e) =>
                            setStatus(e.target.value as ProjectItem["status"])
                          }
                          className="px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        >
                          <option value="Completed Games">Live</option>
                          <option value="Playable">Playable</option>
                          <option value="In Development">In Development</option>
                          <option value="Open Source">Open Source</option>
                        </select>
                      </div>
                      <textarea
                        rows={3}
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Short description"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <input
                        type="text"
                        value={stackText}
                        onChange={(e) => setStackText(e.target.value)}
                        placeholder="Technologies (comma-separated, e.g. TypeScript, Canvas, Node.js)"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                      />
                      <div className="space-y-1.5">
                        <label className="block font-mono text-[10px] uppercase tracking-[.14em] text-slate-400">
                          Cover Image URL or Upload File
                        </label>
                        <input
                          type="text"
                          value={image}
                          onChange={(e) => setImage(e.target.value)}
                          placeholder="Cover image URL"
                          className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                          className="text-xs text-slate-300"
                        />
                      </div>
                      <input
                        type="text"
                        value={screenshotText}
                        onChange={(e) => setScreenshotText(e.target.value)}
                        placeholder="Screenshot URLs (comma-separated)"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        placeholder="Gameplay video URL (optional)"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="url"
                          value={github}
                          onChange={(e) => setGithub(e.target.value)}
                          placeholder="GitHub URL"
                          className="px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        />
                        <input
                          type="url"
                          value={live}
                          onChange={(e) => setLive(e.target.value)}
                          placeholder="Play / Live URL"
                          className="px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-sky-400 text-[#040711] font-mono text-xs font-bold uppercase tracking-[.15em] inline-flex items-center justify-center gap-2"
                      >
                        <Save size={14} />{" "}
                        {editingId ? "Update Project" : "Add Project to Board"}
                      </button>
                    </form>

                    <div className="lg:col-span-6 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                      {state.projects.map((p) => (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-semibold text-sm text-white">
                              {p.title}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {p.category} · {p.status}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditProject(p)}
                              className="px-2.5 py-1 rounded border border-white/20 font-mono text-[10px] text-sky-300"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProject(p.id)}
                              className="p-1.5 rounded border border-rose-400/30 text-rose-300 hover:bg-rose-500/20"
                              aria-label={`Delete ${p.title}`}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "skills" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <form
                      onSubmit={handleAddSkillGroup}
                      className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-3"
                    >
                      <h3 className="font-bold text-white">Add Skill Category</h3>
                      <input
                        type="text"
                        value={newSkillGroup}
                        onChange={(e) => setNewSkillGroup(e.target.value)}
                        placeholder="Category name (e.g. Shaders & Audio)"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <input
                        type="text"
                        value={newSkillItems}
                        onChange={(e) => setNewSkillItems(e.target.value)}
                        placeholder="Skills (comma-separated)"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-sky-400 text-[#040711] font-mono text-xs font-bold uppercase tracking-[.15em]"
                      >
                        Add Skill Group
                      </button>
                    </form>

                    <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
                      {state.skills.map((g) => (
                        <div
                          key={g.category}
                          className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start justify-between gap-3"
                        >
                          <div>
                            <div className="font-semibold text-sm text-white">
                              {g.category}
                            </div>
                            <div className="text-xs text-slate-300 mt-1">
                              {g.items.join(", ")}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateSkills(
                                state.skills.filter(
                                  (item) => item.category !== g.category
                                )
                              )
                            }
                            className="p-1.5 rounded border border-rose-400/30 text-rose-300"
                            aria-label={`Remove ${g.category}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "achievements" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <form
                      onSubmit={handleAddAchievement}
                      className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-3"
                    >
                      <h3 className="font-bold text-white">Add Achievement</h3>
                      <input
                        type="text"
                        value={achTitle}
                        onChange={(e) => setAchTitle(e.target.value)}
                        placeholder="Title"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <input
                        type="text"
                        value={achIssuer}
                        onChange={(e) => setAchIssuer(e.target.value)}
                        placeholder="Issuer / Organization"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={achPeriod}
                          onChange={(e) => setAchPeriod(e.target.value)}
                          placeholder="Year / Period"
                          className="px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={achBadge}
                          onChange={(e) => setAchBadge(e.target.value)}
                          placeholder="Badge label"
                          className="px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={achDesc}
                        onChange={(e) => setAchDesc(e.target.value)}
                        placeholder="Summary"
                        className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-sm text-white"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-amber-400 text-[#040711] font-mono text-xs font-bold uppercase tracking-[.15em]"
                      >
                        Add Achievement
                      </button>
                    </form>

                    <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
                      {state.achievements.map((a) => (
                        <div
                          key={a.id}
                          className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start justify-between gap-3"
                        >
                          <div>
                            <div className="font-semibold text-sm text-white">
                              {a.title}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {a.issuer} · {a.period}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteAchievement(a.id)}
                            className="p-1.5 rounded border border-rose-400/30 text-rose-300"
                            aria-label={`Delete ${a.title}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "socials" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateSocial(socialDraft);
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-white/[0.03] border border-white/10 p-5"
                  >
                    {(
                      [
                        ["email", "Email"],
                        ["phone", "Phone"],
                        ["location", "Location"],
                        ["github", "GitHub URL"],
                        ["linkedin", "LinkedIn URL"],
                        ["portfolio", "Portfolio URL"],
                        ["itch", "Itch.io URL (optional)"],
                        ["steam", "Steam URL (optional)"],
                        ["youtube", "YouTube URL (optional)"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="block font-mono text-[10px] uppercase tracking-[.14em] text-slate-400 mb-1">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={socialDraft[key]}
                          onChange={(e) =>
                            setSocialDraft((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#050811] border border-white/15 text-xs text-white"
                        />
                      </div>
                    ))}
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-sky-400 text-[#040711] font-mono text-xs font-bold uppercase tracking-[.15em]"
                      >
                        Save Social Links
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
