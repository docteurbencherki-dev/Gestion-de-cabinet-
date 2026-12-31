import React, { useId } from 'react';

interface HomeStatsIconProps {
  className?: string;
}

const HomeStatsIcon: React.FC<HomeStatsIconProps> = ({
  className = 'w-full h-full overflow-visible',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const floorId = `home-stats-floor-${uid}`;
  const bar1FrontId = `home-stats-bar1f-${uid}`;
  const bar1SideId = `home-stats-bar1s-${uid}`;
  const bar2FrontId = `home-stats-bar2f-${uid}`;
  const bar2SideId = `home-stats-bar2s-${uid}`;
  const bar3FrontId = `home-stats-bar3f-${uid}`;
  const bar3SideId = `home-stats-bar3s-${uid}`;
  const trendId = `home-stats-trend-${uid}`;
  const baseId = `home-stats-base-${uid}`;
  const shadowId = `home-stats-shadow-${uid}`;

  return (
    <svg viewBox="0 0 210 196" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={floorId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(15,42,60,0.26)" />
          <stop offset="65%" stopColor="rgba(15,42,60,0.1)" />
          <stop offset="100%" stopColor="rgba(15,42,60,0)" />
        </radialGradient>
        <linearGradient id={bar1FrontId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#0e7490" />
          <stop offset="100%" stopColor="#0c5c73" />
        </linearGradient>
        <linearGradient id={bar1SideId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0e7490" />
          <stop offset="100%" stopColor="#084052" />
        </linearGradient>
        <linearGradient id={bar2FrontId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="55%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id={bar2SideId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#115e59" />
        </linearGradient>
        <linearGradient id={bar3FrontId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={bar3SideId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id={trendId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0e7490" />
          <stop offset="50%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={baseId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <filter id={shadowId} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="rgba(15,42,60,0.22)" />
        </filter>
      </defs>

      <ellipse cx="105" cy="166" rx="84" ry="18" fill={`url(#${floorId})`} />
      <path d="M24 156 L176 156 L186 146 L34 146 Z" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
      <path d="M24 156 L176 156 L176 162 L24 162 Z" fill={`url(#${baseId})`} />
      <path d="M176 156 L186 146 L186 152 L176 162 Z" fill="#94a3b8" />

      <g className="transition-transform duration-200 [transform-box:fill-box] origin-bottom group-hover:scale-y-[1.06]">
        <path d="M38 106 L68 106 L68 153 L38 153 Z" fill={`url(#${bar1FrontId})`} />
        <path d="M68 106 L79 97 L79 144 L68 153 Z" fill={`url(#${bar1SideId})`} />
        <path d="M38 106 L49 97 L79 97 L68 106 Z" fill="#a5f3fc" />
        <path d="M40 107 L66 107" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      <g className="transition-transform duration-200 [transform-box:fill-box] origin-bottom group-hover:scale-y-[1.08]">
        <path d="M88 78 L118 78 L118 153 L88 153 Z" fill={`url(#${bar2FrontId})`} />
        <path d="M118 78 L129 69 L129 144 L118 153 Z" fill={`url(#${bar2SideId})`} />
        <path d="M88 78 L99 69 L129 69 L118 78 Z" fill="#99f6e4" />
        <path d="M90 79 L116 79" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      <g className="transition-transform duration-200 [transform-box:fill-box] origin-bottom group-hover:scale-y-[1.05]">
        <path d="M138 46 L168 46 L168 153 L138 153 Z" fill={`url(#${bar3FrontId})`} />
        <path d="M168 46 L179 37 L179 144 L168 153 Z" fill={`url(#${bar3SideId})`} />
        <path d="M138 46 L149 37 L179 37 L168 46 Z" fill="#a7f3d0" />
        <path d="M140 47 L166 47" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      <g filter={`url(#${shadowId})`}>
        <path
          d="M52 82 L103 54 L158 20"
          fill="none"
          stroke={`url(#${trendId})`}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M146 18 L161 18 L156 32"
          fill="none"
          stroke="#059669"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="52" cy="82" r="6.5" fill="#ffffff" stroke="#0e7490" strokeWidth="3.5" />
        <circle cx="103" cy="54" r="6.5" fill="#ffffff" stroke="#0d9488" strokeWidth="3.5" />
      </g>
    </svg>
  );
};

export default HomeStatsIcon;
