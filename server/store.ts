import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ActiveRoundView,
  Card,
  GameType,
  PlayerProfile,
  PublicTable,
  SeatOccupant,
  StandingEntry,
} from '../src/shared/types.ts';

export const SEAT_TIMEOUT_MS = 90_000;
export const STARTING_CHIPS = 1000;

export interface StoredPlayer {
  id: string;
  username: string;
  usernameLower: string;
  passwordHash: string;
  chips: number;
  createdAt: number;
}

export interface StoredTable {
  id: string;
  name: string;
  gameType: GameType;
  capacity: number;
  minStake: 10 | 25 | 50;
  isSeeded: boolean;
  createdByUsername: string;
  createdAt: number;
  seats: SeatOccupant[];
}

export interface StoredBlackjackRound {
  roundId: string;
  gameType: 'blackjack';
  playerId: string;
  tableId: string;
  stake: number;
  status: 'active' | 'settled';
  deck: Card[];
  playerHand: Card[];
  dealerHand: Card[];
  outcome?: 'win' | 'loss' | 'push';
  chipDelta?: number;
  balanceAfter?: number;
  summary?: string;
  updatedAt: number;
}

export interface StoredHiLoRound {
  roundId: string;
  gameType: 'hi_lo';
  playerId: string;
  tableId: string;
  stake: number;
  status: 'active' | 'settled';
  firstCard: Card;
  nextCard: Card;
  choice?: 'higher' | 'lower';
  outcome?: 'win' | 'loss' | 'push';
  chipDelta?: number;
  balanceAfter?: number;
  summary?: string;
  updatedAt: number;
}

export type StoredActiveRound = StoredBlackjackRound | StoredHiLoRound;

interface PersistedState {
  players: Record<string, StoredPlayer>;
  tables: Record<string, StoredTable>;
  activeRounds: Record<string, StoredActiveRound>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'afterhours-state.json');

const SEED_TABLES: StoredTable[] = [
  {
    id: 'table-blackjack-main',
    name: 'Midnight Velvet',
    gameType: 'blackjack',
    capacity: 6,
    minStake: 10,
    isSeeded: true,
    createdByUsername: 'Pip',
    createdAt: 1,
    seats: [],
  },
  {
    id: 'table-roulette-main',
    name: 'Crimson Wheel',
    gameType: 'roulette',
    capacity: 8,
    minStake: 25,
    isSeeded: true,
    createdByUsername: 'Pip',
    createdAt: 2,
    seats: [],
  },
  {
    id: 'table-dice-main',
    name: 'Emerald Pit',
    gameType: 'dice_duel',
    capacity: 6,
    minStake: 10,
    isSeeded: true,
    createdByUsername: 'Pip',
    createdAt: 3,
    seats: [],
  },
  {
    id: 'table-hilo-main',
    name: 'Amber Cut',
    gameType: 'hi_lo',
    capacity: 4,
    minStake: 50,
    isSeeded: true,
    createdByUsername: 'Pip',
    createdAt: 4,
    seats: [],
  },
];

class ServerStore {
  private state: PersistedState;
  private idempotencyMap = new Map<string, { response: unknown; expiresAt: number }>();
  private playerLocks = new Map<string, Promise<void>>();

  constructor() {
    this.state = this.loadInitialState();
    this.ensureSeedTables();
  }

