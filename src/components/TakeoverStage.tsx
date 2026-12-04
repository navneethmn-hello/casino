import React, { useEffect, useRef } from 'react';
import { useEra } from '../context/EraContext';
import { useTakeover } from '../context/TakeoverContext';
import { PipCharacter } from './PipMascot';
import { RueCharacter } from './RueMascot';

function GlassDisplayDome({
  lifted,
  is1999,
  is2077,
}: {
  lifted: boolean;
  is1999: boolean;
  is2077: boolean;
}) {
  const strokeMain = is2077 ? '#FDE047' : '#F6E2A6';

  return (
    <div
      aria-hidden="true"
      data-testid="glass-display-dome"
      className={`pointer-events-none absolute inset-x-0 -top-6 bottom-0 z-30 flex flex-col items-center justify-end ah-dome-layer ${
        lifted ? 'is-lifted' : ''
      }`}
    >
      <svg
        viewBox="0 0 180 184"
        className="pointer-events-none h-[182px] w-[176px] overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="domeGlass" x1="20" y1="16" x2="160" y2="168" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#E0F2FE" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#F6E2A6" stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id="domeGoldRim" x1="16" y1="162" x2="164" y2="176" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F6E2A6" />
            <stop offset="50%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#9A7B2C" />
          </linearGradient>
        </defs>

        {/* Gold finial knob on top of dome */}
        <circle
          cx="90"
          cy="14"
          r="7"
          fill="url(#domeGoldRim)"
          stroke="#2A080D"
          strokeWidth="1.5"
        />
        <rect
          x="83"
          y="20"
          width="14"
          height="5"
          rx="2.5"
          fill="url(#domeGoldRim)"
          stroke="#2A080D"
          strokeWidth="1"
        />

        {/* Curved Glass Bell Cloche */}
        <path
          d={
            is1999
              ? 'M24 166 V64 L44 26 H136 L156 64 V166 Z'
              : 'M24 166 V84 C24 44, 52 24, 90 24 C128 24, 156 44, 156 84 V166 Z'
          }
          fill="url(#domeGlass)"
          stroke={strokeMain}
          strokeOpacity="0.72"
          strokeWidth="2.2"
        />

        {/* Subtle glass reflection streaks (carefully kept clear of center gold pip) */}
        <path
          d="M36 146 V86 C36 62, 46 46, 62 38"
          stroke="#FFFFFF"
          strokeOpacity="0.48"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M144 136 V92 C144 76, 139 64, 132 54"
          stroke="#F6E2A6"
          strokeOpacity="0.26"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Champagne-Gold Dome Rim */}
        <rect
          x="18"
          y="164"
          width="144"
          height="10"
          rx={is1999 ? '0' : '5'}
          fill="url(#domeGoldRim)"
          stroke="#2A080D"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

export function TakeoverStage() {
  const { era } = useEra();
  const {
    phase,
    isTakeoverActive,
    stageVisible,
    domeLifted,
    rueExited,
    glintVisible,
    triggerRescue,
  } = useTakeover();

  const dialogRef = useRef<HTMLDivElement | null>(null);

  const is1999 = era === '1999';
  const is2010 = era === '2010';
  const is2077 = era === '2077';

  // Move focus into the takeover layer as soon as takeover activates, and trap Tab inside
  useEffect(() => {
    if (!isTakeoverActive) return;

    const frame = window.requestAnimationFrame(() => {
      if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
        dialogRef.current.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTakeoverActive || event.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (!current || !container.contains(current)) {
        event.preventDefault();
        first.focus({ preventScroll: true });
        return;
      }

      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isTakeoverActive, stageVisible]);

  if (!isTakeoverActive) {
    return null;
  }

  const pipMood = phase === 'restoring' ? 'HAPPY' : 'SCARED';
  const pleaLine =
    era === '1999'
      ? 'Whoa! Even my pixels feel cramped in this VIP jar!'
      : era === '2077'
        ? 'Containment field active—these oxblood walls are closing in!'
        : 'Hey! Watch the corners—it’s tight under this champagne glass!';

  const cardThemeClass = is1999
    ? 'rounded-none border-4 border-double border-[#E6C77A] bg-[#2D080E] shadow-[6px_6px_0_#000000]'
    : is2010
      ? 'rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-b from-[#661420] via-[#4A0E17] to-[#2B070D] shadow-[0_24px_60px_rgba(42,8,13,0.72),inset_0_1px_0_rgba(255,255,255,0.28)]'
      : is2077
        ? 'rounded-[4px] border border-[#E6C77A]/75 bg-gradient-to-b from-[#23060D] via-[#15040A] to-[#0B0207] shadow-[0_0_0_1px_rgba(230,199,122,0.28),0_20px_50px_rgba(0,0,0,0.85)]'
        : 'rounded-2xl border border-[#E6C77A]/55 bg-gradient-to-b from-[#4A0E17] via-[#340910] to-[#1F0509] shadow-[0_24px_64px_rgba(0,0,0,0.75)]';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Velvet Rope Hostile Takeover"
      data-testid="velvet-takeover-overlay"
      data-takeover-phase={phase}
      tabIndex={-1}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 outline-none transition-opacity duration-500 ${
        stageVisible
          ? 'bg-[#170306]/82 backdrop-blur-[3px] opacity-100'
          : 'bg-transparent pointer-events-auto opacity-100'
      }`}
    >
      {(stageVisible || phase === 'restoring') && (
        <div
          data-testid="velvet-takeover-stage"
          className={`relative w-full max-w-2xl overflow-hidden text-[#FFFBEB] ah-takeover-stage-card transition-all duration-500 ${cardThemeClass} ${
            stageVisible
              ? 'opacity-100 scale-100'
              : 'opacity-0 scale-95 pointer-events-none'
          }`}
        >
          {is1999 && (
            <div className="flex items-center justify-between border-b-2 border-[#E6C77A] bg-[#58111A] px-3 py-1.5 font-mono-num text-xs font-bold text-[#F6E2A6]">
              <span>VELVET_ROPE_GUESTLIST.HTM</span>
              <span>[VIP ONLY]</span>
            </div>
          )}

          {is2077 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 ah-holo-scanlines opacity-25"
            />
          )}

          <div className="relative z-10 p-4 sm:p-7 space-y-5">
            {/* Velvet Rope Branding & Copy */}
            <header className="text-center space-y-2 border-b border-[#E6C77A]/25 pb-4">
              <div className="font-display text-xs sm:text-sm font-extrabold tracking-[0.28em] text-[#E6C77A]">
                VELVET ROPE
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FFFBEB] text-balance">
                “Don’t worry, we fixed it.”
              </h2>
              <p className="mx-auto max-w-xl text-xs sm:text-sm leading-relaxed text-[#F6E2A6]/90">
                “Afterhours made you chase a button. We put the whole casino on a
                guest list.”
              </p>
            </header>

            {/* Center Stage: Trapped Pip under Glass Dome + Rue */}
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 sm:gap-5">
              {/* Trapped Pip + Glass Dome */}
              <div className="sm:col-span-6 flex flex-col items-center justify-center rounded-xl border border-[#E6C77A]/25 bg-[#1B0408]/80 px-4 pt-8 pb-4">
                <div className="relative flex flex-col items-center justify-end min-h-[154px] w-[176px]">
                  <div className="relative z-20 mb-2">
                    <PipCharacter
                      size={94}
                      mood={pipMood}
                      era={era}
                      goldPipSwitch={{
                        onClick: triggerRescue,
                        disabled: phase !== 'occupied',
                        showGlint: glintVisible && phase === 'occupied',
                        ariaLabel: "Touch Pip's gold dot",
                      }}
                    />
                  </div>

                  {/* Champagne Pedestal Base */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none relative z-10 h-3 w-40 rounded-full border border-[#2A080D] bg-gradient-to-r from-[#9A7B2C] via-[#F6E2A6] to-[#9A7B2C] shadow-md"
                  />

                  <GlassDisplayDome
                    lifted={domeLifted}
                    is1999={is1999}
                    is2077={is2077}
                  />
                </div>

                <div className="mt-2.5 flex items-center gap-2 text-xs">
                  <span className="font-bold text-white">Pip</span>
                  <span aria-hidden="true" className="text-[#E6C77A]/60">
                    ·
                  </span>
                  <span
                    data-testid="takeover-pip-mood"
                    className={`font-mono-num text-xs font-extrabold tracking-wider ${
                      pipMood === 'HAPPY' ? 'text-emerald-300' : 'text-[#FDE047]'
                    }`}
                  >
                    {pipMood}
                  </span>
                </div>
              </div>

              {/* Rue + Pip's Plea & Persistent Hint */}
              <div className="sm:col-span-6 flex flex-col justify-between gap-4">
                <div
                  data-testid="takeover-rue-actor"
                  className={`flex items-center gap-3 rounded-xl border border-[#E6C77A]/30 bg-[#2A080D]/85 p-3.5 ah-rue-layer ${
                    rueExited ? 'is-exited' : ''
                  }`}
                >
                  <RueCharacter
                    expression={rueExited ? 'exasperated' : 'amused'}
                    size={76}
                    era={era}
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-extrabold tracking-wide text-[#F6E2A6]">
                      Rue · Velvet Rope
                    </div>
                    <p className="text-xs leading-snug text-[#FFFBEB]/90">
                      {phase === 'restoring'
                        ? '“Wait—how did you unlock the display case?!”'
                        : '“Every blue die on the floor, accounted for. Six sides, zero loopholes.”'}
                    </p>
                  </div>
                </div>

                {/* Trapped Pip's Speech Bubble (always visible, never auto-fades) */}
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="takeover-pip-bubble"
                  className="rounded-xl border border-blue-300/40 bg-[#0F212E]/95 p-3.5 text-left shadow-lg space-y-2"
                >
                  {phase === 'restoring' ? (
                    <p className="text-sm font-semibold leading-snug text-emerald-200">
                      “You spotted it. Knew I could count on you.”
                    </p>
                  ) : (
                    <>
                      <p className="text-xs sm:text-sm font-medium leading-snug text-slate-100">
                        {pleaLine}
                      </p>
                      <p
                        data-testid="takeover-rescue-hint"
                        className="text-xs sm:text-sm font-bold leading-snug text-[#FDE047]"
                      >
                        “Psst. Rue counted my dots. Forgot to check the gold one.”
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
