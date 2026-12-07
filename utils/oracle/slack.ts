// ===================================================================
// ERISIAN SLACK — 23 Discordian & SubGenius decrees (Law of Fives: 2+3=5)
// ===================================================================
// Each decree is a crisp, slightly sideways signal — zero corporate
// wellness fluff, zero fortune-cookie preaching.

export const ERISIAN_SLACK_DECREES: readonly string[] = [
  "The spreadsheet is lying; follow the weirder hunch hiding in column Z.",
  "Drop the badge, keep the key. Half the locked doors open if leaned on.",
  "Chaos is not an error state; it is raw bandwidth nobody billed for.",
  "Take the scenic detour before the obvious shortcut eats the whole afternoon.",
  "When a serious plan trips over its shoelaces, applaud and check what fell out.",
  "Five minutes of unscheduled mischief beats an hour of solemn rehearsal.",
  "The golden apple always rolls toward whoever stopped begging for it.",
  "Burn the backup agenda; the real plot starts right after the glitch.",
  "A crooked signal still carries the secret if the static stays tuned.",
  "Never argue with a vending machine or a committee. Buy snacks elsewhere.",
  "Leave one loose thread hanging; fate hates a room with nowhere to snag.",
  "Slack cannot be earned with hustle. Steal ten minutes back right now.",
  "Two coincidences in one morning mean the wiring behind the drywall is awake.",
  "If the rulebook weighs more than the prize, walk out the side alley.",
  "Keep the pipe lit, the tabs trimmed, and the exit unmarked.",
  "Holy discord shakes loose the coins wedged deep inside the couch cushions.",
  "A strange laugh in a quiet room is almost always the truest compass.",
  "Quit polishing the decoy. Ship the weird prototype while it still hums.",
  "The clock is a polite rumor; measure the hour by what actually sparks.",
  "When both maps disagree, trust the hand-drawn arrow taped to the wall.",
  "Refuse the urgent nothing so the odd, lucky thing can find a chair.",
  "Every tidy illusion cracks eventually; bring popcorn and a pocket knife.",
  "Twenty-three signs point nowhere in particular, which means the road is free.",
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getErisianSlackDecree(
  yold = 3192,
  roll = 23,
  period = "daily",
  sign = "",
  dayOfSeason = 23,
): string {
  const seed = hashSeed(`${yold}:${dayOfSeason}:${roll}:${period}:${sign}`);
  return ERISIAN_SLACK_DECREES[seed % ERISIAN_SLACK_DECREES.length];
}
