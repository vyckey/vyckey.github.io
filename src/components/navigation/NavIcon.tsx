import React, { useEffect, useState } from 'react';
import { NAV_ICONS, type NavBuiltinIconKey } from '../../config/navIcons';
import {
  getNavInitial,
  isAllowedNavImage,
  navColorFor,
  type NavIcon as NavIconValue,
} from '../../utils/nav';

interface NavIconProps {
  icon: NavIconValue;
  title: string;
  seed?: string;
  size?: number;
}

const NavIcon: React.FC<NavIconProps> = ({ icon, title, seed, size = 40 }) => {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [icon.type, icon.value]);

  if (
    icon.type === 'image' &&
    icon.value &&
    isAllowedNavImage(icon.value) &&
    !imageFailed
  ) {
    return (
      <span className="nav-icon" style={{ width: size, height: size }}>
        <img
          src={icon.value}
          alt=""
          width={size}
          height={size}
          onError={() => setImageFailed(true)}
        />
      </span>
    );
  }

  if (icon.type === 'emoji' && icon.value) {
    return (
      <span
        className="nav-icon nav-icon-soft"
        style={{ width: size, height: size, fontSize: size * 0.55 }}>
        {icon.value}
      </span>
    );
  }

  if (icon.type === 'icon' && icon.value) {
    const node = NAV_ICONS[icon.value as NavBuiltinIconKey];
    if (node) {
      return (
        <span
          className="nav-icon nav-icon-soft"
          style={{ width: size, height: size, fontSize: size * 0.45 }}>
          {node}
        </span>
      );
    }
  }

  return (
    <span
      className="nav-icon nav-icon-letter"
      style={{
        width: size,
        height: size,
        background: navColorFor(seed ?? title),
        fontSize: size * 0.42,
      }}>
      {getNavInitial(title)}
    </span>
  );
};

export default NavIcon;
