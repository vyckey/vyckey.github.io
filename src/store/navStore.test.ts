import { beforeEach, describe, expect, it } from 'vitest';
import { NAV_STORAGE_KEY, useNavStore } from './navStore';
import { createNavItem } from '../utils/nav';

function resetStore() {
  localStorage.clear();
  useNavStore.setState({ items: [], groups: [] });
}

describe('navStore', () => {
  beforeEach(resetStore);

  it('ships default links for a fresh install', () => {
    const initial = useNavStore.getInitialState();

    expect(initial.items.length).toBeGreaterThan(0);
    expect(initial.items.some(item => item.pinned)).toBe(true);
    expect(initial.groups.length).toBeGreaterThan(0);
  });

  it('adds items with increasing order', () => {
    const first = useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });
    const second = useNavStore
      .getState()
      .addItem({ title: 'MDN', url: 'https://developer.mozilla.org' });

    expect(useNavStore.getState().items).toHaveLength(2);
    expect(first.order).toBe(0);
    expect(second.order).toBe(1);
  });

  it('updates and removes items', () => {
    const item = useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });

    useNavStore.getState().updateItem(item.id, {
      title: 'GitHub Home',
      group: 'Dev',
      pinned: true,
    });

    const updated = useNavStore.getState().items[0];
    expect(updated.title).toBe('GitHub Home');
    expect(updated.group).toBe('Dev');
    expect(updated.pinned).toBe(true);

    useNavStore.getState().removeItem(item.id);
    expect(useNavStore.getState().items).toHaveLength(0);
  });

  it('clears optional fields when the editor submits empty values', () => {
    const item = useNavStore.getState().addItem({
      title: 'GitHub',
      url: 'https://github.com',
      group: 'Dev',
      description: 'Code',
    });

    useNavStore.getState().updateItem(item.id, {
      title: 'GitHub',
      url: 'https://github.com',
      group: undefined,
      description: undefined,
    });

    const updated = useNavStore.getState().items[0];
    expect(updated.group).toBeUndefined();
    expect(updated.description).toBeUndefined();
  });

  it('toggles pins', () => {
    const item = useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });

    useNavStore.getState().togglePin(item.id);
    expect(useNavStore.getState().items[0].pinned).toBe(true);
    useNavStore.getState().togglePin(item.id);
    expect(useNavStore.getState().items[0].pinned).toBe(false);
  });

  it('reorders and moves items between groups', () => {
    const a = useNavStore
      .getState()
      .addItem({ title: 'A', url: 'https://a.example', group: 'Dev' });
    const b = useNavStore
      .getState()
      .addItem({ title: 'B', url: 'https://b.example', group: 'Dev' });
    const c = useNavStore
      .getState()
      .addItem({ title: 'C', url: 'https://c.example', group: 'Design' });

    useNavStore.getState().moveItem(a.id, c.id);
    expect(useNavStore.getState().items.map(item => item.id)).toEqual([
      b.id,
      a.id,
      c.id,
    ]);
    expect(useNavStore.getState().items[1].group).toBe('Design');

    useNavStore.getState().moveItemBy(a.id, 1);
    expect(useNavStore.getState().items.map(item => item.id)).toEqual([
      b.id,
      c.id,
      a.id,
    ]);
  });

  it('registers groups when items use them', () => {
    useNavStore
      .getState()
      .addItem({ title: 'A', url: 'https://a.example', group: 'Dev' });
    useNavStore.getState().addItem({
      title: 'B',
      url: 'https://b.example',
      group: 'Design',
    });

    expect(useNavStore.getState().groups).toEqual(['Dev', 'Design']);

    const item = useNavStore.getState().items[0];
    useNavStore.getState().updateItem(item.id, {
      title: 'A',
      url: item.url,
      group: 'Docs',
    });

    expect(useNavStore.getState().groups).toEqual(['Dev', 'Design', 'Docs']);
  });

  it('creates and removes empty groups', () => {
    expect(useNavStore.getState().addGroup('  Docs  ')).toBe(true);
    expect(useNavStore.getState().addGroup('Docs')).toBe(false);
    expect(useNavStore.getState().groups).toEqual(['Docs']);

    const item = useNavStore
      .getState()
      .addItem({ title: 'Docs', url: 'https://docs.example', group: 'Docs' });

    useNavStore.getState().removeGroup('Docs');

    expect(useNavStore.getState().groups).toEqual([]);
    expect(useNavStore.getState().items[0].id).toBe(item.id);
    expect(useNavStore.getState().items[0].group).toBeUndefined();
  });

  it('merges imported items and skips duplicates', () => {
    useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });

    const result = useNavStore
      .getState()
      .importItems(
        [
          createNavItem(
            { title: 'GitHub again', url: 'https://github.com' },
            0
          ),
          createNavItem(
            { title: 'MDN', url: 'https://developer.mozilla.org' },
            1
          ),
        ],
        'merge'
      );

    expect(result).toEqual({ added: 1, skipped: 1 });
    expect(useNavStore.getState().items).toHaveLength(2);
  });

  it('replaces existing items on import', () => {
    useNavStore
      .getState()
      .addItem({ title: 'Old', url: 'https://old.example', group: 'Old' });

    const result = useNavStore
      .getState()
      .importItems(
        [
          createNavItem(
            { title: 'New', url: 'https://new.example', group: 'Dev' },
            9
          ),
          createNavItem(
            { title: 'New 2', url: 'https://new2.example', group: 'Design' },
            8
          ),
        ],
        'replace'
      );

    expect(result).toEqual({ added: 2, skipped: 0 });
    expect(useNavStore.getState().items.map(item => item.title)).toEqual([
      'New 2',
      'New',
    ]);
    expect(useNavStore.getState().items.map(item => item.order)).toEqual([
      0, 1,
    ]);
    expect(useNavStore.getState().groups).toEqual(['Design', 'Dev']);
  });

  it('persists items under the nav storage key', () => {
    useNavStore
      .getState()
      .addItem({ title: 'GitHub', url: 'https://github.com' });

    const raw = localStorage.getItem(NAV_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw ?? '{}').state.items).toHaveLength(1);
  });
});
