import type { EraId } from '../context/EraContext';

export type PipMood =
  | 'HAPPY'
  | 'BORED'
  | 'MISSED_YOU'
  | 'ANNOYED'
  | 'NEUTRAL'
  | 'SAD'
  | 'SCARED'
  | 'SMUG';

export type PipInterviewExpression = 'CONFIDENT' | 'NERVOUS' | 'PANICKING';
export type PipFaceState = PipMood | PipInterviewExpression;

export type PipTrigger =
  | 'nav_click'
  | 'scroll_bottom'
  | 'typing'
  | 'hover_cover'
  | 'copy'
  | 'resize'
  | 'chase_dodge_1'
  | 'chase_dodge_2'
  | 'chase_dodge_3'
  | 'chase_surrender'
  | 'bored_idle'
  | 'missed_you_return'
  | 'round_win'
  | 'round_loss'
  | 'round_push';

export const PIP_MOOD_DISPLAY_LABEL: Record<PipFaceState, string> = {
  HAPPY: 'HAPPY',
  BORED: 'BORED',
  MISSED_YOU: 'MISSED YOU',
  ANNOYED: 'ANNOYED',
  NEUTRAL: 'NEUTRAL',
  SAD: 'SAD',
  SCARED: 'SCARED',
  SMUG: 'SMUG',
  CONFIDENT: 'CONFIDENT',
  NERVOUS: 'NERVOUS',
  PANICKING: 'PANICKING',
};

export const PIP_INTERVIEW_SYNC_LINES: Record<PipInterviewExpression, string> = {
  CONFIDENT: 'Holding my posture. Rue’s clipboard hasn’t rattled me yet.',
  NERVOUS: 'Easy now—one sharp answer gets us back in control.',
  PANICKING: 'Velvet Rope spotlight’s heating up—pick a witty comeback!',
};

export const PIP_IDLE_GREETING = 'Welcome to Afterhours. House chips only.';

export const PIP_ERA_IDLE_GREETING: Record<EraId, string> = {
  now: PIP_IDLE_GREETING,
  '1999': 'Welcome to Afterhours Home Page. Free fest tokens, zero downloads.',
  '2010': 'Welcome to Afterhours Social Club! Claim 1,000 free fest chips.',
  '2077': 'Afterhours Terminal online. 1,000 fest credits authorized.',
};

export const PIP_CHASE_LINES: Record<
  'chase_dodge_1' | 'chase_dodge_2' | 'chase_dodge_3' | 'chase_surrender',
  string
> = {
  chase_dodge_1: 'That was a warm-up.',
  chase_dodge_2: 'Nearly had it.',
  chase_dodge_3: 'I’m starting to root for you.',
  chase_surrender: 'Fine. You win.',
};

const PIP_ERA_CHASE_LINES: Record<
  EraId,
  Record<'chase_dodge_1' | 'chase_dodge_2' | 'chase_dodge_3' | 'chase_surrender', string>
> = {
  now: PIP_CHASE_LINES,
  '1999': {
    chase_dodge_1: 'Whoa! Watch that serial mouse.',
    chase_dodge_2: 'Missed! Lag must be at 56k.',
    chase_dodge_3: 'Okay, your cursor aim is pretty dial-up sharp.',
    chase_surrender: 'Fine. You win.',
  },
  '2010': {
    chase_dodge_1: 'Too quick! That button just dodged your poke.',
    chase_dodge_2: 'Close! Almost liked it on the first try.',
    chase_dodge_3: 'Okay, you’re trending in the right direction.',
    chase_surrender: 'Fine. You win.',
  },
  '2077': {
    chase_dodge_1: 'Evasive subroutine engaged. Nice try.',
    chase_dodge_2: 'Targeting delta: 2 millimeters short.',
    chase_dodge_3: 'Tracking lock impressive. One more attempt.',
    chase_surrender: 'Fine. You win.',
  },
};

export function getChaseLineForEra(
  era: EraId,
  step: 'chase_dodge_1' | 'chase_dodge_2' | 'chase_dodge_3' | 'chase_surrender'
): string {
  if (step === 'chase_surrender') return 'Fine. You win.';
  return PIP_ERA_CHASE_LINES[era]?.[step] ?? PIP_CHASE_LINES[step];
}

