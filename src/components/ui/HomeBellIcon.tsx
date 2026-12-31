import React, { useId } from 'react';

interface HomeBellIconProps {
  isRinging?: boolean;
  className?: string;
}

const HomeBellIcon: React.FC<HomeBellIconProps> = ({
  isRinging = false,
  className = 'w-full h-full overflow-visible',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const floorId = `home-bell-floor-${uid}`;
  const bodyId = `home-bell-body-${uid}`;
  const lipId = `home-bell-lip-${uid}`;
  const clapperId = `home-bell-clapper-${uid}`;
  const knobId = `home-bell-knob-${uid}`;
  const arcId = `home-bell-arc-${uid}`;
  const shadowId = `home-bell-shadow-${uid}`;

  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={floorId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(109,40,217,0.28)" />
          <stop offset="65%" stopColor="rgba(109,40,217,0.10)" />
          <stop offset="100%" stopColor="rgba(109,40,217,0)" />
        </radialGradient>
        <radialGradient id={bodyId} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#e9d5ff" />
          <stop offset="28%" stopColor="#a78bfa" />
          <stop offset="66%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>
        <linearGradient id={lipId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="32%" stopColor="#a78bfa" />
          <stop offset="68%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
        <radialGradient id={clapperId} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>
        <radialGradient id={knobId} cx="38%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#f3e8ff" />
          <stop offset="50%" stopColor="#9f7aea" />
          <stop offset="100%" stopColor="#5b21b6" />
        </radialGradient>
        <linearGradient id={arcId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <filter id={shadowId} x="-25%" y="-20%" width="150%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="rgba(76,29,149,0.22)" />
        </filter>
      </defs>

      {/* Ombre fixe au sol */}
      <ellipse cx="80" cy="136" rx="44" ry="8.5" fill={`url(#${floorId})`} />

      {/* Arcs d'ondes sonores autour de la cloche (animés uniquement quand un rappel est dû) */}
      <g className={isRinging ? 'animate-home-bell-arc' : 'opacity-40'}>
        <path
          d="M27 64 C22 72 22 83 27 91"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M17 56 C10 69 10 86 17 99"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.6"
        />
        <path
          d="M133 64 C138 72 138 83 133 91"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M143 56 C150 69 150 86 143 99"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>

      {/* Groupe cloche seule (pivote depuis le sommet sans bouger la carte) */}
      <g
        filter={`url(#${shadowId})`}
        className={isRinging ? 'animate-home-bell-svg-swing' : ''}
      >
        {/* Battant rond de la cloche */}
        <g className={isRinging ? 'animate-home-bell-clapper' : ''}>
          <circle cx="80" cy="117" r="12.5" fill={`url(#${clapperId})`} />
          <ellipse
            cx="75.5"
            cy="112.5"
            rx="4.2"
            ry="2.8"
            fill="rgba(255,255,255,0.52)"
            transform="rotate(-24 75.5 112.5)"
          />
        </g>

        {/* Anneau supérieur */}
        <circle cx="80" cy="30" r="11" fill={`url(#${knobId})`} />
        <ellipse
          cx="76.5"
          cy="26"
          rx="3.8"
          ry="2.2"
          fill="rgba(255,255,255,0.72)"
          transform="rotate(-22 76.5 26)"
        />

        {/* Corps 3D de la cloche */}
        <path
          d="M80 35 C58 35 43 52 42 75 L41 88 C40 96 34 102 30 107 C27 110 29 114 34 115 L126 115 C131 114 133 110 130 107 C126 102 120 96 119 88 L118 75 C117 52 102 35 80 35 Z"
          fill={`url(#${bodyId})`}
        />

        {/* Rebord inférieur arrondi en relief */}
        <rect x="27" y="106" width="106" height="12" rx="6" fill={`url(#${lipId})`} />
        <ellipse cx="80" cy="116" rx="47" ry="4" fill="rgba(76,29,149,0.28)" />

        {/* Reflets brillants effet argile 3D */}
        <path
          d="M54 68 C55 54 64 45 73 43"
          fill="none"
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <circle cx="52.5" cy="80" r="3.6" fill="rgba(255,255,255,0.48)" />
        <path
          d="M36 109.5 H96"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

export default HomeBellIcon;
