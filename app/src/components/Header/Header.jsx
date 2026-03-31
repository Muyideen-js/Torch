import React from 'react';

export default function Header({ title, status }) {
  const label = status === 'Listening' ? 'Listening' : status === 'Speaking' ? 'Speaking' : 'Idle';
  const dotColor =
    status === 'Listening' ? 'var(--primary)' : status === 'Speaking' ? 'var(--text-main)' : 'var(--text-sub)';

  return (
    <header className="header" aria-label="Header">
      <div className="pageTitle">{title}</div>
      <div className="statusPill" aria-label="Status">
        <span className="statusDot" style={{ background: dotColor }} />
        <span>{label}</span>
      </div>
    </header>
  );
}

