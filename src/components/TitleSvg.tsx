export function TitleSvg() {
  return (
    <svg
      viewBox="0 0 560 170"
      className="w-full max-w-[440px] sm:max-w-[520px] h-auto"
      role="img"
      aria-label="Febri: Pendekar Wanayasa"
    >
      <defs>
        <linearGradient id="brassTitle" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff3d6" />
          <stop offset="52%" stopColor="#dfae5a" />
          <stop offset="100%" stopColor="#9c6a27" />
        </linearGradient>
        <filter id="titleDrop" x="-10%" y="-20%" width="120%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#04070d" floodOpacity="0.92" />
        </filter>
      </defs>

      {/* Crescent moon + slender golok ornament */}
      <g transform="translate(280, 26)" filter="url(#titleDrop)">
        <line x1="-110" y1="0" x2="-22" y2="0" stroke="#c99c4a" strokeWidth="1.2" opacity="0.65" />
        <line x1="22" y1="0" x2="110" y2="0" stroke="#c99c4a" strokeWidth="1.2" opacity="0.65" />
        <path
          d="M-6,-11 A11,11 0 1,0 10,6 A8.5,8.5 0 1,1 -6,-11 Z"
          fill="#f2d085"
        />
        <circle cx="-110" cy="0" r="2.2" fill="#dfae5a" />
        <circle cx="110" cy="0" r="2.2" fill="#dfae5a" />
      </g>

      {/* Main Title: FEBRI */}
      <text
        x="280"
        y="100"
        textAnchor="middle"
        fill="url(#brassTitle)"
        filter="url(#titleDrop)"
        style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontWeight: 700,
          fontSize: '86px',
          letterSpacing: '0.16em',
        }}
      >
        FEBRI
      </text>

      {/* Subtitle: Pendekar Wanayasa */}
      <text
        x="280"
        y="142"
        textAnchor="middle"
        fill="#f0e4cd"
        filter="url(#titleDrop)"
        style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontWeight: 600,
          fontSize: '27px',
          letterSpacing: '0.26em',
        }}
      >
        PENDEKAR WANAYASA
      </text>

      {/* Hairline bottom accent */}
      <line x1="120" y1="158" x2="440" y2="158" stroke="#c99c4a" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}
