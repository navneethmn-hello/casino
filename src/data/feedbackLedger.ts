import type { EraId } from '../context/EraContext';

export type FeedbackKey = 'boss' | 'owl' | 'enemy' | 'spin' | 'mom';
export type FeedbackPipMood = 'HAPPY' | 'NEUTRAL' | 'SAD';

export const RAW_FEEDBACK_RECORDS: readonly string[] = [
  'III;1796235900;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW93bC8xMjA=;Used it at 2 AM. It judged me silently. Still useful.',
  'IV;1795870800;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW1vbS8xMjA=;My mom found this site. Now she uses it more than me.',
  'V;1796262600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWJvc3MvMTIw;Found what I needed faster than my excuses.',
  'II;1795967100;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLXNwaW4vMTIw;.won sdneirf tseb era I dna rennips gnidaol ehT',
  "V;1796112600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWVuZW15LzEyMA==;Recommended it to my enemies. Now they're productive.",
];

const ROMAN_RATING_MAP: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
};

export interface FeedbackEntry {
  key: FeedbackKey;
  handle: string;
  rating: number;
  timestampSeconds: number;
  formattedTimeIst: string;
  photoUrl: string;
  comment: string;
}

export interface FeedbackLedgerSummary {
  entries: FeedbackEntry[];
  totalStars: number;
  count: number;
  average: number;
  averageLabel: string;
  fillPercent: number;
  mood: FeedbackPipMood;
}

const KEY_LABELS: Record<FeedbackKey, { handle: string; initials: string }> = {
  boss: { handle: '@sns-boss', initials: 'SB' },
  owl: { handle: '@sns-owl', initials: 'SO' },
  enemy: { handle: '@sns-enemy', initials: 'SE' },
  spin: { handle: '@sns-spin', initials: 'SS' },
  mom: { handle: '@sns-mom', initials: 'SM' },
};

export function formatUnixSecondsIst(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  const datePart = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date);
  return `${datePart} at ${timePart} IST`;
}

function extractSeedKey(photoUrl: string): FeedbackKey {
  if (photoUrl.includes('sns-boss')) return 'boss';
  if (photoUrl.includes('sns-owl')) return 'owl';
  if (photoUrl.includes('sns-enemy')) return 'enemy';
  if (photoUrl.includes('sns-spin')) return 'spin';
  if (photoUrl.includes('sns-mom')) return 'mom';
  return 'owl';
}

export function getMoodFromAverage(average: number): FeedbackPipMood {
  if (average >= 4) return 'HAPPY';
  if (average >= 3) return 'NEUTRAL';
  return 'SAD';
}

export function getFeedbackInitials(key: FeedbackKey): string {
  return KEY_LABELS[key].initials;
}

export function parseFeedbackRecords(
  rawLines: readonly string[] = RAW_FEEDBACK_RECORDS
): FeedbackLedgerSummary {
  const parsed: FeedbackEntry[] = rawLines.map((line) => {
    const first = line.indexOf(';');
    const second = line.indexOf(';', first + 1);
    const third = line.indexOf(';', second + 1);

    if (first === -1 || second === -1 || third === -1) {
      throw new Error(`Invalid feedback record format: ${line}`);
    }

    const roman = line.slice(0, first).trim();
    const tsRaw = line.slice(first + 1, second).trim();
    const encodedUrl = line.slice(second + 1, third).trim();
    const rawComment = line.slice(third + 1);

    const rating = ROMAN_RATING_MAP[roman];
    if (!rating) {
      throw new Error(`Unsupported Roman numeral rating: ${roman}`);
    }

    const timestampSeconds = Number(tsRaw);
    if (!Number.isFinite(timestampSeconds)) {
      throw new Error(`Invalid timestamp: ${tsRaw}`);
    }

    const photoUrl = atob(encodedUrl);
    const key = extractSeedKey(photoUrl);
    const comment =
      key === 'spin' ? Array.from(rawComment).reverse().join('') : rawComment;

    return {
      key,
      handle: KEY_LABELS[key].handle,
      rating,
      timestampSeconds,
      formattedTimeIst: formatUnixSecondsIst(timestampSeconds),
      photoUrl,
      comment,
    };
  });

  parsed.sort((a, b) => b.timestampSeconds - a.timestampSeconds);

  const count = parsed.length;
  const totalStars = parsed.reduce((sum, item) => sum + item.rating, 0);
  const average = count > 0 ? totalStars / count : 0;

  return {
    entries: parsed,
    totalStars,
    count,
    average,
    averageLabel: average.toFixed(1),
    fillPercent: Math.round((average / 5) * 100),
    mood: getMoodFromAverage(average),
  };
}

const PIP_FEEDBACK_REACTIONS: Record<EraId, Record<FeedbackKey, string>> = {
  now: {
    boss: 'Faster than an excuse? I’m putting that on my résumé.',
    owl: 'At 2 AM, those are my thinking eyes.',
    enemy: 'Productive enemies. A bold strategic choice.',
    spin: 'I’ll tell the spinner you asked for it by name.',
    mom: 'Sounds like the leaderboard has a new contender.',
  },
  '1999': {
    boss: 'Faster than an excuse? Even at 56k dial-up, that’s snappy.',
    owl: 'At 2 AM, CRT glow and thinking eyes go hand in hand.',
    enemy: 'Productive enemies—did you put them in your Web Ring?',
    spin: 'Tell the spinning hourglass icon you two are best friends now.',
    mom: 'Sounds like Mom just bookmarked Afterhours Home Page.',
  },
  '2010': {
    boss: 'Faster than an excuse? Deserves a top-tier status endorsement.',
    owl: '2 AM club check-in—those are definitely my thinking eyes.',
    enemy: 'Productive enemies! Next thing you know they’ll poke you back.',
    spin: 'I’ll give the loading spinner a virtual high-five for you.',
    mom: 'Looks like Mom’s coming for #1 on the Social Club wall.',
  },
  '2077': {
    boss: 'Sub-millisecond excuse bypass confirmed. Logging to résumé.',
    owl: '02:00 hours telemetry: optical sensors locked in thinking mode.',
    enemy: 'Productive rivals detected. Updating threat matrix.',
    spin: 'I’ll ping the loading subroutine—it appreciates the friendship.',
    mom: 'Maternal unit detected on leaderboard. Standings forecast: volatile.',
  },
};

export function getPipFeedbackReaction(era: EraId, key: FeedbackKey): string {
  return PIP_FEEDBACK_REACTIONS[era]?.[key] ?? PIP_FEEDBACK_REACTIONS.now[key];
}
