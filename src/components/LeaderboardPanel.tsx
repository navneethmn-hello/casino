import React from 'react';
import { Trophy } from 'lucide-react';
import { useEra } from '../context/EraContext';
import type { StandingEntry } from '../shared/types';

interface LeaderboardPanelProps {
  standings: StandingEntry[];
  currentUsername?: string;
}

export function LeaderboardPanel({
  standings,
  currentUsername,
}: LeaderboardPanelProps) {
  const { era } = useEra();

  return (
    <div className="rounded-xl ah-card border p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy
            className={`h-4 w-4 ${
              era === '2010' ? 'text-amber-600' : 'text-amber-400'
            }`}
            aria-hidden="true"
          />
          <h2 className="font-display text-sm font-bold ah-text-strong">
            {era === '2077' ? 'LIVE STANDINGS // NODE' : 'Live Standings'}
          </h2>
        </div>
        <span className="text-xs ah-text-muted font-mono-num">
          {standings.length} {standings.length === 1 ? 'player' : 'players'}
        </span>
      </div>

      {standings.length === 0 ? (
        <p className="mt-4 rounded-lg ah-inset border px-3 py-4 text-xs ah-text-muted">
          No players registered yet. Claim 1,000 free chips to open the board.
        </p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {standings.slice(0, 12).map((entry) => {
            const isSelf =
              currentUsername &&
              entry.username.toLowerCase() === currentUsername.toLowerCase();
            return (
              <li
                key={entry.username}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs border ${
                  isSelf
                    ? era === '2010'
                      ? 'bg-blue-50 border-blue-400 text-slate-900'
                      : 'bg-[#1475E1]/20 border-[#1475E1]/45 ah-text-strong'
                    : 'ah-inset'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`font-mono-num w-5 text-left font-bold ${
                      entry.rank === 1
                        ? era === '2010'
                          ? 'text-amber-700'
                          : 'text-amber-400'
                        : entry.rank === 2
                          ? era === '2010'
                            ? 'text-slate-600'
                            : 'text-slate-300'
                          : entry.rank === 3
                            ? 'text-amber-600'
                            : 'ah-text-muted'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <span className="truncate font-medium ah-text-strong">
                    {entry.username}
                    {isSelf ? ' (you)' : ''}
                  </span>
                </div>
                <span className="font-mono-num font-semibold ah-text-positive shrink-0">
                  {entry.chips.toLocaleString()}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
