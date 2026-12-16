import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'paper' | 'noir';

const THEME_STORAGE_KEY = 'grynd_theme';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'paper';
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'noir' || attr === 'paper') return attr;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'noir' ? 'noir' : 'paper';
  } catch {
    return 'paper';
  }
}

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'noir' ? '#121110' : '#F2ECE0');
  }
  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleMeta) {
    appleMeta.setAttribute('content', theme === 'noir' ? 'black-translucent' : 'default');
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    applyThemeToDom(next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'paper' ? 'noir' : 'paper');
  }, [theme, setTheme]);

  return {
    theme,
    setTheme,
    toggleTheme,
  };
}
