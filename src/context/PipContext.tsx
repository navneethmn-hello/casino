import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useEra, type EraId } from './EraContext';
import {
  getActionPoolForEraAndMood,
  getChaseLineForEra,
  getMoodEventPool,
  getSubjectHoverLine,
  PIP_ERA_IDLE_GREETING,
  PIP_INTERVIEW_SYNC_LINES,
  PIP_MOOD_DISPLAY_LABEL,
  type PipFaceState,
  type PipInterviewExpression,
  type PipMood,
  type PipTrigger,
} from '../data/pipLines';

interface TriggerOptions {
  priority?: boolean;
  subject?: string;
}

interface PipState {
  currentLine: string;
  visible: boolean;
  mood: PipMood;
  faceState: PipFaceState;
  moodLabel: string;
  shakeTick: number;
  isValidationPinned: boolean;
  trigger: (kind: PipTrigger, options?: TriggerOptions) => void;
  triggerChaseStep: (step: 1 | 2 | 3 | 4) => void;
  setLobbySuspended: (paused: boolean) => void;
  setMoodOverride: (override: PipMood | null) => void;
  setInterviewFace: (face: PipInterviewExpression | null) => void;
  setTakeoverActive: (active: boolean) => void;
  setBouncerActive: (active: boolean) => void;
  triggerTakeoverRescue: (holdMs?: number) => void;
  pinValidationRoast: (line: string) => void;
  clearValidationRoast: () => void;
  announceFormSuccess: (line: string) => void;
}

const PipContext = createContext<PipState | null>(null);

const GLOBAL_COOLDOWN_MS = 2000;
const BUBBLE_FADE_MS = 3000;
const IDLE_TIMEOUT_MS = 15000;
const MISSED_YOU_HOLD_MS = 4000;
const ANNOYED_HOLD_MS = 2400;
const SURRENDER_POST_SPEECH_MS = 1600;

interface QueuedPrioritySpeech {
  kind: PipTrigger;
  line: string;
  expectedMood: PipMood;
  expectedEra: EraId;
  isSurrender: boolean;
}

const ALL_GREETINGS = new Set(Object.values(PIP_ERA_IDLE_GREETING));

