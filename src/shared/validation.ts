import type { GameType } from '../shared/types.ts';

export const TABLE_NAME_MIN = 3;
export const TABLE_NAME_MAX = 24;
export const TABLE_CAPACITY_MIN = 2;
export const TABLE_CAPACITY_MAX = 8;
export const VALID_TABLE_STAKES = [10, 25, 50] as const;

const VALID_GAME_SET = new Set<GameType>([
  'blackjack',
  'roulette',
  'dice_duel',
  'hi_lo',
]);

export const TABLE_ROASTS = {
  nameEmpty:
    'A blank guest list is mysterious. A blank table name is paperwork. Give your table a name.',
  nameTooShort: 'That name folded early. Give it at least 3 characters.',
  nameTooLong:
    'That’s a memoir with a seating plan. Trim the name to 24 characters.',
  capacityInvalid:
    'The velvet rope can’t seat half a guest. Pick a whole number from 2 to 8.',
  minStakeInvalid:
    'That chip stack is off-menu. Choose 10, 25, or 50 chips.',
  gameInvalid: 'Pick one of the four floor games before opening a table.',
  successCompliment:
    'A name worth remembering, seats counted, chips ready. Your table is open.',
} as const;

export const TABLE_FIELD_HINTS = {
  nameEmpty: 'Enter a table name (3–24 characters).',
  nameTooShort: 'Use at least 3 characters after trimming spaces.',
  nameTooLong: 'Trim to 24 characters or fewer.',
  capacityInvalid: 'Enter a whole number from 2 to 8 seats.',
  minStakeInvalid: 'Choose 10, 25, or 50 chips.',
  gameInvalid: 'Select Blackjack, Roulette, Dice Duel, or Hi-Lo.',
} as const;

export type CreateTableField = 'name' | 'gameType' | 'capacity' | 'minStake';

export interface FieldValidationIssue<F extends string> {
  field: F;
  roast: string;
  hint: string;
}

export function validateCreateTableFields(input: {
  name: unknown;
  gameType: unknown;
  capacityRaw: unknown;
  minStake: unknown;
}): {
  valid: boolean;
  issues: FieldValidationIssue<CreateTableField>[];
  clean: {
    name: string;
    gameType: GameType;
    capacity: number;
    minStake: 10 | 25 | 50;
  };
} {
  const issues: FieldValidationIssue<CreateTableField>[] = [];

  const cleanName = typeof input.name === 'string' ? input.name.trim() : '';
  if (cleanName.length === 0) {
    issues.push({
      field: 'name',
      roast: TABLE_ROASTS.nameEmpty,
      hint: TABLE_FIELD_HINTS.nameEmpty,
    });
  } else if (cleanName.length < TABLE_NAME_MIN) {
    issues.push({
      field: 'name',
      roast: TABLE_ROASTS.nameTooShort,
      hint: TABLE_FIELD_HINTS.nameTooShort,
    });
  } else if (cleanName.length > TABLE_NAME_MAX) {
    issues.push({
      field: 'name',
      roast: TABLE_ROASTS.nameTooLong,
      hint: TABLE_FIELD_HINTS.nameTooLong,
    });
  }

  const gameType = input.gameType as GameType;
  if (!VALID_GAME_SET.has(gameType)) {
    issues.push({
      field: 'gameType',
      roast: TABLE_ROASTS.gameInvalid,
      hint: TABLE_FIELD_HINTS.gameInvalid,
    });
  }

  let parsedCap = NaN;
  if (typeof input.capacityRaw === 'number') {
    parsedCap = input.capacityRaw;
  } else if (typeof input.capacityRaw === 'string') {
    const trimmedCap = input.capacityRaw.trim();
    parsedCap = trimmedCap.length > 0 ? Number(trimmedCap) : NaN;
  }
  if (
    !Number.isFinite(parsedCap) ||
    !Number.isInteger(parsedCap) ||
    parsedCap < TABLE_CAPACITY_MIN ||
    parsedCap > TABLE_CAPACITY_MAX
  ) {
    issues.push({
      field: 'capacity',
      roast: TABLE_ROASTS.capacityInvalid,
      hint: TABLE_FIELD_HINTS.capacityInvalid,
    });
  }

  const parsedStake =
    typeof input.minStake === 'number'
      ? input.minStake
      : Number(String(input.minStake ?? '').trim());
  if (
    !Number.isInteger(parsedStake) ||
    !(VALID_TABLE_STAKES as readonly number[]).includes(parsedStake)
  ) {
    issues.push({
      field: 'minStake',
      roast: TABLE_ROASTS.minStakeInvalid,
      hint: TABLE_FIELD_HINTS.minStakeInvalid,
    });
  }

  return {
    valid: issues.length === 0,
    issues,
    clean: {
      name: cleanName,
      gameType,
      capacity: parsedCap,
      minStake: parsedStake as 10 | 25 | 50,
    },
  };
}

