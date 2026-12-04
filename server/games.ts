import crypto from 'node:crypto';
import type {
  ActiveRoundView,
  Card,
  DiceDuelRoundView,
  Rank,
  RouletteRoundView,
  Suit,
} from '../src/shared/types.ts';
import {
  calculateBlackjackTotal,
  store,
  toPublicRoundView,
  type StoredBlackjackRound,
  type StoredHiLoRound,
  type StoredPlayer,
} from './store.ts';

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

function buildShuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

function rankNumericValue(rank: Rank): number {
  if (rank === 'A') return 1;
  if (rank === 'J') return 11;
  if (rank === 'Q') return 12;
  if (rank === 'K') return 13;
  return Number(rank);
}

export function validateStake(
  player: StoredPlayer,
  tableId: string,
  expectedGameType: string,
  rawStake: unknown
): { ok: true; stake: number } | { ok: false; status: number; error: string } {
  const table = store.getTable(tableId);
  if (!table) {
    return { ok: false, status: 404, error: 'Table not found.' };
  }
  if (table.gameType !== expectedGameType) {
    return { ok: false, status: 400, error: 'Game does not match this table.' };
  }
  if (!store.isPlayerSeatedAt(tableId, player.id)) {
    return { ok: false, status: 403, error: 'Join the table before placing a wager.' };
  }
  if (typeof rawStake !== 'number' || !Number.isInteger(rawStake) || rawStake <= 0) {
    return { ok: false, status: 400, error: 'Stake must be a positive whole number.' };
  }
  if (rawStake < table.minStake) {
    return {
      ok: false,
      status: 400,
      error: `Minimum stake at ${table.name} is ${table.minStake} chips.`,
    };
  }
  if (rawStake > player.chips) {
    return { ok: false, status: 400, error: 'Insufficient chip balance.' };
  }
  return { ok: true, stake: rawStake };
}

export function startBlackjackRound(
  player: StoredPlayer,
  tableId: string,
  stake: number
): { ok: true; round: ActiveRoundView } | { ok: false; status: number; error: string } {
  const existingActive = store.getActiveRoundForPlayer(player.id);
  if (existingActive) {
    return {
      ok: false,
      status: 409,
      error: 'Finish your active hand before starting a new wager.',
    };
  }

  const check = validateStake(player, tableId, 'blackjack', stake);
  if (!check.ok) return check;

  player.chips -= check.stake;
  const deck = buildShuffledDeck();
  const playerHand = [deck.pop()!, deck.pop()!];
  const dealerHand = [deck.pop()!, deck.pop()!];

  const round: StoredBlackjackRound = {
    roundId: `bj_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
    gameType: 'blackjack',
    playerId: player.id,
    tableId,
    stake: check.stake,
    status: 'active',
    deck,
    playerHand,
    dealerHand,
    updatedAt: Date.now(),
  };

  const playerTotal = calculateBlackjackTotal(playerHand);
  if (playerTotal === 21) {
    return settleBlackjackDealer(player, round);
  }

  store.saveRoundForPlayer(player.id, round);
  return { ok: true, round: toPublicRoundView(round) };
}

export function hitBlackjackRound(
  player: StoredPlayer,
  roundId: string
): { ok: true; round: ActiveRoundView } | { ok: false; status: number; error: string } {
  const round = store.getActiveRoundForPlayer(player.id);
  if (!round || round.gameType !== 'blackjack' || round.roundId !== roundId) {
    return { ok: false, status: 404, error: 'No active Blackjack hand found.' };
  }

  const nextCard = round.deck.pop();
  if (!nextCard) {
    return { ok: false, status: 500, error: 'Deck exhausted.' };
  }
  round.playerHand.push(nextCard);
  round.updatedAt = Date.now();

  const playerTotal = calculateBlackjackTotal(round.playerHand);
  if (playerTotal > 21) {
    round.status = 'settled';
    round.outcome = 'loss';
    round.chipDelta = -round.stake;
    round.balanceAfter = player.chips;
    round.summary = `Busted at ${playerTotal}. Dealer wins.`;
    store.saveRoundForPlayer(player.id, null);
    return { ok: true, round: toPublicRoundView(round) };
  }

  if (playerTotal === 21) {
    return settleBlackjackDealer(player, round);
  }

  store.saveRoundForPlayer(player.id, round);
  return { ok: true, round: toPublicRoundView(round) };
}

export function standBlackjackRound(
  player: StoredPlayer,
  roundId: string
): { ok: true; round: ActiveRoundView } | { ok: false; status: number; error: string } {
  const round = store.getActiveRoundForPlayer(player.id);
  if (!round || round.gameType !== 'blackjack' || round.roundId !== roundId) {
    return { ok: false, status: 404, error: 'No active Blackjack hand found.' };
  }
  return settleBlackjackDealer(player, round);
}

function settleBlackjackDealer(
  player: StoredPlayer,
  round: StoredBlackjackRound
): { ok: true; round: ActiveRoundView } {
  while (calculateBlackjackTotal(round.dealerHand) < 17 && round.deck.length > 0) {
    round.dealerHand.push(round.deck.pop()!);
  }

  const playerTotal = calculateBlackjackTotal(round.playerHand);
  const dealerTotal = calculateBlackjackTotal(round.dealerHand);

  round.status = 'settled';
  round.updatedAt = Date.now();

  if (dealerTotal > 21 || playerTotal > dealerTotal) {
    player.chips += round.stake * 2;
    round.outcome = 'win';
    round.chipDelta = round.stake;
    round.summary =
      dealerTotal > 21
        ? `Dealer busted at ${dealerTotal}. You win +${round.stake} chips.`
        : `You scored ${playerTotal} against dealer's ${dealerTotal}.`;
  } else if (playerTotal === dealerTotal) {
    player.chips += round.stake;
    round.outcome = 'push';
    round.chipDelta = 0;
    round.summary = `Push at ${playerTotal}. Your ${round.stake}-chip stake was returned.`;
  } else {
    round.outcome = 'loss';
    round.chipDelta = -round.stake;
    round.summary = `Dealer scored ${dealerTotal} against your ${playerTotal}.`;
  }

  round.balanceAfter = player.chips;
  store.saveRoundForPlayer(player.id, null);
  return { ok: true, round: toPublicRoundView(round) };
}

