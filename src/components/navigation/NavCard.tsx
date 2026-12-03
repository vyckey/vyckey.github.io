import React from 'react';
import { Button, Dropdown, type MenuProps } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
  PushpinFilled,
  PushpinOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getNavHostname, type NavItem } from '../../utils/nav';
import NavIcon from './NavIcon';
import NavLink from './NavLink';

interface NavCardProps {
  item: NavItem;
  draggable: boolean;
  dragging: boolean;
  dragOver: boolean;
  onEdit: (item: NavItem) => void;
  onDelete: (item: NavItem) => void;
  onTogglePin: (id: string) => void;
  onMove: (id: string, offset: number) => void;
  onDragStart: (id: string) => void;
  onDragOver: (id: string) => void;
  onDrop: (id: string) => void;
  onDragEnd: () => void;
}

const NavCard: React.FC<NavCardProps> = ({
  item,
  draggable,
  dragging,
  dragOver,
  onEdit,
  onDelete,
  onTogglePin,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) => {
  const { t } = useTranslation();
  const hostname = getNavHostname(item.url);

  const menuItems: MenuProps['items'] = [
    {
      key: 'edit',
      icon: <EditOutlined />,
      label: t('navigation.edit'),
    },
    {
      key: 'pin',
      icon: item.pinned ? <PushpinFilled /> : <PushpinOutlined />,
      label: item.pinned ? t('navigation.unpin') : t('navigation.pin'),
    },
    { type: 'divider' },
    { key: 'up', label: t('navigation.moveUp') },
    { key: 'down', label: t('navigation.moveDown') },
    { type: 'divider' },
    {
      key: 'delete',
      icon: <DeleteOutlined />,
      label: t('navigation.delete'),
      danger: true,
    },
  ];

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'edit') {
      onEdit(item);
    } else if (key === 'pin') {
      onTogglePin(item.id);
    } else if (key === 'up') {
      onMove(item.id, -1);
    } else if (key === 'down') {
      onMove(item.id, 1);
    } else if (key === 'delete') {
      onDelete(item);
    }
  };

  return (
    <div
      className={[
        'nav-card',
        dragging ? 'is-dragging' : '',
        dragOver ? 'is-drag-over' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      draggable={draggable}
      onDragStart={event => {
        if (!draggable) {
          return;
        }
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', item.id);
        onDragStart(item.id);
      }}
      onDragOver={event => {
        if (!draggable) {
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        onDragOver(item.id);
      }}
      onDrop={event => {
        if (!draggable) {
          return;
        }
        event.preventDefault();
        onDrop(item.id);
      }}
      onDragEnd={onDragEnd}
      title={item.description || undefined}>
      <NavLink item={item} className="nav-card-link">
        <NavIcon
          icon={item.icon}
          title={item.title}
          seed={item.url}
          size={30}
        />
        <div className="nav-card-body">
          <div className="nav-card-title">
            <span>{item.title}</span>
            {item.pinned && (
              <PushpinFilled
                className="nav-card-pin"
                aria-label={t('navigation.pinned')}
              />
            )}
          </div>
          <div className="nav-card-host">
            {hostname || t('navigation.internalLink')}
          </div>
        </div>
      </NavLink>

      <Dropdown
        menu={{ items: menuItems, onClick: handleMenuClick }}
        trigger={['click']}
        placement="bottomRight">
        <Button
          type="text"
          size="small"
          className="nav-card-more"
          icon={<MoreOutlined />}
          aria-label={t('navigation.more')}
        />
      </Dropdown>
    </div>
  );
};

export default NavCard;
