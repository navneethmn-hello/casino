import React from 'react';
import type { Card, Suit } from '../shared/types';

const SUIT_SYMBOL: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export function PlayingCard({
  card,
  faceDown = false,
}: {
  card?: Card;
  faceDown?: boolean;
}) {
  if (faceDown || !card) {
    return (
      <div
        aria-label="Face-down card"
        className="flex h-28 w-20 sm:h-32 sm:w-22 flex-col items-center justify-center rounded-xl border border-blue-400/35 bg-gradient-to-br from-[#1E3A8A] to-[#0F172A] shadow-md select-none"
      >
        <div className="h-20 w-14 rounded-lg border border-blue-300/25 bg-[#1D4ED8]/25 flex items-center justify-center">
          <span className="font-display text-xs font-bold tracking-widest text-blue-200">
            AH
          </span>
        </div>
      </div>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const symbol = SUIT_SYMBOL[card.suit];

  return (
    <div
      aria-label={`${card.rank} of ${card.suit}`}
      className="flex h-28 w-20 sm:h-32 sm:w-22 flex-col justify-between rounded-xl border border-slate-200 bg-white p-2 shadow-md select-none"
    >
      <div
        className={`flex flex-col items-start leading-none font-bold ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        <span className="text-base sm:text-lg font-mono-num">{card.rank}</span>
        <span className="text-sm">{symbol}</span>
      </div>
      <div
        className={`self-center text-2xl sm:text-3xl leading-none ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {symbol}
      </div>
      <div
        className={`flex flex-col items-end leading-none font-bold rotate-180 ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        <span className="text-base sm:text-lg font-mono-num">{card.rank}</span>
        <span className="text-sm">{symbol}</span>
      </div>
    </div>
  );
}
