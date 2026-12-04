export type GameType = 'blackjack' | 'roulette' | 'dice_duel' | 'hi_lo';

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export interface PlayerProfile {
  id: string;
  username: string;
  chips: number;
  createdAt: number;
}

export interface SeatOccupant {
  playerId: string;
  username: string;
  joinedAt: number;
  lastHeartbeatAt: number;
}

export interface PublicTable {
  id: string;
  name: string;
  gameType: GameType;
  capacity: number;
  minStake: 10 | 25 | 50;
  isSeeded: boolean;
  createdByUsername: string;
  seats: SeatOccupant[];
  occupiedCount: number;
}

export interface StandingEntry {
  username: string;
  chips: number;
  rank: number;
}

export interface BlackjackRoundView {
  roundId: string;
  gameType: 'blackjack';
  tableId: string;
  stake: number;
  status: 'active' | 'settled';
  playerHand: Card[];
  playerTotal: number;
  dealerVisibleCards: Card[];
  dealerVisibleTotal: number;
  dealerHiddenCount: number;
  outcome?: 'win' | 'loss' | 'push';
  chipDelta?: number;
  balanceAfter?: number;
  summary?: string;
}

export interface RouletteRoundView {
  roundId: string;
  gameType: 'roulette';
  tableId: string;
  stake: number;
  status: 'settled';
  choice: 'red' | 'black';
  spunNumber: number;
  spunColor: 'red' | 'black' | 'green';
  outcome: 'win' | 'loss';
  chipDelta: number;
  balanceAfter: number;
  summary: string;
}

export interface DiceDuelRoundView {
  roundId: string;
  gameType: 'dice_duel';
  tableId: string;
  stake: number;
  status: 'settled';
  choice: 'low' | 'high';
  dice: [number, number];
  total: number;
  outcome: 'win' | 'loss' | 'push';
  chipDelta: number;
  balanceAfter: number;
  summary: string;
}

export interface HiLoRoundView {
  roundId: string;
  gameType: 'hi_lo';
  tableId: string;
  stake: number;
  status: 'active' | 'settled';
  firstCard: Card;
  nextCard?: Card;
  choice?: 'higher' | 'lower';
  outcome?: 'win' | 'loss' | 'push';
  chipDelta?: number;
  balanceAfter?: number;
  summary?: string;
}

export type ActiveRoundView =
  | BlackjackRoundView
  | RouletteRoundView
  | DiceDuelRoundView
  | HiLoRoundView;

export interface LobbySnapshot {
  tables: PublicTable[];
  standings: StandingEntry[];
  player: PlayerProfile | null;
  activeRound: ActiveRoundView | null;
  serverTime: number;
}
