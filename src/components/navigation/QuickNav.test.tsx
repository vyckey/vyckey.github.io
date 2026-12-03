import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { useNavStore } from '../../store/navStore';
import QuickNav from './QuickNav';

function renderQuickNav() {
  return render(
    <MemoryRouter>
      <QuickNav />
    </MemoryRouter>
  );
}

describe('QuickNav', () => {
  beforeEach(async () => {
    localStorage.clear();
    useNavStore.setState({ items: [], groups: [] });
    await i18n.changeLanguage('zh-CN');
  });

  it('shows the empty state', () => {
    renderQuickNav();

    expect(screen.getByText('还没有添加任何链接')).toBeInTheDocument();
    expect(
      screen.getByText('添加第一个链接，或从 JSON 文件导入')
    ).toBeInTheDocument();
  });

  it('adds a link from the editor', async () => {
    const user = userEvent.setup();
    renderQuickNav();

    await user.click(screen.getAllByRole('button', { name: /添加链接/ })[0]);
    await user.type(await screen.findByLabelText('标题'), 'GitHub');
    await user.type(screen.getByLabelText('网址'), 'github.com');
    await user.click(screen.getByRole('button', { name: /保\s*存/ }));

    expect(await screen.findByText('GitHub')).toBeInTheDocument();
    expect(screen.getByText('github.com')).toBeInTheDocument();
    expect(useNavStore.getState().items).toHaveLength(1);
    expect(useNavStore.getState().items[0].url).toBe('https://github.com/');
  });

  it('filters links with search', async () => {
    const user = userEvent.setup();
    useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });
    useNavStore
      .getState()
      .addItem({ title: 'MDN', url: 'https://developer.mozilla.org' });
    renderQuickNav();

    await user.type(screen.getByPlaceholderText(/搜索标题/), 'mdn');

    expect(screen.getByText('MDN')).toBeInTheDocument();
    expect(screen.queryByText('GitHub')).not.toBeInTheDocument();
    expect(screen.getByText('找到 1 个链接')).toBeInTheDocument();
  });

  it('shows pinned links in a dedicated tab', async () => {
    const user = userEvent.setup();
    useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });
    renderQuickNav();

    expect(
      screen.queryByRole('tab', { name: /常驻栏/ })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '更多操作' }));
    await user.click(await screen.findByText('固定到常驻栏'));

    const tab = await screen.findByRole('tab', { name: /常驻栏/ });
    expect(useNavStore.getState().items[0].pinned).toBe(true);

    await user.click(tab);
    expect(screen.getByText('GitHub')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '更多操作' }));
    await user.click(await screen.findByText('取消固定'));

    expect(useNavStore.getState().items[0].pinned).toBe(false);
    expect(
      screen.queryByRole('tab', { name: /常驻栏/ })
    ).not.toBeInTheDocument();
  });

  it('switches groups with tabs', async () => {
    const user = userEvent.setup();
    useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com', group: '开发' });
    useNavStore.getState().addItem({
      title: 'Figma',
      url: 'https://figma.com',
      group: '设计',
    });
    renderQuickNav();

    expect(screen.getByRole('tab', { name: /全部/ })).toBeInTheDocument();
    expect(screen.getByText('GitHub')).toBeInTheDocument();
    expect(screen.getByText('Figma')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /设计/ }));

    expect(screen.getByText('Figma')).toBeInTheDocument();
    expect(screen.queryByText('GitHub')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /开发/ }));

    expect(screen.getByText('GitHub')).toBeInTheDocument();
    expect(screen.queryByText('Figma')).not.toBeInTheDocument();
  });

  it('creates an empty group and deletes it', async () => {
    const user = userEvent.setup();
    useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com', group: '开发' });
    useNavStore
      .getState()
      .addItem({ title: 'Figma', url: 'https://figma.com', group: '文档' });
    renderQuickNav();

    await user.click(screen.getByRole('button', { name: '新建分组' }));
    await user.type(
      screen.getByPlaceholderText('例如：开发、设计、学习'),
      '设计'
    );
    await user.click(screen.getByRole('button', { name: '创建分组' }));

    expect(useNavStore.getState().groups).toEqual(['开发', '文档', '设计']);
    expect(screen.getByRole('tab', { name: /设计/ })).toBeInTheDocument();
    expect(screen.getByText('这个分组还没有链接')).toBeInTheDocument();

    const tab = screen.getByRole('tab', { name: /设计/ });
    await user.click(within(tab).getByRole('button', { name: '删除分组' }));
    await user.click(await screen.findByRole('button', { name: /^删\s*除$/ }));

    expect(useNavStore.getState().groups).toEqual(['开发', '文档']);
    expect(screen.queryByRole('tab', { name: /设计/ })).not.toBeInTheDocument();
  });
});
