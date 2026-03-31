import React from 'react';
import { TfiLightBulb } from 'react-icons/tfi';
import {
  FiGrid,
  FiClock,
  FiStar,
  FiMic,
  FiBox,
  FiCornerUpLeft,
  FiBookmark,
  FiSettings,
  FiUser,
  FiInfo
} from 'react-icons/fi';

function Icon({ children }) {
  return (
    <span className="sidebarItemIcon" aria-hidden="true">
      {children}
    </span>
  );
}

const navItems = [
  {
    label: 'Commands',
    icon: (
      <Icon>
        <FiGrid size={15} />
      </Icon>
    )
  },
  {
    label: 'History',
    icon: (
      <Icon>
        <FiClock size={15} />
      </Icon>
    )
  },
  {
    label: 'Favorites',
    icon: (
      <Icon>
        <FiStar size={15} />
      </Icon>
    )
  },
  {
    label: 'Voice',
    icon: (
      <Icon>
        <FiMic size={15} />
      </Icon>
    )
  },
  {
    label: 'Apps',
    icon: (
      <Icon>
        <FiBox size={15} />
      </Icon>
    )
  },
  {
    label: 'Shortcuts',
    icon: (
      <Icon>
        <FiCornerUpLeft size={15} />
      </Icon>
    )
  },
  {
    label: 'Memory',
    icon: (
      <Icon>
        <FiBookmark size={15} />
      </Icon>
    )
  }
];

const bottomItems = [
  {
    label: 'Settings',
    icon: (
      <Icon>
        <FiSettings size={15} />
      </Icon>
    )
  },
  {
    label: 'Profile',
    icon: (
      <Icon>
        <FiUser size={15} />
      </Icon>
    )
  },
  {
    label: 'About',
    icon: (
      <Icon>
        <FiInfo size={15} />
      </Icon>
    )
  }
];

export default function Sidebar({ active, onNavigate, onNewSession }) {
  const onItem = (label) => {
    // "Commands" acts as both "navigate" and "start a fresh session"
    // (previously split into "New Session" + "Commands").
    if (label === 'Commands') onNewSession?.();
    else onNavigate?.(label);
  };

  return (
    <aside className="sidebar" aria-label="Sidebar">
      <div className="sidebarTop">
        <div className="brand">
          <div className="brandName">
            <span className="torchLogo" aria-hidden="true">
              <TfiLightBulb size={16} />
            </span>
            <span>Torch</span>
          </div>
        </div>

        <nav className="sidebarGroup" aria-label="Navigation">
          {navItems.map((item) => {
            const isActive = active === item.label;
            return (
              <div
                key={item.label}
                role="button"
                tabIndex={0}
                className={['sidebarItem', isActive ? 'sidebarItemActive' : ''].join(
                  ' '
                )}
                onClick={() => onItem(item.label)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onItem(item.label);
                }}
              >
                {item.icon}
                <span className="sidebarItemLabel">{item.label}</span>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="sidebarBottom" aria-label="Account">
        <div className="divider" />
        {bottomItems.map((item) => {
          const isActive = active === item.label;
          return (
            <div
              key={item.label}
              role="button"
              tabIndex={0}
              className={['sidebarItem', isActive ? 'sidebarItemActive' : ''].join(
                ' '
              )}
              onClick={() => onNavigate?.(item.label)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onNavigate?.(item.label);
              }}
            >
              {item.icon}
              <span className="sidebarItemLabel">{item.label}</span>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

