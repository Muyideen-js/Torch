import React from 'react';

export default function Orb({ state = 'idle' }) {
  const cls =
    state === 'listening'
      ? 'orb orbListening'
      : state === 'speaking'
        ? 'orb orbSpeaking'
        : 'orb orbIdle';

  return <div className={cls} aria-label={`Orb ${state}`} />;
}