export const PIP_MOOD_EVENT_LINES: Record<
  'bored_idle' | 'missed_you_return',
  string[]
> = {
  bored_idle: [
    'I’ve counted my own dots twice. Fancy a round?',
    'Fifteen seconds of silence. Should I deal a hand for myself?',
  ],
  missed_you_return: [
    'There you are. I kept an eye on the floor.',
    'There you are. Nobody touched your stack while you were out.',
  ],
};

const PIP_ERA_MOOD_EVENT_LINES: Record<
  EraId,
  Record<'bored_idle' | 'missed_you_return', string[]>
> = {
  now: PIP_MOOD_EVENT_LINES,
  '1999': {
    bored_idle: [
      'I’ve counted my own pixels twice. Wanna play a round?',
      'Fifteen seconds idle. Even the spinning mailbox stopped.',
    ],
    missed_you_return: [
      'You’re back! I kept the dial-up connection alive.',
      'You’re back! Nobody unplugged the modem while you were gone.',
    ],
  },
  '2010': {
    bored_idle: [
      'Fifteen quiet seconds. Checking your wall instead of the felt?',
      'I’ve counted my own glossy dots twice. Fancy a round?',
    ],
    missed_you_return: [
      'There you are. I nearly posted a ‘Pip misses you’ status.',
      'There you are! Refreshing the feed wouldn’t beat a live hand.',
    ],
  },
  '2077': {
    bored_idle: [
      'Fifteen seconds zero input. Hologram entering standby—care to wager?',
      'Telemetry idle. My gold core is dimming from sheer boredom.',
    ],
    missed_you_return: [
      'Signal reacquired. Welcome back to the floor.',
      'Signal reacquired. Your chip telemetry stayed locked.',
    ],
  },
};

export function getMoodEventPool(
  era: EraId,
  event: 'bored_idle' | 'missed_you_return'
): string[] {
  return PIP_ERA_MOOD_EVENT_LINES[era]?.[event] ?? PIP_MOOD_EVENT_LINES[event];
}

export type VisitorAction =
  | 'nav_click'
  | 'scroll_bottom'
  | 'typing'
  | 'hover_cover'
  | 'copy'
  | 'resize'
  | 'round_win'
  | 'round_loss'
  | 'round_push';

export const PIP_MOOD_ACTION_LINES: Record<
  'HAPPY' | 'BORED' | 'MISSED_YOU' | 'ANNOYED',
  Record<VisitorAction, string[]>
