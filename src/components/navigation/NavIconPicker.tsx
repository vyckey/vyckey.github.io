import React from 'react';
import { Button, Flex, Input, Segmented, Tooltip, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { NAV_ICON_KEYS, NAV_ICONS } from '../../config/navIcons';
import {
  isAllowedNavImage,
  type NavIcon as NavIconValue,
  type NavIconType,
} from '../../utils/nav';
import NavIcon from './NavIcon';

const { Text } = Typography;

const EMOJIS = [
  '🚀',
  '💻',
  '📚',
  '🛠️',
  '🎨',
  '📝',
  '🔗',
  '⭐',
  '🔥',
  '🧪',
  '📦',
  '🌐',
  '🧠',
  '⚙️',
  '📊',
  '🎯',
  '☕',
  '🏠',
];

interface NavIconPickerProps {
  value: NavIconValue;
  title: string;
  onChange: (icon: NavIconValue) => void;
}

function defaultIcon(type: NavIconType, current: NavIconValue): NavIconValue {
  if (type === 'emoji') {
    return {
      type: 'emoji',
      value: current.type === 'emoji' ? current.value : EMOJIS[0],
    };
  }
  if (type === 'icon') {
    return {
      type: 'icon',
      value: current.type === 'icon' ? current.value : NAV_ICON_KEYS[0],
    };
  }
  if (type === 'image') {
    return {
      type: 'image',
      value: current.type === 'image' ? current.value : '',
    };
  }
  return { type: 'letter' };
}

const NavIconPicker: React.FC<NavIconPickerProps> = ({
  value,
  title,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <Flex vertical gap={12}>
      <Flex align="center" gap={12} wrap>
        <NavIcon icon={value} title={title || '?'} size={44} />
        <Segmented
          value={value.type}
          options={[
            { value: 'letter', label: t('navigation.iconTypes.letter') },
            { value: 'emoji', label: t('navigation.iconTypes.emoji') },
            { value: 'icon', label: t('navigation.iconTypes.icon') },
            { value: 'image', label: t('navigation.iconTypes.image') },
          ]}
          onChange={type => onChange(defaultIcon(type as NavIconType, value))}
        />
      </Flex>

      {value.type === 'letter' && (
        <Text type="secondary">{t('navigation.iconLetterHint')}</Text>
      )}

      {value.type === 'emoji' && (
        <Flex vertical gap={8}>
          <Input
            value={value.value ?? ''}
            maxLength={16}
            onChange={event =>
              onChange({ type: 'emoji', value: event.target.value })
            }
            placeholder={t('navigation.iconEmojiPlaceholder')}
          />
          <Flex wrap gap={6}>
            {EMOJIS.map(emoji => (
              <Button
                key={emoji}
                size="small"
                onClick={() => onChange({ type: 'emoji', value: emoji })}>
                {emoji}
              </Button>
            ))}
          </Flex>
        </Flex>
      )}

      {value.type === 'icon' && (
        <div className="nav-icon-grid">
          {NAV_ICON_KEYS.map(key => (
            <Tooltip key={key} title={key}>
              <Button
                type={value.value === key ? 'primary' : 'text'}
                className="nav-icon-option"
                aria-label={key}
                onClick={() => onChange({ type: 'icon', value: key })}>
                {NAV_ICONS[key]}
              </Button>
            </Tooltip>
          ))}
        </div>
      )}

      {value.type === 'image' && (
        <Flex vertical gap={6}>
          <Input
            value={value.value ?? ''}
            onChange={event =>
              onChange({ type: 'image', value: event.target.value })
            }
            placeholder={t('navigation.iconImagePlaceholder')}
            status={
              value.value && !isAllowedNavImage(value.value)
                ? 'error'
                : undefined
            }
          />
          <Text type="secondary">{t('navigation.iconImageHint')}</Text>
        </Flex>
      )}
    </Flex>
  );
};

export default NavIconPicker;
