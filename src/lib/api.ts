import type {
  ActiveRoundView,
  GameType,
  LobbySnapshot,
  PlayerProfile,
  PublicTable,
} from '../shared/types';

// Keep auth token strictly in JS memory (never in localStorage/sessionStorage).
// Page reloads restore automatically via the server's HttpOnly session cookie.
let memoryBearerToken: string | null = null;

export function setMemoryBearerToken(token: string | null): void {
  memoryBearerToken = token;
}

export function createClientActionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  headers.set('X-Requested-With', 'Afterhours');
  if (memoryBearerToken) {
    headers.set('Authorization', `Bearer ${memoryBearerToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchLobby(tableId?: string): Promise<LobbySnapshot> {
  const query = tableId ? `?tableId=${encodeURIComponent(tableId)}` : '';
  return apiRequest<LobbySnapshot>(`/api/lobby${query}`, { method: 'GET' });
}

export async function fetchSession(): Promise<{
  player: PlayerProfile | null;
  activeRound: ActiveRoundView | null;
}> {
  return apiRequest('/api/auth/me', { method: 'GET' });
}

export async function registerAccount(
  username: string,
  password: string
): Promise<{ token: string; player: PlayerProfile; activeRound: null }> {
  const res = await apiRequest<{ token: string; player: PlayerProfile; activeRound: null }>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }
  );
  setMemoryBearerToken(res.token);
  return res;
}

export async function signInAccount(
  username: string,
  password: string
): Promise<{
  token: string;
  player: PlayerProfile;
  activeRound: ActiveRoundView | null;
}> {
  const res = await apiRequest<{
    token: string;
    player: PlayerProfile;
    activeRound: ActiveRoundView | null;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setMemoryBearerToken(res.token);
  return res;
}

export async function signOutAccount(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST', body: '{}' });
  setMemoryBearerToken(null);
}

export async function createCustomTable(input: {
  name: string;
  gameType: GameType;
  capacity: number;
  minStake: 10 | 25 | 50;
  clientActionId?: string;
}): Promise<{ table: PublicTable }> {
  return apiRequest('/api/tables', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function joinTableSeat(tableId: string): Promise<{ table: PublicTable }> {
  return apiRequest(`/api/tables/${encodeURIComponent(tableId)}/join`, {
    method: 'POST',
    body: '{}',
  });
}

export async function leaveTableSeat(tableId: string): Promise<void> {
  await apiRequest(`/api/tables/${encodeURIComponent(tableId)}/leave`, {
    method: 'POST',
    body: '{}',
  });
}

export async function sendSeatHeartbeat(tableId?: string): Promise<void> {
  await apiRequest('/api/heartbeat', {
    method: 'POST',
    body: JSON.stringify({ tableId }),
  });
}

export async function dealBlackjack(
  tableId: string,
  stake: number,
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/blackjack/deal', {
    method: 'POST',
    body: JSON.stringify({ tableId, stake, clientActionId }),
  });
}

export async function hitBlackjack(
  roundId: string,
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/blackjack/hit', {
    method: 'POST',
    body: JSON.stringify({ roundId, clientActionId }),
  });
}

export async function standBlackjack(
  roundId: string,
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/blackjack/stand', {
    method: 'POST',
    body: JSON.stringify({ roundId, clientActionId }),
  });
}

export async function spinRoulette(
  tableId: string,
  stake: number,
  choice: 'red' | 'black',
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/roulette/spin', {
    method: 'POST',
    body: JSON.stringify({ tableId, stake, choice, clientActionId }),
  });
}

export async function rollDiceDuel(
  tableId: string,
  stake: number,
  choice: 'low' | 'high',
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/dice-duel/roll', {
    method: 'POST',
    body: JSON.stringify({ tableId, stake, choice, clientActionId }),
  });
}

export async function startHiLo(
  tableId: string,
  stake: number,
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/hi-lo/start', {
    method: 'POST',
    body: JSON.stringify({ tableId, stake, clientActionId }),
  });
}

export async function guessHiLo(
  roundId: string,
  choice: 'higher' | 'lower',
  clientActionId: string
): Promise<{ round: ActiveRoundView; player: PlayerProfile }> {
  return apiRequest('/api/games/hi-lo/guess', {
    method: 'POST',
    body: JSON.stringify({ roundId, choice, clientActionId }),
  });
}
