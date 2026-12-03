import { describe, expect, it } from 'vitest';
import {
  createDefaultNavGroups,
  createDefaultNavItems,
  createNavItem,
  getNavGroupNames,
  getNavHostname,
  getNavInitial,
  groupNavItems,
  matchesNavQuery,
  mergeNavItems,
  moveNavItem,
  moveNavItemBy,
  normalizeNavUrl,
  parseNavFile,
  serializeNavFile,
  sortNavItems,
  type NavItem,
} from './nav';

function makeItem(overrides: Partial<NavItem> = {}): NavItem {
  return {
    id: 'item-1',
    title: 'GitHub',
    url: 'https://github.com/',
    icon: { type: 'letter' },
    pinned: false,
    order: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('normalizeNavUrl', () => {
  it('adds a protocol to bare hosts', () => {
    expect(normalizeNavUrl('example.com')).toEqual({
      url: 'https://example.com/',
    });
  });

  it('keeps internal paths', () => {
    expect(normalizeNavUrl('/tools/json')).toEqual({ url: '/tools/json' });
  });

  it('allows mailto links', () => {
    expect(normalizeNavUrl('mailto:hello@example.com')).toEqual({
      url: 'mailto:hello@example.com',
    });
  });

  it('rejects unsafe or invalid protocols', () => {
    expect(normalizeNavUrl('javascript:alert(1)')).toEqual({
      error: 'invalid',
    });
    expect(normalizeNavUrl('//evil.example')).toEqual({ error: 'invalid' });
    expect(normalizeNavUrl('')).toEqual({ error: 'empty' });
  });
});

describe('display helpers', () => {
  it('strips www from hostnames', () => {
    expect(getNavHostname('https://www.example.com/path')).toBe('example.com');
    expect(getNavHostname('/tools/json')).toBe('');
    expect(getNavHostname('mailto:hello@example.com')).toBe(
      'hello@example.com'
    );
  });

  it('uses the first character for letter icons', () => {
    expect(getNavInitial('GitHub')).toBe('G');
    expect(getNavInitial('  工具 ')).toBe('工');
    expect(getNavInitial('')).toBe('?');
  });
});

describe('search and grouping', () => {
  const items = [
    makeItem({ id: 'a', title: 'GitHub', group: '开发', order: 0 }),
    makeItem({
      id: 'b',
      title: 'MDN',
      url: 'https://developer.mozilla.org/',
      description: 'Web docs',
      order: 1,
    }),
    makeItem({
      id: 'c',
      title: 'Figma',
      url: 'https://figma.com/',
      group: '设计',
      order: 2,
    }),
  ];

  it('matches multiple tokens across fields', () => {
    expect(matchesNavQuery(items[0], 'github 开发')).toBe(true);
    expect(matchesNavQuery(items[1], 'web docs')).toBe(true);
    expect(matchesNavQuery(items[2], 'github')).toBe(false);
  });

  it('groups items while preserving order', () => {
    const groups = groupNavItems(items);
    expect(groups.map(group => group.name)).toEqual([
      '开发',
      '设计',
      undefined,
    ]);
    expect(groups[2].items.map(item => item.id)).toEqual(['b']);
  });

  it('collects group names in display order', () => {
    expect(getNavGroupNames(items)).toEqual(['开发', '设计']);
    expect(getNavGroupNames(items, ['空分组', '开发'])).toEqual([
      '空分组',
      '开发',
      '设计',
    ]);
  });

  it('keeps empty explicit groups in the tab order', () => {
    const groups = groupNavItems(items, ['空分组', '开发']);

    expect(groups.map(group => group.name)).toEqual([
      '空分组',
      '开发',
      '设计',
      undefined,
    ]);
    expect(groups[0].items).toEqual([]);
  });
});

describe('reordering', () => {
  const items = [
    makeItem({ id: 'a', order: 0, group: 'dev' }),
    makeItem({ id: 'b', order: 1, group: 'dev' }),
    makeItem({ id: 'c', order: 2, group: 'design' }),
  ];

  it('moves an item and adopts the target group', () => {
    const next = moveNavItem(items, 'a', 'c');
    expect(next.map(item => item.id)).toEqual(['b', 'a', 'c']);
    expect(next.find(item => item.id === 'a')?.group).toBe('design');
    expect(next.map(item => item.order)).toEqual([0, 1, 2]);
  });

  it('moves an item within its own group', () => {
    const next = moveNavItemBy(items, 'a', 1);
    expect(next.map(item => item.id)).toEqual(['b', 'a', 'c']);
  });

  it('does not move past the end of a group', () => {
    const next = moveNavItemBy(items, 'c', 1);
    expect(next.map(item => item.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('import and export', () => {
  const items = [
    makeItem({ id: 'a', title: 'GitHub', order: 0 }),
    makeItem({
      id: 'b',
      title: 'MDN',
      url: 'https://developer.mozilla.org/',
      order: 1,
    }),
  ];

  it('round-trips an exported file', () => {
    const text = serializeNavFile(items);
    const parsed = JSON.parse(text);
    expect(parsed.app).toBe('vyckey-quick-nav');
    expect(parsed.items).toHaveLength(2);

    const result = parseNavFile(text);
    expect(result.errors).toEqual([]);
    expect(result.items.map(item => item.id)).toEqual(['a', 'b']);
  });

  it('accepts a bare array and skips duplicates', () => {
    const result = parseNavFile(
      JSON.stringify([
        { title: 'A', url: 'https://a.example/' },
        { title: 'A again', url: 'https://a.example/' },
        { title: '', url: 'https://bad.example/' },
      ])
    );

    expect(result.total).toBe(3);
    expect(result.items).toHaveLength(1);
    expect(result.duplicates).toBe(1);
    expect(result.invalid).toBe(1);
  });

  it('reports malformed files', () => {
    expect(parseNavFile('not json').errors).toEqual(['json']);
    expect(parseNavFile('{}').errors).toEqual(['shape']);
  });

  it('merges new URLs and skips existing ones', () => {
    const merged = mergeNavItems(items, [
      makeItem({ id: 'c', title: 'New', url: 'https://new.example/' }),
      makeItem({ id: 'd', title: 'Dup', url: 'https://github.com/' }),
    ]);

    expect(merged.map(item => item.id)).toEqual(['a', 'b', 'c']);
    expect(merged[2].order).toBe(2);
  });
});

describe('default items', () => {
  it('ships unique, valid starter links in order', () => {
    const items = createDefaultNavItems();

    expect(items.length).toBeGreaterThanOrEqual(8);
    expect(new Set(items.map(item => item.id)).size).toBe(items.length);
    expect(new Set(items.map(item => item.url.toLowerCase())).size).toBe(
      items.length
    );
    expect(items.filter(item => item.pinned).length).toBeGreaterThan(0);
    expect(items.some(item => item.url.startsWith('/'))).toBe(true);

    items.forEach((item, index) => {
      expect(item.order).toBe(index);
      expect(item.title).not.toBe('');
      expect('url' in normalizeNavUrl(item.url)).toBe(true);
    });

    const groups = createDefaultNavGroups();
    expect(groups).toEqual(['代码托管', '文档', '社区', '开发工具']);
    expect(new Set(items.map(item => item.group))).toEqual(new Set(groups));
  });
});

describe('createNavItem and sort', () => {
  it('normalizes input and trims text', () => {
    const item = createNavItem(
      {
        title: '  GitHub  ',
        url: 'github.com',
        group: '  Dev  ',
        description: '  Code  ',
      },
      3
    );

    expect(item.title).toBe('GitHub');
    expect(item.url).toBe('https://github.com/');
    expect(item.group).toBe('Dev');
    expect(item.description).toBe('Code');
    expect(item.order).toBe(3);
  });

  it('sorts by order', () => {
    const sorted = sortNavItems([
      makeItem({ id: 'b', order: 2 }),
      makeItem({ id: 'a', order: 1 }),
    ]);
    expect(sorted.map(item => item.id)).toEqual(['a', 'b']);
  });
});
