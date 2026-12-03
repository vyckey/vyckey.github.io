/** Pure helpers for the homepage quick navigation panel. */

export type NavIconType = 'letter' | 'emoji' | 'icon' | 'image';

export interface NavIcon {
  type: NavIconType;
  value?: string;
}

export interface NavItem {
  id: string;
  title: string;
  url: string;
  icon: NavIcon;
  description?: string;
  group?: string;
  pinned: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface NavItemInput {
  title: string;
  url: string;
  icon?: NavIcon;
  description?: string;
  group?: string;
  pinned?: boolean;
}

export interface NavExportFile {
  app: 'vyckey-quick-nav';
  version: number;
  exportedAt: string;
  items: NavItem[];
}

export type NavImportMode = 'merge' | 'replace';
export type NavImportErrorCode = 'json' | 'shape' | 'tooMany';

export interface NavImportResult {
  items: NavItem[];
  total: number;
  invalid: number;
  duplicates: number;
  errors: NavImportErrorCode[];
}

export interface NavGroup {
  key: string;
  name?: string;
  items: NavItem[];
}

export const NAV_APP = 'vyckey-quick-nav';
export const NAV_VERSION = 1;
export const NAV_MAX_ITEMS = 500;
export const NAV_MAX_FILE_SIZE = 2 * 1024 * 1024;
export const NAV_MAX_TITLE = 60;
export const NAV_MAX_DESCRIPTION = 200;
export const NAV_MAX_URL = 2048;
export const NAV_MAX_ICON_IMAGE = 200_000;

export type NavUrlResult = { url: string } | { error: 'empty' | 'invalid' };

interface NavDefaultSeed {
  key: string;
  title: string;
  url: string;
  icon: NavIcon;
  group: string;
  pinned?: boolean;
}

/**
 * Starter links for a fresh install. They are only used when the store has no
 * persisted state, so deleting or editing them is permanent.
 */
const NAV_DEFAULT_SEEDS: readonly NavDefaultSeed[] = [
  {
    key: 'github',
    title: 'GitHub',
    url: 'https://github.com/',
    icon: { type: 'icon', value: 'github' },
    group: '代码托管',
    pinned: true,
  },
  {
    key: 'gitlab',
    title: 'GitLab',
    url: 'https://gitlab.com/',
    icon: { type: 'icon', value: 'gitlab' },
    group: '代码托管',
  },
  {
    key: 'mdn',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/',
    icon: { type: 'icon', value: 'book' },
    group: '文档',
    pinned: true,
  },
  {
    key: 'devdocs',
    title: 'DevDocs',
    url: 'https://devdocs.io/',
    icon: { type: 'icon', value: 'read' },
    group: '文档',
  },
  {
    key: 'caniuse',
    title: 'Can I use',
    url: 'https://caniuse.com/',
    icon: { type: 'icon', value: 'global' },
    group: '文档',
  },
  {
    key: 'stackoverflow',
    title: 'Stack Overflow',
    url: 'https://stackoverflow.com/',
    icon: { type: 'letter' },
    group: '社区',
  },
  {
    key: 'hackernews',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com/',
    icon: { type: 'icon', value: 'fire' },
    group: '社区',
  },
  {
    key: 'juejin',
    title: '掘金',
    url: 'https://juejin.cn/',
    icon: { type: 'letter' },
    group: '社区',
  },
  {
    key: 'npm',
    title: 'npm',
    url: 'https://www.npmjs.com/',
    icon: { type: 'letter' },
    group: '开发工具',
  },
  {
    key: 'regex101',
    title: 'Regex101',
    url: 'https://regex101.com/',
    icon: { type: 'icon', value: 'search' },
    group: '开发工具',
  },
  {
    key: 'json-tool',
    title: 'JSON 工具',
    url: '/tools/json',
    icon: { type: 'icon', value: 'code' },
    group: '开发工具',
  },
  {
    key: 'timestamp-tool',
    title: '时间戳转换',
    url: '/tools/timestamp',
    icon: { type: 'icon', value: 'clock' },
    group: '开发工具',
  },
];

/** Build the starter links with stable ids and sequential order values. */
export function createDefaultNavItems(): NavItem[] {
  const now = new Date().toISOString();

  return NAV_DEFAULT_SEEDS.map((seed, index) => ({
    id: `default-${seed.key}`,
    title: seed.title,
    url: seed.url,
    icon: seed.icon,
    group: seed.group,
    pinned: Boolean(seed.pinned),
    order: index,
    createdAt: now,
    updatedAt: now,
  }));
}

/** Group names that ship with the starter links, in display order. */
export function createDefaultNavGroups(): string[] {
  const names: string[] = [];
  for (const seed of NAV_DEFAULT_SEEDS) {
    if (!names.includes(seed.group)) {
      names.push(seed.group);
    }
  }
  return names;
}

const NAV_COLORS = [
  '#c2703d',
  '#3d7ec2',
  '#5b8c4a',
  '#8a5bb8',
  '#c24a6d',
  '#3d9a9a',
  '#a9741f',
  '#5a6b8c',
];

/**
 * Normalize user input into a link that is safe to render.
 * Bare hosts such as `example.com` get an `https://` prefix; internal paths
 * starting with `/` are kept as-is so links to other tools keep working.
 */
export function normalizeNavUrl(raw: string): NavUrlResult {
  const value = raw.trim();

  if (!value) {
    return { error: 'empty' };
  }

  if (value.length > NAV_MAX_URL) {
    return { error: 'invalid' };
  }

  if (value.startsWith('/')) {
    // Reject protocol-relative and backslash tricks such as `//evil.com`.
    if (value.startsWith('//') || value.startsWith('/\\')) {
      return { error: 'invalid' };
    }
    return { url: value };
  }

  const candidate = /^[a-z][a-z\d+.-]*:/i.test(value)
    ? value
    : `https://${value}`;

  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
      return { error: 'invalid' };
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.hostname
    ) {
      return { error: 'invalid' };
    }
    return { url: parsed.toString() };
  } catch {
    return { error: 'invalid' };
  }
}

