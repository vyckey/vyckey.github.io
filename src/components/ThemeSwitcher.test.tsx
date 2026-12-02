import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { useThemeStore } from '../store/themeStore';
import ThemeSwitcher from './ThemeSwitcher';

describe('ThemeSwitcher', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN');
    useThemeStore.setState({ mode: 'light' });
  });

  it('switches from light to dark', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitcher />);

    await user.click(screen.getByRole('button', { name: '切换到深色模式' }));

    expect(useThemeStore.getState().mode).toBe('dark');
    expect(
      screen.getByRole('button', { name: '切换到浅色模式' })
    ).toBeInTheDocument();
  });
});
