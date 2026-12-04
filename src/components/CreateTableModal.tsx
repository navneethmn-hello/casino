import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useEra } from '../context/EraContext';
import { usePip } from '../context/PipContext';
import { GAME_DEFINITIONS, GAME_ORDER } from '../data/games';
import { createCustomTable } from '../lib/api';
import type { GameType, PublicTable } from '../shared/types';

interface CreateTableModalProps {
  onClose: () => void;
  onCreated: (table: PublicTable) => void;
}

export function CreateTableModal({ onClose, onCreated }: CreateTableModalProps) {
  const { era } = useEra();
  const { trigger } = usePip();
  const [name, setName] = useState('');
  const [gameType, setGameType] = useState<GameType>('blackjack');
  const [capacity, setCapacity] = useState<number>(4);
  const [minStake, setMinStake] = useState<10 | 25 | 50>(10);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }
    if (value.trim().length > 0) {
      typingTimerRef.current = window.setTimeout(() => {
        trigger('typing');
      }, 450);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createCustomTable({
        name: name.trim(),
        gameType,
        capacity,
        minStake,
      });
      onCreated(res.table);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create table.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-table-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl ah-card border p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-table-title"
              className="font-display text-xl font-bold ah-text-strong"
            >
              Open a Custom Table
            </h2>
            <p className="mt-1 text-xs ah-text-muted">
              Visible immediately to every player in the fest lobby.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create table dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg ah-text-muted hover:opacity-80 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="custom-table-name"
              className="block text-xs font-medium ah-text-muted"
            >
              Table Name
            </label>
            <input
              id="custom-table-name"
              type="text"
              required
              minLength={2}
              maxLength={48}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Hostel 4 High Rollers"
              className="mt-1.5 h-11 w-full rounded-lg ah-input border px-3.5 text-sm placeholder:opacity-60 focus:border-[#1475E1] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium ah-text-muted">Game</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {GAME_ORDER.map((gid) => {
                const selected = gameType === gid;
                return (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => setGameType(gid)}
                    className={`h-11 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? era === '2010'
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-[#1475E1] bg-[#1475E1]/20 ah-text-strong'
                        : 'ah-inset ah-text-muted hover:opacity-100'
                    }`}
                  >
                    {GAME_DEFINITIONS[gid].title}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="custom-table-capacity"
                className="block text-xs font-medium ah-text-muted"
              >
                Seats (2–8)
              </label>
              <select
                id="custom-table-capacity"
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="mt-1.5 h-11 w-full rounded-lg ah-input border px-3 text-sm focus:border-[#1475E1] focus:outline-none"
              >
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} seats
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium ah-text-muted">
                Minimum Stake
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {([10, 25, 50] as const).map((val) => {
                  const selected = minStake === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setMinStake(val)}
                      className={`h-11 rounded-lg border font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? era === '2010'
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-[#1475E1] bg-[#1475E1]/20 ah-text-strong'
                          : 'ah-inset ah-text-muted hover:opacity-100'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg ah-alert-error border px-3.5 py-2.5 text-xs"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-lg ah-btn-secondary px-4 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 rounded-lg ah-btn-primary px-5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Opening...' : 'Create Table'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
