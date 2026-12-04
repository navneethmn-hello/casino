import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import {
  BOUNCER_EMPTY_LINE,
  BOUNCER_LOCK_DURATION_MS,
  BOUNCER_MISS_LINES,
  BOUNCER_RIDDLE,
  BOUNCER_SUCCESS_LINE,
  evaluateBouncerSubmission,
  getRemainingLockSeconds,
  readBouncerStorage,
  writeBouncerStorage,
  type BouncerStorageState,
} from '../data/bouncer';
import type { PipMood } from '../data/pipLines';
import { PipCharacter } from './PipMascot';

interface BouncerGateProps {
  onEntered: () => void;
}

export function BouncerGate({ onEntered }: BouncerGateProps) {
  const { era } = useEra();
  const { setBouncerActive } = usePip();

  const [initialState] = useState<BouncerStorageState>(() => readBouncerStorage());
  const [attempts, setAttempts] = useState<number>(initialState.attempts);
  const [lockUntil, setLockUntil] = useState<number | null>(initialState.lockUntil);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getRemainingLockSeconds(initialState.lockUntil)
  );
  const [answer, setAnswer] = useState('');
  const [isPassing, setIsPassing] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const [reactionLine, setReactionLine] = useState<string>(() => {
    if (initialState.lockUntil !== null) {
      return BOUNCER_MISS_LINES[3];
    }
    if (initialState.attempts === 1) return BOUNCER_MISS_LINES[1];
    if (initialState.attempts === 2) return BOUNCER_MISS_LINES[2];
    return BOUNCER_RIDDLE;
  });

  const [pipMood, setPipMood] = useState<PipMood>(() => {
    if (initialState.lockUntil !== null || initialState.attempts >= 2) {
      return 'ANNOYED';
    }
    if (initialState.attempts === 1) {
      return 'NEUTRAL';
    }
    return 'HAPPY';
  });

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const passTimerRef = useRef<number | null>(null);

  const isLocked = lockUntil !== null && remainingSeconds > 0;

  useEffect(() => {
    setBouncerActive(true);
    return () => {
      setBouncerActive(false);
      if (passTimerRef.current !== null) {
        window.clearTimeout(passTimerRef.current);
      }
    };
  }, [setBouncerActive]);

  // Real-timestamp lockout countdown (survives refresh & hidden tabs accurately)
  const syncLockTimer = useCallback(() => {
    if (lockUntil === null) return;
    const left = getRemainingLockSeconds(lockUntil);
    setRemainingSeconds(left);

    if (left <= 0) {
      setLockUntil(null);
      setAttempts(0);
      setPipMood('HAPPY');
      setReactionLine(BOUNCER_RIDDLE);
      writeBouncerStorage({ passed: false, attempts: 0, lockUntil: null });
      window.requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
    }
  }, [lockUntil]);

  useEffect(() => {
    if (lockUntil === null) return;
    syncLockTimer();

    const intervalId = window.setInterval(syncLockTimer, 200);
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        syncLockTimer();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [lockUntil, syncLockTimer]);

  // Trap focus inside the door check dialog while active
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (inputRef.current && !inputRef.current.disabled) {
        inputRef.current.focus({ preventScroll: true });
      } else {
        dialogRef.current?.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isLocked || isPassing) return;

    const result = evaluateBouncerSubmission(answer);

    if (result === 'empty') {
      setReactionLine(BOUNCER_EMPTY_LINE);
      inputRef.current?.focus({ preventScroll: true });
      return;
    }

    if (result === 'correct') {
      writeBouncerStorage({ passed: true, attempts: 0, lockUntil: null });
      setAttempts(0);
      setLockUntil(null);
      setPipMood('HAPPY');
      setReactionLine(BOUNCER_SUCCESS_LINE);
      setIsPassing(true);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const exitMs = prefersReduced ? 260 : 950;

      passTimerRef.current = window.setTimeout(() => {
        passTimerRef.current = null;
        onEntered();
      }, exitMs);
      return;
    }

    const nextAttempts = Math.min(3, attempts + 1) as 1 | 2 | 3;
    setAttempts(nextAttempts);
    setAnswer('');

    if (nextAttempts === 1) {
      setPipMood('NEUTRAL');
      setReactionLine(BOUNCER_MISS_LINES[1]);
      writeBouncerStorage({ passed: false, attempts: 1, lockUntil: null });
    } else if (nextAttempts === 2) {
      setPipMood('ANNOYED');
      setShakeTick((t) => t + 1);
      setReactionLine(BOUNCER_MISS_LINES[2]);
      writeBouncerStorage({ passed: false, attempts: 2, lockUntil: null });
    } else {
      const nextLockUntil = Date.now() + BOUNCER_LOCK_DURATION_MS;
      setPipMood('ANNOYED');
      setShakeTick((t) => t + 1);
      setReactionLine(BOUNCER_MISS_LINES[3]);
      setLockUntil(nextLockUntil);
      setRemainingSeconds(getRemainingLockSeconds(nextLockUntil));
      writeBouncerStorage({
        passed: false,
        attempts: 3,
        lockUntil: nextLockUntil,
      });
    }
  };

  const is1999 = era === '1999';
  const is2010 = era === '2010';
  const is2077 = era === '2077';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bouncer-gate-title"
      data-testid="bouncer-gate-overlay"
      tabIndex={-1}
      className={`fixed inset-0 z-50 ah-app-bg flex items-center justify-center p-4 sm:p-6 overflow-y-auto outline-none ah-bouncer-gate ${
        isPassing ? 'is-exiting' : ''
      }`}
    >
      <div className="w-full max-w-lg ah-card border p-5 sm:p-7 space-y-5 relative">
        {is1999 && (
          <div className="-mx-5 -mt-5 mb-2 flex items-center justify-between border-b border-slate-500 bg-[#162244] px-3 py-1.5 font-mono-num text-[11px] font-bold text-amber-300">
            <span>Afterhours_Door_Check.htm</span>
            <span>[GUEST LIST]</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold ah-text-muted">
              {is2077
                ? '// ENTRANCE CHECKPOINT'
                : is2010
                  ? 'Afterhours Social Club · Front Door'
                  : is1999
                    ? 'Afterhours Home Page · Door Check'
                    : 'Afterhours · Front Door'}
            </div>
            <h1
              id="bouncer-gate-title"
              className="font-display text-xl sm:text-2xl font-extrabold tracking-tight ah-text-strong"
            >
              Hold up—Pip’s working the door.
            </h1>
          </div>

          <span
            data-testid="bouncer-security-badge"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono-num font-extrabold tracking-wider shrink-0 ${
              is1999
                ? 'rounded-none border-2 border-amber-300 bg-[#080D1A] text-amber-300'
                : is2010
                  ? 'rounded-md border border-blue-700 bg-blue-700 text-white shadow-xs'
                  : is2077
                    ? 'rounded-[3px] border border-cyan-400 bg-cyan-950/80 text-cyan-200'
                    : 'rounded-md border border-amber-400/55 bg-[#0B1821] text-amber-300'
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SECURITY</span>
          </span>
        </div>

        {/* Pip Bouncer Avatar + Speech */}
        <div className="rounded-xl ah-inset border p-4 flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <div
            data-testid="bouncer-pip-actor"
            className={`flex flex-col items-center shrink-0 ah-bouncer-pip-step ${
              isPassing ? 'is-stepping-aside' : ''
            }`}
          >
            <PipCharacter
              size={64}
              mood={pipMood}
              shakeTick={shakeTick}
              era={era}
            />
            <span className="mt-1 text-xs font-bold ah-text-strong">Pip</span>
            <span className="mt-0.5 rounded bg-slate-900/90 border border-amber-400/50 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold tracking-widest text-amber-300">
              SECURITY
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
            <div
              role="status"
              aria-live="polite"
              data-testid="bouncer-pip-speech"
              className="rounded-xl ah-card border px-3.5 py-3 text-sm font-medium leading-relaxed ah-text-strong"
            >
              “{reactionLine}”
            </div>

            {reactionLine !== BOUNCER_RIDDLE && !isPassing && (
              <p
                data-testid="bouncer-riddle-reminder"
                className="text-xs leading-relaxed ah-text-muted"
              >
                Riddle: “{BOUNCER_RIDDLE}”
              </p>
            )}
          </div>
        </div>

        {/* Door Check Form */}
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="bouncer-answer-input"
              className="block text-xs font-semibold ah-text-strong"
            >
              Your answer
            </label>
            <input
              ref={inputRef}
              id="bouncer-answer-input"
              type="text"
              autoComplete="off"
              disabled={isLocked || isPassing}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer..."
              className="h-11 w-full rounded-xl ah-input border px-3.5 text-sm focus:border-[#1475E1] focus:outline-none disabled:opacity-50"
            />
          </div>

          {isLocked && (
            <div
              role="status"
              aria-live="polite"
              data-testid="bouncer-lock-status"
              className="rounded-lg ah-alert-error border px-3.5 py-2.5 font-mono-num text-xs font-bold"
            >
              Door locked · Try again in {remainingSeconds}s
            </div>
          )}

          <button
            type="submit"
            disabled={isLocked || isPassing}
            data-testid="bouncer-submit-button"
            className="h-11 w-full rounded-lg ah-btn-primary px-5 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Answer Pip
          </button>
        </form>
      </div>
    </div>
  );
}
