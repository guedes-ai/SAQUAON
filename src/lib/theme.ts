import { useSyncExternalStore } from 'react';

export type Theme = 'claro' | 'escuro';

const STORAGE_KEY = 'saquaon:tema';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const readStored = (): Theme | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'claro' || value === 'escuro' ? value : null;
  } catch {
    return null;
  }
};

const systemTheme = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches ? 'escuro' : 'claro';

let current: Theme = readStored() ?? systemTheme();
const listeners = new Set<() => void>();

const apply = (theme: Theme) => {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'escuro');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'escuro' ? '#062B49' : '#003B69');
};

const emit = () => listeners.forEach((l) => l());

export const setTheme = (theme: Theme) => {
  current = theme;
  apply(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  emit();
};

if (typeof window !== 'undefined') {
  apply(current);
  window.matchMedia?.(DARK_QUERY).addEventListener('change', () => {
    if (readStored()) return;
    current = systemTheme();
    apply(current);
    emit();
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, () => current, () => 'claro' as Theme);
  return { theme, setTheme, toggle: () => setTheme(theme === 'escuro' ? 'claro' : 'escuro') };
};
