import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Award, Clock, FastForward, RotateCcw, Sparkles } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import { useTakeover } from '../context/TakeoverContext';
import {
  getInterviewPipLabel,
  nextQuestionCycle,
  resolveInterviewTurn,
  RUE_REACTIONS,
  shuffleItems,
  VELVET_ROPE_BRAND,
  type InterviewQuestion,
  type InterviewReply,
  type ReplyCategory,
} from '../data/velvetRope';
import {
  loadInterviewRecord,
  recordInterviewOutcome,
  type InterviewRecord,
} from '../lib/interviewStorage';
import { PipCharacter } from './PipMascot';
import { RueCharacter, RueMascot, type RueExpression } from './RueMascot';

interface InterviewShowdownProps {
  username?: string | null;
  gateBlocked?: boolean;
  onBackToLobby: () => void;
  onRecordChange: (record: InterviewRecord) => void;
}

type MatchPhase = 'TYPING' | 'ANSWERING' | 'RESOLVED' | 'ENDED';

const QUESTION_TIME_MS = 10_000;
const TYPING_TICK_MS = 20;

interface TurnResolutionDisplay {
  outcome: ReplyCategory | 'timeout';
  chosenReplyId?: string;
  changeLabel: string;
  rueReaction: string;
  affectedMeter: 'patience' | 'confidence';
  isCombo: boolean;
}

