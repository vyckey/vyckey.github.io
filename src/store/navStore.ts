import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  createDefaultNavGroups,
  createDefaultNavItems,
  createNavItem,
  getNavGroupNames,
  mergeNavItems,
  moveNavItem,
  moveNavItemBy,
  NAV_MAX_TITLE,
  NAV_VERSION,
  sortNavItems,
  type NavImportMode,
  type NavItem,
  type NavItemInput,
} from '../utils/nav';

export const NAV_STORAGE_KEY = 'vyckey.nav';

interface NavState {
  items: NavItem[];
  groups: string[];
  addItem: (input: NavItemInput) => NavItem;
  updateItem: (id: string, patch: Partial<NavItemInput>) => void;
  removeItem: (id: string) => void;
  togglePin: (id: string) => void;
  moveItem: (fromId: string, toId: string) => void;
  moveItemBy: (id: string, offset: number) => void;
  addGroup: (name: string) => boolean;
  removeGroup: (name: string) => void;
  importItems: (
    items: NavItem[],
    mode: NavImportMode
  ) => { added: number; skipped: number };
  clearAll: () => void;
}

function nextOrder(items: NavItem[]): number {
  return items.reduce((max, item) => Math.max(max, item.order), -1) + 1;
}

function appendGroup(groups: string[], name: string | undefined): string[] {
  const value = name?.trim();
  if (!value || groups.includes(value)) {
    return groups;
  }
  return [...groups, value];
}

export const useNavStore = create<NavState>()(
  persist(
    (set, get) => ({
      items: createDefaultNavItems(),
      groups: createDefaultNavGroups(),

      addItem: input => {
        const item = createNavItem(input, nextOrder(get().items));
        set(state => ({
          items: [...state.items, item],
          groups: appendGroup(state.groups, item.group),
        }));
        return item;
      },

      updateItem: (id, patch) => {
        const now = new Date().toISOString();
        set(state => {
          const items = state.items.map(item => {
            if (item.id !== id) {
              return item;
            }

            const next = { ...item, updatedAt: now };

            if (patch.title !== undefined) {
              next.title = patch.title.trim().slice(0, NAV_MAX_TITLE);
            }
            if (patch.url !== undefined) {
              next.url = patch.url;
            }
            if (patch.icon !== undefined) {
              next.icon = patch.icon;
            }
            if ('description' in patch) {
              next.description = patch.description?.trim() || undefined;
            }
            if ('group' in patch) {
              next.group = patch.group?.trim() || undefined;
            }
            if (patch.pinned !== undefined) {
              next.pinned = patch.pinned;
            }

            return next;
          });

          return {
            items,
            groups: appendGroup(state.groups, patch.group),
          };
        });
      },

      removeItem: id => {
        set(state => ({
          items: state.items.filter(item => item.id !== id),
        }));
      },

      togglePin: id => {
        const now = new Date().toISOString();
        set(state => ({
          items: state.items.map(item =>
            item.id === id
              ? { ...item, pinned: !item.pinned, updatedAt: now }
              : item
          ),
        }));
      },

      moveItem: (fromId, toId) => {
        set(state => ({ items: moveNavItem(state.items, fromId, toId) }));
      },

      moveItemBy: (id, offset) => {
        set(state => ({ items: moveNavItemBy(state.items, id, offset) }));
      },

      addGroup: name => {
        const value = name.trim().slice(0, NAV_MAX_TITLE);
        if (!value || get().groups.includes(value)) {
          return false;
        }

        set(state => ({ groups: [...state.groups, value] }));
        return true;
      },

      removeGroup: name => {
        const now = new Date().toISOString();
        set(state => ({
          groups: state.groups.filter(group => group !== name),
          items: state.items.map(item =>
            item.group === name
              ? { ...item, group: undefined, updatedAt: now }
              : item
          ),
        }));
      },

      importItems: (incoming, mode) => {
        const existing = get().items;

        if (mode === 'replace') {
          const items = sortNavItems(incoming).map((item, index) => ({
            ...item,
            order: index,
          }));
          let groups: string[] = [];
          for (const item of items) {
            groups = appendGroup(groups, item.group);
          }

          set({ items, groups });
          return { added: items.length, skipped: 0 };
        }

        const merged = mergeNavItems(existing, incoming);
        const added = merged.length - existing.length;
        let groups = get().groups;
        for (const item of incoming) {
          groups = appendGroup(groups, item.group);
        }

        set({ items: merged, groups });
        return { added, skipped: incoming.length - added };
      },

      clearAll: () => {
        set({ items: [], groups: [] });
      },
    }),
    {
      name: NAV_STORAGE_KEY,
      version: NAV_VERSION,
      partialize: state => ({ items: state.items, groups: state.groups }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<NavState> | undefined;
        const items = Array.isArray(saved?.items) ? saved.items : current.items;
        const groups = Array.isArray(saved?.groups)
          ? saved.groups
              .filter(
                (group): group is string =>
                  typeof group === 'string' && Boolean(group.trim())
              )
              .map(group => group.trim())
          : getNavGroupNames(items);

        return { ...current, ...saved, items, groups };
      },
    }
  )
);
