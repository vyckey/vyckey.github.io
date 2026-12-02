import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'vyckey.theme';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

function readStoredMode(raw: string | null): ThemeMode | null {
  if (!raw) {
    return null;
  }

  // Current format written by zustand's persist middleware.
  try {
    const parsed = JSON.parse(raw) as { state?: { mode?: unknown } };
    if (parsed.state?.mode === 'light' || parsed.state?.mode === 'dark') {
      return parsed.state.mode;
    }
  } catch {
    // Older versions stored the plain string; fall through.
  }

  return raw === 'light' || raw === 'dark' ? raw : null;
}

/**
 * Resolve the initial mode. `index.html` applies the same logic before the
 * bundle loads so the first paint already uses the right palette.
 */
export function resolveInitialThemeMode(): ThemeMode {
  const bootstrapped = document.documentElement.dataset.theme;
  if (bootstrapped === 'light' || bootstrapped === 'dark') {
    return bootstrapped;
  }

  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode); fall back to the system.
  }

  const storedMode = readStoredMode(stored);
  if (storedMode) {
    return storedMode;
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export const useThemeStore = create<ThemeState>()(
  persist(
    set => ({
      mode: resolveInitialThemeMode(),
      setMode: mode => set({ mode }),
      toggleMode: () =>
        set(state => ({ mode: state.mode === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: THEME_STORAGE_KEY,
      partialize: state => ({ mode: state.mode }),
    }
  )
);
