import React from 'react';
import { useEra, type EraId } from '../context/EraContext';
import { VELVET_ROPE_BRAND } from '../data/velvetRope';

export type RueExpression = 'stern' | 'impressed' | 'amused' | 'exasperated';

interface RueMascotProps {
  expression?: RueExpression;
  size?: number;
  reactionLine?: string;
  era?: EraId;
}

function RuePixel1999({
  expression,
  size,
}: {
  expression: RueExpression;
  size: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      {/* Draped velvet cord pixels */}
      <rect x="1" y="13" width="3" height="2" fill="#9B1C2E" />
      <rect x="4" y="14" width="3" height="2" fill="#9B1C2E" />
      <rect x="17" y="14" width="3" height="2" fill="#9B1C2E" />
      <rect x="20" y="13" width="3" height="2" fill="#9B1C2E" />

      {/* Gold stanchion base */}
      <rect x="7" y="20" width="10" height="2" fill="#D4AF37" />
      <rect x="8" y="19" width="8" height="1" fill="#F6E2A6" />

      {/* Oxblood post suit */}
      <rect x="7" y="7" width="10" height="13" fill="#4A0E17" />
      <rect x="8" y="8" width="8" height="11" fill="#7A1C28" />
      <rect x="7" y="7" width="10" height="1" fill="#E6C77A" />
      <rect x="7" y="19" width="10" height="1" fill="#E6C77A" />

      {/* Tie */}
      <rect x="11" y="14" width="2" height="4" fill="#F6E2A6" />

      {/* Gold Finial Head */}
      <rect x="9" y="2" width="6" height="4" fill="#D4AF37" />
      <rect x="10" y="1" width="4" height="1" fill="#F6E2A6" />
      <rect x="10" y="3" width="2" height="1" fill="#FFFBEB" />
      <rect x="8" y="6" width="8" height="1" fill="#E6C77A" />

      {/* Brows */}
      {expression === 'stern' || expression === 'exasperated' ? (
        <>
          <rect x="8" y="9" width="2" height="1" fill="#F6E2A6" />
          <rect x="10" y="10" width="1" height="1" fill="#F6E2A6" />
          <rect x="14" y="9" width="2" height="1" fill="#F6E2A6" />
          <rect x="13" y="10" width="1" height="1" fill="#F6E2A6" />
        </>
      ) : (
        <>
          <rect x="8" y="8" width="3" height="1" fill="#F6E2A6" />
          <rect x="13" y="8" width="3" height="1" fill="#F6E2A6" />
        </>
      )}

      {/* Eyes */}
      <rect x="8" y="10" width="2" height="2" fill="#FFFFFF" />
      <rect x="14" y="10" width="2" height="2" fill="#FFFFFF" />
      <rect x="9" y="11" width="1" height="1" fill="#1E0509" />
      <rect x="15" y="11" width="1" height="1" fill="#1E0509" />

      {/* Mouth */}
      {expression === 'impressed' ? (
        <>
          <rect x="10" y="13" width="4" height="1" fill="#F6E2A6" />
          <rect x="14" y="12" width="1" height="1" fill="#F6E2A6" />
        </>
      ) : (
        <rect x="10" y="13" width="4" height="1" fill="#F6E2A6" />
      )}

      {/* Pixel Clipboard */}
      <rect x="16" y="13" width="6" height="7" fill="#2A080D" />
      <rect x="17" y="14" width="4" height="5" fill="#FFFBEB" />
      <rect x="18" y="12" width="2" height="2" fill="#E6C77A" />
      <rect x="18" y="15" width="2" height="1" fill="#7A1C28" />
    </svg>
  );
}

