import React from 'react';
import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useThemeStore } from '../store/themeStore';

interface ThemeSwitcherProps {
  /** Pin the switcher to the top-right corner, for pages without a header. */
  floating?: boolean;
  style?: React.CSSProperties;
}

const floatingStyle: React.CSSProperties = {
  position: 'fixed',
  top: 16,
  right: 144,
  zIndex: 10,
};

const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  floating = false,
  style,
}) => {
  const { t } = useTranslation();
  const { mode, toggleMode } = useThemeStore();
  const label = mode === 'dark' ? t('theme.toLight') : t('theme.toDark');

  return (
    <Tooltip title={label}>
      <Button
        className="theme-switcher"
        type="text"
        aria-label={label}
        icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggleMode}
        style={{ ...(floating ? floatingStyle : null), ...style }}
      />
    </Tooltip>
  );
};

export default ThemeSwitcher;
