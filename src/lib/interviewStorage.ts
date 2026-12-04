export interface InterviewRecord {
  wins: number;
  losses: number;
  hasEmployeeBadge: boolean;
}

const DEFAULT_RECORD: InterviewRecord = {
  wins: 0,
  losses: 0,
  hasEmployeeBadge: false,
};

function getStorageKey(username?: string | null): string {
  const clean = username?.trim().toLowerCase();
  return clean
    ? `ah_interview_record_v1:${clean}`
    : 'ah_interview_record_v1:guest';
}

export function loadInterviewRecord(username?: string | null): InterviewRecord {
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (!raw) return { ...DEFAULT_RECORD };
    const parsed = JSON.parse(raw) as Partial<InterviewRecord>;
    return {
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? parsed.wins : 0,
      losses:
        typeof parsed.losses === 'number' && parsed.losses >= 0 ? parsed.losses : 0,
      hasEmployeeBadge: Boolean(parsed.hasEmployeeBadge),
    };
  } catch {
    return { ...DEFAULT_RECORD };
  }
}

export function recordInterviewOutcome(
  username: string | null | undefined,
  didWin: boolean
): InterviewRecord {
  const current = loadInterviewRecord(username);
  const next: InterviewRecord = {
    wins: current.wins + (didWin ? 1 : 0),
    losses: current.losses + (didWin ? 0 : 1),
    hasEmployeeBadge: current.hasEmployeeBadge || didWin,
  };
  try {
    window.localStorage.setItem(getStorageKey(username), JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
  return next;
}