> = {
  HAPPY: {
    nav_click: [
      'I saw that. Very decisive.',
      'One click closer to my paperwork.',
      'Keep moving, the felt stays warm.',
    ],
    scroll_bottom: [
      'You’ve inspected the whole floor.',
      'End of the lobby. I checked.',
    ],
    typing: [
      'Naming a table is a serious sport.',
      'I’ll give you a moment to spell that.',
    ],
    hover_cover: [
      'Window-shopping for better odds?',
      'That one caught your eye.',
    ],
    copy: [
      'Taking the rules home with you?',
      'Copied. My wisdom travels.',
    ],
    resize: [
      'Renovating the casino again?',
      'I preferred the old ceiling.',
    ],
    round_win: [
      'Clean hit. Don’t spend it all at once.',
      'Look at those fest chips stacking up.',
    ],
    round_loss: [
      'House remembers. Next hand’s yours.',
      'Oof. At least the chips are free.',
    ],
    round_push: [
      'Dead even. Everybody keeps their shoes.',
      'A tie. My favorite kind of suspense.',
    ],
  },
  BORED: {
    nav_click: [
      'Oh, we’re moving again. Thrilling.',
      'Finally, a click. I was about to nap.',
    ],
    scroll_bottom: [
      'Still nothing down here since you checked last.',
      'End of the lobby. Even the dust is bored.',
    ],
    typing: [
      'Take your time. I have nowhere else to roll.',
      'Typing slowly? I’ll keep tapping.',
    ],
    hover_cover: [
      'Ah, browsing. My second-favorite spectator sport.',
      'Staring at the cover won’t deal the cards.',
    ],
    copy: [
      'Copying text counts as exercise right now.',
      'Taking notes while I yawn?',
    ],
    resize: [
      'Sure, move the walls around. Keeps me awake.',
      'New window size, same zero wagers.',
    ],
    round_win: [
      'Oh good, action—and a win too.',
      'That woke me right up. Nice stack.',
    ],
    round_loss: [
      'At least something happened on the felt.',
      'House took that one while I blinked.',
    ],
    round_push: [
      'A tie. Almost as quiet as a minute ago.',
      'Nobody moved. Fitting.',
    ],
  },
  MISSED_YOU: {
    nav_click: [
      'Straight back into action—I like it.',
      'Missed that decisive clicking.',
    ],
    scroll_bottom: [
      'Checking if the floor moved while you were gone?',
      'Same lobby, fresh luck.',
    ],
    typing: [
      'Brought back a good table name from that other tab?',
      'Glad you’re typing here again.',
    ],
    hover_cover: [
      'Picking up right where you left off?',
      'That table stayed warm for you.',
    ],
    copy: [
      'Bringing souvenirs from the fest floor?',
      'Copied. Still my best work.',
    ],
    resize: [
      'Making room now that you’re back?',
      'Fresh layout for the comeback.',
    ],
    round_win: [
      'Back from another tab and straight into profit.',
      'Welcome back. Clean win.',
    ],
    round_loss: [
      'Warm-up hand after the break. Shake it off.',
      'Even after a break, the house stays sharp.',
    ],
    round_push: [
      'Back to even. Let’s break the tie.',
      'Warm welcome, dead-even hand.',
    ],
  },
  ANNOYED: {
    nav_click: [
      'Oh, now you click something normal.',
      'Careful. My corners are still bruised.',
    ],
    scroll_bottom: [
      'No extra buttons hiding down here either.',
      'Still trying to corner me?',
    ],
    typing: [
      'Go ahead and type. Keep the cursor over there.',
      'Naming a table? Much friendlier.',
    ],
    hover_cover: [
      'Hovering nicely over the games now, I see.',
      'Cards don’t dodge. Try clicking one.',
    ],
    copy: [
      'Don’t copy my resignation speech.',
      'Fine, take the text too.',
    ],
    resize: [
      'Shrinking the room won’t corner that button.',
      'Changing the frame doesn’t change my mood.',
    ],
    round_win: [
      'Alright, alright—clean win. Respect.',
      'Okay, you play better than you chase.',
    ],
    round_loss: [
      'That’s for chasing the join button.',
      'Karma wears a cobalt-blue suit.',
    ],
    round_push: [
      'A tie. I’ll call that a truce.',
      'Even score. Truce?',
    ],
  },
};

const PIP_ERA_ACTION_LINES: Record<
  Exclude<EraId, 'now'>,
  Record<'HAPPY' | 'BORED' | 'MISSED_YOU' | 'ANNOYED', Record<VisitorAction, string[]>>