export type AuthField = 'username' | 'password';

export function validateAuthFields(input: {
  mode: 'login' | 'register';
  username: unknown;
  password: unknown;
}): {
  valid: boolean;
  issues: FieldValidationIssue<AuthField>[];
  cleanUsername: string;
  rawPassword: string;
} {
  const issues: FieldValidationIssue<AuthField>[] = [];
  const cleanUsername =
    typeof input.username === 'string' ? input.username.trim() : '';
  const rawPassword = typeof input.password === 'string' ? input.password : '';

  if (input.mode === 'login') {
    if (cleanUsername.length === 0) {
      issues.push({
        field: 'username',
        roast: 'Pip can’t check the guest list without a name. Enter your username.',
        hint: 'Enter your registered username.',
      });
    }
    if (rawPassword.length === 0) {
      issues.push({
        field: 'password',
        roast: 'No passcode, no chips. Enter your password to open your stack.',
        hint: 'Enter your account password.',
      });
    }
    return {
      valid: issues.length === 0,
      issues,
      cleanUsername,
      rawPassword,
    };
  }

  // Register mode rules (matching server: /^[a-zA-Z0-9_-]{2,24}$/ and password 6..128)
  if (cleanUsername.length === 0) {
    issues.push({
      field: 'username',
      roast:
        'Blank badge? Even undercover guests pick an alias. Enter a username.',
      hint: 'Use 2–24 letters, numbers, _ or -.',
    });
  } else if (cleanUsername.length < 2) {
    issues.push({
      field: 'username',
      roast:
        'That alias barely cleared the door. Give your username at least 2 characters.',
      hint: 'Use at least 2 characters (letters, numbers, _ or -).',
    });
  } else if (cleanUsername.length > 24) {
    issues.push({
      field: 'username',
      roast:
        'That username won’t fit on a chip. Trim it to 24 characters or fewer.',
      hint: 'Trim your username to 24 characters or fewer.',
    });
  } else if (!/^[a-zA-Z0-9_-]{2,24}$/.test(cleanUsername)) {
    issues.push({
      field: 'username',
      roast:
        'Save the fancy symbols for the chat log. Use letters, numbers, _ or - in your username.',
      hint: 'Allowed characters: letters, numbers, _ and -.',
    });
  }

  // Never repeat or inspect/reveal password content in any message
  if (rawPassword.length === 0) {
    issues.push({
      field: 'password',
      roast:
        'An unguarded vault is generous, not smart. Enter a password with at least 6 characters.',
      hint: 'Choose a password (6–128 characters).',
    });
  } else if (rawPassword.length < 6) {
    issues.push({
      field: 'password',
      roast:
        'That password folds faster than a pair of twos. Give it at least 6 characters.',
      hint: 'Use at least 6 characters.',
    });
  } else if (rawPassword.length > 128) {
    issues.push({
      field: 'password',
      roast:
        'That’s a whole memoir for a padlock. Keep your password at 128 characters or fewer.',
      hint: 'Use 128 characters or fewer.',
    });
  }

  return {
    valid: issues.length === 0,
    issues,
    cleanUsername,
    rawPassword,
  };
}

export type WagerField = 'stake';

export function validateWagerField(input: {
  stakeRaw: unknown;
  minStake: number;
  playerChips: number;
  tableName?: string;
}): {
  valid: boolean;
  issue: FieldValidationIssue<WagerField> | null;
  parsedStake: number;
} {
  let parsed = NaN;
  if (typeof input.stakeRaw === 'number') {
    parsed = input.stakeRaw;
  } else if (typeof input.stakeRaw === 'string') {
    const trimmed = input.stakeRaw.trim();
    parsed = trimmed.length > 0 ? Number(trimmed) : NaN;
  }

  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed <= 0) {
    return {
      valid: false,
      parsedStake: parsed,
      issue: {
        field: 'stake',
        roast: `Half-chips and IOUs don’t clear the felt. Enter a whole number of at least ${input.minStake} chips.`,
        hint: `Enter a whole number (${input.minStake} chips minimum).`,
      },
    };
  }

  if (parsed < input.minStake) {
    const label = input.tableName ? `at ${input.tableName} ` : '';
    return {
      valid: false,
      parsedStake: parsed,
      issue: {
        field: 'stake',
        roast: `House rules start higher ${label}tonight. Raise your wager to at least ${input.minStake} chips.`,
        hint: `Minimum wager is ${input.minStake} chips.`,
      },
    };
  }

  if (parsed > input.playerChips) {
    return {
      valid: false,
      parsedStake: parsed,
      issue: {
        field: 'stake',
        roast: `Bold ambition, short stack. Wager ${input.playerChips.toLocaleString()} chips or fewer.`,
        hint: `Available balance: ${input.playerChips.toLocaleString()} chips.`,
      },
    };
  }

  return {
    valid: true,
    issue: null,
    parsedStake: parsed,
  };
}