export function InterviewShowdown({
  username,
  gateBlocked = false,
  onBackToLobby,
  onRecordChange,
}: InterviewShowdownProps) {
  const { era } = useEra();
  const { setLobbySuspended, setInterviewFace } = usePip();
  const { isTakeoverActive } = useTakeover();
  const isPaused = isTakeoverActive || gateBlocked;

  const [record, setRecord] = useState<InterviewRecord>(() =>
    loadInterviewRecord(username)
  );
  const [deck, setDeck] = useState<InterviewQuestion[]>(() => nextQuestionCycle());
  const [deckIndex, setDeckIndex] = useState(0);
  const [shuffledReplies, setShuffledReplies] = useState<InterviewReply[]>(() =>
    shuffleItems(deck[0].replies)
  );

  const [confidence, setConfidence] = useState(100);
  const [patience, setPatience] = useState(100);
  const [wittyStreak, setWittyStreak] = useState(0);
  const [phase, setPhase] = useState<MatchPhase>('TYPING');
  const [typedLength, setTypedLength] = useState(0);
  const [remainingMs, setRemainingMs] = useState(QUESTION_TIME_MS);

  const [resolution, setResolution] = useState<TurnResolutionDisplay | null>(null);
  const [confidenceHitTick, setConfidenceHitTick] = useState(0);
  const [patienceHitTick, setPatienceHitTick] = useState(0);
  const [pipShakeTick, setPipShakeTick] = useState(0);

  const roundResolvedRef = useRef(false);
  const matchRecordedRef = useRef(false);
  const typingTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const deadlineTimeoutRef = useRef<number | null>(null);
  const reactionIndexRef = useRef<Record<string, number>>({});

  const stateRef = useRef({ confidence, patience, wittyStreak });
  stateRef.current = { confidence, patience, wittyStreak };

  const remainingMsRef = useRef(remainingMs);
  remainingMsRef.current = remainingMs;

  useEffect(() => {
    setLobbySuspended(true);
    return () => {
      setLobbySuspended(false);
    };
  }, [setLobbySuspended]);

  useEffect(() => {
    const loaded = loadInterviewRecord(username);
    setRecord(loaded);
  }, [username]);

  const clearTurnTimers = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (deadlineTimeoutRef.current !== null) {
      window.clearTimeout(deadlineTimeoutRef.current);
      deadlineTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTurnTimers();
    };
  }, [clearTurnTimers]);

  const currentQuestion = deck[deckIndex];

  const pickRueReaction = useCallback(
    (key: 'witty' | 'combo' | 'safe' | 'cringe' | 'timeout'): string => {
      const list = RUE_REACTIONS[key];
      const prevIdx = reactionIndexRef.current[key] ?? -1;
      const nextIdx = (prevIdx + 1) % list.length;
      reactionIndexRef.current[key] = nextIdx;
      return list[nextIdx];
    },
    []
  );

  const resolveTurn = useCallback(
    (outcome: ReplyCategory | 'timeout', chosenReplyId?: string) => {
      if (roundResolvedRef.current) return;
      roundResolvedRef.current = true;
      clearTurnTimers();

      const snap = stateRef.current;
      const result = resolveInterviewTurn({
        confidence: snap.confidence,
        patience: snap.patience,
        wittyStreak: snap.wittyStreak,
        outcome,
      });

      setConfidence(result.confidence);
      setPatience(result.patience);
      setWittyStreak(result.wittyStreak);
      setPhase('RESOLVED');

      if (result.patienceDelta < 0) {
        setPatienceHitTick((t) => t + 1);
      }
      if (result.confidenceDelta < 0) {
        setConfidenceHitTick((t) => t + 1);
        setPipShakeTick((t) => t + 1);
      }

      const reactionKey = result.isCombo ? 'combo' : outcome;
      setResolution({
        outcome,
        chosenReplyId,
        changeLabel: result.changeLabel,
        rueReaction: pickRueReaction(reactionKey),
        affectedMeter: result.patienceDelta < 0 ? 'patience' : 'confidence',
        isCombo: result.isCombo,
      });

      if ((result.patience === 0 || result.confidence === 0) && !matchRecordedRef.current) {
        matchRecordedRef.current = true;
        const didWin = result.patience === 0;
        const updated = recordInterviewOutcome(username, didWin);
        setRecord(updated);
        onRecordChange(updated);
      }
    },
    [clearTurnTimers, onRecordChange, pickRueReaction, username]
  );

  useEffect(() => {
    if (isPaused) {
      clearTurnTimers();
      return;
    }

    if (phase === 'TYPING') {
      roundResolvedRef.current = false;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        setTypedLength(currentQuestion.prompt.length);
        setPhase('ANSWERING');
        return;
      }

      typingTimerRef.current = window.setInterval(() => {
        setTypedLength((prev) => {
          const next = prev + 1;
          if (next >= currentQuestion.prompt.length) {
            if (typingTimerRef.current !== null) {
              window.clearInterval(typingTimerRef.current);
              typingTimerRef.current = null;
            }
            setPhase('ANSWERING');
            return currentQuestion.prompt.length;
          }
          return next;
        });
      }, TYPING_TICK_MS);

      return () => {
        if (typingTimerRef.current !== null) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
      };
    }

    if (phase === 'ANSWERING') {
      const resumeMs = Math.max(0, remainingMsRef.current);
      if (resumeMs <= 0) {
        resolveTurn('timeout');
        return;
      }

      const deadline = Date.now() + resumeMs;

      countdownIntervalRef.current = window.setInterval(() => {
        const left = Math.max(0, deadline - Date.now());
        setRemainingMs(left);
        if (left <= 0) {
          resolveTurn('timeout');
        }
      }, 50);

      deadlineTimeoutRef.current = window.setTimeout(() => {
        setRemainingMs(0);
        resolveTurn('timeout');
      }, resumeMs + 15);

      return () => {
        if (countdownIntervalRef.current !== null) {
          window.clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        if (deadlineTimeoutRef.current !== null) {
          window.clearTimeout(deadlineTimeoutRef.current);
          deadlineTimeoutRef.current = null;
        }
      };
    }
  }, [clearTurnTimers, currentQuestion.prompt.length, isPaused, phase, resolveTurn]);

  const handleSkipTyping = () => {
    if (phase !== 'TYPING' || isPaused) return;
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypedLength(currentQuestion.prompt.length);
    setPhase('ANSWERING');
  };

  const handleNextStep = () => {
    if (patience <= 0 || confidence <= 0) {
      setPhase('ENDED');
      return;
    }

    roundResolvedRef.current = false;
    setResolution(null);
    setTypedLength(0);
    setRemainingMs(QUESTION_TIME_MS);

    if (deckIndex + 1 < deck.length) {
      const nextIdx = deckIndex + 1;
      setDeckIndex(nextIdx);
      setShuffledReplies(shuffleItems(deck[nextIdx].replies));
    } else {
      const freshCycle = nextQuestionCycle(currentQuestion.id);
      setDeck(freshCycle);
      setDeckIndex(0);
      setShuffledReplies(shuffleItems(freshCycle[0].replies));
    }
    setPhase('TYPING');
  };

  const handleRematch = () => {
    clearTurnTimers();
    roundResolvedRef.current = false;
    matchRecordedRef.current = false;
    const fresh = nextQuestionCycle();
    setDeck(fresh);
    setDeckIndex(0);
    setShuffledReplies(shuffleItems(fresh[0].replies));
    setConfidence(100);
    setPatience(100);
    setWittyStreak(0);
    setResolution(null);
    setTypedLength(0);
    setRemainingMs(QUESTION_TIME_MS);
    setPhase('TYPING');
  };

  const pipExpression = useMemo(
    () => getInterviewPipLabel(confidence),
    [confidence]
  );

  useEffect(() => {
    setInterviewFace(pipExpression);
    return () => {
      setInterviewFace(null);
    };
  }, [pipExpression, setInterviewFace]);

  const rueExpression: RueExpression = useMemo(() => {
    if (phase === 'ENDED') {
      return patience === 0 ? 'impressed' : 'exasperated';
    }
    if (resolution) {
      if (resolution.outcome === 'witty') return 'impressed';
      if (resolution.outcome === 'safe') return 'amused';
      return 'exasperated';
    }
    return patience <= 30 ? 'exasperated' : 'stern';
  }, [patience, phase, resolution]);

  const secondsLeftLabel = (remainingMs / 1000).toFixed(1);
  const timerPct = Math.max(0, Math.min(100, (remainingMs / QUESTION_TIME_MS) * 100));
  const matchOutcomeReady = patience === 0 || confidence === 0;

  const is1999 = era === '1999';
  const is2010 = era === '2010';
  const is2077 = era === '2077';

  const containerClass = is1999
    ? 'rounded-none border-2 border-[#E6C77A] bg-[#2D080E] p-3.5 sm:p-5 shadow-[4px_4px_0_#000000] space-y-4'
    : is2010
      ? 'rounded-2xl border border-[#D4AF37] bg-gradient-to-b from-[#FFFDF7] to-[#F7EFE2] p-3.5 sm:p-6 shadow-xl space-y-4 text-[#2A080D]'
      : is2077
        ? 'rounded-[4px] border border-[#E6C77A]/55 bg-gradient-to-b from-[#17040B] via-[#0B040A] to-[#050308] p-3.5 sm:p-6 shadow-[0_0_0_1px_rgba(34,211,238,0.2),0_12px_32px_rgba(0,0,0,0.75)] space-y-4'
        : 'rounded-2xl border border-[#E6C77A]/35 bg-gradient-to-b from-[#3D0D14] via-[#2F090F] to-[#23060A] p-3.5 sm:p-6 shadow-2xl space-y-4';

  const meterCardClass = (isPatience: boolean) => {
    if (is1999) {
      return `rounded-none bg-[#180408] border-2 ${
        isPatience ? 'border-[#E6C77A]' : 'border-blue-400'
      } p-3`;
    }
    if (is2010) {
      return `rounded-xl bg-white border ${
        isPatience ? 'border-[#D4AF37]' : 'border-blue-300'
      } p-3 shadow-xs`;
    }
    if (is2077) {
      return `rounded-[3px] bg-[#0B040A]/90 border ${
        isPatience ? 'border-[#E6C77A]/60' : 'border-cyan-400/55'
      } p-3`;
    }
    return `rounded-xl bg-[#1E0509]/85 border ${
      isPatience ? 'border-[#E6C77A]/35' : 'border-blue-400/30'
    } p-3`;
  };

  const renderConfidenceMeterBar = () => {
    if (is1999) {
      const filled = Math.ceil(confidence / 10);
      return (
        <div className="mt-2 grid grid-cols-10 gap-1" aria-hidden="true">
          {Array.from({ length: 10 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-3 border border-black ${
                idx < filled
                  ? confidence >= 61
                    ? 'bg-blue-500'
                    : confidence >= 31
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  : 'bg-[#0D0204]'
              }`}
            />
          ))}
        </div>
      );
    }
    if (is2077) {
      const filled = Math.ceil(confidence / 5);
      return (
        <div className="mt-2 grid grid-cols-20 gap-0.5" aria-hidden="true">
          {Array.from({ length: 20 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-2.5 ${
                idx < filled
                  ? confidence >= 61
                    ? 'bg-cyan-400'
                    : confidence >= 31
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
      );
    }
    return (
      <div
        className={`mt-2 h-2.5 w-full overflow-hidden rounded-full ${
          is2010 ? 'bg-slate-200' : 'bg-black/50'
        }`}
      >
        <div
          className={`h-full transition-all duration-200 ${
            confidence >= 61
              ? 'bg-blue-600'
              : confidence >= 31
                ? 'bg-amber-500'
                : 'bg-rose-500'
          }`}
          style={{ width: `${confidence}%` }}
        />
      </div>
    );
  };

  const renderPatienceMeterBar = () => {
    if (is1999) {
      const filled = Math.ceil(patience / 10);
      return (
        <div className="mt-2 grid grid-cols-10 gap-1" aria-hidden="true">
          {Array.from({ length: 10 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-3 border border-black ${
                idx < filled ? 'bg-[#E6C77A]' : 'bg-[#0D0204]'
              }`}
            />
          ))}
        </div>
      );
    }
    if (is2077) {
      const filled = Math.ceil(patience / 5);
      return (
        <div className="mt-2 grid grid-cols-20 gap-0.5" aria-hidden="true">
          {Array.from({ length: 20 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-2.5 ${
                idx < filled ? 'bg-[#E6C77A]' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
      );
    }
    return (
      <div
        className={`mt-2 h-2.5 w-full overflow-hidden rounded-full ${
          is2010 ? 'bg-slate-200' : 'bg-black/50'
        }`}
      >
        <div
          className="h-full bg-[#D4AF37] transition-all duration-200"
          style={{ width: `${patience}%` }}
        />
      </div>
    );
  };

  return (
    <section
      aria-label="Velvet Rope Interview Showdown"
      data-testid="interview-showdown-room"
      data-era={era}
      className={containerClass}
    >
      {/* Velvet Rope Header */}
      <div
        className={
          is2010
            ? 'rounded-xl bg-gradient-to-b from-[#7A1C28] via-[#58111A] to-[#3D0D14] px-4 py-3 text-[#FFFBEB] shadow-md flex flex-wrap items-center justify-between gap-2.5'
            : `flex flex-wrap items-center justify-between gap-2.5 border-b pb-3 ${
                is2077 ? 'border-[#E6C77A]/35' : 'border-[#E6C77A]/20'
              }`
        }
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              clearTurnTimers();
              onBackToLobby();
            }}
            className={`inline-flex h-10 items-center gap-1.5 px-3 text-xs font-semibold cursor-pointer shrink-0 ${
              is1999
                ? 'rounded-none border-2 border-outset border-[#E6C77A] bg-[#58111A] text-[#FFFBEB]'
                : is2010
                  ? 'rounded-lg bg-white/15 border border-white/30 text-white hover:bg-white/25'
                  : 'rounded-lg bg-[#1A0508] border border-[#E6C77A]/30 text-[#F6E2A6] hover:bg-[#58111A]'
            }`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Lobby</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#F6E2A6] truncate">
              {is2077
                ? `// ${VELVET_ROPE_BRAND.clubName.toUpperCase()} · INTERVIEW HUD`
                : is2010
                  ? `${VELVET_ROPE_BRAND.clubName} Recruiting Portal`
                  : `${VELVET_ROPE_BRAND.clubName} · Interview Showdown`}
            </h1>
            <p className="text-[11px] text-[#E6C77A]/85">
              Record:{' '}
              <span className="font-mono-num">
                {record.wins}W–{record.losses}L
              </span>
              {record.hasEmployeeBadge ? ' · Employee of the Month' : ''}
            </p>
          </div>
        </div>

        {wittyStreak > 0 && phase !== 'ENDED' && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6C77A]/45 bg-[#58111A] px-2.5 py-1 text-xs font-semibold text-[#F6E2A6]">
            <Sparkles className="h-3.5 w-3.5 text-[#E6C77A]" aria-hidden="true" />
            <span className="font-mono-num">Witty Streak {wittyStreak}/3</span>
          </div>
        )}
      </div>

      {/* Dual Meters (Always Visible on Mobile & Desktop) */}
      <div className="grid grid-cols-2 gap-3">
        {/* Pip's Confidence */}
        <div
          key={`conf-${confidenceHitTick}`}
          className={`${meterCardClass(false)} ${
            confidenceHitTick > 0 ? 'meter-hit-flash' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-xs font-semibold">
            <span
              className={`truncate ${
                is2010
                  ? 'text-blue-800'
                  : is2077
                    ? 'text-cyan-300 font-mono-num'
                    : 'text-blue-200'
              }`}
            >
              {is2077 ? 'PIP // CONFIDENCE' : 'Pip · CONFIDENCE'}
            </span>
            <span
              data-testid="confidence-value"
              className={`font-mono-num font-bold shrink-0 ${
                is2010 ? 'text-slate-900' : 'text-white'
              }`}
            >
              {confidence}/100
            </span>
          </div>
          {renderConfidenceMeterBar()}
        </div>

        {/* Rue's Patience */}
        <div
          key={`pat-${patienceHitTick}`}
          className={`${meterCardClass(true)} ${
            patienceHitTick > 0 ? 'meter-hit-flash' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-xs font-semibold">
            <span
              className={`truncate ${
                is2010
                  ? 'text-[#7A1C28]'
                  : is2077
                    ? 'text-[#E6C77A] font-mono-num'
                    : 'text-[#F6E2A6]'
              }`}
            >
              {is2077 ? 'RUE // PATIENCE' : 'Rue · PATIENCE'}
            </span>
            <span
              data-testid="patience-value"
              className={`font-mono-num font-bold shrink-0 ${
                is2010 ? 'text-slate-900' : 'text-white'
              }`}
            >
              {patience}/100
            </span>
          </div>
          {renderPatienceMeterBar()}
        </div>
      </div>

      {phase === 'ENDED' ? (
        /* Final Verdict Screen */
        <div
          className={`p-6 text-center space-y-5 border ${
            is1999
              ? 'rounded-none border-2 border-[#E6C77A] bg-[#180408]'
              : is2010
                ? 'rounded-2xl border-[#D4AF37] bg-white shadow-sm text-[#2A080D]'
                : is2077
                  ? 'rounded-[4px] border-[#E6C77A]/50 bg-[#09030A]'
                  : 'rounded-2xl border-[#E6C77A]/40 bg-[#1B0509]/95'
          }`}
        >
          <div className="flex items-center justify-center gap-6">
            <div className="flex flex-col items-center">
              <PipCharacter
                size={56}
                mood={pipExpression}
                shakeTick={pipShakeTick}
                era={era}
              />
              <span
                className={`mt-1 text-xs font-bold ${
                  is2010 ? 'text-slate-900' : 'text-white'
                }`}
              >
                Pip
              </span>
              <span
                data-testid="interview-pip-expression"
                className={`font-mono-num text-[11px] font-bold ${
                  is2010 ? 'text-blue-700' : 'text-blue-300'
                }`}
              >
                {pipExpression}
              </span>
            </div>
            <RueMascot expression={rueExpression} size={68} era={era} />
          </div>

          {patience === 0 ? (
            <div className="space-y-2">
              <h2
                className={`font-display text-3xl sm:text-4xl font-extrabold tracking-tight ${
                  is2010 ? 'text-[#58111A]' : 'text-[#F6E2A6]'
                }`}
              >
                YOU’RE HIRED!
              </h2>
              <p
                className={`text-sm max-w-md mx-auto ${
                  is2010 ? 'text-slate-700' : 'text-amber-100/90'
                }`}
              >
                Rue’s clipboard snapped shut. Pip earned the cosmetic{' '}
                <span
                  className={`font-semibold ${
                    is2010 ? 'text-[#7A1C28]' : 'text-[#F6E2A6]'
                  }`}
                >
                  Employee of the Month
                </span>{' '}
                badge back in the Afterhours lobby.
              </p>
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#E6C77A]/55 bg-[#58111A] px-3.5 py-2 text-xs font-semibold text-[#F6E2A6]">
                <Award className="h-4 w-4 text-[#E6C77A]" aria-hidden="true" />
                <span>Employee of the Month unlocked</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <h2
                className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                  is2010 ? 'text-rose-800' : 'text-rose-200'
                }`}
              >
                We’ll get back to you…
              </h2>
              <p
                className={`text-sm max-w-md mx-auto ${
                  is2010 ? 'text-slate-600' : 'text-rose-100/80'
                }`}
              >
                Pip’s confidence hit zero under the Velvet Rope spotlight. Shake it
                off and run it back.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRematch}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-sm font-bold text-[#23060A] hover:bg-[#E6C77A] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Rematch</span>
            </button>
            <button
              type="button"
              onClick={() => {
                clearTurnTimers();
                onBackToLobby();
              }}
              className={`h-11 rounded-lg px-5 text-sm font-semibold cursor-pointer ${
                is2010
                  ? 'border border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200'
                  : 'bg-[#58111A] border border-[#E6C77A]/35 text-[#FFFBEB] hover:bg-[#721824]'
              }`}
            >
              Back to Lobby
            </button>
          </div>
        </div>
      ) : (
        /* Active Duel Stage */
        <div className="space-y-4">
          {/* Candidate vs Interviewer Stage */}
          <div
            className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 border ${
              is1999
                ? 'rounded-none border-2 border-[#E6C77A] bg-[#180408]'
                : is2010
                  ? 'rounded-xl border-[#D4AF37] bg-white shadow-xs'
                  : is2077
                    ? 'rounded-[3px] border-cyan-400/40 bg-[#08030A]/90'
                    : 'rounded-xl bg-[#1B0509]/85 border-[#E6C77A]/25'
            }`}
          >
            {/* Candidate Side: Pip */}
            <div className="flex flex-col items-center min-w-[82px]">
              <PipCharacter
                size={48}
                mood={pipExpression}
                shakeTick={pipShakeTick}
                era={era}
              />
              <span
                className={`mt-1 text-xs font-bold ${
                  is2010 ? 'text-slate-900' : 'text-white'
                }`}
              >
                Pip
              </span>
              <span
                data-testid="interview-pip-expression"
                className={`font-mono-num text-[11px] font-bold tracking-wider ${
                  pipExpression === 'CONFIDENT'
                    ? is2010
                      ? 'text-blue-700'
                      : 'text-blue-300'
                    : pipExpression === 'NERVOUS'
                      ? is2010
                        ? 'text-amber-700'
                        : 'text-amber-300'
                      : is2010
                        ? 'text-rose-700'
                        : 'text-rose-300'
                }`}
              >
                {pipExpression}
              </span>
            </div>

            {/* Center Countdown */}
            <div className="flex-1 max-w-[180px] text-center space-y-1.5">
              <div
                className={`inline-flex items-center gap-1.5 font-mono-num text-xs font-bold ${
                  is2010 ? 'text-[#58111A]' : 'text-[#F6E2A6]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span data-testid="interview-timer">
                  {phase === 'TYPING'
                    ? '10.0s'
                    : phase === 'ANSWERING'
                      ? `${secondsLeftLabel}s`
                      : 'Locked'}
                </span>
              </div>
              <div
                className={`h-2 w-full overflow-hidden rounded-full ${
                  is2010 ? 'bg-slate-200' : 'bg-black/50'
                }`}
              >
                <div
                  className={`h-full transition-[width] duration-75 ${
                    remainingMs <= 3000 && phase === 'ANSWERING'
                      ? 'bg-rose-500'
                      : is2077
                        ? 'bg-cyan-400'
                        : 'bg-[#E6C77A]'
                  }`}
                  style={{ width: `${phase === 'TYPING' ? 100 : timerPct}%` }}
                />
              </div>
              <div
                className={`text-[11px] ${
                  is2010 ? 'text-slate-600' : 'text-[#E6C77A]/75'
                }`}
              >
                {phase === 'TYPING'
                  ? 'Rue is asking...'
                  : phase === 'ANSWERING'
                    ? 'Pick a reply'
                    : 'Exchange logged'}
              </div>
            </div>

            {/* Interviewer Side: Rue */}
            <div className="flex flex-col items-center min-w-[82px]">
              <RueCharacter expression={rueExpression} size={58} era={era} />
              <span
                className={`mt-1 text-xs font-bold ${
                  is2010 ? 'text-[#58111A]' : 'text-[#F6E2A6]'
                }`}
              >
                {VELVET_ROPE_BRAND.interviewerName}
              </span>
              <span
                className={`text-[11px] ${
                  is2010 ? 'text-[#7A1C28]/80' : 'text-[#E6C77A]/75'
                }`}
              >
                Interviewer
              </span>
            </div>
          </div>

          {/* Question Box */}
          <div
            className={
              is1999
                ? 'border-2 border-outset border-[#E6C77A] bg-[#180408] shadow-[3px_3px_0_#000000]'
                : is2010
                  ? 'rounded-xl border border-[#D4AF37] bg-white p-4 space-y-3 shadow-xs'
                  : is2077
                    ? 'rounded-[3px] border border-[#E6C77A]/45 bg-[#19050C]/90 p-4 space-y-3'
                    : 'rounded-xl bg-[#58111A]/65 border border-[#E6C77A]/30 p-4 space-y-3'
            }
          >
            {is1999 && (
              <div className="flex items-center justify-between bg-[#58111A] border-b border-[#E6C77A] px-3 py-1 text-[11px] font-mono-num font-bold text-[#F6E2A6]">
                <span>Velvet_Rope_Interview.exe</span>
                <span>[ _ ] [ □ ] [ X ]</span>
              </div>
            )}

            <div className={is1999 ? 'p-3.5 space-y-3' : 'space-y-3'}>
              <div className="flex items-start justify-between gap-3">
                <p
                  data-testid="interview-question"
                  className={`font-display text-base sm:text-lg font-bold leading-snug ${
                    is2010 ? 'text-[#2A080D]' : 'text-[#FFFBEB]'
                  }`}
                >
                  “{currentQuestion.prompt.slice(0, typedLength)}”
                </p>
                {phase === 'TYPING' && (
                  <button
                    type="button"
                    onClick={handleSkipTyping}
                    className={`inline-flex h-9 shrink-0 items-center gap-1 px-3 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      is1999
                        ? 'rounded-none border-2 border-outset border-[#E6C77A] bg-[#58111A] text-[#F6E2A6]'
                        : is2010
                          ? 'rounded-lg border border-[#7A1C28] bg-[#7A1C28] text-white hover:bg-[#58111A]'
                          : 'rounded-lg bg-[#1B0509] border border-[#E6C77A]/40 text-[#F6E2A6] hover:bg-[#2A080D]'
                    }`}
                  >
                    <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Skip typing</span>
                  </button>
                )}
              </div>

              {/* Resolution Reaction */}
              {resolution && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-lg border p-3 text-xs sm:text-sm space-y-1 ${
                    resolution.affectedMeter === 'patience'
                      ? is2010
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                        : 'bg-emerald-950/60 border-emerald-400/35 text-emerald-100'
                      : is2010
                        ? 'bg-rose-50 border-rose-400 text-rose-950'
                        : 'bg-rose-950/70 border-rose-400/35 text-rose-100'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                    <span>Rue: “{resolution.rueReaction}”</span>
                    <span
                      className={`font-mono-num ${
                        is2010 ? 'text-[#58111A]' : 'text-[#F6E2A6]'
                      }`}
                    >
                      {resolution.changeLabel}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Three Shuffled Reply Buttons */}
          <div className="space-y-2">
            {shuffledReplies.map((reply) => {
              const isChosen = resolution?.chosenReplyId === reply.id;
              const locked = phase !== 'ANSWERING';

              let replyClass = '';
              if (is1999) {
                replyClass = `w-full min-h-[48px] rounded-none border-2 px-4 py-3 text-left text-sm flex items-center justify-between gap-3 ${
                  isChosen
                    ? 'border-inset border-[#E6C77A] bg-[#58111A] text-white'
                    : locked
                      ? 'border-slate-700 bg-[#140407] text-slate-400 cursor-default'
                      : 'border-outset border-[#E6C77A] bg-[#3D0D14] text-[#FFFBEB] hover:bg-[#58111A] cursor-pointer'
                }`;
              } else if (is2010) {
                replyClass = `w-full min-h-[48px] rounded-xl border px-4 py-3 text-left text-sm transition-colors flex items-center justify-between gap-3 shadow-xs ${
                  isChosen
                    ? 'border-[#7A1C28] bg-gradient-to-b from-[#7A1C28] to-[#58111A] text-white'
                    : locked
                      ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-default'
                      : 'border-[#D4AF37] bg-gradient-to-b from-[#FFFFFF] to-[#F3E7D3] text-[#2A080D] hover:from-[#FFFDF7] hover:to-[#EBD8B7] cursor-pointer'
                }`;
              } else if (is2077) {
                replyClass = `w-full min-h-[48px] rounded-[3px] border px-4 py-3 text-left text-sm transition-colors flex items-center justify-between gap-3 ${
                  isChosen
                    ? 'border-cyan-400 bg-[#58111A] text-white'
                    : locked
                      ? 'border-white/10 bg-[#0B040A]/80 text-slate-500 cursor-default'
                      : 'border-[#E6C77A]/40 bg-[#14040C]/90 text-[#FFFBEB] hover:border-cyan-400 hover:bg-[#3D0D14] cursor-pointer'
                }`;
              } else {
                replyClass = `w-full min-h-[48px] rounded-xl border px-4 py-3 text-left text-sm transition-colors flex items-center justify-between gap-3 ${
                  isChosen
                    ? 'border-[#E6C77A] bg-[#58111A] text-white'
                    : locked
                      ? 'border-white/10 bg-[#1B0509]/70 text-slate-400 cursor-default'
                      : 'border-[#E6C77A]/30 bg-[#1B0509]/90 text-[#FFFBEB] hover:border-[#E6C77A] hover:bg-[#58111A]/80 cursor-pointer'
                }`;
              }

              return (
                <button
                  key={reply.id}
                  type="button"
                  disabled={locked}
                  onClick={() => resolveTurn(reply.category, reply.id)}
                  className={replyClass}
                >
                  <span className="leading-snug">{reply.text}</span>
                  {resolution && (
                    <span
                      className={`shrink-0 font-mono-num text-[11px] font-bold uppercase ${
                        reply.category === 'witty'
                          ? is2010 && !isChosen
                            ? 'text-emerald-700'
                            : 'text-emerald-300'
                          : reply.category === 'safe'
                            ? is2010 && !isChosen
                              ? 'text-amber-700'
                              : 'text-[#F6E2A6]'
                            : is2010 && !isChosen
                              ? 'text-rose-700'
                              : 'text-rose-300'
                      }`}
                    >
                      {reply.category}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Next Question / View Verdict */}
          {phase === 'RESOLVED' && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleNextStep}
                className="h-11 rounded-lg bg-[#D4AF37] px-5 text-sm font-bold text-[#23060A] hover:bg-[#E6C77A] cursor-pointer"
              >
                {matchOutcomeReady ? 'See Verdict' : 'Next question'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