> = {
  '1999': {
    HAPPY: {
      nav_click: [
        'Hyperlink clicked! Welcome to the web ring.',
        'Netscape-approved navigation right there.',
      ],
      scroll_bottom: [
        'Bottom of the home page. Did you sign the guestbook?',
        'End of the HTML table. Looks tidy.',
      ],
      typing: [
        'Typing like a real webmaster.',
        'Careful with those keystrokes on a 56k line.',
      ],
      hover_cover: [
        'Checking out our fine 1999 pixel games?',
        'Loaded that artwork in under twelve seconds.',
      ],
      copy: [
        'Right-click, Copy. Classic cyber move.',
        'Saved straight to your Windows 98 clipboard.',
      ],
      resize: [
        'Testing at 800x600 or 1024x768?',
        'Resizing the frameset! Hold onto your marquee.',
      ],
      round_win: [
        'All your chips are belong to you! Nice hit.',
        'Sweet! Better than finding free dial-up minutes.',
      ],
      round_loss: [
        'Oof. Blame the Y2K bug on that hand.',
        'House got that round. Next hand loads faster.',
      ],
      round_push: [
        'Tie score. Like a frozen browser progress bar.',
        'Dead even on the fest scoreboard.',
      ],
    },
    BORED: {
      nav_click: [
        'Oh, a click! Thought my cursor froze.',
        'Finally navigating past the under-construction sign.',
      ],
      scroll_bottom: [
        'Nothing new at the bottom since 1998.',
        'Still just the guestbook footer down here.',
      ],
      typing: [
        'Slow typing? Must be hunting-and-pecking.',
        'Take your time, my screensaver can wait.',
      ],
      hover_cover: [
        'Hovering over links isn’t surfing the web.',
        'Pixel cards don’t deal themselves.',
      ],
      copy: [
        'Copying text—my favorite 1999 pastime.',
        'Taking notes while the hourglass spins?',
      ],
      resize: [
        'Dragging the window border keeps me awake.',
        'New screen resolution, still zero chips bet.',
      ],
      round_win: [
        'Oh nice—a win woke up my pixels.',
        'Finally some action! Crisp payout.',
      ],
      round_loss: [
        'At least something happened before midnight.',
        'House took that round while I stared at the marquee.',
      ],
      round_push: [
        'A tie. Nearly as quiet as a disconnected line.',
        'Zero change. Fits the mood.',
      ],
    },
    MISSED_YOU: {
      nav_click: [
        'Clicking like we’re back on broadband!',
        'Good to see your cursor back on the page.',
      ],
      scroll_bottom: [
        'Checking if the page counter moved while you were out?',
        'Still #000042 down here, fresh luck up top.',
      ],
      typing: [
        'Glad you didn’t pick up the landline phone.',
        'Typing back on the home page—welcome!',
      ],
      hover_cover: [
        'Picking up where your session left off?',
        'That pixel game kept your spot warm.',
      ],
      copy: [
        'Copying rules for the road?',
        'Bookmarking my wisdom, huh?',
      ],
      resize: [
        'Adjusting the monitor window now you’re back?',
        'Fresh viewport for a Y2K comeback.',
      ],
      round_win: [
        'Back online and straight into fest chips!',
        'Welcome back! Clean 8-bit win.',
      ],
      round_loss: [
        'Warm-up hand after reconnecting. Try another.',
        'Dial-up luck needs a minute to warm up.',
      ],
      round_push: [
        'Back to square one—even match.',
        'Dead even after the reconnect.',
      ],
    },
    ANNOYED: {
      nav_click: [
        'Oh, now you click a normal hyperlink.',
        'Watch my crisp pixel edges, please.',
      ],
      scroll_bottom: [
        'No stray buttons hiding in the footer.',
        'Quit chasing my join button around the page.',
      ],
      typing: [
        'Type away. Keep the mouse cursor on the keyboard side.',
        'Naming a table beats chasing pixels.',
      ],
      hover_cover: [
        'Good. Hover on game covers, not my dodge button.',
        'Those links stay put. Click one.',
      ],
      copy: [
        'Don’t copy my 1999 complaint log.',
        'Fine, paste that wherever.',
      ],
      resize: [
        'Resizing to 640x480 won’t trap that button.',
        'Shrinking the browser window doesn’t change my mood.',
      ],
      round_win: [
        'Alright, alright—clean pixel win.',
        'Okay, you play cards better than you chase buttons.',
      ],
      round_loss: [
        'That’s for tormenting my join button.',
        'Karma travels fast even at 56k.',
      ],
      round_push: [
        'A tie. Let’s call it a Y2K truce.',
        'Even score. Truce?',
      ],
    },
  },
  '2010': {
    HAPPY: {
      nav_click: [
        'Clean click! Very Web 2.0.',
        'Sliding right into the social club feed.',
      ],
      scroll_bottom: [
        'You reached the end of the social feed.',
        'All caught up on the club wall.',
      ],
      typing: [
        'Updating your table status? Love it.',
        'Great handle energy on that input.',
      ],
      hover_cover: [
        'Checking out our top-rated social games?',
        'That glossy badge caught your eye.',
      ],
      copy: [
        'Sharing the rules to your group chat?',
        'Copied! Ready to paste on your wall.',
      ],
      resize: [
        'Reflowing the glossy dashboard cleanly.',
        'Responsive grid looking shiny today.',
      ],
      round_win: [
        'Big like on that win! Chips updated live.',
        'Status update: stacking free fest chips.',
      ],
      round_loss: [
        'Tough beat—good thing fest points are free.',
        'Shake it off and hit replay on the next hand.',
      ],
      round_push: [
        'Split pot. Everybody shares the badge.',
        'Dead even on the social scoreboard.',
      ],
    },
    BORED: {
      nav_click: [
        'Oh, a notification! Finally some movement.',
        'Good, you clicked before my glossy shine wore off.',
      ],
      scroll_bottom: [
        'Still nothing new in the bottom feed.',
        'Reached the footer. No new wall posts yet.',
      ],
      typing: [
        'Composing an essay for a table name?',
        'Take your time. I’ll keep tapping this tab.',
      ],
      hover_cover: [
        'Window-shopping the club apps without launching one?',
        'Hovering won’t earn leaderboard points.',
      ],
      copy: [
        'Copying status text counts as cardio right now.',
        'Taking notes while I yawn in high gloss?',
      ],
      resize: [
        'Testing breakpoints while I wait for a wager?',
        'Shinier window size, same idle chips.',
      ],
      round_win: [
        'Now that woke up the dashboard! Clean win.',
        'Instant dopamine hit—nice stack.',
      ],
      round_loss: [
        'Well, at least the feed updated.',
        'House grabbed that round while I stared at the tabs.',
      ],
      round_push: [
        'A tie. Almost as quiet as an empty wall.',
        'Zero chip delta. Fitting.',
      ],
    },
    MISSED_YOU: {
      nav_click: [
        'Right back in the feed—love that energy.',
        'Missed that crisp social-club clicking.',
      ],
      scroll_bottom: [
        'Checking what happened on the leaderboard while you stepped out?',
        'Same social club, fresh streak waiting.',
      ],
      typing: [
        'Back with a fresh table name?',
        'Glad your status is active here again.',
      ],
      hover_cover: [
        'Picking up your streak right where it paused?',
        'That club table stayed warm for you.',
      ],
      copy: [
        'Sharing rules with the squad?',
        'Copied. Ready for the comeback.',
      ],
      resize: [
        'Widening the dashboard for the return?',
        'Fresh layout, fresh chips.',
      ],
      round_win: [
        'Check-in bonus: clean win right off the bat!',
        'Back in the tab and straight onto the scoreboard.',
      ],
      round_loss: [
        'Just shaking off the tab-switch rust.',
        'House caught that warm-up round. Run it back.',
      ],
      round_push: [
        'Dead even welcome-back hand.',
        'Tied up. Time to break the streak.',
      ],
    },
    ANNOYED: {
      nav_click: [
        'Oh, now we click regular navigation tabs.',
        'Careful—you almost smudged my glossy finish.',
      ],
      scroll_bottom: [
        'No runaway buttons down in the footer either.',
        'Quit chasing my CTA around the header.',
      ],
      typing: [
        'Go ahead and type. Keep the mouse on the input.',
        'Creating a table is way friendlier than chasing me.',
      ],
      hover_cover: [
        'Hovering over game cards instead of cornering buttons—progress.',
        'These tabs don’t dodge. Click one.',
      ],
      copy: [
        'Don’t post my annoyed face to your wall.',
        'Fine, copy that too.',
      ],
      resize: [
        'Resizing the window won’t pin that button down.',
        'Still glossy, still mildly grumpy.',
      ],
      round_win: [
        'Alright—clean win. Credit where it’s due.',
        'You play way smoother than you click-chase.',
      ],
      round_loss: [
        'Karma for chasing the blue button.',
        'The social club remembers.',
      ],
      round_push: [
        'A tie. Truce on the leaderboard?',
        'Even split. Call it even.',
      ],
    },
  },
  '2077': {
    HAPPY: {
      nav_click: [
        'Route locked. Telemetry crisp.',
        'Navigating Afterhours grid at light speed.',
      ],
      scroll_bottom: [
        'Lower sector scanned. All nodes nominal.',
        'End of terminal buffer reached.',
      ],
      typing: [
        'Uploading custom table designation.',
        'Keystroke cadence registered cleanly.',
      ],
      hover_cover: [
        'Scanning game probability matrices?',
        'Module highlighted on your HUD.',
      ],
      copy: [
        'Protocol ruleset copied to local buffer.',
        'Data packet extracted cleanly.',
      ],
      resize: [
        'Viewport matrix recalibrated.',
        'Adapting holographic grid dimensions.',
      ],
      round_win: [
        'Credit surge confirmed. Clean projection.',
        'Fest stack amplified on the 2077 grid.',
      ],
      round_loss: [
        'House algorithm took that cycle. Re-seed next round.',
        'Minor credit dip. Run another simulation.',
      ],
      round_push: [
        'Zero-sum equilibrium. Credits returned.',
        'Dead-even quantum tie.',
      ],
    },
    BORED: {
      nav_click: [
        'Input detected. Exiting low-power holo mode.',
        'Finally, a sector pulse.',
      ],
      scroll_bottom: [
        'Footer telemetry unchanged since your last scan.',
        'Still empty buffer down here.',
      ],
      typing: [
        'Slow uplink or thinking through a table ID?',
        'Take your cycles. My scanlines aren’t going anywhere.',
      ],
      hover_cover: [
        'Scanning modules without initiating a wager?',
        'Holographic cards require an actual click.',
      ],
      copy: [
        'Archiving text while waiting for real action?',
        'Buffer copied. Still zero wagers placed.',
      ],
      resize: [
        'Reshaping the HUD won’t roll the dice.',
        'Fresh coordinates, same idle terminal.',
      ],
      round_win: [
        'Power restored! Clean credit win.',
        'Now my core’s glowing—sharp play.',
      ],
      round_loss: [
        'At least the credit feed flickered.',
        'House node claimed that hand during standby.',
      ],
      round_push: [
        'Equilibrium. Nearly as quiet as standby.',
        'Zero delta logged.',
      ],
    },
    MISSED_YOU: {
      nav_click: [
        'Uplink hot—straight into action.',
        'Missed that decisive cursor vector.',
      ],
      scroll_bottom: [
        'Auditing lower terminal sectors after reconnect?',
        'Grid held steady while your signal dipped.',
      ],
      typing: [
        'Input stream online. Good to have you back.',
        'Brought a fresh table designation from off-grid?',
      ],
      hover_cover: [
        'Resuming target lock on that game module?',
        'That node kept your seat synchronized.',
      ],
      copy: [
        'Exporting rules after signal lock?',
        'Data packet secured.',
      ],
      resize: [
        'Recalibrating HUD post-reconnect?',
        'Clean viewport alignment.',
      ],
      round_win: [
        'Reconnected directly into credit profit.',
        'Signal synced, stack up.',
      ],
      round_loss: [
        'Calibration cycle—next draw stabilizes.',
        'House node caught the warm-up hand.',
      ],
      round_push: [
        'Signal balanced. Dead-even push.',
        'Zero delta on the comeback hand.',
      ],
    },
    ANNOYED: {
      nav_click: [
        'Finally targeting stationary navigation nodes.',
        'Careful—my wireframe still remembers that chase.',
      ],
      scroll_bottom: [
        'No evasive buttons lurking in lower sectors.',
        'Scanning for another dodge target?',
      ],
      typing: [
        'Keep inputs inside the terminal fields, please.',
        'Typing beats chasing my CTA across coordinates.',
      ],
      hover_cover: [
        'Good. Lock onto static game modules instead.',
        'Cards don’t teleport. Execute a wager.',
      ],
      copy: [
        'Do not archive my diagnostic complaints.',
        'Packet copied. Move along.',
      ],
      resize: [
        'Compressing the viewport won’t trap that button.',
        'Changing HUD bounds leaves my mood intact.',
      ],
      round_win: [
        'Acknowledged—clean win. Better aim than cursor-chasing.',
        'Precision verified. Respect.',
      ],
      round_loss: [
        'Probability correction for harassing the CTA.',
        'The 2077 grid keeps receipts.',
      ],
      round_push: [
        'Neutral tie. Calling a system truce.',
        'Zero-sum truce.',
      ],
    },
  },
};

