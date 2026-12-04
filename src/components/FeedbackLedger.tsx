import React, { useEffect, useId, useMemo, useState } from 'react';
import { ArrowLeft, MessageSquareQuote } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import {
  getFeedbackInitials,
  getPipFeedbackReaction,
  parseFeedbackRecords,
  type FeedbackEntry,
} from '../data/feedbackLedger';
import { getMoodTextClass, PipCharacter } from './PipMascot';

interface FeedbackLedgerProps {
  onBackToLobby: () => void;
}

const STAR_PATH =
  'M12 2.25l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.15l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z';

function CustomFiveStars({
  value,
  size = 18,
  ariaLabel,
  fillPercent,
}: {
  value: number;
  size?: number;
  ariaLabel: string;
  fillPercent?: number;
}) {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      data-fill-percent={fillPercent}
      className="inline-flex items-center gap-1 shrink-0"
    >
      {[0, 1, 2, 3, 4].map((index) => {
        const fraction = Math.max(0, Math.min(1, value - index));
        const clipId = `${uid}-star-${index}`;
        const clipWidth = Math.round(fraction * 2400) / 100;

        return (
          <svg
            key={index}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="shrink-0"
          >
            <defs>
              <clipPath id={clipId}>
                <rect x="0" y="0" width={clipWidth} height="24" />
              </clipPath>
            </defs>
            {/* Empty star base */}
            <path
              d={STAR_PATH}
              fill="rgba(148, 163, 184, 0.22)"
              stroke="#94A3B8"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Proportional gold fill */}
            {fraction > 0 && (
              <path
                d={STAR_PATH}
                fill="#F59E0B"
                stroke="#D97706"
                strokeWidth="1.1"
                strokeLinejoin="round"
                clipPath={`url(#${clipId})`}
              />
            )}
          </svg>
        );
      })}
    </div>
  );
}

function ReviewerAvatar({ entry }: { entry: FeedbackEntry }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-label={`${entry.handle} avatar fallback`}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-400/50 bg-[#1E3A8A] font-mono-num text-xs font-bold text-white"
      >
        {getFeedbackInitials(entry.key)}
      </div>
    );
  }

  return (
    <img
      src={entry.photoUrl}
      alt={`${entry.handle} profile`}
      width={48}
      height={48}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-full border object-cover"
      style={{ borderColor: 'var(--ah-border)' }}
    />
  );
}

export function FeedbackLedger({ onBackToLobby }: FeedbackLedgerProps) {
  const { era } = useEra();
  const { setMoodOverride } = usePip();

  const summary = useMemo(() => parseFeedbackRecords(), []);

  // Rating controls Pip's displayed mood while the ledger is open (even after 15s idle)
  useEffect(() => {
    setMoodOverride(summary.mood);
    return () => {
      setMoodOverride(null);
    };
  }, [setMoodOverride, summary.mood]);

  const moodClass = getMoodTextClass(summary.mood, era);

  return (
    <section
      aria-label="The Feedback Ledger"
      data-testid="feedback-ledger-view"
      className="space-y-5"
    >
      {/* Top Summary Header */}
      <div className="rounded-2xl ah-card border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToLobby}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg ah-btn-secondary px-3 text-xs font-semibold cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Lobby</span>
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold ah-text-muted">
                {era === '1999'
                  ? 'Guestbook · Feedback_Ledger.htm'
                  : era === '2010'
                    ? 'Social Club · Community Wall'
                    : era === '2077'
                      ? '// SENTIMENT TELEMETRY LOG'
                      : 'Afterhours · Visitor Reviews'}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight ah-text-strong truncate">
                The Feedback Ledger
              </h1>
            </div>
          </div>

          {era === '2010' && (
            <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">
              Verified Wall
            </span>
          )}
        </div>

        {/* Summary Metrics + Pip's Rating-Driven 3D Expression */}
        <div className="rounded-xl ah-inset border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <CustomFiveStars
                value={summary.average}
                size={24}
                fillPercent={summary.fillPercent}
                ariaLabel={`${summary.averageLabel} out of 5 stars (${summary.fillPercent}% filled)`}
              />
              <span className="font-mono-num text-xs font-semibold ah-text-muted">
                ({summary.fillPercent}% filled)
              </span>
            </div>

            <div
              data-testid="ledger-summary-heading"
              className="font-display text-lg sm:text-xl font-extrabold ah-text-strong font-mono-num"
            >
              {summary.averageLabel} / 5 · {summary.count} reviews
            </div>

            <p className="text-xs ah-text-muted">
              Times shown in IST · Sorted newest first · Pip’s expression tracks the mean score
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl ah-card border px-4 py-3 shrink-0">
            <div className="flex flex-col items-center">
              <PipCharacter size={48} mood={summary.mood} era={era} />
              <span className="mt-1 text-xs font-bold ah-text-strong">Pip</span>
              <span
                data-testid="ledger-pip-mood"
                className={`font-mono-num text-[11px] font-bold tracking-wider ${moodClass}`}
              >
                {summary.mood}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Review Cards */}
      <div className="space-y-3.5">
        {summary.entries.map((entry) => {
          const pipLine = getPipFeedbackReaction(era, entry.key);
          return (
            <article
              key={entry.key}
              data-testid={`feedback-card-${entry.key}`}
              className="rounded-xl ah-card border p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ReviewerAvatar entry={entry} />
                  <div className="min-w-0">
                    <div className="font-mono-num text-sm font-bold ah-text-strong truncate">
                      {entry.handle}
                    </div>
                    <time
                      dateTime={new Date(entry.timestampSeconds * 1000).toISOString()}
                      data-testid={`feedback-time-${entry.key}`}
                      className="block text-xs ah-text-muted font-mono-num"
                    >
                      {entry.formattedTimeIst}
                    </time>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <CustomFiveStars
                    value={entry.rating}
                    size={17}
                    ariaLabel={`${entry.rating} out of 5 stars`}
                  />
                  <span className="font-mono-num text-xs font-bold ah-text-strong">
                    {entry.rating}/5
                  </span>
                </div>
              </div>

              {/* Original Review Text (identical across every era) */}
              <blockquote
                data-testid={`feedback-comment-${entry.key}`}
                className="text-sm sm:text-base font-medium leading-relaxed ah-text-strong"
              >
                “{entry.comment}”
              </blockquote>

              {/* Visible "Pip says" Card Reaction */}
              <div className="rounded-lg ah-inset border px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm">
                <MessageSquareQuote
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    era === '2010' ? 'text-blue-700' : 'text-blue-400'
                  }`}
                  aria-hidden="true"
                />
                <p
                  data-testid={`feedback-pip-${entry.key}`}
                  className="leading-snug ah-text-muted"
                >
                  <span className="font-bold ah-text-strong">Pip says: </span>
                  “{pipLine}”
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