export function RueCharacter({
  expression = 'stern',
  size = 76,
  era: eraOverride,
}: {
  expression?: RueExpression;
  size?: number;
  era?: EraId;
}) {
  const { era: contextEra } = useEra();
  const era = eraOverride ?? contextEra;

  if (era === '1999') {
    return <RuePixel1999 expression={expression} size={size} />;
  }

  const isGlossy2010 = era === '2010';
  const isHolo2077 = era === '2077';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 92 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      <defs>
        <linearGradient id="rueGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isGlossy2010 ? '#FEF3C7' : '#F6E2A6'} />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor={isGlossy2010 ? '#B45309' : '#9A7B2C'} />
        </linearGradient>
        <linearGradient id="ruePost" x1="28" y1="24" x2="64" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isHolo2077 ? '#9F1239' : '#7A1C28'} />
          <stop offset="55%" stopColor="#4A0E17" />
          <stop offset="100%" stopColor="#2A080D" />
        </linearGradient>
        <pattern id="rueHoloGrid" width="4" height="4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="4" y2="0" stroke="#F6E2A6" strokeOpacity="0.28" strokeWidth="1" />
        </pattern>
      </defs>

      {isHolo2077 && (
        <ellipse
          cx="46"
          cy="84"
          rx="27"
          ry="5.5"
          fill="#E6C77A"
          fillOpacity="0.14"
          stroke="#F6E2A6"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
      )}

      {/* Velvet rope cord draped neatly behind Rue */}
      <path
        d="M6 52 Q20 64 31 54"
        stroke={isHolo2077 ? '#E11D48' : '#9B1C2E'}
        strokeOpacity={isHolo2077 ? 0.68 : 1}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M61 54 Q74 64 86 52"
        stroke={isHolo2077 ? '#E11D48' : '#9B1C2E'}
        strokeOpacity={isHolo2077 ? 0.68 : 1}
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Gold stanchion base */}
      <ellipse cx="46" cy="84" rx="22" ry="4" fill="#000000" fillOpacity="0.38" />
      <rect
        x="29"
        y="77"
        width="34"
        height="6"
        rx="3"
        fill="url(#rueGold)"
        fillOpacity={isHolo2077 ? 0.78 : 1}
        stroke={isHolo2077 ? '#FEF08A' : '#2A080D'}
        strokeWidth="1.2"
      />

      {/* Tailored oxblood stanchion torso / suit */}
      <rect
        x="30"
        y="30"
        width="32"
        height="48"
        rx={isHolo2077 ? 4 : 10}
        fill="url(#ruePost)"
        fillOpacity={isHolo2077 ? 0.72 : 1}
        stroke={isHolo2077 ? '#FDE047' : '#E6C77A'}
        strokeWidth="1.6"
      />
      {isHolo2077 && (
        <rect x="30" y="30" width="32" height="48" rx="4" fill="url(#rueHoloGrid)" />
      )}
      {isGlossy2010 && (
        <path
          d="M32 35 C32 31, 35 31, 59 31 C52 40, 38 42, 32 45 Z"
          fill="#FFFFFF"
          fillOpacity="0.24"
        />
      )}

      {/* Tuxedo / blazer lapels & champagne tie */}
      <path d="M36 53 L46 66 L56 53" stroke="#E6C77A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M46 54 L43.5 64 L46 68 L48.5 64 Z" fill="url(#rueGold)" />

      {/* Gold neck ring + spherical finial head crown */}
      <rect x="33" y="25" width="26" height="6" rx="3" fill="url(#rueGold)" stroke="#2A080D" strokeWidth="1" />
      <circle
        cx="46"
        cy="16"
        r="10.5"
        fill="url(#rueGold)"
        fillOpacity={isHolo2077 ? 0.85 : 1}
        stroke={isHolo2077 ? '#FEF08A' : '#2A080D'}
        strokeWidth="1.4"
      />
      <ellipse
        cx="43"
        cy="12.5"
        rx={isGlossy2010 ? 5 : 3.5}
        ry={isGlossy2010 ? 2.8 : 2}
        fill="#FFFBEB"
        fillOpacity={isGlossy2010 ? 0.85 : 0.6}
      />

      {/* Expressive eyebrows on upper stanchion face */}
      {expression === 'stern' && (
        <>
          <path d="M34 36 L42 38" stroke="#F6E2A6" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M58 36 L50 38" stroke="#F6E2A6" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {expression === 'impressed' && (
        <>
          <path d="M34 35 Q38 32 42 35" stroke="#F6E2A6" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M50 36 L58 35" stroke="#F6E2A6" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {expression === 'amused' && (
        <>
          <path d="M34 36 Q38 34 42 36" stroke="#F6E2A6" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M50 36 Q54 34 58 36" stroke="#F6E2A6" strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}
      {expression === 'exasperated' && (
        <>
          <path d="M34 37 L42 39.5" stroke="#F6E2A6" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M58 37 L50 39.5" stroke="#F6E2A6" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <ellipse cx="38.5" cy="42" rx="3.6" ry={expression === 'exasperated' ? 2.2 : 3.6} fill="#FFFFFF" />
      <ellipse cx="53.5" cy="42" rx="3.6" ry={expression === 'exasperated' ? 2.2 : 3.6} fill="#FFFFFF" />
      <circle cx="38.2" cy="42" r="1.7" fill="#1E0509" />
      <circle cx="53.2" cy="42" r="1.7" fill="#1E0509" />

      {/* Mouth */}
      {expression === 'impressed' ? (
        <path d="M41 49.5 Q46 52 51 48.5" stroke="#F6E2A6" strokeWidth="2" strokeLinecap="round" />
      ) : expression === 'exasperated' ? (
        <path d="M40 50.5 Q46 47.5 52 50.5" stroke="#F6E2A6" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M41 49.5 L51 49.5" stroke="#F6E2A6" strokeWidth="2" strokeLinecap="round" />
      )}

      {/* Clipboard held in Rue's hand */}
      <g transform="translate(57 52) rotate(-8)">
        <rect
          width="20"
          height="26"
          rx="3"
          fill="#2A080D"
          stroke={isHolo2077 ? '#FEF08A' : '#E6C77A'}
          strokeWidth="1.5"
        />
        <rect x="6" y="-2" width="8" height="4" rx="1.5" fill="url(#rueGold)" />
        <rect
          x="3"
          y="4"
          width="14"
          height="18"
          rx="1.5"
          fill={isHolo2077 ? '#1C0A12' : '#FFFBEB'}
        />
        <line
          x1="5"
          y1="9"
          x2="15"
          y2="9"
          stroke={isHolo2077 ? '#FDE047' : '#7A1C28'}
          strokeWidth="1.4"
        />
        <line
          x1="5"
          y1="13"
          x2="14"
          y2="13"
          stroke={isHolo2077 ? '#22D3EE' : '#94A3B8'}
          strokeWidth="1.4"
        />
        <line
          x1="5"
          y1="17"
          x2="12"
          y2="17"
          stroke={isHolo2077 ? '#22D3EE' : '#94A3B8'}
          strokeWidth="1.4"
        />
      </g>
    </svg>
  );
}

export function RueMascot({
  expression = 'stern',
  size = 76,
  reactionLine,
  era: eraOverride,
}: RueMascotProps) {
  const { era: contextEra } = useEra();
  const era = eraOverride ?? contextEra;

  const isLight2010 = era === '2010';

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col items-center shrink-0">
        <RueCharacter expression={expression} size={size} era={era} />
        <span
          className={`mt-1 text-xs font-bold tracking-wide ${
            isLight2010 ? 'text-[#58111A]' : 'text-[#F6E2A6]'
          }`}
        >
          {VELVET_ROPE_BRAND.interviewerName}
        </span>
        <span
          className={`text-[11px] ${
            isLight2010 ? 'text-[#7A1C28]/85' : 'text-[#E6C77A]/80'
          }`}
        >
          {VELVET_ROPE_BRAND.clubName}
        </span>
      </div>
      {reactionLine && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3.5 py-2.5 text-sm leading-snug ${
            isLight2010
              ? 'bg-[#FFFDF7] border-[#D4AF37] text-[#2A080D]'
              : 'bg-[#2A080D] border-[#E6C77A]/35 text-[#FFFBEB]'
          }`}
        >
          {reactionLine}
        </div>
      )}
    </div>
  );
}