export function getActionPoolForEraAndMood(
  era: EraId,
  mood: PipMood,
  action: VisitorAction
): string[] {
  if (mood === 'NEUTRAL') {
    if (era === '2077') {
      return [
        'Feedback metrics logged. Holding steady at baseline.',
        'Sentiment balanced. Awaiting next data point.',
      ];
    }
    return [
      'Mixed crowd tonight. Keeping a steady roll.',
      'Not bad, not ecstatic—right down the middle.',
    ];
  }
  if (mood === 'SAD') {
    if (era === '2077') {
      return [
        'Sentiment below threshold. Calibration needed.',
        'Low approval telemetry detected.',
      ];
    }
    return [
      'Tough crowd in the ledger… I’ll polish my dice.',
      'Below three stars? Even my gold pip feels heavy.',
    ];
  }
  if (mood === 'SCARED') {
    return [
      'Psst. Rue counted my dots. Forgot to check the gold one.',
    ];
  }
  if (mood === 'SMUG') {
    return [
      'Read the fine print—it’s shorter than that mistake.',
    ];
  }

  if (era === 'now') {
    return PIP_MOOD_ACTION_LINES[mood][action] || PIP_MOOD_ACTION_LINES.HAPPY[action];
  }
  return (
    PIP_ERA_ACTION_LINES[era]?.[mood]?.[action] ??
    PIP_MOOD_ACTION_LINES[mood][action] ??
    PIP_MOOD_ACTION_LINES.HAPPY[action]
  );
}

