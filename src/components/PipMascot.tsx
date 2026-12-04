import React from 'react';
import { Award } from 'lucide-react';
import { useEra, type EraId } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import type {
  PipFaceState,
  PipInterviewExpression,
  PipMood,
} from '../data/pipLines';

export type { PipInterviewExpression, PipFaceState };

interface PipMascotProps {
  variant?: 'panel' | 'compact' | 'inline';
  overrideLine?: string;
  hasEmployeeBadge?: boolean;
}

function PipFaceSVG({ face, era }: { face: PipFaceState; era: EraId }) {
  const isHolo = era === '2077';
  const isGlossy = era === '2010';
  const lidFill = isHolo ? '#0C4A6E' : era === 'now' ? '#1E4AD1' : '#1D4ED8';

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pipGoldPip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={era === 'now' ? '#FFF3B0' : '#FDE68A'} />
          <stop offset="55%" stopColor={era === 'now' ? '#FFD166' : '#F59E0B'} />
          <stop offset="100%" stopColor={era === 'now' ? '#D99B26' : '#B45309'} />
        </linearGradient>
        <linearGradient id="pipGlossArc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {isGlossy && (
        <path
          d="M4 10 C4 4, 8 3, 54 3 C58 3, 60 5, 60 12 C44 19, 20 18, 4 22 Z"
          fill="url(#pipGlossArc)"
        />
      )}

      {/* Single gleaming gold pip */}
      {isHolo && (
        <circle
          cx="32"
          cy="12.5"
          r="6.2"
          fill="#F59E0B"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="1"
        />
      )}
      <circle
        cx="32"
        cy="12.5"
        r="4.2"
        fill="url(#pipGoldPip)"
        stroke={isHolo ? '#FEF08A' : '#0F172A'}
        strokeWidth="1.2"
      />

      {/* Brows */}
      {(face === 'HAPPY' || face === 'CONFIDENT') && (
        <>
          <path d="M15 22 Q21 18.5 26 21.5" stroke="#DBEAFE" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M38 21.5 Q43 18.5 49 22" stroke="#DBEAFE" strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
      {(face === 'BORED' || face === 'NEUTRAL') && (
        <>
          <path d="M15 23 L26 23" stroke="#DBEAFE" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M38 23 L49 23" stroke="#DBEAFE" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {face === 'SAD' && (
        <>
          <path d="M14 25 Q20 22.5 26 20" stroke="#DBEAFE" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M50 25 Q44 22.5 38 20" stroke="#DBEAFE" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {face === 'MISSED_YOU' && (
        <>
          <path d="M14 20 Q20 15.5 26 19.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M38 19.5 Q44 15.5 50 20" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {face === 'ANNOYED' && (
        <>
          <path d="M15 20.5 L27 25.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M49 20.5 L37 25.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {face === 'NERVOUS' && (
        <>
          <path d="M14 24.5 Q20 22 26 19.5" stroke="#DBEAFE" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M50 24.5 Q44 22 38 19.5" stroke="#DBEAFE" strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
      {face === 'PANICKING' && (
        <>
          <path d="M13 23.5 Q19 18 26 17" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M51 23.5 Q45 18 38 17" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M53 24 C55 27, 56 29.5, 53.5 31 C51.5 31, 51 28, 53 24 Z" fill="#BAE6FD" />
        </>
      )}
      {face === 'SCARED' && (
        <>
          <path d="M12.5 21.5 Q19 14.5 26 18.2" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M51.5 21.5 Q45 14.5 38 18.2" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {face === 'SMUG' && (
        <>
          {/* Left brow flat/cool; right brow noticeably raised & arched */}
          <path d="M14 23.5 L26 22.5" stroke="#DBEAFE" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M37.5 18 Q44 12.5 51 17.5" stroke="#FFFFFF" strokeWidth="2.7" strokeLinecap="round" />
        </>
      )}

      {/* Expressive Eyes */}
      {(face === 'HAPPY' || face === 'CONFIDENT') && (
        <>
          <ellipse cx="21" cy="31" rx="5.2" ry="6.2" fill="#FFFFFF" />
          <ellipse cx="43" cy="31" rx="5.2" ry="6.2" fill="#FFFFFF" />
          <circle cx="21.5" cy="31.5" r="2.7" fill="#0B1821" />
          <circle cx="43.5" cy="31.5" r="2.7" fill="#0B1821" />
          <circle cx="20.4" cy="29.4" r="1" fill="#FFFFFF" />
          <circle cx="42.4" cy="29.4" r="1" fill="#FFFFFF" />
        </>
      )}

      {face === 'NEUTRAL' && (
        <>
          <ellipse cx="21" cy="31" rx="4.8" ry="5.2" fill="#FFFFFF" />
          <ellipse cx="43" cy="31" rx="4.8" ry="5.2" fill="#FFFFFF" />
          <circle cx="21" cy="31" r="2.4" fill="#0B1821" />
          <circle cx="43" cy="31" r="2.4" fill="#0B1821" />
          <circle cx="20.1" cy="29.5" r="0.85" fill="#FFFFFF" />
          <circle cx="42.1" cy="29.5" r="0.85" fill="#FFFFFF" />
        </>
      )}

      {face === 'SAD' && (
        <>
          <ellipse cx="21" cy="32.5" rx="5.2" ry="5.6" fill="#FFFFFF" />
          <ellipse cx="43" cy="32.5" rx="5.2" ry="5.6" fill="#FFFFFF" />
          <circle cx="21" cy="34.2" r="2.6" fill="#0B1821" />
          <circle cx="43" cy="34.2" r="2.6" fill="#0B1821" />
          <circle cx="20" cy="32.2" r="1" fill="#FFFFFF" />
          <circle cx="42" cy="32.2" r="1" fill="#FFFFFF" />
          {/* Tear drop glint */}
          <path d="M16 37.5 C14.5 40, 15.2 42.5, 16.8 42.5 C18.3 42.5, 18.6 39.8, 16 37.5 Z" fill="#7DD3FC" />
        </>
      )}

      {face === 'BORED' && (
        <>
          <ellipse cx="21" cy="32" rx="5.2" ry="5.5" fill="#FFFFFF" />
          <ellipse cx="43" cy="32" rx="5.2" ry="5.5" fill="#FFFFFF" />
          <circle cx="21" cy="33.5" r="2.4" fill="#0B1821" />
          <circle cx="43" cy="33.5" r="2.4" fill="#0B1821" />
          <path d="M15.5 26.5 H26.5 V32.2 H15.5 Z" fill={lidFill} />
          <path d="M37.5 26.5 H48.5 V32.2 H37.5 Z" fill={lidFill} />
          <path d="M15.5 32.2 H26.5" stroke="#BFDBFE" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M37.5 32.2 H48.5" stroke="#BFDBFE" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}

      {face === 'MISSED_YOU' && (
        <>
          <ellipse cx="21" cy="30.5" rx="5.8" ry="6.8" fill="#FFFFFF" />
          <ellipse cx="43" cy="30.5" rx="5.8" ry="6.8" fill="#FFFFFF" />
          <circle cx="21.5" cy="30.5" r="3" fill="#0B1821" />
          <circle cx="43.5" cy="30.5" r="3" fill="#0B1821" />
          <circle cx="20" cy="28.3" r="1.2" fill="#FFFFFF" />
          <circle cx="42" cy="28.3" r="1.2" fill="#FFFFFF" />
        </>
      )}

      {face === 'ANNOYED' && (
        <>
          <rect x="15.5" y="29" width="11" height="5.2" rx="2.4" fill="#FFFFFF" />
          <rect x="37.5" y="29" width="11" height="5.2" rx="2.4" fill="#FFFFFF" />
          <circle cx="21.5" cy="31.6" r="2.1" fill="#0B1821" />
          <circle cx="42.5" cy="31.6" r="2.1" fill="#0B1821" />
        </>
      )}

      {face === 'NERVOUS' && (
        <>
          <ellipse cx="21" cy="31.5" rx="5.4" ry="6" fill="#FFFFFF" />
          <ellipse cx="43" cy="31.5" rx="5.4" ry="6" fill="#FFFFFF" />
          <circle cx="23" cy="31.8" r="2.3" fill="#0B1821" />
          <circle cx="45" cy="31.8" r="2.3" fill="#0B1821" />
          <circle cx="22.2" cy="30.1" r="0.9" fill="#FFFFFF" />
          <circle cx="44.2" cy="30.1" r="0.9" fill="#FFFFFF" />
        </>
      )}

      {face === 'PANICKING' && (
        <>
          <circle cx="21" cy="31" r="6.5" fill="#FFFFFF" />
          <circle cx="43" cy="31" r="6.5" fill="#FFFFFF" />
          <circle cx="21" cy="31.5" r="1.8" fill="#0B1821" />
          <circle cx="43" cy="31.5" r="1.8" fill="#0B1821" />
        </>
      )}

      {face === 'SCARED' && (
        <>
          <ellipse cx="21" cy="31" rx="6.2" ry="7.2" fill="#FFFFFF" />
          <ellipse cx="43" cy="31" rx="6.2" ry="7.2" fill="#FFFFFF" />
          <circle cx="21" cy="31.5" r="1.7" fill="#0B1821" />
          <circle cx="43" cy="31.5" r="1.7" fill="#0B1821" />
          <circle cx="19.6" cy="28.6" r="0.95" fill="#FFFFFF" />
          <circle cx="41.6" cy="28.6" r="0.95" fill="#FFFFFF" />
        </>
      )}

      {face === 'SMUG' && (
        <>
          <ellipse cx="21" cy="31.5" rx="5.2" ry="5.5" fill="#FFFFFF" />
          <ellipse cx="43" cy="30.5" rx="5.2" ry="6" fill="#FFFFFF" />
          {/* Half-lidded left eye & raised knowing right eye, side-glancing pupils */}
          <path d="M15.4 25.8 H26.6 V30.4 H15.4 Z" fill={lidFill} />
          <path d="M15.5 30.4 L26.5 29.4" stroke="#DBEAFE" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="22.8" cy="32.3" r="2.4" fill="#0B1821" />
          <circle cx="44.8" cy="31.3" r="2.5" fill="#0B1821" />
          <circle cx="21.9" cy="31.2" r="0.8" fill="#FFFFFF" />
          <circle cx="43.8" cy="29.4" r="0.95" fill="#FFFFFF" />
        </>
      )}

      {/* Expressive Mouth */}
      {face === 'HAPPY' && (
        <path
          d="M23 45.5 Q32 52 41 45.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {face === 'CONFIDENT' && (
        <path
          d="M22 45.5 Q33 52.5 43 44"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {(face === 'BORED' || face === 'NEUTRAL') && (
        <path
          d="M24 46.5 L40 46.5"
          stroke={face === 'NEUTRAL' ? '#FFFFFF' : '#BFDBFE'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {face === 'SAD' && (
        <path
          d="M22 50 Q32 43.5 42 50"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {face === 'MISSED_YOU' && (
        <path
          d="M21 44.5 Q32 55 43 44.5 Z"
          fill="#0B1821"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {face === 'ANNOYED' && (
        <path
          d="M24 49 Q32 45 40 49"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
      {face === 'NERVOUS' && (
        <path
          d="M22 48 Q27 45.5 32 48 Q37 50.5 42 48"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {face === 'PANICKING' && (
        <ellipse
          cx="32"
          cy="48.5"
          rx="5.5"
          ry="4.5"
          fill="#0B1821"
          stroke="#FFFFFF"
          strokeWidth="2.2"
        />
      )}
      {face === 'SCARED' && (
        <path
          d="M22 48.5 Q25.5 45.2 29 48.5 Q32 51.4 35 48.5 Q38.5 45.2 42 48.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {face === 'SMUG' && (
        <>
          {/* Distinct sideways grin */}
          <path
            d="M21.5 47.5 Q34 49.5 44.5 41.5"
            stroke="#FFFFFF"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <path
            d="M42.5 39.8 Q45.5 41 45 43.8"
            stroke="#DBEAFE"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

function PipPixelSprite1999({
  size,
  mood,
  shakeTick,
  goldPipSwitch,
}: {
  size: number;
  mood: PipFaceState;
  shakeTick: number;
  goldPipSwitch?: {
    onClick: () => void;
    disabled?: boolean;
    showGlint?: boolean;
    ariaLabel?: string;
  };
}) {
  const w = size + 26;
  const h = size + 16;
  const btnTop = Math.max(2, Math.round(h * 0.25) - 22);

  return (
    <div
      key={
        mood === 'ANNOYED' || mood === 'PANICKING'
          ? `px-shake-${mood}-${shakeTick}`
          : 'px-steady'
      }
      className={`relative flex items-center justify-center select-none shrink-0 ${
        mood === 'ANNOYED' || mood === 'PANICKING'
          ? 'pip-anim-annoyed-shake'
          : mood === 'SCARED'
            ? 'pip-anim-scared-tremble'
            : ''
      }`}
      style={{ width: w, height: h }}
    >
      <svg
        width={w}
        height={h}
        viewBox="0 0 24 20"
        shapeRendering="crispEdges"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Left pixel white glove */}
        <rect
          x={mood === 'SCARED' ? 3 : 1}
          y={mood === 'PANICKING' ? 5 : mood === 'SAD' ? 14 : mood === 'SCARED' ? 11 : 12}
          width="3"
          height="3"
          fill="#FFFFFF"
        />
        <rect
          x={mood === 'SCARED' ? 2 : 0}
          y={mood === 'PANICKING' ? 6 : mood === 'SAD' ? 15 : mood === 'SCARED' ? 12 : 13}
          width="1"
          height="2"
          fill="#CBD5E1"
        />

        {/* Right pixel white glove */}
        <rect
          x={mood === 'SCARED' ? 18 : 20}
          y={
            mood === 'MISSED_YOU'
              ? 4
              : mood === 'PANICKING'
                ? 5
                : mood === 'BORED' || mood === 'SAD'
                  ? 14
                  : mood === 'SCARED'
                    ? 11
                    : 12
          }
          width="3"
          height="3"
          fill="#FFFFFF"
        />
        <rect
          x={mood === 'SCARED' ? 21 : 23}
          y={
            mood === 'MISSED_YOU'
              ? 5
              : mood === 'PANICKING'
                ? 6
                : mood === 'BORED' || mood === 'SAD'
                  ? 15
                  : mood === 'SCARED'
                    ? 12
                    : 13
          }
          width="1"
          height="2"
          fill="#CBD5E1"
        />

        {/* 1999 Pixel Die Shadow Outline + Isometric Top Strip */}
        <rect x="4" y="2" width="16" height="16" fill="#0F172A" />
        <rect x="5" y="1" width="14" height="2" fill="#60A5FA" />
        <rect x="5" y="3" width="14" height="14" fill="#2563EB" />
        <rect x="17" y="3" width="2" height="14" fill="#1D4ED8" />

        {/* Single Gold Pixel Pip */}
        <rect x="11" y="4" width="2" height="2" fill="#FACC15" />

        {/* Pixel Brows */}
        {mood === 'ANNOYED' && (
          <>
            <rect x="7" y="7" width="3" height="1" fill="#FFFFFF" />
            <rect x="9" y="8" width="1" height="1" fill="#FFFFFF" />
            <rect x="14" y="7" width="3" height="1" fill="#FFFFFF" />
            <rect x="14" y="8" width="1" height="1" fill="#FFFFFF" />
          </>
        )}
        {(mood === 'MISSED_YOU' || mood === 'PANICKING' || mood === 'SCARED') && (
          <>
            <rect x="7" y="6" width="3" height="1" fill="#FFFFFF" />
            <rect x="14" y="6" width="3" height="1" fill="#FFFFFF" />
          </>
        )}
        {(mood === 'NERVOUS' || mood === 'SAD') && (
          <>
            <rect x="7" y="7" width="2" height="1" fill="#DBEAFE" />
            <rect x="9" y="6" width="1" height="1" fill="#DBEAFE" />
            <rect x="14" y="6" width="1" height="1" fill="#DBEAFE" />
            <rect x="15" y="7" width="2" height="1" fill="#DBEAFE" />
          </>
        )}
        {mood === 'NEUTRAL' && (
          <>
            <rect x="7" y="7" width="3" height="1" fill="#DBEAFE" />
            <rect x="14" y="7" width="3" height="1" fill="#DBEAFE" />
          </>
        )}
        {mood === 'SMUG' && (
          <>
            {/* 1999 pixel SMUG: flat left brow, raised arched right brow */}
            <rect x="7" y="8" width="3" height="1" fill="#DBEAFE" />
            <rect x="14" y="6" width="2" height="1" fill="#FFFFFF" />
            <rect x="16" y="5" width="2" height="1" fill="#FFFFFF" />
          </>
        )}

        {/* Pixel Eyes */}
        {mood === 'BORED' ? (
          <>
            <rect x="7" y="8" width="3" height="1" fill="#93C5FD" />
            <rect x="14" y="8" width="3" height="1" fill="#93C5FD" />
            <rect x="7" y="9" width="3" height="2" fill="#FFFFFF" />
            <rect x="14" y="9" width="3" height="2" fill="#FFFFFF" />
            <rect x="8" y="10" width="1" height="1" fill="#0F172A" />
            <rect x="15" y="10" width="1" height="1" fill="#0F172A" />
          </>
        ) : mood === 'SMUG' ? (
          <>
            <rect x="7" y="9" width="3" height="2" fill="#FFFFFF" />
            <rect x="14" y="8" width="3" height="3" fill="#FFFFFF" />
            <rect x="9" y="9" width="1" height="2" fill="#0F172A" />
            <rect x="16" y="9" width="1" height="2" fill="#0F172A" />
          </>
        ) : mood === 'ANNOYED' ? (
          <>
            <rect x="7" y="9" width="3" height="2" fill="#FFFFFF" />
            <rect x="14" y="9" width="3" height="2" fill="#FFFFFF" />
            <rect x="8" y="9" width="1" height="2" fill="#0F172A" />
            <rect x="15" y="9" width="1" height="2" fill="#0F172A" />
          </>
        ) : mood === 'PANICKING' || mood === 'SCARED' ? (
          <>
            <rect x="6" y="7" width="4" height="4" fill="#FFFFFF" />
            <rect x="14" y="7" width="4" height="4" fill="#FFFFFF" />
            <rect x="8" y="9" width="1" height="1" fill="#0F172A" />
            <rect x="15" y="9" width="1" height="1" fill="#0F172A" />
          </>
        ) : (
          <>
            <rect x="7" y="8" width="3" height="3" fill="#FFFFFF" />
            <rect x="14" y="8" width="3" height="3" fill="#FFFFFF" />
            <rect
              x={mood === 'NERVOUS' ? 9 : 8}
              y={mood === 'SAD' ? 10 : 9}
              width="1"
              height={mood === 'SAD' ? 1 : 2}
              fill="#0F172A"
            />
            <rect
              x={mood === 'NERVOUS' ? 16 : 15}
              y={mood === 'SAD' ? 10 : 9}
              width="1"
              height={mood === 'SAD' ? 1 : 2}
              fill="#0F172A"
            />
            {mood === 'SAD' && <rect x="6" y="11" width="1" height="2" fill="#7DD3FC" />}
          </>
        )}

        {/* Pixel Mouth */}
        {(mood === 'HAPPY' || mood === 'CONFIDENT') && (
          <>
            <rect x="8" y="13" width="1" height="1" fill="#FFFFFF" />
            <rect x="9" y="14" width="6" height="1" fill="#FFFFFF" />
            <rect x="15" y="13" width="1" height="1" fill="#FFFFFF" />
          </>
        )}
        {mood === 'SMUG' && (
          <>
            {/* Sideways pixel grin */}
            <rect x="8" y="14" width="5" height="1" fill="#FFFFFF" />
            <rect x="13" y="13" width="2" height="1" fill="#FFFFFF" />
            <rect x="15" y="12" width="1" height="1" fill="#FFFFFF" />
          </>
        )}
        {mood === 'MISSED_YOU' && (
          <>
            <rect x="8" y="12" width="8" height="1" fill="#FFFFFF" />
            <rect x="9" y="13" width="6" height="2" fill="#0F172A" />
            <rect x="10" y="14" width="4" height="1" fill="#FFFFFF" />
          </>
        )}
        {(mood === 'BORED' || mood === 'NEUTRAL') && (
          <rect
            x="9"
            y="14"
            width="6"
            height="1"
            fill={mood === 'NEUTRAL' ? '#FFFFFF' : '#BFDBFE'}
          />
        )}
        {(mood === 'ANNOYED' || mood === 'SAD') && (
          <>
            <rect x="9" y="13" width="6" height="1" fill="#FFFFFF" />
            <rect x="8" y="14" width="1" height="1" fill="#FFFFFF" />
            <rect x="15" y="14" width="1" height="1" fill="#FFFFFF" />
          </>
        )}
        {(mood === 'NERVOUS' || mood === 'SCARED') && (
          <>
            <rect x="8" y="14" width="2" height="1" fill="#FFFFFF" />
            <rect x="10" y="13" width="2" height="1" fill="#FFFFFF" />
            <rect x="12" y="14" width="2" height="1" fill="#FFFFFF" />
            <rect x="14" y="13" width="2" height="1" fill="#FFFFFF" />
          </>
        )}
        {mood === 'PANICKING' && (
          <>
            <rect x="10" y="13" width="4" height="3" fill="#FFFFFF" />
            <rect x="11" y="14" width="2" height="1" fill="#0F172A" />
          </>
        )}
      </svg>

      {goldPipSwitch && (
        <button
          type="button"
          data-testid="rescue-gold-pip-button"
          disabled={goldPipSwitch.disabled}
          onClick={goldPipSwitch.onClick}
          aria-label={goldPipSwitch.ariaLabel ?? "Touch Pip's gold dot"}
          className="absolute left-1/2 -translate-x-1/2 z-40 flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE047] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2A080D]"
          style={{ top: btnTop }}
        >
          {goldPipSwitch.showGlint && (
            <span
              aria-hidden="true"
              className="pointer-events-none h-4 w-4 rounded-full ah-gold-pip-glint"
            />
          )}
        </button>
      )}
    </div>
  );
}

export interface GoldPipSwitchConfig {
  onClick: () => void;
  disabled?: boolean;
  showGlint?: boolean;
  ariaLabel?: string;
}

export function PipCharacter({
  size = 54,
  mood = 'HAPPY',
  shakeTick = 0,
  era: eraOverride,
  goldPipSwitch,
}: {
  size?: number;
  mood?: PipFaceState;
  shakeTick?: number;
  era?: EraId;
  goldPipSwitch?: GoldPipSwitchConfig;
}) {
  const { era: contextEra } = useEra();
  const era = eraOverride ?? contextEra;

  if (era === '1999') {
    return (
      <PipPixelSprite1999
        size={size}
        mood={mood}
        shakeTick={shakeTick}
        goldPipSwitch={goldPipSwitch}
      />
    );
  }

  const half = size / 2;
  const isHolo = era === '2077';
  const isGlossy = era === '2010';

  const cubeTransformByMood: Record<PipFaceState, string> = {
    HAPPY: 'rotateX(-14deg) rotateY(18deg)',
    CONFIDENT: 'rotateX(-12deg) rotateY(18deg) scale3d(1.03, 1.03, 1.03)',
    NEUTRAL: 'rotateX(-10deg) rotateY(16deg)',
    SAD: 'rotateX(10deg) rotateY(16deg) rotateZ(-6deg) translateY(3px)',
    BORED: 'rotateX(-6deg) rotateY(24deg) rotateZ(-9deg) translateY(3px)',
    MISSED_YOU:
      'rotateX(-8deg) rotateY(6deg) scale3d(1.06, 1.06, 1.06) translateZ(6px)',
    ANNOYED: 'rotateX(12deg) rotateY(12deg)',
    NERVOUS: 'rotateX(-4deg) rotateY(26deg) rotateZ(-5deg) translateY(1px)',
    PANICKING: 'rotateX(14deg) rotateY(-14deg) rotateZ(7deg) translateY(2px)',
    SCARED: 'rotateX(6deg) rotateY(-10deg) rotateZ(-3deg) translateY(2px)',
    SMUG: 'rotateX(13deg) rotateY(22deg) rotateZ(-5deg) translateY(-1px)',
  };

  const frontClass = isHolo
    ? 'pip-face absolute inset-0 rounded-[6px] border-2 border-cyan-300/85 bg-gradient-to-br from-cyan-500/45 via-violet-600/35 to-fuchsia-900/55 shadow-[0_0_14px_rgba(34,211,238,0.4)] overflow-hidden'
    : isGlossy
      ? 'pip-face absolute inset-0 rounded-[12px] border-2 border-white/80 bg-gradient-to-br from-[#60A5FA] via-[#2563EB] to-[#1E40AF] shadow-[inset_0_3px_6px_rgba(255,255,255,0.55),0_4px_10px_rgba(30,64,175,0.35)] overflow-hidden'
      : 'pip-face absolute inset-0 rounded-[10px] border-2 border-blue-300/75 bg-gradient-to-br from-[#3B77F6] via-[#245CE8] to-[#1A43B5] shadow-inner overflow-hidden';

  const topClass = isHolo
    ? 'pip-face absolute inset-0 rounded-[6px] border border-cyan-300/75 bg-cyan-400/25'
    : isGlossy
      ? 'pip-face absolute inset-0 rounded-[12px] border border-white/75 bg-gradient-to-br from-[#93C5FD] to-[#3B82F6]'
      : 'pip-face absolute inset-0 rounded-[10px] border border-blue-200/50 bg-gradient-to-br from-[#5B8EFF] to-[#245CE8]';

  const rightClass = isHolo
    ? 'pip-face absolute inset-0 rounded-[6px] border border-fuchsia-400/60 bg-violet-900/40'
    : isGlossy
      ? 'pip-face absolute inset-0 rounded-[12px] border border-blue-200/50 bg-gradient-to-b from-[#2563EB] to-[#1E3A8A]'
      : 'pip-face absolute inset-0 rounded-[10px] border border-blue-400/35 bg-gradient-to-b from-[#1E4AD1] to-[#173594]';

  const leftClass = isHolo
    ? 'pip-face absolute inset-0 rounded-[6px] border border-cyan-300/70 bg-violet-700/30'
    : 'pip-face absolute inset-0 rounded-[10px] border border-blue-300/45 bg-gradient-to-b from-[#245CE8] to-[#1A3FA8]';

  const gloveFill = isHolo ? 'rgba(224, 242, 254, 0.72)' : '#FFFFFF';
  const gloveStroke = isHolo ? '#22D3EE' : '#0B1821';
  const goldBtnTop = Math.max(0, Math.round(0.1953 * size - 14));

  return (
    <div
      className="relative flex items-center justify-center select-none shrink-0"
      style={{ width: size + 26, height: size + 16 }}
      aria-hidden={goldPipSwitch ? undefined : true}
    >
      {/* Left white glove */}
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`pointer-events-none absolute z-10 drop-shadow-xs transition-all duration-200 ${
          mood === 'PANICKING'
            ? 'left-0 top-2'
            : mood === 'SCARED'
              ? 'left-2.5 bottom-2.5 scale-90'
              : mood === 'SAD'
                ? 'left-0 bottom-1'
                : 'left-0 bottom-3'
        }`}
      >
        <circle cx="12" cy="12" r="7" fill={gloveFill} stroke={gloveStroke} strokeWidth="2" />
        <circle cx="7" cy="9" r="3" fill={gloveFill} stroke={gloveStroke} strokeWidth="1.5" />
      </svg>

      {/* CSS 3D Cube Scene */}
      <div
        key={
          mood === 'ANNOYED' || mood === 'PANICKING'
            ? `shake-${mood}-${shakeTick}`
            : 'steady'
        }
        aria-hidden="true"
        className={`pip-scene pointer-events-none ${
          mood === 'HAPPY' || mood === 'CONFIDENT'
            ? 'pip-anim-happy'
            : mood === 'ANNOYED' || mood === 'PANICKING'
              ? 'pip-anim-annoyed-shake'
              : mood === 'SCARED'
                ? 'pip-anim-scared-tremble'
                : ''
        }`}
        style={{ width: size, height: size }}
      >
        <div
          className="pip-cube relative h-full w-full"
          style={{ transform: cubeTransformByMood[mood] }}
        >
          <div
            className={frontClass}
            style={{ transform: `translateZ(${half}px)` }}
          >
            <div className="relative h-full w-full">
              <PipFaceSVG face={mood} era={era} />
              {isHolo && (
                <div className="ah-holo-scanlines pointer-events-none absolute inset-0 opacity-75" />
              )}
            </div>
          </div>

          <div
            className={topClass}
            style={{ transform: `rotateX(90deg) translateZ(${half}px)` }}
          />
          <div
            className={rightClass}
            style={{ transform: `rotateY(90deg) translateZ(${half}px)` }}
          />
          <div
            className={leftClass}
            style={{ transform: `rotateY(-90deg) translateZ(${half}px)` }}
          />
          <div
            className={`pip-face absolute inset-0 rounded-[10px] ${
              isHolo ? 'bg-cyan-950/40 border border-cyan-400/40' : 'bg-[#172554]'
            }`}
            style={{ transform: `rotateX(-90deg) translateZ(${half}px)` }}
          />
          <div
            className={`pip-face absolute inset-0 rounded-[10px] ${
              isHolo ? 'bg-blue-950/35 border border-cyan-400/40' : 'bg-[#1E3A8A]'
            }`}
            style={{ transform: `rotateY(180deg) translateZ(${half}px)` }}
          />
        </div>
      </div>

      {/* Right white glove */}
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`pointer-events-none absolute z-10 drop-shadow-xs transition-all duration-200 ${
          mood === 'BORED'
            ? 'right-0 bottom-1 pip-anim-bored-glove'
            : mood === 'MISSED_YOU'
              ? 'right-0 top-1 pip-anim-missed-glove'
              : mood === 'PANICKING'
                ? 'right-0 top-2'
                : mood === 'SCARED'
                  ? 'right-2.5 bottom-2.5 scale-90'
                  : mood === 'SAD'
                    ? 'right-0 bottom-1'
                    : 'right-0 bottom-3'
        }`}
      >
        <circle cx="12" cy="12" r="7" fill={gloveFill} stroke={gloveStroke} strokeWidth="2" />
        <circle cx="17" cy="9" r="3" fill={gloveFill} stroke={gloveStroke} strokeWidth="1.5" />
      </svg>

      {goldPipSwitch && (
        <button
          type="button"
          data-testid="rescue-gold-pip-button"
          disabled={goldPipSwitch.disabled}
          onClick={goldPipSwitch.onClick}
          aria-label={goldPipSwitch.ariaLabel ?? "Touch Pip's gold dot"}
          className="absolute left-1/2 -translate-x-1/2 z-40 flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE047] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2A080D]"
          style={{ top: goldBtnTop }}
        >
          {goldPipSwitch.showGlint && (
            <span
              aria-hidden="true"
              className="pointer-events-none h-4 w-4 rounded-full ah-gold-pip-glint"
            />
          )}
        </button>
      )}
    </div>
  );
}

export function getMoodTextClass(mood: PipFaceState, era: EraId): string {
  if (era === '2010') {
    const lightMap: Record<PipFaceState, string> = {
      HAPPY: 'text-blue-700',
      BORED: 'text-slate-600',
      MISSED_YOU: 'text-amber-700',
      ANNOYED: 'text-rose-700',
      NEUTRAL: 'text-slate-700',
      SAD: 'text-indigo-700',
      SCARED: 'text-rose-700',
      SMUG: 'text-amber-700',
      CONFIDENT: 'text-blue-700',
      NERVOUS: 'text-amber-700',
      PANICKING: 'text-rose-700',
    };
    return lightMap[mood];
  }
  if (era === '2077') {
    const holoMap: Record<PipFaceState, string> = {
      HAPPY: 'text-cyan-300',
      BORED: 'text-slate-400',
      MISSED_YOU: 'text-amber-300',
      ANNOYED: 'text-rose-300',
      NEUTRAL: 'text-cyan-200',
      SAD: 'text-sky-300',
      SCARED: 'text-amber-300',
      SMUG: 'text-fuchsia-300',
      CONFIDENT: 'text-cyan-300',
      NERVOUS: 'text-amber-300',
      PANICKING: 'text-rose-300',
    };
    return holoMap[mood];
  }
  const darkMap: Record<PipFaceState, string> = {
    HAPPY: 'text-blue-300',
    BORED: 'text-slate-300',
    MISSED_YOU: 'text-amber-300',
    ANNOYED: 'text-rose-300',
    NEUTRAL: 'text-slate-200',
    SAD: 'text-sky-300',
    SCARED: 'text-amber-300',
    SMUG: 'text-[#FFD166]',
    CONFIDENT: 'text-blue-300',
    NERVOUS: 'text-amber-300',
    PANICKING: 'text-rose-300',
  };
  return darkMap[mood];
}

function EmployeePin() {
  return (
    <div
      data-testid="employee-of-month-badge"
      className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#E6C77A]/55 bg-[#3D0D14] px-2 py-0.5 text-[10px] font-semibold text-[#F6E2A6]"
      title="Cosmetic award earned by winning Interview Showdown"
    >
      <Award className="h-3 w-3 text-[#E6C77A] shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">Employee of the Month</span>
    </div>
  );
}

export function PipMascot({
  variant = 'panel',
  overrideLine,
  hasEmployeeBadge = false,
}: PipMascotProps) {
  const { era } = useEra();
  const {
    currentLine,
    visible,
    faceState,
    moodLabel,
    shakeTick,
    isValidationPinned,
  } = usePip();
  const displayLine =
    overrideLine && !isValidationPinned ? overrideLine : currentLine;
  const isBubbleShown = isValidationPinned || Boolean(overrideLine) || visible;
  const moodClass = getMoodTextClass(faceState, era);

  if (variant === 'inline') {
    return (
      <div
        data-testid="pip-inline-card"
        data-pip-mood={faceState}
        className="flex items-center gap-3 rounded-xl ah-inset border px-3 py-2.5"
      >
        <PipCharacter size={36} mood={faceState} shakeTick={shakeTick} era={era} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold ah-text-strong">
            <span>Pip</span>
            <span aria-hidden="true" className="ah-text-muted">·</span>
            <span
              data-testid="pip-mood-label"
              className={`font-mono-num text-[11px] font-bold tracking-wider ${moodClass}`}
            >
              {moodLabel}
            </span>
          </div>
          <p
            role="status"
            aria-live="polite"
            data-testid="pip-inline-speech"
            className={`text-xs leading-snug mt-0.5 transition-opacity duration-200 ${
              isBubbleShown ? 'opacity-100' : 'opacity-65'
            }`}
          >
            “{displayLine}”
          </p>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        data-pip-mood={faceState}
        className="flex items-center gap-3 px-3 py-2 rounded-xl ah-card border"
      >
        <div className="flex flex-col items-center shrink-0 min-w-[66px]">
          <PipCharacter size={32} mood={faceState} shakeTick={shakeTick} era={era} />
          <span className="mt-0.5 text-xs font-bold leading-tight ah-text-strong">
            Pip
          </span>
          <span
            data-testid="pip-mood-label"
            className={`font-mono-num text-[10px] font-bold tracking-wider leading-tight ${moodClass}`}
          >
            {moodLabel}
          </span>
          {hasEmployeeBadge && <EmployeePin />}
        </div>
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-testid="pip-compact-speech"
          className={`relative flex-1 rounded-lg ah-inset border px-3 py-2 text-xs leading-snug transition-opacity duration-200 ${
            isBubbleShown ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {displayLine}
        </div>
      </div>
    );
  }

  // Desktop right-rail panel variant
  return (
    <div data-pip-mood={faceState} className="rounded-xl ah-card border p-4">
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center shrink-0 min-w-[82px]">
          <PipCharacter size={50} mood={faceState} shakeTick={shakeTick} era={era} />
          <span className="mt-1 text-xs font-bold tracking-wide ah-text-strong">
            Pip
          </span>
          <span
            data-testid="pip-mood-label"
            className={`mt-0.5 font-mono-num text-[11px] font-bold tracking-wider ${moodClass}`}
          >
            {moodLabel}
          </span>
        </div>

        <div className="flex-1 min-w-0 pt-1">
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-testid="pip-panel-speech"
            className={`relative rounded-xl ah-inset border px-3.5 py-2.5 text-sm leading-snug shadow-sm transition-all duration-200 ${
              isBubbleShown
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 -translate-y-0.5 pointer-events-none'
            }`}
          >
            <span
              aria-hidden="true"
              className="absolute -left-1.5 top-4 h-3 w-3 rotate-45 ah-inset border-l border-b"
            />
            {displayLine}
          </div>
          {hasEmployeeBadge && <EmployeePin />}
        </div>
      </div>
    </div>
  );
}
