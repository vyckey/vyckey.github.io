import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { useNavStore } from '../store/navStore';
import Homepage from './Homepage';

function renderHomepage(entry = '/') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Homepage />
    </MemoryRouter>
  );
}

describe('Homepage quick navigation tab', () => {
  beforeEach(async () => {
    localStorage.clear();
    useNavStore.setState({ items: [], groups: [] });
    await i18n.changeLanguage('zh-CN');
  });

  it('switches from the profile tab to quick navigation', async () => {
    const user = userEvent.setup();
    renderHomepage();

    expect(
      screen.getByRole('heading', { name: /你好，我是/ })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: /快捷导航/ }));

    expect(await screen.findByPlaceholderText(/搜索标题/)).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /你好，我是/ })
    ).not.toBeInTheDocument();
  });

  it('restores the quick navigation tab from the URL', () => {
    renderHomepage('/?tab=nav');

    expect(screen.getByPlaceholderText(/搜索标题/)).toBeInTheDocument();
  });
});
