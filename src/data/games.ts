import type { GameType } from '../shared/types';

export interface GameDefinition {
  id: GameType;
  title: string;
  shortTitle: string;
  tagline: string;
  accentLabel: string;
  rules: string[];
  payoutSummary: string;
}

export const GAME_DEFINITIONS: Record<GameType, GameDefinition> = {
  blackjack: {
    id: 'blackjack',
    title: 'Blackjack',
    shortTitle: 'BLACKJACK',
    tagline: 'Hit or stand to beat the dealer to 21.',
    accentLabel: 'Violet Table',
    rules: [
      'Aces count as 1 or 11 automatically so you never bust unnecessarily.',
      'Choose Hit to draw another card or Stand to lock your total.',
      'The dealer reveals their hole card and stands on 17 or higher.',
      'Wins pay even money (1:1). Ties return your stake as a push.',
    ],
    payoutSummary: 'Even money (1:1) · Push on tie',
  },
  roulette: {
    id: 'roulette',
    title: 'Roulette',
    shortTitle: 'ROULETTE',
    tagline: 'Single-zero wheel. Call Red or Black.',
    accentLabel: 'Crimson & Gold',
    rules: [
      'Pick Red or Black before spinning the European single-zero wheel.',
      'Landing on your chosen color pays even money (1:1).',
      'Landing on 0 (Green) goes to the house.',
    ],
    payoutSummary: 'Even money (1:1) · 0 loses',
  },
  dice_duel: {
    id: 'dice_duel',
    title: 'Dice Duel',
    shortTitle: 'DICE DUEL',
    tagline: 'Two dice rolled by the house. Low or High.',
    accentLabel: 'Emerald Pit',
    rules: [
      'Call Low (total 2–6) or High (total 8–12) before rolling two 6-sided dice.',
      'A correct call pays even money (1:1).',
      'Rolling a 7 is a push and returns your full stake.',
    ],
    payoutSummary: 'Even money (1:1) · 7 pushes',
  },
  hi_lo: {
    id: 'hi_lo',
    title: 'Hi-Lo',
    shortTitle: 'HI-LO',
    tagline: 'Reveal card one, then call Higher or Lower.',
    accentLabel: 'Amber Deck',
    rules: [
      'Stake your chips to reveal the first card from a fresh shuffled deck.',
      'Guess whether the next card will be Higher or Lower.',
      'Ace is low (1) and King is high (13). Equal ranks push and return your stake.',
    ],
    payoutSummary: 'Even money (1:1) · Tie pushes',
  },
};

export const GAME_ORDER: GameType[] = ['blackjack', 'roulette', 'dice_duel', 'hi_lo'];