export function playRouletteRound(
  player: StoredPlayer,
  tableId: string,
  stake: number,
  choice: unknown
): { ok: true; round: RouletteRoundView } | { ok: false; status: number; error: string } {
  if (choice !== 'red' && choice !== 'black') {
    return { ok: false, status: 400, error: 'Choose Red or Black.' };
  }
  const existingActive = store.getActiveRoundForPlayer(player.id);
  if (existingActive) {
    return { ok: false, status: 409, error: 'Finish your active card round first.' };
  }
  const check = validateStake(player, tableId, 'roulette', stake);
  if (!check.ok) return check;

  player.chips -= check.stake;
  const spunNumber = crypto.randomInt(0, 37);
  const spunColor: 'red' | 'black' | 'green' =
    spunNumber === 0 ? 'green' : RED_NUMBERS.has(spunNumber) ? 'red' : 'black';

  const won = spunColor === choice;
  if (won) {
    player.chips += check.stake * 2;
  }
  store.persist();

  const chipDelta = won ? check.stake : -check.stake;
  const summary =
    spunNumber === 0
      ? `Ball landed on 0 Green. House takes ${check.stake} chips.`
      : won
        ? `Ball landed on ${spunNumber} ${spunColor}. You won +${check.stake} chips.`
        : `Ball landed on ${spunNumber} ${spunColor}. You lost ${check.stake} chips.`;

  return {
    ok: true,
    round: {
      roundId: `rl_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
      gameType: 'roulette',
      tableId,
      stake: check.stake,
      status: 'settled',
      choice,
      spunNumber,
      spunColor,
      outcome: won ? 'win' : 'loss',
      chipDelta,
      balanceAfter: player.chips,
      summary,
    },
  };
}

export function playDiceDuelRound(
  player: StoredPlayer,
  tableId: string,
  stake: number,
  choice: unknown
): { ok: true; round: DiceDuelRoundView } | { ok: false; status: number; error: string } {
  if (choice !== 'low' && choice !== 'high') {
    return { ok: false, status: 400, error: 'Choose Low (2–6) or High (8–12).' };
  }
  const existingActive = store.getActiveRoundForPlayer(player.id);
  if (existingActive) {
    return { ok: false, status: 409, error: 'Finish your active card round first.' };
  }
  const check = validateStake(player, tableId, 'dice_duel', stake);
  if (!check.ok) return check;

  player.chips -= check.stake;
  const d1 = crypto.randomInt(1, 7);
  const d2 = crypto.randomInt(1, 7);
  const total = d1 + d2;

  let outcome: 'win' | 'loss' | 'push';
  let chipDelta: number;
  let summary: string;

  if (total === 7) {
    player.chips += check.stake;
    outcome = 'push';
    chipDelta = 0;
    summary = `Rolled ${d1} + ${d2} = 7. Lucky seven push—stake returned.`;
  } else if ((choice === 'low' && total <= 6) || (choice === 'high' && total >= 8)) {
    player.chips += check.stake * 2;
    outcome = 'win';
    chipDelta = check.stake;
    summary = `Rolled ${d1} + ${d2} = ${total}. Your ${choice} call won +${check.stake} chips.`;
  } else {
    outcome = 'loss';
    chipDelta = -check.stake;
    summary = `Rolled ${d1} + ${d2} = ${total}. Missed the ${choice} call.`;
  }

  store.persist();

  return {
    ok: true,
    round: {
      roundId: `dd_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
      gameType: 'dice_duel',
      tableId,
      stake: check.stake,
      status: 'settled',
      choice,
      dice: [d1, d2],
      total,
      outcome,
      chipDelta,
      balanceAfter: player.chips,
      summary,
    },
  };
}

