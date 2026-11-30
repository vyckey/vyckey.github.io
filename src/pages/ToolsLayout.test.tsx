import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import ToolsLayout from './ToolsLayout';

function renderLayout(path = '/tools/timestamp') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/tools" element={<ToolsLayout />}>
          <Route path=":tool" element={<div>tool content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('ToolsLayout navigation', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN');
  });

  it('groups tools into category-level menu entries', () => {
    renderLayout();

    [
      '时间日期',
      '文本处理',
      '编码与加密',
      '数据格式',
      '网络工具',
      '生成器',
      '设计与颜色',
      '速查参考',
    ].forEach(label => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it('highlights the category that contains the current tool', () => {
    renderLayout();

    expect(screen.getByText('时间日期').closest('li')).toHaveClass(
      'ant-menu-submenu-selected'
    );
    expect(screen.getByText('网络工具').closest('li')).not.toHaveClass(
      'ant-menu-submenu-selected'
    );
  });
});
