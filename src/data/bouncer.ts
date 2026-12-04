export const BOUNCER_RIDDLE =
  'Every new Afterhours player gets 1,000 of me. I can be stacked, won, and lost, but never cashed out. What am I?';

export const BOUNCER_MISS_LINES: Record<1 | 2 | 3, string> = {
  1: 'Creative. Unfortunately, creativity isn’t on the guest list.',
  2: 'Hint: they stack on a table and never go in a wallet.',
  3: 'Three misses. Even Rue had a better fake moustache.',
};

export const BOUNCER_SUCCESS_LINE =
  'You’re on the list. Grab a seat and keep an eye out for Rue.';

export const BOUNCER_EMPTY_LINE =
  'Type an answer first—even a guess beats radio silence.';

export const BOUNCER_LOCK_DURATION_MS = 15_000;

export const BOUNCER_STORAGE_KEY = 'ah_bouncer_state_v1';

export const BOUNCER_ACCEPTED_ANSWERS = new Set([
  'chip',
  'chips',
  'casino chips',
  'play chips',
  'fest chips',
  'festival chips',
]);

export interface BouncerStorageState {
  passed: boolean;
  attempts: number;
  lockUntil: number | null;
}

export function normalizeBouncerAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/^[('"“‘]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[!?.:;,'"’”)]+$/g, '')
    .trim()
    .toLowerCase();
}

export function evaluateBouncerSubmission(
  raw: string
): 'empty' | 'correct' | 'wrong' {
  if (raw.trim().length === 0) {
    return 'empty';
  }
  const normalized = normalizeBouncerAnswer(raw);
  if (normalized.length === 0) {
    return 'wrong';
  }
  return BOUNCER_ACCEPTED_ANSWERS.has(normalized) ? 'correct' : 'wrong';
}

export function getRemainingLockSeconds(
  lockUntil: number | null,
  now = Date.now()
): number {
  if (lockUntil === null) return 0;
  const diff = lockUntil - now;
  if (diff <= 0) return 0;
  return Math.ceil(diff / 1000);
}

export function readBouncerStorage(now = Date.now()): BouncerStorageState {
  try {
    const raw = window.sessionStorage.getItem(BOUNCER_STORAGE_KEY);
    if (!raw) {
      return { passed: false, attempts: 0, lockUntil: null };
    }
    const parsed = JSON.parse(raw) as Partial<BouncerStorageState>;
    if (parsed.passed === true) {
      return { passed: true, attempts: 0, lockUntil: null };
    }
    const lockUntil =
      typeof parsed.lockUntil === 'number' && Number.isFinite(parsed.lockUntil)
        ? parsed.lockUntil
        : null;

    if (lockUntil !== null) {
      if (now >= lockUntil) {
        const resetState: BouncerStorageState = {
          passed: false,
          attempts: 0,
          lockUntil: null,
        };
        writeBouncerStorage(resetState);
        return resetState;
      }
      return { passed: false, attempts: 3, lockUntil };
    }

    const attempts =
      typeof parsed.attempts === 'number' &&
      Number.isInteger(parsed.attempts) &&
      parsed.attempts >= 0 &&
      parsed.attempts < 3
        ? parsed.attempts
        : 0;
    return { passed: false, attempts, lockUntil: null };
  } catch {
    return { passed: false, attempts: 0, lockUntil: null };
  }
}

export function writeBouncerStorage(state: BouncerStorageState): void {
  try {
    window.sessionStorage.setItem(BOUNCER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
