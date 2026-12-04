import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Copy, MinusCircle, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import { GAME_DEFINITIONS } from '../data/games';
import {
  createClientActionId,
  dealBlackjack,
  guessHiLo,
  hitBlackjack,
  rollDiceDuel,
  spinRoulette,
  standBlackjack,
  startHiLo,
} from '../lib/api';
import type {
  ActiveRoundView,
  PlayerProfile,
  PublicTable,
} from '../shared/types';
import {
  validateWagerField,
  type FieldValidationIssue,
  type WagerField,
} from '../shared/validation';
import { PlayingCard } from './PlayingCard';

interface GameTableViewProps {
  table: PublicTable;
  player: PlayerProfile;
  activeRound: ActiveRoundView | null;
  tableCreatedNotice?: string | null;
  onDismissNotice?: () => void;
  onBackToLobby: () => void;
  onLeaveTable: (tableId: string) => Promise<void>;
  onRoundUpdate: (round: ActiveRoundView | null, player: PlayerProfile) => void;
}

function DieFace({ value }: { value: number }) {
  const pips: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [
      [28, 28],
      [72, 72],
    ],
    3: [
      [28, 28],
      [50, 50],
      [72, 72],
    ],
    4: [
      [28, 28],
      [72, 28],
      [28, 72],
      [72, 72],
    ],
    5: [
      [28, 28],
      [72, 28],
      [50, 50],
      [28, 72],
      [72, 72],
    ],
    6: [
      [28, 24],
      [72, 24],
      [28, 50],
      [72, 50],
      [28, 76],
      [72, 76],
    ],
  };

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl border-2 border-emerald-500/60 bg-white shadow-lg"
      aria-label={`Die showing ${value}`}
    >
      {(pips[value] || pips[1]).map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9" fill="#064E3B" />
      ))}
    </svg>
  );
}

