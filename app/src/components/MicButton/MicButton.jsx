import React from 'react';

export default function MicButton({ active, onClick }) {
  const border = active ? 'rgba(37, 99, 235, 0.55)' : 'var(--border)';
  const bg = active ? 'rgba(37, 99, 235, 0.06)' : 'var(--bg)';

  return (
    <button
      type="button"
      className="micButton"
      aria-label={active ? 'Stop listening' : 'Start listening'}
      onClick={onClick}
      style={{ borderColor: border, background: bg }}
    >
      <span className="micGlyph" style={{ borderColor: active ? 'var(--primary)' : 'var(--text-main)' }} />
    </button>
  );
}

