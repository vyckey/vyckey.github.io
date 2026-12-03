import type React from 'react';
import { Link } from 'react-router-dom';
import type { NavItem } from '../../utils/nav';

interface NavLinkProps {
  item: NavItem;
  className?: string;
  children: React.ReactNode;
  onClick?: React.MouseEventHandler;
}

/**
 * Internal paths use the router; external links open in a new tab.
 * `draggable={false}` lets the parent card own the HTML5 drag gesture.
 */
const NavLink: React.FC<NavLinkProps> = ({
  item,
  className,
  children,
  onClick,
}) => {
  if (item.url.startsWith('/')) {
    return (
      <Link
        to={item.url}
        className={className}
        onClick={onClick}
        draggable={false}>
        {children}
      </Link>
    );
  }

  return (
    <a
      href={item.url}
      className={className}
      onClick={onClick}
      target="_blank"
      rel="noopener noreferrer"
      draggable={false}>
      {children}
    </a>
  );
};

export default NavLink;