export function getNavHostname(url: string): string {
  if (url.startsWith('/')) {
    return '';
  }

  if (url.startsWith('mailto:')) {
    return url.slice('mailto:'.length);
  }

  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function getNavInitial(title: string): string {
  const trimmed = title.trim();
  return trimmed ? Array.from(trimmed)[0].toUpperCase() : '?';
}

/** Deterministic muted color for letter icons. */
export function navColorFor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return NAV_COLORS[hash % NAV_COLORS.length];
}

export function createNavId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `nav-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sortNavItems(items: NavItem[]): NavItem[] {
  return [...items].sort(
    (left, right) =>
      left.order - right.order || left.createdAt.localeCompare(right.createdAt)
  );
}

export function createNavItem(input: NavItemInput, order: number): NavItem {
  const now = new Date().toISOString();
  const normalized = normalizeNavUrl(input.url);

  return {
    id: createNavId(),
    title: input.title.trim().slice(0, NAV_MAX_TITLE),
    url: 'url' in normalized ? normalized.url : input.url.trim(),
    icon: input.icon ?? { type: 'letter' },
    description:
      input.description?.trim().slice(0, NAV_MAX_DESCRIPTION) || undefined,
    group: input.group?.trim().slice(0, NAV_MAX_TITLE) || undefined,
    pinned: Boolean(input.pinned),
    order,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Collect group names for the editor suggestions and the tab bar. Explicit
 * (possibly empty) groups come first in their stored order, then any group
 * that only exists on an item, in item order.
 */
export function getNavGroupNames(
  items: NavItem[],
  explicitGroups: string[] = []
): string[] {
  const names: string[] = [];
  const seen = new Set<string>();

  const push = (raw: string | undefined) => {
    const name = raw?.trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  };

  explicitGroups.forEach(push);
  sortNavItems(items).forEach(item => push(item.group));

  return names;
}

/**
 * Group items by their optional group name. Explicit groups are kept even when
 * they are empty; ungrouped items always go into a final bucket.
 */
export function groupNavItems(
  items: NavItem[],
  explicitGroups: string[] = []
): NavGroup[] {
  const sorted = sortNavItems(items);
  const buckets = new Map<string, NavItem[]>();

  for (const name of getNavGroupNames([], explicitGroups)) {
    buckets.set(name, []);
  }

  for (const item of sorted) {
    const name = item.group?.trim();
    if (!name) {
      continue;
    }

    const bucket = buckets.get(name);
    if (bucket) {
      bucket.push(item);
    } else {
      buckets.set(name, [item]);
    }
  }

  const groups: NavGroup[] = Array.from(buckets.entries()).map(
    ([name, groupItems]) => ({
      key: name,
      name,
      items: groupItems,
    })
  );

  const ungrouped = sorted.filter(item => !item.group?.trim());
  if (ungrouped.length > 0) {
    groups.push({ key: '__ungrouped__', name: undefined, items: ungrouped });
  }

  return groups;
}

/** Case-insensitive AND search over title, URL, description and group. */
export function matchesNavQuery(item: NavItem, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const haystack = [
    item.title,
    item.url,
    item.description ?? '',
    item.group ?? '',
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every(token => haystack.includes(token));
}

export function isAllowedNavImage(value: string): boolean {
  if (!value || value.length > NAV_MAX_ICON_IMAGE) {
    return false;
  }

  return (
    /^https?:\/\//i.test(value) ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value)
  );
}

export function sanitizeNavIcon(raw: unknown): NavIcon {
  if (!raw || typeof raw !== 'object') {
    return { type: 'letter' };
  }

  const source = raw as Record<string, unknown>;
  const type = source.type;
  const value = typeof source.value === 'string' ? source.value.trim() : '';

  if (type === 'emoji' && value) {
    return { type: 'emoji', value: Array.from(value).slice(0, 8).join('') };
  }
  if (type === 'icon' && value) {
    return { type: 'icon', value };
  }
  if (type === 'image' && isAllowedNavImage(value)) {
    return { type: 'image', value };
  }
  return { type: 'letter' };
}

function sanitizeNavItem(raw: unknown): NavItem | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const source = raw as Record<string, unknown>;
  const title = typeof source.title === 'string' ? source.title.trim() : '';
  const rawUrl = typeof source.url === 'string' ? source.url : '';
  const normalized = normalizeNavUrl(rawUrl);

  if (!title || !('url' in normalized)) {
    return null;
  }

  const now = new Date().toISOString();
  const createdAt =
    typeof source.createdAt === 'string' &&
    !Number.isNaN(Date.parse(source.createdAt))
      ? source.createdAt
      : now;
  const updatedAt =
    typeof source.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(source.updatedAt))
      ? source.updatedAt
      : createdAt;

  return {
    id:
      typeof source.id === 'string' && source.id.trim()
        ? source.id.trim()
        : createNavId(),
    title: title.slice(0, NAV_MAX_TITLE),
    url: normalized.url,
    icon: sanitizeNavIcon(source.icon),
    description:
      typeof source.description === 'string' && source.description.trim()
        ? source.description.trim().slice(0, NAV_MAX_DESCRIPTION)
        : undefined,
    group:
      typeof source.group === 'string' && source.group.trim()
        ? source.group.trim().slice(0, NAV_MAX_TITLE)
        : undefined,
    pinned: source.pinned === true,
    order:
      typeof source.order === 'number' && Number.isFinite(source.order)
        ? source.order
        : 0,
    createdAt,
    updatedAt,
  };
}

/** Reorder the global list and move the dragged item into the target group. */
export function moveNavItem(
  items: NavItem[],
  fromId: string,
  toId: string
): NavItem[] {
  const sorted = sortNavItems(items);
  const fromIndex = sorted.findIndex(item => item.id === fromId);
  const toIndex = sorted.findIndex(item => item.id === toId);

  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
    return items;
  }

  const targetGroup = sorted[toIndex].group;
  const next = sorted.map(item =>
    item.id === fromId ? { ...item, group: targetGroup } : item
  );
  const [moved] = next.splice(fromIndex, 1);
  const insertIndex = fromIndex < toIndex ? toIndex - 1 : toIndex;
  next.splice(insertIndex, 0, moved);

  return next.map((item, index) => ({ ...item, order: index }));
}

/** Move an item up or down inside its own group, leaving other groups alone. */
export function moveNavItemBy(
  items: NavItem[],
  id: string,
  offset: number
): NavItem[] {
  const sorted = sortNavItems(items);
  const item = sorted.find(entry => entry.id === id);

  if (!item) {
    return items;
  }

  const groupKey = item.group ?? '';
  const groupItems = sorted.filter(entry => (entry.group ?? '') === groupKey);
  const groupIndex = groupItems.findIndex(entry => entry.id === id);
  const targetIndex = groupIndex + offset;

  if (targetIndex < 0 || targetIndex >= groupItems.length) {
    return items;
  }

  const target = groupItems[targetIndex];
  const fromIndex = sorted.findIndex(entry => entry.id === id);
  const toIndex = sorted.findIndex(entry => entry.id === target.id);
  const next = [...sorted];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);

  return next.map((entry, index) => ({ ...entry, order: index }));
}

/** Append incoming items, skipping URLs that already exist. */
export function mergeNavItems(
  existing: NavItem[],
  incoming: NavItem[]
): NavItem[] {
  const urls = new Set(existing.map(item => item.url.toLowerCase()));
  let nextOrder =
    existing.reduce((max, item) => Math.max(max, item.order), -1) + 1;
  const merged = [...existing];

  for (const item of incoming) {
    const key = item.url.toLowerCase();
    if (urls.has(key)) {
      continue;
    }
    urls.add(key);
    merged.push({ ...item, order: nextOrder });
    nextOrder += 1;
  }

  return merged;
}

export function serializeNavFile(items: NavItem[]): string {
  const file: NavExportFile = {
    app: NAV_APP,
    version: NAV_VERSION,
    exportedAt: new Date().toISOString(),
    items: sortNavItems(items),
  };

  return JSON.stringify(file, null, 2);
}

function emptyImportResult(errors: NavImportErrorCode[]): NavImportResult {
  return {
    items: [],
    total: 0,
    invalid: 0,
    duplicates: 0,
    errors,
  };
}

/**
 * Parse an exported JSON file. A bare array is accepted as well, which makes
 * hand-written files and older backups easy to import.
 */
export function parseNavFile(text: string): NavImportResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return emptyImportResult(['json']);
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { items?: unknown }).items)
      ? (parsed as { items: unknown[] }).items
      : null;

  if (!list) {
    return emptyImportResult(['shape']);
  }

  if (list.length > NAV_MAX_ITEMS) {
    return emptyImportResult(['tooMany']);
  }

  const seen = new Set<string>();
  const items: NavItem[] = [];
  let invalid = 0;
  let duplicates = 0;

  for (const entry of list) {
    const item = sanitizeNavItem(entry);
    if (!item) {
      invalid += 1;
      continue;
    }

    const key = item.url.toLowerCase();
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }

    seen.add(key);
    items.push(item);
  }

  return {
    items,
    total: list.length,
    invalid,
    duplicates,
    errors: [],
  };
}
