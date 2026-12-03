import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Empty,
  Input,
  Modal,
  Space,
  Tabs,
  Tooltip,
  Typography,
  message,
  type InputRef,
} from 'antd';
import {
  CloseOutlined,
  DownloadOutlined,
  FolderAddOutlined,
  PlusOutlined,
  PushpinFilled,
  SearchOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavStore } from '../../store/navStore';
import {
  getNavGroupNames,
  groupNavItems,
  matchesNavQuery,
  serializeNavFile,
  sortNavItems,
  type NavItem,
  type NavItemInput,
} from '../../utils/nav';
import NavCard from './NavCard';
import NavEditorModal from './NavEditorModal';
import NavGroupModal from './NavGroupModal';
import NavImportModal from './NavImportModal';

const { Text } = Typography;

interface NavTab {
  key: string;
  label: string;
  count: number;
  items: NavItem[];
  name?: string;
  icon?: React.ReactNode;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}

function downloadFile(text: string, fileName: string) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const QuickNav: React.FC = () => {
  const { t } = useTranslation();
  const items = useNavStore(state => state.items);
  const storedGroups = useNavStore(state => state.groups);
  const addItem = useNavStore(state => state.addItem);
  const updateItem = useNavStore(state => state.updateItem);
  const removeItem = useNavStore(state => state.removeItem);
  const togglePin = useNavStore(state => state.togglePin);
  const moveItem = useNavStore(state => state.moveItem);
  const moveItemBy = useNavStore(state => state.moveItemBy);
  const addGroup = useNavStore(state => state.addGroup);
  const removeGroup = useNavStore(state => state.removeGroup);

  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<NavItem | null>(null);
  const [defaultGroup, setDefaultGroup] = useState<string | undefined>();
  const [importOpen, setImportOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const searchRef = useRef<InputRef>(null);

  const sorted = useMemo(() => sortNavItems(items), [items]);
  const pinned = useMemo(() => sorted.filter(item => item.pinned), [sorted]);
  const filtered = useMemo(
    () => sorted.filter(item => matchesNavQuery(item, query)),
    [sorted, query]
  );
  const groups = useMemo(
    () => groupNavItems(sorted, storedGroups),
    [sorted, storedGroups]
  );
  const groupNames = useMemo(
    () => getNavGroupNames(items, storedGroups),
    [items, storedGroups]
  );
  const isSearching = query.trim().length > 0;

  const tabs = useMemo<NavTab[]>(() => {
    if (groups.length === 0) {
      return [];
    }

    const next: NavTab[] = [
      {
        key: 'all',
        label: t('navigation.all'),
        count: sorted.length,
        items: sorted,
      },
    ];

    if (pinned.length > 0) {
      next.push({
        key: 'pinned',
        label: t('navigation.pinned'),
        count: pinned.length,
        items: pinned,
        icon: <PushpinFilled />,
      });
    }

    for (const group of groups) {
      next.push({
        key: `group:${group.key}`,
        label: group.name ?? t('navigation.ungrouped'),
        count: group.items.length,
        items: group.items,
        name: group.name,
      });
    }

    return next;
  }, [groups, pinned, sorted, t]);

  const resolvedTab =
    tabs.find(tab => tab.key === activeTab) ?? tabs[0] ?? null;
  const visibleItems = isSearching
    ? filtered
    : (resolvedTab?.items ?? filtered);
  const showTabs =
    !isSearching &&
    items.length > 0 &&
    (pinned.length > 0 || groups.length > 1);
  const dragEnabled = !isSearching && resolvedTab?.key !== 'pinned';

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (event.key === '/' && !isTypingTarget(event.target)) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (event.key === 'Escape' && isTypingTarget(event.target)) {
        setQuery('');
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function openAdd(group?: string) {
    setEditing(null);
    setDefaultGroup(group);
    setEditorOpen(true);
  }

  function openEdit(item: NavItem) {
    setEditing(item);
    setDefaultGroup(undefined);
    setEditorOpen(true);
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
    setDefaultGroup(undefined);
  }

  function handleSubmit(input: NavItemInput) {
    const duplicate = items.some(
      item => item.url === input.url && item.id !== editing?.id
    );

    if (duplicate) {
      message.warning(t('navigation.duplicateUrl'));
    }

    if (editing) {
      updateItem(editing.id, input);
    } else {
      addItem(input);
    }

    message.success(t('navigation.saveSuccess'));
    closeEditor();
  }

  function handleDelete(item: NavItem) {
    Modal.confirm({
      title: t('navigation.confirmDelete'),
      content: item.title,
      okText: t('common.delete'),
      okButtonProps: { danger: true },
      cancelText: t('common.cancel'),
      onOk: () => {
        removeItem(item.id);
        message.success(t('navigation.deleteSuccess'));
      },
    });
  }

  function handleCreateGroup(name: string) {
    if (!addGroup(name)) {
      message.warning(t('navigation.groupExists'));
      return;
    }

    setActiveTab(`group:${name.trim()}`);
    setGroupModalOpen(false);
    message.success(t('navigation.groupCreated'));
  }

  function handleRemoveGroup(name: string) {
    Modal.confirm({
      title: t('navigation.deleteGroupTitle', { name }),
      content: t('navigation.deleteGroupHint'),
      okText: t('common.delete'),
      okButtonProps: { danger: true },
      cancelText: t('common.cancel'),
      onOk: () => {
        removeGroup(name);
        setActiveTab('all');
        message.success(t('navigation.groupDeleted'));
      },
    });
  }

  function handleExport() {
    if (items.length === 0) {
      message.warning(t('navigation.exportEmpty'));
      return;
    }

    const date = new Date().toISOString().slice(0, 10);
    downloadFile(serializeNavFile(items), `vyckey-quick-nav-${date}.json`);
    message.success(t('navigation.exportSuccess', { count: items.length }));
  }

  function handleDrop(toId: string) {
    if (draggingId && draggingId !== toId) {
      moveItem(draggingId, toId);
    }
    setDraggingId(null);
    setDragOverId(null);
  }

  function renderTabLabel(tab: NavTab) {
    const name = tab.name;

    return (
      <span className="nav-tab-label">
        {tab.icon && <span className="nav-tab-icon">{tab.icon}</span>}
        {tab.label}
        <span className="nav-tab-count">{tab.count}</span>
        {name && (
          <button
            type="button"
            className="nav-tab-remove"
            aria-label={t('navigation.deleteGroup')}
            title={t('navigation.deleteGroup')}
            onClick={event => {
              event.stopPropagation();
              handleRemoveGroup(name);
            }}>
            <CloseOutlined />
          </button>
        )}
      </span>
    );
  }

  return (
    <section className="quick-nav">
      <div className="quick-nav-toolbar">
        <Input
          ref={searchRef}
          allowClear
          size="large"
          value={query}
          onChange={event => setQuery(event.target.value)}
          prefix={<SearchOutlined />}
          placeholder={t('navigation.searchPlaceholder')}
          className="quick-nav-search"
        />
        <Space wrap>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openAdd()}>
            {t('navigation.add')}
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => setImportOpen(true)}>
            {t('navigation.import')}
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExport}
            disabled={items.length === 0}>
            {t('navigation.export')}
          </Button>
        </Space>
      </div>

      {isSearching && (
        <Text type="secondary" className="quick-nav-search-count">
          {t('navigation.searchCount', { count: filtered.length })}
        </Text>
      )}

      {showTabs && (
        <Tabs
          className="quick-nav-tabs"
          activeKey={resolvedTab?.key}
          onChange={setActiveTab}
          tabBarExtraContent={
            <Tooltip title={t('navigation.newGroup')}>
              <Button
                type="text"
                size="small"
                className="nav-tab-add"
                icon={<FolderAddOutlined />}
                aria-label={t('navigation.newGroup')}
                onClick={() => setGroupModalOpen(true)}
              />
            </Tooltip>
          }
          items={tabs.map(tab => ({
            key: tab.key,
            label: renderTabLabel(tab),
          }))}
        />
      )}

      {items.length === 0 ? (
        <Empty
          className="quick-nav-empty"
          description={<Text type="secondary">{t('navigation.empty')}</Text>}>
          <Space direction="vertical" align="center">
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('navigation.emptyHint')}
            </Text>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => openAdd()}>
              {t('navigation.add')}
            </Button>
          </Space>
        </Empty>
      ) : filtered.length === 0 ? (
        <Empty
          className="quick-nav-empty"
          description={
            <Text type="secondary">
              {t('navigation.noResults', { keyword: query.trim() })}
            </Text>
          }>
          <Button onClick={() => setQuery('')}>
            {t('navigation.clearSearch')}
          </Button>
        </Empty>
      ) : visibleItems.length === 0 ? (
        <Empty
          className="quick-nav-empty"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <Text type="secondary">{t('navigation.groupEmpty')}</Text>
          }>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openAdd(resolvedTab?.name)}>
            {t('navigation.add')}
          </Button>
        </Empty>
      ) : (
        <div className="nav-grid">
          {visibleItems.map(item => (
            <NavCard
              key={item.id}
              item={item}
              draggable={dragEnabled}
              dragging={draggingId === item.id}
              dragOver={dragOverId === item.id && draggingId !== item.id}
              onEdit={openEdit}
              onDelete={handleDelete}
              onTogglePin={togglePin}
              onMove={moveItemBy}
              onDragStart={setDraggingId}
              onDragOver={setDragOverId}
              onDrop={handleDrop}
              onDragEnd={() => {
                setDraggingId(null);
                setDragOverId(null);
              }}
            />
          ))}
        </div>
      )}

      {dragEnabled && items.length > 1 && (
        <Text type="secondary" className="quick-nav-drag-hint">
          {t('navigation.dragHint')}
        </Text>
      )}

      <NavEditorModal
        open={editorOpen}
        item={editing}
        defaultGroup={defaultGroup}
        groups={groupNames}
        onCancel={closeEditor}
        onSubmit={handleSubmit}
      />
      <NavGroupModal
        open={groupModalOpen}
        groups={groupNames}
        onCancel={() => setGroupModalOpen(false)}
        onSubmit={handleCreateGroup}
      />
      <NavImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </section>
  );
};

export default QuickNav;
