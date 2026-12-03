import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { TOOL_CATEGORIES, useTools } from './tools';

describe('tool registry groups', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('zh-CN');
  });

  it('builds menu groups in category order', () => {
    const { result } = renderHook(() => useTools());

    expect(result.current.menuGroups.map(group => group.category)).toEqual(
      TOOL_CATEGORIES.filter(category =>
        result.current.tools.some(
          tool => tool.category === category && tool.inMenu !== false
        )
      )
    );
  });

  it('keeps inMenu: false tools out of the menu but in the index', () => {
    const { result } = renderHook(() => useTools());

    const generator = result.current.menuGroups.find(
      group => group.category === 'generator'
    );
    const menuKeys = result.current.menuGroups.flatMap(group =>
      group.items.map(tool => tool.key)
    );

    expect(generator?.items.map(tool => tool.key)).toEqual([
      'qrcode',
      'barcode',
      'uuid',
    ]);
    expect(menuKeys).not.toContain('password');
    expect(result.current.tools.map(tool => tool.key)).toContain('password');
  });
});