  private loadInitialState(): PersistedState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        return {
          players: parsed.players ?? {},
          tables: parsed.tables ?? {},
          activeRounds: parsed.activeRounds ?? {},
        };
      }
    } catch (err) {
      console.error('Failed to load persisted state, starting fresh:', err);
    }
    return {
      players: {},
      tables: {},
      activeRounds: {},
    };
  }

  private ensureSeedTables(): void {
    let changed = false;
    for (const seed of SEED_TABLES) {
      if (!this.state.tables[seed.id]) {
        this.state.tables[seed.id] = {
          ...seed,
          seats: [],
        };
        changed = true;
      }
    }
    if (changed) {
      this.persist();
    }
  }

  public persist(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tempFile = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(this.state), 'utf8');
      fs.renameSync(tempFile, DATA_FILE);
    } catch (err) {
      console.error('Failed to persist state:', err);
    }
  }

  public async withPlayerLock<T>(playerId: string, fn: () => Promise<T> | T): Promise<T> {
    const prev = this.playerLocks.get(playerId) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.playerLocks.set(playerId, prev.then(() => next));
    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (this.playerLocks.get(playerId) === next) {
        this.playerLocks.delete(playerId);
      }
    }
  }

  public getIdempotentResponse<T>(playerId: string, actionId: string | undefined): T | null {
    if (!actionId) return null;
    const key = `${playerId}:${actionId}`;
    const entry = this.idempotencyMap.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      this.idempotencyMap.delete(key);
      return null;
    }
    return entry.response as T;
  }

  public setIdempotentResponse(
    playerId: string,
    actionId: string | undefined,
    response: unknown
  ): void {
    if (!actionId) return;
    const now = Date.now();
    // Prune expired entries occasionally
    if (this.idempotencyMap.size > 500) {
      for (const [k, v] of this.idempotencyMap.entries()) {
        if (v.expiresAt < now) this.idempotencyMap.delete(k);
      }
    }
    this.idempotencyMap.set(`${playerId}:${actionId}`, {
      response,
      expiresAt: now + 10 * 60 * 1000,
    });
  }

  public sweepExpiredSeats(now = Date.now()): boolean {
    let changed = false;
    for (const table of Object.values(this.state.tables)) {
      const before = table.seats.length;
      table.seats = table.seats.filter(
        (seat) => now - seat.lastHeartbeatAt <= SEAT_TIMEOUT_MS
      );
      if (table.seats.length !== before) {
        changed = true;
      }
    }
    if (changed) {
      this.persist();
    }
    return changed;
  }

  public findPlayerByUsername(username: string): StoredPlayer | null {
    const target = username.trim().toLowerCase();
    for (const p of Object.values(this.state.players)) {
      if (p.usernameLower === target) return p;
    }
    return null;
  }

  public getPlayerById(playerId: string): StoredPlayer | null {
    return this.state.players[playerId] ?? null;
  }

  public createPlayer(username: string, passwordHash: string): StoredPlayer {
    const id = `plr_${crypto.randomUUID().replace(/-/g, '')}`;
    const player: StoredPlayer = {
      id,
      username,
      usernameLower: username.toLowerCase(),
      passwordHash,
      chips: STARTING_CHIPS,
      createdAt: Date.now(),
    };
    this.state.players[id] = player;
    this.persist();
    return player;
  }

  public toPublicProfile(player: StoredPlayer): PlayerProfile {
    return {
      id: player.id,
      username: player.username,
      chips: player.chips,
      createdAt: player.createdAt,
    };
  }

  public getTables(): PublicTable[] {
    this.sweepExpiredSeats();
    return Object.values(this.state.tables)
      .sort((a, b) => {
        if (a.isSeeded !== b.isSeeded) return a.isSeeded ? -1 : 1;
        return b.createdAt - a.createdAt;
      })
      .map((t) => ({
        id: t.id,
        name: t.name,
        gameType: t.gameType,
        capacity: t.capacity,
        minStake: t.minStake,
        isSeeded: t.isSeeded,
        createdByUsername: t.createdByUsername,
        seats: [...t.seats],
        occupiedCount: t.seats.length,
      }));
  }

  public getTable(tableId: string): StoredTable | null {
    this.sweepExpiredSeats();
    return this.state.tables[tableId] ?? null;
  }

  public createTable(input: {
    name: string;
    gameType: GameType;
    capacity: number;
    minStake: 10 | 25 | 50;
    createdByUsername: string;
  }): PublicTable {
    const id = `tbl_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const table: StoredTable = {
      id,
      name: input.name,
      gameType: input.gameType,
      capacity: input.capacity,
      minStake: input.minStake,
      isSeeded: false,
      createdByUsername: input.createdByUsername,
      createdAt: Date.now(),
      seats: [],
    };
    this.state.tables[id] = table;
    this.persist();
    return {
      ...table,
      seats: [],
      occupiedCount: 0,
    };
  }

  public joinTable(
    tableId: string,
    player: StoredPlayer
  ): { ok: true; table: PublicTable } | { ok: false; status: number; error: string } {
    const now = Date.now();
    this.sweepExpiredSeats(now);
    const table = this.state.tables[tableId];
    if (!table) {
      return { ok: false, status: 404, error: 'Table not found.' };
    }

    // Leave any other table this player is seated at so one player occupies one seat cleanly
    for (const other of Object.values(this.state.tables)) {
      if (other.id !== tableId) {
        other.seats = other.seats.filter((s) => s.playerId !== player.id);
      }
    }

    const existingSeat = table.seats.find((s) => s.playerId === player.id);
    if (existingSeat) {
      existingSeat.lastHeartbeatAt = now;
      this.persist();
    } else {
      if (table.seats.length >= table.capacity) {
        return { ok: false, status: 409, error: 'This table is full.' };
      }
      table.seats.push({
        playerId: player.id,
        username: player.username,
        joinedAt: now,
        lastHeartbeatAt: now,
      });
      this.persist();
    }

    return {
      ok: true,
      table: {
        id: table.id,
        name: table.name,
        gameType: table.gameType,
        capacity: table.capacity,
        minStake: table.minStake,
        isSeeded: table.isSeeded,
        createdByUsername: table.createdByUsername,
        seats: [...table.seats],
        occupiedCount: table.seats.length,
      },
    };
  }

  public leaveTable(tableId: string, playerId: string): void {
    const table = this.state.tables[tableId];
    if (!table) return;
    const before = table.seats.length;
    table.seats = table.seats.filter((s) => s.playerId !== playerId);
    if (table.seats.length !== before) {
      this.persist();
    }
  }

  public leaveAllTables(playerId: string): void {
    let changed = false;
    for (const table of Object.values(this.state.tables)) {
      const before = table.seats.length;
      table.seats = table.seats.filter((s) => s.playerId !== playerId);
      if (table.seats.length !== before) changed = true;
    }
    if (changed) this.persist();
  }

  public heartbeat(playerId: string, tableId?: string): void {
    const now = Date.now();
    this.sweepExpiredSeats(now);
    let touched = false;
    for (const table of Object.values(this.state.tables)) {
      if (tableId && table.id !== tableId) continue;
      const seat = table.seats.find((s) => s.playerId === playerId);
      if (seat) {
        seat.lastHeartbeatAt = now;
        touched = true;
      }
    }
    if (touched) {
      this.persist();
    }
  }

  public isPlayerSeatedAt(tableId: string, playerId: string): boolean {
    this.sweepExpiredSeats();
    const table = this.state.tables[tableId];
    if (!table) return false;
    return table.seats.some((s) => s.playerId === playerId);
  }

  public getStandings(): StandingEntry[] {
    const sorted = Object.values(this.state.players).sort((a, b) => {
      if (b.chips !== a.chips) return b.chips - a.chips;
      return a.createdAt - b.createdAt;
    });
    return sorted.map((p, idx) => ({
      username: p.username,
      chips: p.chips,
      rank: idx + 1,
    }));
  }

  public getActiveRoundForPlayer(playerId: string): StoredActiveRound | null {
    const round = this.state.activeRounds[playerId];
    if (!round || round.status !== 'active') return null;
    return round;
  }

  public saveRoundForPlayer(playerId: string, round: StoredActiveRound | null): void {
    if (round === null) {
      delete this.state.activeRounds[playerId];
    } else {
      this.state.activeRounds[playerId] = round;
    }
    this.persist();
  }
}

export const store = new ServerStore();

export function toPublicRoundView(round: StoredActiveRound): ActiveRoundView {
  if (round.gameType === 'blackjack') {
    const playerTotal = calculateBlackjackTotal(round.playerHand);
    const isSettled = round.status === 'settled';
    const visibleDealer = isSettled ? round.dealerHand : [round.dealerHand[0]];
    return {
      roundId: round.roundId,
      gameType: 'blackjack',
      tableId: round.tableId,
      stake: round.stake,
      status: round.status,
      playerHand: round.playerHand,
      playerTotal,
      dealerVisibleCards: visibleDealer,
      dealerVisibleTotal: calculateBlackjackTotal(visibleDealer),
      dealerHiddenCount: isSettled ? 0 : Math.max(0, round.dealerHand.length - 1),
      outcome: round.outcome,
      chipDelta: round.chipDelta,
      balanceAfter: round.balanceAfter,
      summary: round.summary,
    };
  }

  return {
    roundId: round.roundId,
    gameType: 'hi_lo',
    tableId: round.tableId,
    stake: round.stake,
    status: round.status,
    firstCard: round.firstCard,
    nextCard: round.status === 'settled' ? round.nextCard : undefined,
    choice: round.choice,
    outcome: round.outcome,
    chipDelta: round.chipDelta,
    balanceAfter: round.balanceAfter,
    summary: round.summary,
  };
}

export function calculateBlackjackTotal(hand: Card[]): number {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.rank === 'A') {
      aces += 1;
      total += 11;
    } else if (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J') {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}
