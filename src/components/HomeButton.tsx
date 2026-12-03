import React from 'react';
import { HomeOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface HomeButtonProps {
  /** Pin the button to the top-left corner, for pages without a header. */
  floating?: boolean;
  /** Show the visible label next to the icon. */
  showLabel?: boolean;
  style?: React.CSSProperties;
}

const floatingStyle: React.CSSProperties = {
  position: 'fixed',
  top: 16,
  left: 20,
  zIndex: 10,
};

const HomeButton: React.FC<HomeButtonProps> = ({
  floating = false,
  showLabel = false,
  style,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const label = t('layout.backHome');

  return (
    <Tooltip title={label}>
      <Button
        type="text"
        aria-label={label}
        icon={<HomeOutlined />}
        onClick={() => navigate('/')}
        style={{ ...(floating ? floatingStyle : null), ...style }}>
        {showLabel ? t('layout.home') : null}
      </Button>
    </Tooltip>
  );
};

export default HomeButton;