export function getSubjectHoverLine(
  mood: PipMood,
  subject?: string,
  era: EraId = 'now'
): string[] | null {
  if (!subject) return null;

  if (mood === 'NEUTRAL') {
    return [
      `Considering ${subject}? Steady odds.`,
      `${subject} sits right in the sweet spot.`,
    ];
  }
  if (mood === 'SAD') {
    return [
      `Maybe ${subject} can turn the reviews around.`,
      `Even on a tough night, ${subject} still deals fair.`,
    ];
  }
  if (mood === 'SCARED') {
    return ['Psst. Rue counted my dots. Forgot to check the gold one.'];
  }
  if (mood === 'SMUG') {
    return ['Fix the highlighted field first—then we can talk tables.'];
  }

  if (era === '1999') {
    if (mood === 'HAPPY') {
      return [`${subject}! Click to load the room.`, `Checking out ${subject}? Pure 1999 gold.`];
    }
    if (mood === 'BORED') {
      return [`Staring at ${subject} won’t launch the applet.`, `${subject} loads faster if you click it.`];
    }
    if (mood === 'MISSED_YOU') {
      return [`Back for ${subject}? Let’s dial in.`, `${subject} kept your seat open.`];
    }
    return [`Hovering on ${subject} beats chasing my button.`, `${subject} actually sits still.`];
  }

  if (era === '2010') {
    if (mood === 'HAPPY') {
      return [`${subject}! Big like on that choice.`, `Eyeing ${subject}? Glossy pick.`];
    }
    if (mood === 'BORED') {
      return [`Just window-shopping ${subject}?`, `${subject} won’t climb the leaderboard on its own.`];
    }
    if (mood === 'MISSED_YOU') {
      return [`Back for ${subject}? Let’s deal.`, `${subject} saved your spot on the wall.`];
    }
    return [`Checking out ${subject} instead of button-chasing? Smart.`, `${subject} doesn’t dodge.`];
  }

  if (era === '2077') {
    if (mood === 'HAPPY') {
      return [`${subject} module primed. Engage.`, `Scanning ${subject}? Optimal odds.`];
    }
    if (mood === 'BORED') {
      return [`Sensor idling over ${subject}.`, `${subject} simulation awaits input.`];
    }
    if (mood === 'MISSED_YOU') {
      return [`Signal locked back onto ${subject}.`, `${subject} node kept your telemetry warm.`];
    }
    return [`Targeting ${subject} instead of evasive CTAs? Wise.`, `${subject} maintains fixed coordinates.`];
  }

  if (mood === 'HAPPY') {
    return [
      `${subject}! Pull up a chair.`,
      `Eyeing ${subject}? Good taste.`,
    ];
  }
  if (mood === 'BORED') {
    return [
      `Ah, browsing ${subject}. My second-favorite spectator sport.`,
      `${subject} won’t play itself, you know.`,
    ];
  }
  if (mood === 'MISSED_YOU') {
    return [
      `Back for ${subject}? Let’s deal.`,
      `${subject} saved you a seat while you were out.`,
    ];
  }
  return [
    `Hovering over ${subject} instead of chasing buttons? Wise.`,
    `${subject} stays still, unlike me.`,
  ];
}
