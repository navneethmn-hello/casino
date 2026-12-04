import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePip } from './PipContext';

export type TakeoverPhase = 'normal' | 'breaking' | 'occupied' | 'restoring';

export const TAKEOVER_DELAY_MS = 35_000;
const TAKEOVER_RESCUED_STORAGE_KEY = 'ah_takeover_rescued_v1';

interface TakeoverState {
  phase: TakeoverPhase;
  isTakeoverActive: boolean;
  wordmarkBroken: boolean;
  navBroken: boolean;
  mainBroken: boolean;
  pipBroken: boolean;
  stageVisible: boolean;
  domeLifted: boolean;
  rueExited: boolean;
  glintVisible: boolean;
  reducedMotion: boolean;
  triggerRescue: () => void;
}

const TakeoverContext = createContext<TakeoverState | null>(null);

function readTakeoverCompleted(): boolean {
  try {
    return window.sessionStorage.getItem(TAKEOVER_RESCUED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markTakeoverCompleted(): void {
  try {
    window.sessionStorage.setItem(TAKEOVER_RESCUED_STORAGE_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function TakeoverProvider({
  children,
  siteEntered = true,
}: {
  children: React.ReactNode;
  siteEntered?: boolean;
}) {
  const { setTakeoverActive, triggerTakeoverRescue } = usePip();

  const [phase, setPhase] = useState<TakeoverPhase>('normal');
  const [breakingStep, setBreakingStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [restoringStep, setRestoringStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [glintVisible, setGlintVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    prefersReducedMotion()
  );

  const phaseRef = useRef<TakeoverPhase>('normal');
  phaseRef.current = phase;

  const hasCompletedRef = useRef<boolean>(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const startBreaking = useCallback(() => {
    if (hasCompletedRef.current || phaseRef.current !== 'normal') return;

    clearAllTimers();
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const isReduced = prefersReducedMotion();
    setReducedMotion(isReduced);
    setTakeoverActive(true);
    setGlintVisible(false);
    setRestoringStep(0);
    setBreakingStep(1);
    setPhase('breaking');

    const step2Ms = isReduced ? 350 : 1150;
    const step3Ms = isReduced ? 700 : 2300;
    const step4Ms = isReduced ? 1050 : 3450;
    const occupyMs = isReduced ? 1550 : 5000;
    const glintDelayMs = isReduced ? 1800 : 3200;

    schedule(() => {
      if (phaseRef.current === 'breaking') setBreakingStep(2);
    }, step2Ms);

    schedule(() => {
      if (phaseRef.current === 'breaking') setBreakingStep(3);
    }, step3Ms);

    schedule(() => {
      if (phaseRef.current === 'breaking') setBreakingStep(4);
    }, step4Ms);

    schedule(() => {
      if (phaseRef.current === 'breaking') {
        setPhase('occupied');
        schedule(() => {
          if (phaseRef.current === 'occupied') {
            setGlintVisible(true);
          }
        }, glintDelayMs);
      }
    }, occupyMs);
  }, [clearAllTimers, schedule, setTakeoverActive]);

  // Schedule the 35-second takeover once per fresh tab session AFTER visitor enters the site
  useEffect(() => {
    if (!siteEntered) return;
    if (readTakeoverCompleted()) {
      hasCompletedRef.current = true;
      return;
    }

    const triggerTimer = window.setTimeout(() => {
      startBreaking();
    }, TAKEOVER_DELAY_MS);

    return () => {
      window.clearTimeout(triggerTimer);
      clearAllTimers();
    };
  }, [clearAllTimers, siteEntered, startBreaking]);

  const triggerRescue = useCallback(() => {
    // Ignore duplicate rescue inputs or clicks outside occupied phase
    if (phaseRef.current !== 'occupied') return;

    clearAllTimers();
    const isReduced = prefersReducedMotion();
    setReducedMotion(isReduced);
    setGlintVisible(false);
    setRestoringStep(0);
    setPhase('restoring');

    const revPipMs = isReduced ? 180 : 600;
    const revMainMs = isReduced ? 460 : 1400;
    const revNavMs = isReduced ? 740 : 2200;
    const revWordmarkMs = isReduced ? 1020 : 3000;
    const doneMs = isReduced ? 1360 : 3850;

    triggerTakeoverRescue(doneMs + 3200);

    // Reverse order: 4 (Pip panel) -> 3 (Main panel) -> 2 (Nav) -> 1 (Wordmark) -> normal
    schedule(() => {
      if (phaseRef.current === 'restoring') setRestoringStep(1);
    }, revPipMs);

    schedule(() => {
      if (phaseRef.current === 'restoring') setRestoringStep(2);
    }, revMainMs);

    schedule(() => {
      if (phaseRef.current === 'restoring') setRestoringStep(3);
    }, revNavMs);

    schedule(() => {
      if (phaseRef.current === 'restoring') setRestoringStep(4);
    }, revWordmarkMs);

    schedule(() => {
      if (phaseRef.current !== 'restoring') return;
      hasCompletedRef.current = true;
      markTakeoverCompleted();
      setPhase('normal');
      setBreakingStep(0);
      setRestoringStep(0);

      const prevEl = previousFocusRef.current;
      previousFocusRef.current = null;
      window.requestAnimationFrame(() => {
        if (prevEl && document.contains(prevEl)) {
          prevEl.focus({ preventScroll: true });
        }
      });
    }, doneMs);
  }, [clearAllTimers, schedule, triggerTakeoverRescue]);

  const isTakeoverActive = phase !== 'normal';

  const wordmarkBroken =
    (phase === 'breaking' && breakingStep >= 1) ||
    phase === 'occupied' ||
    (phase === 'restoring' && restoringStep < 4);

  const navBroken =
    (phase === 'breaking' && breakingStep >= 2) ||
    phase === 'occupied' ||
    (phase === 'restoring' && restoringStep < 3);

  const mainBroken =
    (phase === 'breaking' && breakingStep >= 3) ||
    phase === 'occupied' ||
    (phase === 'restoring' && restoringStep < 2);

  const pipBroken =
    (phase === 'breaking' && breakingStep >= 4) ||
    phase === 'occupied' ||
    (phase === 'restoring' && restoringStep < 1);

  const stageVisible =
    (phase === 'breaking' && breakingStep >= 4) ||
    phase === 'occupied' ||
    (phase === 'restoring' && restoringStep < 1);

  const domeLifted = phase === 'restoring';
  const rueExited = phase === 'restoring';

  const value = useMemo<TakeoverState>(
    () => ({
      phase,
      isTakeoverActive,
      wordmarkBroken,
      navBroken,
      mainBroken,
      pipBroken,
      stageVisible,
      domeLifted,
      rueExited,
      glintVisible,
      reducedMotion,
      triggerRescue,
    }),
    [
      phase,
      isTakeoverActive,
      wordmarkBroken,
      navBroken,
      mainBroken,
      pipBroken,
      stageVisible,
      domeLifted,
      rueExited,
      glintVisible,
      reducedMotion,
      triggerRescue,
    ]
  );

  return (
    <TakeoverContext.Provider value={value}>{children}</TakeoverContext.Provider>
  );
}

export function useTakeover(): TakeoverState {
  const ctx = useContext(TakeoverContext);
  if (!ctx) {
    throw new Error('useTakeover must be used inside TakeoverProvider');
  }
  return ctx;
}