export function startHiLoRound(
  player: StoredPlayer,
  tableId: string,
  stake: number
): { ok: true; round: ActiveRoundView } | { ok: false; status: number; error: string } {
  const existingActive = store.getActiveRoundForPlayer(player.id);
  if (existingActive) {
    return {
      ok: false,
      status: 409,
      error: 'Finish your active card round before starting a new wager.',
    };
  }
  const check = validateStake(player, tableId, 'hi_lo', stake);
  if (!check.ok) return check;

  player.chips -= check.stake;
  const deck = buildShuffledDeck();
  const firstCard = deck.pop()!;
  const nextCard = deck.pop()!;

  const round: StoredHiLoRound = {
    roundId: `hl_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
    gameType: 'hi_lo',
    playerId: player.id,
    tableId,
    stake: check.stake,
    status: 'active',
    firstCard,
    nextCard,
    updatedAt: Date.now(),
  };

  store.saveRoundForPlayer(player.id, round);
  return { ok: true, round: toPublicRoundView(round) };
}

export function resolveHiLoRound(
  player: StoredPlayer,
  roundId: string,
  choice: unknown
): { ok: true; round: ActiveRoundView } | { ok: false; status: number; error: string } {
  if (choice !== 'higher' && choice !== 'lower') {
    return { ok: false, status: 400, error: 'Guess Higher or Lower.' };
  }
  const round = store.getActiveRoundForPlayer(player.id);
  if (!round || round.gameType !== 'hi_lo' || round.roundId !== roundId) {
    return { ok: false, status: 404, error: 'No active Hi-Lo round found.' };
  }

  const v1 = rankNumericValue(round.firstCard.rank);
  const v2 = rankNumericValue(round.nextCard.rank);

  round.status = 'settled';
  round.choice = choice;
  round.updatedAt = Date.now();

  if (v1 === v2) {
    player.chips += round.stake;
    round.outcome = 'push';
    round.chipDelta = 0;
    round.summary = `Matched rank (${round.nextCard.rank}). Push—stake returned.`;
  } else if ((choice === 'higher' && v2 > v1) || (choice === 'lower' && v2 < v1)) {
    player.chips += round.stake * 2;
    round.outcome = 'win';
    round.chipDelta = round.stake;
    round.summary = `Next card was ${round.nextCard.rank}. Correct ${choice} call (+${round.stake} chips).`;
  } else {
    round.outcome = 'loss';
    round.chipDelta = -round.stake;
    round.summary = `Next card was ${round.nextCard.rank}. Missed the ${choice} call.`;
  }

  round.balanceAfter = player.chips;
  store.saveRoundForPlayer(player.id, null);
  return { ok: true, round: toPublicRoundView(round) };
}