export function PipProvider({ children }: { children: React.ReactNode }) {
  const { era } = useEra();
  const eraRef = useRef<EraId>(era);
  eraRef.current = era;

  const [currentLine, setCurrentLine] = useState<string>(
    () => PIP_ERA_IDLE_GREETING[era]
  );
  const [visible, setVisible] = useState<boolean>(true);
  const [mood, setMood] = useState<PipMood>('HAPPY');
  const [interviewFace, setInterviewFaceState] =
    useState<PipInterviewExpression | null>(null);
  const [isValidationPinned, setIsValidationPinned] = useState<boolean>(false);
  const [shakeTick, setShakeTick] = useState<number>(0);

  const moodRef = useRef<PipMood>('HAPPY');
  const moodOverrideRef = useRef<PipMood | null>(null);
  const interviewFaceRef = useRef<PipInterviewExpression | null>(null);
  const validationPinnedRef = useRef<boolean>(false);
  const lastSpokenAtRef = useRef<number>(Date.now());
  const lastGlobalLineRef = useRef<string>(PIP_ERA_IDLE_GREETING[era]);
  const lastLineByKeyRef = useRef<Record<string, string>>({});

  const fadeTimerRef = useRef<number | null>(null);
  const priorityTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const missedYouTimerRef = useRef<number | null>(null);
  const annoyedTimerRef = useRef<number | null>(null);
  const rescueHoldTimerRef = useRef<number | null>(null);

  const pendingPriorityRef = useRef<QueuedPrioritySpeech | null>(null);
  const wasHiddenRef = useRef<boolean>(false);
  const lobbySuspendedRef = useRef<boolean>(false);
  const takeoverActiveRef = useRef<boolean>(false);
  const bouncerActiveRef = useRef<boolean>(false);
  const takeoverRescueHoldRef = useRef<boolean>(false);
  const prevEraRef = useRef<EraId>(era);

  const isCommentaryPaused = () =>
    lobbySuspendedRef.current ||
    takeoverActiveRef.current ||
    bouncerActiveRef.current ||
    validationPinnedRef.current;

  const clearTimer = (ref: React.MutableRefObject<number | null>) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      ref.current = null;
    }
  };

  const clearQueuedSpeech = useCallback(() => {
    clearTimer(priorityTimerRef);
    pendingPriorityRef.current = null;
  }, []);

  useEffect(() => {
    if (prevEraRef.current !== era) {
      prevEraRef.current = era;
      clearQueuedSpeech();
      setCurrentLine((prev) =>
        ALL_GREETINGS.has(prev) ? PIP_ERA_IDLE_GREETING[era] : prev
      );
    }
  }, [clearQueuedSpeech, era]);

  const scheduleFade = useCallback(() => {
    clearTimer(fadeTimerRef);
    fadeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      fadeTimerRef.current = null;
    }, BUBBLE_FADE_MS);
  }, []);

  const setMoodImmediate = useCallback(
    (nextMood: PipMood) => {
      if (moodRef.current !== nextMood) {
        moodRef.current = nextMood;
        setMood(nextMood);
        if (
          pendingPriorityRef.current &&
          pendingPriorityRef.current.expectedMood !== nextMood
        ) {
          clearQueuedSpeech();
        }
      }
    },
    [clearQueuedSpeech]
  );

  const pickNonRepeating = useCallback(
    (cacheKey: string, pool: string[]): string => {
      if (!pool || pool.length === 0) return PIP_ERA_IDLE_GREETING[eraRef.current];
      if (pool.length === 1) return pool[0];

      const lastForKey = lastLineByKeyRef.current[cacheKey];
      const lastGlobal = lastGlobalLineRef.current;

      const strict = pool.filter((l) => l !== lastForKey && l !== lastGlobal);
      const relaxed = pool.filter((l) => l !== lastForKey);
      const usable = strict.length > 0 ? strict : relaxed.length > 0 ? relaxed : pool;
      return usable[Math.floor(Math.random() * usable.length)];
    },
    []
  );

  const resolveLine = useCallback(
    (
      kind: PipTrigger,
      activeMood: PipMood,
      activeEra: EraId,
      subject?: string
    ): string => {
      if (
        kind === 'chase_dodge_1' ||
        kind === 'chase_dodge_2' ||
        kind === 'chase_dodge_3' ||
        kind === 'chase_surrender'
      ) {
        return getChaseLineForEra(activeEra, kind);
      }
      if (kind === 'bored_idle') {
        return pickNonRepeating(
          `${activeEra}:bored_idle`,
          getMoodEventPool(activeEra, 'bored_idle')
        );
      }
      if (kind === 'missed_you_return') {
        return pickNonRepeating(
          `${activeEra}:missed_you_return`,
          getMoodEventPool(activeEra, 'missed_you_return')
        );
      }
      if (kind === 'hover_cover' && subject) {
        const subjectPool = getSubjectHoverLine(activeMood, subject, activeEra);
        if (subjectPool) {
          return pickNonRepeating(
            `${activeEra}:${activeMood}:hover:${subject}`,
            subjectPool
          );
        }
      }
      const pool = getActionPoolForEraAndMood(activeEra, activeMood, kind);
      return pickNonRepeating(`${activeEra}:${activeMood}:${kind}`, pool);
    },
    [pickNonRepeating]
  );

  const commitSpeech = useCallback(
    (
      kind: PipTrigger,
      line: string,
      cacheKey: string,
      isSurrender = false
    ) => {
      clearTimer(fadeTimerRef);
      lastSpokenAtRef.current = Date.now();
      lastGlobalLineRef.current = line;
      lastLineByKeyRef.current[cacheKey] = line;
      setCurrentLine(line);
      setVisible(true);
      scheduleFade();

      if (isSurrender) {
        clearTimer(annoyedTimerRef);
        annoyedTimerRef.current = window.setTimeout(() => {
          annoyedTimerRef.current = null;
          if (moodRef.current === 'ANNOYED') {
            setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
          }
        }, SURRENDER_POST_SPEECH_MS);
      }
    },
    [scheduleFade, setMoodImmediate]
  );

  const trigger = useCallback(
    (kind: PipTrigger, options?: TriggerOptions) => {
      if (isCommentaryPaused() || takeoverRescueHoldRef.current) return;
      const now = Date.now();
      const elapsed = now - lastSpokenAtRef.current;
      const isPriority = Boolean(options?.priority);
      const isSurrender = kind === 'chase_surrender';
      const activeMood = moodRef.current;
      const activeEra = eraRef.current;

      if (pendingPriorityRef.current && !isPriority) {
        return;
      }
      if (pendingPriorityRef.current?.isSurrender && !isSurrender) {
        return;
      }

      const line = resolveLine(kind, activeMood, activeEra, options?.subject);
      const cacheKey =
        kind === 'hover_cover' && options?.subject
          ? `${activeEra}:${activeMood}:hover:${options.subject}`
          : `${activeEra}:${activeMood}:${kind}`;

      if (elapsed >= GLOBAL_COOLDOWN_MS) {
        clearQueuedSpeech();
        commitSpeech(kind, line, cacheKey, isSurrender);
        return;
      }

      if (isPriority) {
        pendingPriorityRef.current = {
          kind,
          line,
          expectedMood: activeMood,
          expectedEra: activeEra,
          isSurrender,
        };
        if (priorityTimerRef.current === null) {
          const waitMs = Math.max(25, GLOBAL_COOLDOWN_MS - elapsed);
          priorityTimerRef.current = window.setTimeout(() => {
            priorityTimerRef.current = null;
            const queued = pendingPriorityRef.current;
            pendingPriorityRef.current = null;
            if (!queued) return;
            if (
              queued.expectedMood !== moodRef.current ||
              queued.expectedEra !== eraRef.current
            ) {
              return;
            }
            commitSpeech(
              queued.kind,
              queued.line,
              `${queued.expectedEra}:${queued.expectedMood}:${queued.kind}`,
              queued.isSurrender
            );
          }, waitMs);
        }
      }
    },
    [clearQueuedSpeech, commitSpeech, resolveLine]
  );

  const startIdleTimer = useCallback(() => {
    clearTimer(idleTimerRef);
    if (
      isCommentaryPaused() ||
      takeoverRescueHoldRef.current ||
      moodOverrideRef.current !== null ||
      document.visibilityState !== 'visible'
    ) {
      return;
    }

    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (
        isCommentaryPaused() ||
        takeoverRescueHoldRef.current ||
        moodOverrideRef.current !== null ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (moodRef.current === 'HAPPY') {
        setMoodImmediate('BORED');
        trigger('bored_idle', { priority: true });
      } else if (moodRef.current !== 'BORED') {
        startIdleTimer();
      }
    }, IDLE_TIMEOUT_MS);
  }, [setMoodImmediate, trigger]);

  useEffect(() => {
    scheduleFade();
    startIdleTimer();
    return () => {
      clearTimer(fadeTimerRef);
      clearTimer(priorityTimerRef);
      clearTimer(idleTimerRef);
      clearTimer(missedYouTimerRef);
      clearTimer(annoyedTimerRef);
      clearTimer(rescueHoldTimerRef);
    };
  }, [scheduleFade, startIdleTimer]);

  useEffect(() => {
    const handleVisitorActivity = () => {
      if (isCommentaryPaused() || document.visibilityState !== 'visible') return;
      if (takeoverRescueHoldRef.current) return;
      if (moodOverrideRef.current !== null) return;
      startIdleTimer();
      if (moodRef.current === 'BORED') {
        setMoodImmediate('HAPPY');
      }
    };

    const handleVisibilityChange = () => {
      if (isCommentaryPaused()) return;
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true;
        clearTimer(idleTimerRef);
        if (
          pendingPriorityRef.current &&
          pendingPriorityRef.current.expectedMood === 'BORED'
        ) {
          clearQueuedSpeech();
        }
        return;
      }

      if (document.visibilityState === 'visible' && wasHiddenRef.current) {
        wasHiddenRef.current = false;
        if (moodOverrideRef.current !== null || takeoverRescueHoldRef.current) {
          return;
        }
        clearTimer(idleTimerRef);
        clearTimer(missedYouTimerRef);
        clearTimer(annoyedTimerRef);
        clearQueuedSpeech();

        setMoodImmediate('MISSED_YOU');
        trigger('missed_you_return', { priority: true });

        missedYouTimerRef.current = window.setTimeout(() => {
          missedYouTimerRef.current = null;
          if (moodRef.current === 'MISSED_YOU') {
            setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
          }
        }, MISSED_YOU_HOLD_MS);

        startIdleTimer();
      }
    };

    const handleCopy = () => {
      handleVisitorActivity();
      trigger('copy');
    };

    let resizeTimer: number | null = null;
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (window.innerWidth !== lastW || window.innerHeight !== lastH) {
          lastW = window.innerWidth;
          lastH = window.innerHeight;
          trigger('resize');
        }
      }, 420);
    };

    window.addEventListener('pointermove', handleVisitorActivity, {
      passive: true,
      capture: true,
    });
    window.addEventListener('pointerdown', handleVisitorActivity, {
      passive: true,
      capture: true,
    });
    window.addEventListener('keydown', handleVisitorActivity, { capture: true });
    window.addEventListener('input', handleVisitorActivity, { capture: true });
    window.addEventListener('scroll', handleVisitorActivity, {
      passive: true,
      capture: true,
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('copy', handleCopy);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('pointermove', handleVisitorActivity, {
        capture: true,
      });
      window.removeEventListener('pointerdown', handleVisitorActivity, {
        capture: true,
      });
      window.removeEventListener('keydown', handleVisitorActivity, {
        capture: true,
      });
      window.removeEventListener('input', handleVisitorActivity, { capture: true });
      window.removeEventListener('scroll', handleVisitorActivity, {
        capture: true,
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('copy', handleCopy);
      window.removeEventListener('resize', handleResize);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    };
  }, [clearQueuedSpeech, setMoodImmediate, startIdleTimer, trigger]);

  const triggerChaseStep = useCallback(
    (step: 1 | 2 | 3 | 4) => {
      if (isCommentaryPaused()) return;
      clearTimer(missedYouTimerRef);
      clearTimer(annoyedTimerRef);
      startIdleTimer();

      setMoodImmediate('ANNOYED');
      setShakeTick((prev) => prev + 1);

      const map: Record<1 | 2 | 3 | 4, PipTrigger> = {
        1: 'chase_dodge_1',
        2: 'chase_dodge_2',
        3: 'chase_dodge_3',
        4: 'chase_surrender',
      };
      const kind = map[step];
      trigger(kind, { priority: true });

      if (step !== 4) {
        annoyedTimerRef.current = window.setTimeout(() => {
          annoyedTimerRef.current = null;
          if (moodRef.current === 'ANNOYED' && !takeoverActiveRef.current) {
            setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
          }
        }, ANNOYED_HOLD_MS);
      } else {
        if (annoyedTimerRef.current === null) {
          annoyedTimerRef.current = window.setTimeout(() => {
            annoyedTimerRef.current = null;
            if (moodRef.current === 'ANNOYED' && !takeoverActiveRef.current) {
              setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
            }
          }, GLOBAL_COOLDOWN_MS + SURRENDER_POST_SPEECH_MS);
        }
      }
    },
    [setMoodImmediate, startIdleTimer, trigger]
  );

  const setLobbySuspended = useCallback(
    (paused: boolean) => {
      lobbySuspendedRef.current = paused;
      if (paused) {
        clearTimer(idleTimerRef);
        clearTimer(missedYouTimerRef);
        clearTimer(annoyedTimerRef);
        clearQueuedSpeech();
        wasHiddenRef.current = false;
      } else if (!takeoverActiveRef.current && !takeoverRescueHoldRef.current) {
        wasHiddenRef.current = false;
        setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
        startIdleTimer();
      }
    },
    [clearQueuedSpeech, setMoodImmediate, startIdleTimer]
  );

  const setMoodOverride = useCallback(
    (override: PipMood | null) => {
      if (moodOverrideRef.current === override) return;
      moodOverrideRef.current = override;
      if (takeoverActiveRef.current || takeoverRescueHoldRef.current) {
        return;
      }
      clearTimer(idleTimerRef);
      clearTimer(missedYouTimerRef);
      clearTimer(annoyedTimerRef);
      wasHiddenRef.current = false;

      if (override !== null) {
        setMoodImmediate(override);
      } else {
        setMoodImmediate('HAPPY');
        startIdleTimer();
      }
    },
    [setMoodImmediate, startIdleTimer]
  );

  const setTakeoverActive = useCallback(
    (active: boolean) => {
      takeoverActiveRef.current = active;
      if (active) {
        clearTimer(idleTimerRef);
        clearTimer(missedYouTimerRef);
        clearTimer(annoyedTimerRef);
        clearTimer(rescueHoldTimerRef);
        clearQueuedSpeech();
        takeoverRescueHoldRef.current = false;
        wasHiddenRef.current = false;
        setMoodImmediate('SCARED');
      } else if (!takeoverRescueHoldRef.current) {
        wasHiddenRef.current = false;
        setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
        startIdleTimer();
      }
    },
    [clearQueuedSpeech, setMoodImmediate, startIdleTimer]
  );

  const triggerTakeoverRescue = useCallback((holdMs = 3400) => {
    const RESCUE_LINE = 'You spotted it. Knew I could count on you.';
    takeoverActiveRef.current = false;
    takeoverRescueHoldRef.current = true;
    clearTimer(idleTimerRef);
    clearTimer(missedYouTimerRef);
    clearTimer(annoyedTimerRef);
    clearTimer(fadeTimerRef);
    clearTimer(rescueHoldTimerRef);
    clearQueuedSpeech();
    wasHiddenRef.current = false;

    setMoodImmediate('HAPPY');
    lastSpokenAtRef.current = Date.now();
    lastGlobalLineRef.current = RESCUE_LINE;
    setCurrentLine(RESCUE_LINE);
    setVisible(true);

    rescueHoldTimerRef.current = window.setTimeout(() => {
      rescueHoldTimerRef.current = null;
      takeoverRescueHoldRef.current = false;
      setVisible(false);
      if (!takeoverActiveRef.current && !lobbySuspendedRef.current) {
        setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
        startIdleTimer();
      } else if (!takeoverActiveRef.current) {
        setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
      }
    }, holdMs);
  }, [clearQueuedSpeech, setMoodImmediate, startIdleTimer]);

  const setBouncerActive = useCallback(
    (active: boolean) => {
      bouncerActiveRef.current = active;
      if (active) {
        clearTimer(idleTimerRef);
        clearTimer(missedYouTimerRef);
        clearTimer(annoyedTimerRef);
        clearQueuedSpeech();
        wasHiddenRef.current = false;
      } else if (
        !takeoverActiveRef.current &&
        !takeoverRescueHoldRef.current &&
        !validationPinnedRef.current
      ) {
        wasHiddenRef.current = false;
        setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
        startIdleTimer();
      }
    },
    [clearQueuedSpeech, setMoodImmediate, startIdleTimer]
  );

  const setInterviewFace = useCallback(
    (face: PipInterviewExpression | null) => {
      interviewFaceRef.current = face;
      setInterviewFaceState(face);
      if (
        face !== null &&
        !takeoverActiveRef.current &&
        !validationPinnedRef.current
      ) {
        clearTimer(fadeTimerRef);
        setCurrentLine(PIP_INTERVIEW_SYNC_LINES[face]);
        setVisible(true);
      }
    },
    []
  );

  const pinValidationRoast = useCallback(
    (line: string) => {
      validationPinnedRef.current = true;
      setIsValidationPinned(true);
      clearTimer(fadeTimerRef);
      clearTimer(idleTimerRef);
      clearTimer(missedYouTimerRef);
      clearTimer(annoyedTimerRef);
      clearTimer(rescueHoldTimerRef);
      clearQueuedSpeech();
      takeoverRescueHoldRef.current = false;

      if (!takeoverActiveRef.current) {
        setMoodImmediate('SMUG');
      }
      lastSpokenAtRef.current = Date.now();
      lastGlobalLineRef.current = line;
      setCurrentLine(line);
      setVisible(true);
    },
    [clearQueuedSpeech, setMoodImmediate]
  );

  const clearValidationRoast = useCallback(() => {
    if (!validationPinnedRef.current) return;
    validationPinnedRef.current = false;
    setIsValidationPinned(false);
    if (!takeoverActiveRef.current && !takeoverRescueHoldRef.current) {
      setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
      startIdleTimer();
    }
  }, [setMoodImmediate, startIdleTimer]);

  const announceFormSuccess = useCallback(
    (line: string) => {
      validationPinnedRef.current = false;
      setIsValidationPinned(false);
      clearTimer(fadeTimerRef);
      clearTimer(missedYouTimerRef);
      clearTimer(annoyedTimerRef);
      clearQueuedSpeech();

      if (!takeoverActiveRef.current) {
        setMoodImmediate(moodOverrideRef.current ?? 'HAPPY');
      }
      lastSpokenAtRef.current = Date.now();
      lastGlobalLineRef.current = line;
      setCurrentLine(line);
      setVisible(true);
      scheduleFade();
      startIdleTimer();
    },
    [clearQueuedSpeech, scheduleFade, setMoodImmediate, startIdleTimer]
  );

  const effectiveFaceState: PipFaceState =
    mood === 'SCARED'
      ? 'SCARED'
      : isValidationPinned || mood === 'SMUG'
        ? 'SMUG'
        : interviewFace ?? mood;

  const value = useMemo<PipState>(
    () => ({
      currentLine,
      visible,
      mood,
      faceState: effectiveFaceState,
      moodLabel: PIP_MOOD_DISPLAY_LABEL[effectiveFaceState],
      shakeTick,
      isValidationPinned,
      trigger,
      triggerChaseStep,
      setLobbySuspended,
      setMoodOverride,
      setInterviewFace,
      setTakeoverActive,
      setBouncerActive,
      triggerTakeoverRescue,
      pinValidationRoast,
      clearValidationRoast,
      announceFormSuccess,
    }),
    [
      currentLine,
      visible,
      mood,
      effectiveFaceState,
      shakeTick,
      isValidationPinned,
      trigger,
      triggerChaseStep,
      setLobbySuspended,
      setMoodOverride,
      setInterviewFace,
      setTakeoverActive,
      setBouncerActive,
      triggerTakeoverRescue,
      pinValidationRoast,
      clearValidationRoast,
      announceFormSuccess,
    ]
  );

  return <PipContext.Provider value={value}>{children}</PipContext.Provider>;
}

export function usePip(): PipState {
  const ctx = useContext(PipContext);
  if (!ctx) {
    throw new Error('usePip must be used inside PipProvider');
  }
  return ctx;
}
