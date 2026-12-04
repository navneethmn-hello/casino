import React from 'react';
import type { GameType } from '../shared/types';

interface GameCoverArtProps {
  gameType: GameType;
  title: string;
  seatedCount: number;
  onSelect: () => void;
  onEngage: () => void;
}

export function GameCoverArt({
  gameType,
  title,
  seatedCount,
  onSelect,
  onEngage,
}: GameCoverArtProps) {
  const hoveredRef = React.useRef(false);

  const handleEnter = () => {
    if (!hoveredRef.current) {
      hoveredRef.current = true;
      onEngage();
    }
  };

  const handleLeave = () => {
    hoveredRef.current = false;
  };

  return (
    <div className="group flex flex-col">
      <button
        type="button"
        onClick={onSelect}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={onEngage}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border ah-card ah-card-interactive text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245CE8] cursor-pointer"
      >
        {gameType === 'blackjack' && <BlackjackCoverSVG />}
        {gameType === 'roulette' && <RouletteCoverSVG />}
        {gameType === 'dice_duel' && <DiceDuelCoverSVG />}
        {gameType === 'hi_lo' && <HiLoCoverSVG />}

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 pt-10">
          <div className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white uppercase leading-none">
            {title}
          </div>
          <div className="mt-1 text-[11px] font-medium text-white/75">
            Afterhours Original
          </div>
        </div>
      </button>

      <div className="mt-2 flex items-center justify-between px-0.5 text-xs ah-text-muted">
        <span className="font-medium ah-text-strong">{title}</span>
        <span className="font-mono-num">
          {seatedCount} {seatedCount === 1 ? 'seated' : 'seated'}
        </span>
      </div>
    </div>
  );
}

function BlackjackCoverSVG() {
  return (
    <svg viewBox="0 0 240 320" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bjBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="55%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>
      <rect width="240" height="320" fill="url(#bjBg)" />
      <circle cx="190" cy="54" r="78" fill="#8B5CF6" fillOpacity="0.22" />
      <circle cx="48" cy="240" r="64" fill="#A78BFA" fillOpacity="0.14" />
      {/* Back violet-tinted card */}
      <g transform="translate(56 44) rotate(-11)">
        <rect width="92" height="132" rx="10" fill="#F5F3FF" stroke="#C4B5FD" strokeWidth="2" />
        <text x="12" y="28" fill="#5B21B6" fontSize="20" fontWeight="800" fontFamily="sans-serif">K</text>
        <path d="M46 52 C40 44, 28 48, 30 60 C32 70, 46 78, 46 78 C46 78, 60 70, 62 60 C64 48, 52 44, 46 52 Z" fill="#6D28D9" />
      </g>
      {/* Front crisp Ace card */}
      <g transform="translate(94 64) rotate(8)">
        <rect width="94" height="136" rx="10" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="2" />
        <text x="12" y="30" fill="#1E1B4B" fontSize="22" fontWeight="800" fontFamily="sans-serif">A</text>
        <path d="M47 48 C47 48, 28 67, 28 78 C28 86, 35 90, 42 87 L39 98 L55 98 L52 87 C59 90, 66 86, 66 78 C66 67, 47 48, 47 48 Z" fill="#1E1B4B" />
      </g>
    </svg>
  );
}

function RouletteCoverSVG() {
  return (
    <svg viewBox="0 0 240 320" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="rlBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="55%" stopColor="#7F1D1D" />
          <stop offset="100%" stopColor="#2A0A0A" />
        </linearGradient>
      </defs>
      <rect width="240" height="320" fill="url(#rlBg)" />
      <circle cx="120" cy="126" r="88" fill="#450A0A" stroke="#F59E0B" strokeWidth="6" />
      <circle cx="120" cy="126" r="70" fill="#111827" stroke="#FBBF24" strokeWidth="2" />
      {/* Wheel segments */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const nextAngle = ((i + 1) * 30 * Math.PI) / 180;
        const x1 = 120 + 68 * Math.cos(angle);
        const y1 = 126 + 68 * Math.sin(angle);
        const x2 = 120 + 68 * Math.cos(nextAngle);
        const y2 = 126 + 68 * Math.sin(nextAngle);
        const fill = i === 0 ? '#10B981' : i % 2 === 0 ? '#DC2626' : '#1E293B';
        return (
          <path
            key={i}
            d={`M120 126 L${x1} ${y1} A68 68 0 0 1 ${x2} ${y2} Z`}
            fill={fill}
            stroke="#F59E0B"
            strokeWidth="1"
          />
        );
      })}
      <circle cx="120" cy="126" r="24" fill="#F59E0B" />
      <circle cx="120" cy="126" r="10" fill="#78350F" />
      <circle cx="158" cy="84" r="6.5" fill="#FFFFFF" />
    </svg>
  );
}

function DiceDuelCoverSVG() {
  return (
    <svg viewBox="0 0 240 320" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ddBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="55%" stopColor="#047857" />
          <stop offset="100%" stopColor="#022C22" />
        </linearGradient>
      </defs>
      <rect width="240" height="320" fill="url(#ddBg)" />
      <circle cx="184" cy="70" r="70" fill="#34D399" fillOpacity="0.18" />
      {/* Die 1 */}
      <g transform="translate(46 66) rotate(-14)">
        <rect width="74" height="74" rx="14" fill="#ECFDF5" stroke="#065F46" strokeWidth="2.5" />
        <circle cx="22" cy="22" r="6" fill="#064E3B" />
        <circle cx="52" cy="22" r="6" fill="#064E3B" />
        <circle cx="37" cy="37" r="6" fill="#064E3B" />
        <circle cx="22" cy="52" r="6" fill="#064E3B" />
        <circle cx="52" cy="52" r="6" fill="#064E3B" />
      </g>
      {/* Die 2 */}
      <g transform="translate(116 112) rotate(12)">
        <rect width="78" height="78" rx="14" fill="#FFFFFF" stroke="#065F46" strokeWidth="2.5" />
        <circle cx="24" cy="24" r="6.5" fill="#059669" />
        <circle cx="54" cy="24" r="6.5" fill="#059669" />
        <circle cx="24" cy="54" r="6.5" fill="#059669" />
        <circle cx="54" cy="54" r="6.5" fill="#059669" />
      </g>
    </svg>
  );
}

function HiLoCoverSVG() {
  return (
    <svg viewBox="0 0 240 320" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hlBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
      </defs>
      <rect width="240" height="320" fill="url(#hlBg)" />
      {/* Up / Down Chevrons */}
      <path d="M168 42 L192 68 H144 Z" fill="#FEF3C7" fillOpacity="0.9" />
      <path d="M168 106 L192 80 H144 Z" fill="#FEF3C7" fillOpacity="0.55" />
      {/* Card 1 */}
      <g transform="translate(42 54) rotate(-8)">
        <rect width="86" height="124" rx="10" fill="#FFFBEB" stroke="#92400E" strokeWidth="2" />
        <text x="12" y="30" fill="#B45309" fontSize="22" fontWeight="800" fontFamily="sans-serif">2</text>
        <path d="M43 56 L58 76 L43 96 L28 76 Z" fill="#D97706" />
      </g>
      {/* Card 2 */}
      <g transform="translate(88 86) rotate(9)">
        <rect width="88" height="128" rx="10" fill="#FFFFFF" stroke="#78350F" strokeWidth="2" />
        <text x="12" y="30" fill="#78350F" fontSize="22" fontWeight="800" fontFamily="sans-serif">K</text>
        <path d="M44 54 L60 76 L44 98 L28 76 Z" fill="#B45309" />
      </g>
    </svg>
  );
}
