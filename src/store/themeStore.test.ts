import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY, useThemeStore } from './themeStore';

describe('themeStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    useThemeStore.setState({ mode: 'light' });
  });

  it('toggles between light and dark', () => {
    expect(useThemeStore.getState().mode).toBe('light');

    useThemeStore.getState().toggleMode();
    expect(useThemeStore.getState().mode).toBe('dark');

    useThemeStore.getState().toggleMode();
    expect(useThemeStore.getState().mode).toBe('light');
  });

  it('sets the mode explicitly', () => {
    useThemeStore.getState().setMode('dark');
    expect(useThemeStore.getState().mode).toBe('dark');
  });

  it('persists the selected mode', () => {
    useThemeStore.getState().setMode('dark');

    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string).state.mode).toBe('dark');
  });
});