export function GameTableView({
  table,
  player,
  activeRound,
  tableCreatedNotice,
  onDismissNotice,
  onBackToLobby,
  onLeaveTable,
  onRoundUpdate,
}: GameTableViewProps) {
  const { era } = useEra();
  const { trigger, pinValidationRoast, clearValidationRoast } = usePip();
  const gameDef = GAME_DEFINITIONS[table.gameType];

  const [stakeInput, setStakeInput] = useState<string>(String(table.minStake));
  const [rouletteChoice, setRouletteChoice] = useState<'red' | 'black'>('red');
  const [diceChoice, setDiceChoice] = useState<'low' | 'high'>('high');
  const [lastSettledRound, setLastSettledRound] = useState<ActiveRoundView | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wagerIssue, setWagerIssue] =
    useState<FieldValidationIssue<WagerField> | null>(null);
  const stakeInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setStakeInput(String(table.minStake));
    setError(null);
    setWagerIssue(null);
    setLastSettledRound(null);
    clearValidationRoast();
  }, [clearValidationRoast, table.id, table.minStake]);

  useEffect(() => {
    return () => {
      clearValidationRoast();
    };
  }, [clearValidationRoast]);

  const currentRoundForTable =
    activeRound && activeRound.tableId === table.id ? activeRound : null;
  const displayRound =
    currentRoundForTable ??
    (lastSettledRound && lastSettledRound.tableId === table.id
      ? lastSettledRound
      : null);

  const isActiveHand =
    currentRoundForTable !== null && currentRoundForTable.status === 'active';

  const handleRoundResponse = (
    round: ActiveRoundView,
    updatedPlayer: PlayerProfile
  ) => {
    if (round.status === 'settled') {
      setLastSettledRound(round);
      onRoundUpdate(null, updatedPlayer);
      if (round.outcome === 'win') trigger('round_win');
      else if (round.outcome === 'loss') trigger('round_loss');
      else trigger('round_push');
    } else {
      setLastSettledRound(null);
      onRoundUpdate(round, updatedPlayer);
    }
  };

  const runAction = async (
    action: () => Promise<{ round: ActiveRoundView; player: PlayerProfile }>
  ) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await action();
      handleRoundResponse(res.round, res.player);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleStakeEdit = (nextVal: string) => {
    setStakeInput(nextVal);
    setError(null);
    if (wagerIssue) {
      const check = validateWagerField({
        stakeRaw: nextVal,
        minStake: table.minStake,
        playerChips: player.chips,
        tableName: table.name,
      });
      if (check.valid) {
        setWagerIssue(null);
        clearValidationRoast();
      }
    }
  };

  const handlePlayPrimary = () => {
    const check = validateWagerField({
      stakeRaw: stakeInput,
      minStake: table.minStake,
      playerChips: player.chips,
      tableName: table.name,
    });
    if (!check.valid && check.issue) {
      setWagerIssue(check.issue);
      pinValidationRoast(check.issue.roast);
      window.requestAnimationFrame(() => {
        stakeInputRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    setWagerIssue(null);
    clearValidationRoast();
    const stake = check.parsedStake;
    const actionId = createClientActionId();
    if (table.gameType === 'blackjack') {
      void runAction(() => dealBlackjack(table.id, stake, actionId));
    } else if (table.gameType === 'roulette') {
      void runAction(() =>
        spinRoulette(table.id, stake, rouletteChoice, actionId)
      );
    } else if (table.gameType === 'dice_duel') {
      void runAction(() =>
        rollDiceDuel(table.id, stake, diceChoice, actionId)
      );
    } else if (table.gameType === 'hi_lo') {
      void runAction(() => startHiLo(table.id, stake, actionId));
    }
  };

  const handleCopyRules = async () => {
    const text = `${gameDef.title} Rules — ${gameDef.rules.join(' ')}`;
    try {
      await navigator.clipboard.writeText(text);
      trigger('copy');
    } catch {
      // ignore clipboard permission fallback
    }
  };

  return (
    <section aria-label={`${table.name} table`} className="space-y-5">
      {tableCreatedNotice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="table-created-compliment"
          className="rounded-xl ah-alert-success border px-4 py-3 text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">Pip: “{tableCreatedNotice}”</span>
          </div>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Table Top Bar */}
      <div className="rounded-xl ah-card border p-4 sm:p-5">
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
              <h1 className="font-display text-xl font-bold ah-text-strong truncate">
                {table.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs ah-text-muted">
                <span className="ah-text-strong font-medium">{gameDef.title}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">Min {table.minStake} chips</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {table.occupiedCount}/{table.capacity} seats
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isActiveHand || busy}
            onClick={() => void onLeaveTable(table.id)}
            title={
              isActiveHand
                ? 'Finish your active hand before leaving the table'
                : 'Release your seat and return to lobby'
            }
            className="h-10 rounded-lg ah-btn-secondary px-4 text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            Leave Table
          </button>
        </div>

        {/* Seated players list */}
        <div
          className="mt-3 pt-3 border-t flex flex-wrap items-center gap-2 text-xs ah-text-muted"
          style={{ borderColor: 'var(--ah-border)' }}
        >
          <Users className="h-3.5 w-3.5 ah-text-muted shrink-0" aria-hidden="true" />
          <span>Seated:</span>
          {table.seats.length === 0 ? (
            <span>None</span>
          ) : (
            <span className="ah-text-strong">
              {table.seats
                .map((s) =>
                  s.playerId === player.id ? `${s.username} (you)` : s.username
                )
                .join(', ')}
            </span>
          )}
        </div>
      </div>

      {/* Main Felt + Rules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Center Felt & Action Controls */}
        <div className="lg:col-span-7 rounded-xl ah-card border p-5 space-y-5">
          {/* Game Felt Surface */}
          <div className="rounded-xl ah-inset border p-5 min-h-[260px] flex flex-col justify-between">
            {table.gameType === 'blackjack' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs ah-text-muted mb-2">
                    <span>Dealer</span>
                    {displayRound?.gameType === 'blackjack' && (
                      <span className="font-mono-num ah-text-strong font-semibold">
                        Showing {displayRound.dealerVisibleTotal}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {displayRound?.gameType === 'blackjack' ? (
                      <>
                        {displayRound.dealerVisibleCards.map((c, idx) => (
                          <PlayingCard key={idx} card={c} />
                        ))}
                        {Array.from({
                          length: displayRound.dealerHiddenCount,
                        }).map((_, idx) => (
                          <PlayingCard key={`hidden-${idx}`} faceDown />
                        ))}
                      </>
                    ) : (
                      <>
                        <PlayingCard faceDown />
                        <PlayingCard faceDown />
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs ah-text-muted mb-2">
                    <span>Your Hand</span>
                    {displayRound?.gameType === 'blackjack' && (
                      <span className="font-mono-num ah-text-strong font-bold">
                        Total {displayRound.playerTotal}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {displayRound?.gameType === 'blackjack' ? (
                      displayRound.playerHand.map((c, idx) => (
                        <PlayingCard key={idx} card={c} />
                      ))
                    ) : (
                      <div className="text-sm ah-text-muted py-6">
                        Place a wager below to deal two cards.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {table.gameType === 'roulette' && (
              <div className="flex flex-col items-center justify-center py-4 text-center space-y-4">
                {displayRound?.gameType === 'roulette' ? (
                  <>
                    <div
                      className={`flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-400 font-mono-num text-3xl font-extrabold text-white shadow-lg ${
                        displayRound.spunColor === 'red'
                          ? 'bg-red-600'
                          : displayRound.spunColor === 'black'
                            ? 'bg-slate-900'
                            : 'bg-emerald-600'
                      }`}
                    >
                      {displayRound.spunNumber}
                    </div>
                    <div className="text-sm font-semibold ah-text-strong capitalize">
                      {displayRound.spunNumber} {displayRound.spunColor}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 py-4">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-amber-400/80 bg-red-900 font-mono-num text-lg font-bold text-amber-200">
                      0–36
                    </div>
                    <p className="text-sm ah-text-muted">
                      Pick Red or Black and spin the single-zero wheel.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => setRouletteChoice('red')}
                    className={`h-11 rounded-lg border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                      rouletteChoice === 'red'
                        ? 'border-red-800 bg-red-600 text-white'
                        : 'ah-btn-secondary'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-red-400" aria-hidden="true" />
                    <span>Red</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRouletteChoice('black')}
                    className={`h-11 rounded-lg border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                      rouletteChoice === 'black'
                        ? 'border-slate-950 bg-slate-900 text-white'
                        : 'ah-btn-secondary'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-slate-500 border border-white/40" aria-hidden="true" />
                    <span>Black</span>
                  </button>
                </div>
              </div>
            )}

            {table.gameType === 'dice_duel' && (
              <div className="flex flex-col items-center justify-center py-4 text-center space-y-5">
                <div className="flex items-center gap-4">
                  <DieFace
                    value={
                      displayRound?.gameType === 'dice_duel'
                        ? displayRound.dice[0]
                        : 3
                    }
                  />
                  <DieFace
                    value={
                      displayRound?.gameType === 'dice_duel'
                        ? displayRound.dice[1]
                        : 5
                    }
                  />
                </div>
                <div className="text-sm font-semibold ah-text-strong font-mono-num">
                  {displayRound?.gameType === 'dice_duel'
                    ? `Total: ${displayRound.total}`
                    : 'Call Low (2–6) or High (8–12) · 7 pushes'}
                </div>

                <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => setDiceChoice('low')}
                    className={`h-11 rounded-lg border font-semibold text-sm cursor-pointer ${
                      diceChoice === 'low'
                        ? 'border-emerald-700 bg-emerald-600 text-white'
                        : 'ah-btn-secondary'
                    }`}
                  >
                    Low (2–6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiceChoice('high')}
                    className={`h-11 rounded-lg border font-semibold text-sm cursor-pointer ${
                      diceChoice === 'high'
                        ? 'border-emerald-700 bg-emerald-600 text-white'
                        : 'ah-btn-secondary'
                    }`}
                  >
                    High (8–12)
                  </button>
                </div>
              </div>
            )}

            {table.gameType === 'hi_lo' && (
              <div className="flex flex-col items-center justify-center py-4 space-y-5">
                <div className="flex items-center gap-5">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-xs ah-text-muted">Card 1</span>
                    {displayRound?.gameType === 'hi_lo' ? (
                      <PlayingCard card={displayRound.firstCard} />
                    ) : (
                      <PlayingCard faceDown />
                    )}
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-xs ah-text-muted">Next Card</span>
                    {displayRound?.gameType === 'hi_lo' && displayRound.nextCard ? (
                      <PlayingCard card={displayRound.nextCard} />
                    ) : (
                      <PlayingCard faceDown />
                    )}
                  </div>
                </div>
                <p className="text-xs ah-text-muted">
                  Ace is low (1) · Equal ranks push
                </p>
              </div>
            )}
          </div>

          {/* Post-Round Outcome Readout */}
          {displayRound && displayRound.status === 'settled' && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-xl border p-4 ${
                displayRound.outcome === 'win'
                  ? 'ah-alert-success'
                  : displayRound.outcome === 'push'
                    ? 'ah-alert-warn'
                    : 'ah-alert-error'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide">
                <span className="inline-flex items-center gap-1.5">
                  {displayRound.outcome === 'win' ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <MinusCircle className="h-4 w-4" aria-hidden="true" />
                  )}
                  Outcome: {displayRound.outcome}
                </span>
                <span className="font-mono-num">
                  Wager {displayRound.stake} ·{' '}
                  {(displayRound.chipDelta ?? 0) >= 0
                    ? `+${displayRound.chipDelta ?? 0}`
                    : displayRound.chipDelta}{' '}
                  chips · Balance{' '}
                  {(displayRound.balanceAfter ?? player.chips).toLocaleString()}
                </span>
              </div>
              {displayRound.summary && (
                <p className="mt-1.5 text-sm">{displayRound.summary}</p>
              )}
            </div>
          )}

          {/* Active Turn Actions vs Stake & Play Controls */}
          {isActiveHand && currentRoundForTable.gameType === 'blackjack' ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    hitBlackjack(
                      currentRoundForTable.roundId,
                      createClientActionId()
                    )
                  )
                }
                className="h-12 rounded-lg ah-btn-primary px-4 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Hit
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    standBlackjack(
                      currentRoundForTable.roundId,
                      createClientActionId()
                    )
                  )
                }
                className="h-12 rounded-lg ah-btn-secondary px-4 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Stand
              </button>
            </div>
          ) : isActiveHand && currentRoundForTable.gameType === 'hi_lo' ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    guessHiLo(
                      currentRoundForTable.roundId,
                      'higher',
                      createClientActionId()
                    )
                  )
                }
                className="h-12 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-500 disabled:opacity-50 cursor-pointer"
              >
                Higher
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    guessHiLo(
                      currentRoundForTable.roundId,
                      'lower',
                      createClientActionId()
                    )
                  )
                }
                className="h-12 rounded-lg ah-btn-secondary px-4 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Lower
              </button>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handlePlayPrimary();
              }}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[140px]">
                  <label
                    htmlFor="wager-stake-input"
                    className="block text-xs font-medium ah-text-muted"
                  >
                    Wager (Min {table.minStake} · Balance{' '}
                    <span className="font-mono-num">
                      {player.chips.toLocaleString()}
                    </span>
                    )
                  </label>
                  <input
                    ref={stakeInputRef}
                    id="wager-stake-input"
                    type="number"
                    inputMode="numeric"
                    value={stakeInput}
                    aria-invalid={Boolean(wagerIssue)}
                    aria-describedby={wagerIssue ? 'wager-stake-error' : undefined}
                    onChange={(e) => handleStakeEdit(e.target.value)}
                    className={`mt-1.5 h-11 w-full rounded-lg ah-input border px-3.5 font-mono-num text-sm focus:outline-none ${
                      wagerIssue
                        ? 'border-rose-500 focus:border-rose-400'
                        : 'focus:border-[#245CE8]'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {[table.minStake, 25, 50, 100]
                    .filter((v, idx, arr) => v >= table.minStake && arr.indexOf(v) === idx)
                    .map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleStakeEdit(String(preset))}
                        className="h-11 rounded-lg ah-btn-secondary px-3 font-mono-num text-xs font-semibold cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                </div>
              </div>

              {wagerIssue && (
                <p
                  id="wager-stake-error"
                  data-testid="wager-stake-error"
                  className="text-xs font-medium text-rose-400"
                >
                  {wagerIssue.hint}
                </p>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg ah-alert-error border px-3.5 py-2.5 text-xs"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || player.chips < table.minStake}
                className="h-12 w-full rounded-lg ah-btn-primary px-5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {busy
                  ? 'Settling...'
                  : player.chips < table.minStake
                    ? `Need ${table.minStake} chips to play`
                    : table.gameType === 'blackjack'
                      ? 'Deal Hand'
                      : table.gameType === 'roulette'
                        ? `Spin Wheel (${rouletteChoice === 'red' ? 'Red' : 'Black'})`
                        : table.gameType === 'dice_duel'
                          ? `Roll Two Dice (${diceChoice === 'low' ? 'Low' : 'High'})`
                          : 'Draw First Card'}
              </button>
            </form>
          )}
        </div>

        {/* Right Column: Plain-Language Rules Beside Controls */}
        <aside className="lg:col-span-5 rounded-xl ah-card border p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-4 w-4 ${
                  era === '2010' ? 'text-blue-600' : 'text-blue-400'
                }`}
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-bold ah-text-strong">
                {gameDef.title} Rules
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyRules()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md ah-btn-secondary px-2.5 text-xs cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </button>
          </div>

          <p className="text-xs ah-text-muted">{gameDef.payoutSummary}</p>

          <ul className="space-y-2.5 text-sm leading-relaxed">
            {gameDef.rules.map((rule, idx) => (
              <li
                key={idx}
                className="rounded-lg ah-inset border px-3.5 py-2.5 text-xs sm:text-sm"
              >
                {rule}
              </li>
            ))}
          </ul>

          <div
            className="border-t pt-3 text-xs ah-text-muted"
            style={{ borderColor: 'var(--ah-border)' }}
          >
            Free fest chips only · Rounds and balances are verified on the server.
          </div>
        </aside>
      </div>
    </section>
  );
}
