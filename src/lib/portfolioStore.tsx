import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  defaultPortfolioState,
  type AchievementItem,
  type PortfolioState,
  type ProjectItem,
  type SkillGroup,
  type SocialLinks,
} from "./content";
import {
  fetchPortfolioFromSupabase,
  isSupabaseConfigured,
  savePortfolioToSupabase,
} from "./supabase";

const STORAGE_KEY = "sp_game_portfolio_v1";

interface PortfolioContextValue {
  state: PortfolioState;
  supabaseEnabled: boolean;
  supabaseAccessToken: string | null;
  setSupabaseAccessToken: (token: string | null) => void;
  addProject: (project: ProjectItem) => void;
  updateProject: (project: ProjectItem) => void;
  deleteProject: (id: string) => void;
  updateSkills: (skills: SkillGroup[]) => void;
  addAchievement: (ach: AchievementItem) => void;
  updateAchievement: (ach: AchievementItem) => void;
  deleteAchievement: (id: string) => void;
  updateSocial: (social: SocialLinks) => void;
  resetToDefaults: () => void;
  syncStatus: string | null;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

function loadLocalState(): PortfolioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPortfolioState;
    const parsed = JSON.parse(raw) as Partial<PortfolioState>;
    return {
      profile: { ...defaultPortfolioState.profile, ...(parsed.profile ?? {}) },
      social: { ...defaultPortfolioState.social, ...(parsed.social ?? {}) },
      about: { ...defaultPortfolioState.about, ...(parsed.about ?? {}) },
      skills: Array.isArray(parsed.skills) ? parsed.skills : defaultPortfolioState.skills,
      projects: Array.isArray(parsed.projects) ? parsed.projects : defaultPortfolioState.projects,
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements
        : defaultPortfolioState.achievements,
    };
  } catch {
    return defaultPortfolioState;
  }
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortfolioState>(loadLocalState);
  const [supabaseAccessToken, setSupabaseAccessToken] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const supabaseEnabled = isSupabaseConfigured();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!supabaseEnabled) return;
    let active = true;
    fetchPortfolioFromSupabase().then((remote) => {
      if (active && remote) {
        setState((prev) => ({
          profile: { ...prev.profile, ...remote.profile },
          social: { ...prev.social, ...remote.social },
          about: { ...prev.about, ...remote.about },
          skills: remote.skills ?? prev.skills,
          projects: remote.projects ?? prev.projects,
          achievements: remote.achievements ?? prev.achievements,
        }));
      }
    });
    return () => {
      active = false;
    };
  }, [supabaseEnabled]);

  const commit = (updater: (prev: PortfolioState) => PortfolioState) => {
    setState((prev) => {
      const next = updater(prev);
      if (supabaseEnabled && supabaseAccessToken) {
        savePortfolioToSupabase(next, supabaseAccessToken).then((res) => {
          setSyncStatus(
            res.ok
              ? "Synced to Supabase & local storage"
              : `Saved locally (Supabase sync failed: ${res.error})`
          );
        });
      } else {
        setSyncStatus("Saved locally in browser storage");
      }
      return next;
    });
  };

  return (
    <PortfolioContext.Provider
      value={{
        state,
        supabaseEnabled,
        supabaseAccessToken,
        setSupabaseAccessToken,
        syncStatus,
        addProject: (project) =>
          commit((prev) => ({
            ...prev,
            projects: [project, ...prev.projects],
          })),
        updateProject: (project) =>
          commit((prev) => ({
            ...prev,
            projects: prev.projects.map((p) => (p.id === project.id ? project : p)),
          })),
        deleteProject: (id) =>
          commit((prev) => ({
            ...prev,
            projects: prev.projects.filter((p) => p.id !== id),
          })),
        updateSkills: (skills) =>
          commit((prev) => ({ ...prev, skills })),
        addAchievement: (ach) =>
          commit((prev) => ({
            ...prev,
            achievements: [ach, ...prev.achievements],
          })),
        updateAchievement: (ach) =>
          commit((prev) => ({
            ...prev,
            achievements: prev.achievements.map((a) => (a.id === ach.id ? ach : a)),
          })),
        deleteAchievement: (id) =>
          commit((prev) => ({
            ...prev,
            achievements: prev.achievements.filter((a) => a.id !== id),
          })),
        updateSocial: (social) =>
          commit((prev) => ({ ...prev, social })),
        resetToDefaults: () => {
          localStorage.removeItem(STORAGE_KEY);
          setState(defaultPortfolioState);
          setSyncStatus("Reset to default resume & portfolio data");
        },
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error("usePortfolio must be used inside PortfolioProvider");
  return ctx;
}
