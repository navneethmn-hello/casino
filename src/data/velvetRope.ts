export type ReplyCategory = 'witty' | 'safe' | 'cringe';

export interface InterviewReply {
  id: string;
  category: ReplyCategory;
  text: string;
}

export interface InterviewQuestion {
  id: string;
  prompt: string;
  replies: [InterviewReply, InterviewReply, InterviewReply];
}

export const VELVET_ROPE_BRAND = {
  clubName: 'Velvet Rope',
  interviewerName: 'Rue',
  interviewerTitle: 'Head of Doors & Procedure',
  colors: {
    oxbloodDeep: '#2A080D',
    oxbloodPanel: '#3D0D14',
    oxbloodCard: '#58111A',
    champagneGold: '#E6C77A',
    champagneBright: '#F6E2A6',
  },
} as const;

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q1',
    prompt:
      'Your Join button fled the interview. Why should we hire either of you?',
    replies: [
      {
        id: 'q1-w',
        category: 'witty',
        text: 'Check its references. It always commits on the fourth approach.',
      },
      {
        id: 'q1-s',
        category: 'safe',
        text: 'Keyboard users can join immediately.',
      },
      {
        id: 'q1-c',
        category: 'cringe',
        text: 'I’ve sent the Sign In button to look for it.',
      },
    ],
  },
  {
    id: 'q2',
    prompt: 'You gave every fresher 1,000 chips. What was your budget?',
    replies: [
      {
        id: 'q2-w',
        category: 'witty',
        text: 'One thousand imaginary chips. Finance says I’m exactly on budget.',
      },
      {
        id: 'q2-s',
        category: 'safe',
        text: 'Each new account gets the same starting balance.',
      },
      {
        id: 'q2-c',
        category: 'cringe',
        text: 'I gave the spreadsheet a credit card.',
      },
    ],
  },
  {
    id: 'q3',
    prompt:
      'Two students want the last seat at Velvet Room. Who gets it?',
    replies: [
      {
        id: 'q3-w',
        category: 'witty',
        text: 'Whoever the server seats first. The other can chair the appeals committee.',
      },
      {
        id: 'q3-s',
        category: 'safe',
        text: 'Confirm one seat and show the updated availability.',
      },
      {
        id: 'q3-c',
        category: 'cringe',
        text: 'Make the chair wider.',
      },
    ],
  },
  {
    id: 'q4',
    prompt: 'Why did you stand on 20 at the Blackjack table?',
    replies: [
      {
        id: 'q4-w',
        category: 'witty',
        text: 'Because 21 is a target, Rue, not an attendance requirement.',
      },
      {
        id: 'q4-s',
        category: 'safe',
        text: 'Another card was likely to bust my hand.',
      },
      {
        id: 'q4-c',
        category: 'cringe',
        text: 'I thought standing was part of the interview.',
      },
    ],
  },
  {
    id: 'q5',
    prompt: 'A player picked red. Roulette landed on zero. Explain yourself.',
    replies: [
      {
        id: 'q5-w',
        category: 'witty',
        text: 'Zero wore green. I can defend the rules; I can’t defend its outfit.',
      },
      {
        id: 'q5-s',
        category: 'safe',
        text: 'Zero loses a red-or-black wager.',
      },
      {
        id: 'q5-c',
        category: 'cringe',
        text: 'Could we repaint it before anyone notices?',
      },
    ],
  },
  {
    id: 'q6',
    prompt: 'Your Dice Duel rolled seven. Where did the stake go?',
    replies: [
      {
        id: 'q6-w',
        category: 'witty',
        text: 'Back to its owner. Even the dice called this meeting a draw.',
      },
      {
        id: 'q6-s',
        category: 'safe',
        text: 'Seven is a push, so the stake is returned.',
      },
      {
        id: 'q6-c',
        category: 'cringe',
        text: 'I filed it under miscellaneous dots.',
      },
    ],
  },
  {
    id: 'q7',
    prompt: 'Everyone wants the top leaderboard spot. What’s your policy?',
    replies: [
      {
        id: 'q7-w',
        category: 'witty',
        text: 'Highest chip balance wins. Loudest group chat remains an unofficial category.',
      },
      {
        id: 'q7-s',
        category: 'safe',
        text: 'Rank players by their actual chip balances.',
      },
      {
        id: 'q7-c',
        category: 'cringe',
        text: 'Sort by how nicely they ask me.',
      },
    ],
  },
  {
    id: 'q8',
    prompt: 'You went quiet after fifteen seconds. Is that leadership?',
    replies: [
      {
        id: 'q8-w',
        category: 'witty',
        text: 'I was giving the committee a chance to say something witty.',
      },
      {
        id: 'q8-s',
        category: 'safe',
        text: 'I was idle. Activity brings me back.',
      },
      {
        id: 'q8-c',
        category: 'cringe',
        text: 'Sorry, I was interviewing with the toaster.',
      },
    ],
  },
];

export const RUE_REACTIONS: Record<
  'witty' | 'combo' | 'safe' | 'cringe' | 'timeout',
  string[]
> = {
  witty: [
    'I’m deducting that from my composure.',
    'Annoyingly sharp. Please stop making my clipboard smile.',
    'That belongs in the handbook, which infuriates me.',
  ],
  combo: [
    'Three witty replies in a row? My lanyard is vibrating.',
    'Fine. Three straight zingers—you’re dismantling my rubric.',
  ],
  safe: [
    'Competent, polite, and impossible to fault. How exhausting.',
    'Textbook answer. Checking the box reluctantly.',
    'By the book. I suppose that counts as floor management.',
  ],
  cringe: [
    'I am underlining that in red ink. Twice.',
    'My velvet rope just sighed.',
    'That answer is not getting past the stanchion.',
  ],
  timeout: [
    'I’ll record that as a very considered silence.',
    'Time’s up. Even the felt made a decision faster.',
    'Ten seconds elapsed. Writing “stared heroically at clipboard.”',
  ],
};

export function shuffleItems<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function nextQuestionCycle(lastQuestionId?: string): InterviewQuestion[] {
  const shuffled = shuffleItems(INTERVIEW_QUESTIONS);
  if (lastQuestionId && shuffled.length > 1 && shuffled[0].id === lastQuestionId) {
    const swap = shuffled[0];
    shuffled[0] = shuffled[1];
    shuffled[1] = swap;
  }
  return shuffled;
}

export interface RoundResolutionInput {
  confidence: number;
  patience: number;
  wittyStreak: number;
  outcome: ReplyCategory | 'timeout';
}

export interface RoundResolutionResult {
  confidence: number;
  patience: number;
  wittyStreak: number;
  confidenceDelta: number;
  patienceDelta: number;
  isCombo: boolean;
  changeLabel: string;
}

export function resolveInterviewTurn(
  input: RoundResolutionInput
): RoundResolutionResult {
  if (input.outcome === 'witty') {
    const rawStreak = input.wittyStreak + 1;
    const isCombo = rawStreak >= 3;
    const damage = isCombo ? 50 : 25;
    const nextPatience = Math.max(0, input.patience - damage);
    return {
      confidence: input.confidence,
      patience: nextPatience,
      wittyStreak: isCombo ? 0 : rawStreak,
      confidenceDelta: 0,
      patienceDelta: -damage,
      isCombo,
      changeLabel: isCombo
        ? '3× Witty Combo · −50 Patience'
        : '−25 Patience',
    };
  }

  if (input.outcome === 'safe') {
    const nextPatience = Math.max(0, input.patience - 10);
    return {
      confidence: input.confidence,
      patience: nextPatience,
      wittyStreak: 0,
      confidenceDelta: 0,
      patienceDelta: -10,
      isCombo: false,
      changeLabel: '−10 Patience',
    };
  }

  // 'cringe' or 'timeout'
  const nextConfidence = Math.max(0, input.confidence - 20);
  return {
    confidence: nextConfidence,
    patience: input.patience,
    wittyStreak: 0,
    confidenceDelta: -20,
    patienceDelta: 0,
    isCombo: false,
    changeLabel: '−20 Confidence',
  };
}

export function getInterviewPipLabel(
  confidence: number
): 'CONFIDENT' | 'NERVOUS' | 'PANICKING' {
  if (confidence >= 61) return 'CONFIDENT';
  if (confidence >= 31) return 'NERVOUS';
  return 'PANICKING';
}
