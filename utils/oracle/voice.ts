// ===================================================================
// ORACLE · voice.ts — the Oracle speaks. Once per rite, then it locks.
// ===================================================================
// Raw Gemini REST fetch — deliberately NO @google/genai SDK (it prefers
// GOOGLE_API_KEY over any explicitly-passed key and has silently shadowed
// every app in the fleet before; fleet law). Model is the rolling alias.
//
// The sky + seeded entropy tune the instrument that writes each reading:
//   moon illumination   -> temperature (new moon spare, full moon vivid)
//   planetary hour      -> background pacing at rite time
//   period+date+sign    -> rotating voice lens, structural shape, image world
//   tarot/hexagram/rune -> hidden mood tilt (never named aloud)
//   NOAA Kp / JPL rock  -> live voltage / signal bleed
// Same inputs, same cycle — genuinely different character per sign & period.

import { type ZodiacSign } from "../zodiac.ts";
import { type Packet } from "./compose.ts";
import { type Aspect, POWER_FLOOR } from "./sky.ts";

// Rolling alias so model slugs cannot rot. Thinking capped to medium with a
// generous maxOutputTokens ceiling so thoughts never clip the reading.
const MODEL = "gemini-flash-latest";
const TIMEOUT_MS = 45000;

// Slight pacing nudge by planetary hour — subtle, never a costume.
const HOUR_REGISTER: Record<string, string> = {
  Sun: "Pacing: clear and warm.",
  Moon: "Pacing: quiet and unhurried.",
  Mercury: "Pacing: nimble, quick-footed.",
  Venus: "Pacing: tactile, appreciative.",
  Mars: "Pacing: crisp, direct.",
  Jupiter: "Pacing: wide-open, generous.",
  Saturn: "Pacing: dry, pared back.",
};

// Short, non-prescriptive craft core. Intentionally does NOT lock the model
// into one philosopher, one mellow mood, or one three-act formula — real
// entropy (sky, omens, voice lens, structure, space weather) drives variety.
const IDENTITY =
  `Write a horoscope reading for Stargram, a retro CRT sky-telemetry terminal.
Each reading is cast once from this cycle's real computed sky and locked in.

Ground rules (craft, not a persona):
- Anchor the reading to the actual sky ONCE, lightly ("with Venus squaring Mars"), matched to the period. Zero degrees, orbs, or astrology jargon.
- Write to an alert, sharp adult. Never doom, never preach, never lecture about "letting go" or "not forcing things".
- Ban new-age and SaaS-wellness filler: no "energies", "vibrations", "manifest", "aligned", "lean into", "hold space", "the universe has plans", "remember to breathe".
- Ban cosmic-scale cliches: no "stardust", "specks", "motes", "vastness", or zooming out to the galaxy. Keep the lens at human scale.
- Plain ASCII only: no emoji, no em dashes (use " - " if needed), no markdown, no headers or bullet lists.`;

// Ten genuinely distinct voice lenses, rotated per (period, dateKey, sign) so
// twelve signs on the same night never collapse into one monotonous guru tone.
const VOICE_LENSES = [
  {
    name: "glitch-matrix",
    cue:
      "VOICE LENS - glitch-matrix transmission: crisp late-night signal-intercept edge. Let static, frequency shifts, or an uncanny half-caught detail crack the opening wide before landing on something fiercely specific and human.",
  },
  {
    name: "deadpan-realist",
    cue:
      "VOICE LENS - deadpan realist: dry wit, zero fluff, observant eye for tiny ironies. Notice the funny contradiction sitting in plain sight and leave it slightly understated.",
  },
  {
    name: "street-tactician",
    cue:
      "VOICE LENS - street tactician: kinetic, practical, forward-leaning. Treat the transit like weather on a city corner - name the opening, the trap, and the smartest move without coddling.",
  },
  {
    name: "trickster-slack",
    cue:
      "VOICE LENS - Erisian trickster: playful grin, sideways logic, allergic to solemnity. Spot the cosmic punchline hiding inside a serious plan and back the weirder exit.",
  },
  {
    name: "pirate-radio",
    cue:
      "VOICE LENS - 2am pirate radio: warm, conspiratorial, slightly haunted FM broadcast energy. Speak like someone passing a secret note across a late-night booth.",
  },
  {
    name: "nocturnal-surrealist",
    cue:
      "VOICE LENS - nocturnal surrealist: strange, vivid, slightly tilted concrete imagery that somehow turns dead-accurate by the final line. Weirdness with sharp teeth, never vague poetry.",
  },
  {
    name: "kitchen-table",
    cue:
      "VOICE LENS - candid confidant: direct, warm, unsentimental friend across the table. Name the real life friction - the half-sent draft, the stubborn detour, the small delight.",
  },
  {
    name: "velvet-noir",
    cue:
      "VOICE LENS - velvet noir: moody, observant, sharp on timing and subtext. Notice what shifted three inches to the left while everyone watched the loud thing.",
  },
  {
    name: "field-naturalist",
    cue:
      "VOICE LENS - field naturalist: physical, sensory, grounded in objects, weight, friction, and mechanics. Skip abstract emotions and show what the body or room is actually doing.",
  },
  {
    name: "electric-curiosity",
    cue:
      "VOICE LENS - electric curiosity: brisk, inventive, playful momentum. Treat the cycle like an unmarked cassette or a locked drawer finally giving way.",
  },
];

// Six structural architectures (replaces the old single three-act mould).
const SHAPES = [
  `STRUCTURE - glitch intercept: open with a sharp, slightly uncanny signal-bleed or glitch-matrix line in plain prose (no fake bracketed logs), then snap cleanly into the lived transit.`,
  `STRUCTURE - cold open: start mid-moment inside a specific scene already underway. Stay concrete and let the meaning click near the end.`,
  `STRUCTURE - blunt verdict: open with a short 3-to-7 word declarative sentence. Stack crisp, varied sentences without padding; earn one turn near the close.`,
  `STRUCTURE - sideways question: open with a real, slightly pointed or funny question. Circle it from two angles and leave an open spark at the finish.`,
  `STRUCTURE - sharp pivot: sketch the obvious surface read in the first couple of sentences, then turn cleanly onto the stranger real current underneath.`,
  `STRUCTURE - concrete object: hinge the reading on one ordinary physical thing or tiny habit until it illuminates the whole transit.`,
];

/** One aspect, written the way an astrologer would read it aloud. */
function aspectLine(a: Aspect): string {
  const motion = a.applying ? "tightening" : "loosening";
  const window = a.daysLeft === Infinity
    ? "holds for months"
    : a.daysLeft <= 1.5
    ? "gone by tomorrow"
    : `about ${Math.round(a.daysLeft)} days left`;
  return `${a.a} ${a.type} ${a.b} - ${motion}, ${window}`;
}

function periodLeadLabel(period: Packet["period"]): string {
  return period === "daily"
    ? "TODAY"
    : period === "weekly"
    ? "THIS WEEK"
    : "THIS MONTH";
}

/**
 * What the sky is doing to THIS sign, in two registers.
 */
function transitLines(packet: Packet): string {
  const sky = packet.signSky;
  const p = sky.rulerPlacement;
  const lines: string[] = [];
  const leadLabel = periodLeadLabel(packet.period);

  if (sky.fastAnchor) {
    lines.push(`${leadLabel} (lead with this): ${aspectLine(sky.fastAnchor)}`);
  }
  if (sky.slowAnchor) {
    lines.push(
      `UNDERNEATH (the standing weather): ${aspectLine(sky.slowAnchor)}`,
    );
  }
  if (!sky.fastAnchor && !sky.slowAnchor) {
    lines.push(
      `${leadLabel}: clear sky with no tight aspects. Write the open road, the quiet room, or the rare lack of static.`,
    );
  }

  if (packet.moonVoid) {
    lines.push(
      `THE MOON IS VOID OF COURSE for the next ${
        Math.round(packet.moonSignHoursLeft)
      } hour${
        Math.round(packet.moonSignHoursLeft) === 1 ? "" : "s"
      } - drifting toward ${packet.moonNextSign} with no aspects left. ` +
        `Traditionally new launches fizzle while side-quests, weird detours, and cleanup thrive. ` +
        `Let that bend the advice without ever naming "void of course".`,
    );
  }

  for (const st of packet.stations.slice(0, 1)) {
    lines.push(
      st.daysAway === 0
        ? `${st.body} is STATIONARY today, turning ${st.direction} - dead still before reversing course`
        : `${st.body} turns ${st.direction} in ${st.daysAway} days, slowing to a crawl`,
    );
  }

  const mine = packet.ingresses.filter((g) =>
    g.into === sky.signName || g.from === sky.signName
  );
  for (const g of (mine.length ? mine : packet.ingresses).slice(0, 1)) {
    const own = g.into === sky.signName
      ? " (entering the reader's sign)"
      : g.from === sky.signName
      ? " (leaving the reader's sign)"
      : "";
    lines.push(
      g.daysAway < 0
        ? `${g.body} crossed from ${g.from} into ${g.into}${own} ${-g
          .daysAway} days ago`
        : `${g.body} crosses from ${g.from} into ${g.into}${own} in ${g.daysAway} days`,
    );
  }

  if (sky.inSign.length) {
    lines.push(
      `moving through this sign right now: ${
        sky.inSign.map((b) =>
          `${b.body} at ${b.degree} degrees${b.retrograde ? " retrograde" : ""}`
        ).join(", ")
      }`,
    );
  }

  lines.push(
    `${p.body} (this sign's ruler) at ${p.degree} degrees ${p.sign}${
      p.retrograde ? ", retrograde" : ""
    }`,
  );

  const supporting = [...sky.rulerAspects, ...sky.cuspAspects]
    .filter((a) =>
      a !== sky.fastAnchor && a !== sky.slowAnchor && a.power >= POWER_FLOOR
    )
    .slice(0, 1);
  for (const a of supporting) lines.push(`also in play: ${aspectLine(a)}`);

  return lines.join("\n");
}

/**
 * The seeded draw sits beside the reading on screen. Let ONE omen noticeably
 * colour the reading's slant or metaphor (never naming the card/hexagram/rune).
 */
function drawLines(packet: Packet, seed: number): string {
  const { tarot, hexagram, rune } = packet.draw;
  const leads = [
    `Tarot: ${tarot.name}${
      tarot.reversed ? " (reversed)" : ""
    } - ${tarot.meaning}`,
    `Hexagram ${hexagram.number}, ${hexagram.name}: ${hexagram.judgment}`,
    `Rune ${rune.name}: ${rune.meaning}`,
  ];
  const primary = leads[seed % leads.length];
  const secondary = leads[(seed + 1) % leads.length];
  return `
Seeded omen undercurrent (PRIVATE - never name tarot, hexagrams, runes, or card titles; let the primary omen visibly slant the attitude or metaphor):
- Primary tilt: ${primary}
- Echo: ${secondary}
`;
}

/**
 * Measured space weather from NOAA/JPL. High Kp adds genuine voltage.
 */
function measuredLines(packet: Packet): string {
  const { weather, visitor } = packet.live;
  const bits: string[] = [];
  if (weather) {
    bits.push(
      `geomagnetic field is ${weather.label} (Kp ${weather.kp})${
        weather.flux ? `, solar flux ${weather.flux}` : ""
      }`,
    );
  }
  if (visitor) {
    bits.push(
      `nearest tracked asteroid ${visitor.name} passes ${visitor.lunarDistance} lunar distances out at ${visitor.relativeVelocityKmS} km/s`,
    );
  }
  if (!bits.length) return "";
  const electricNote = (weather?.kp ?? 0) >= 4
    ? " The field is genuinely charged right now - let the prose carry static, spark, or sudden weird luck."
    : "";
  return `
Live instrument telemetry: ${
    bits.join("; ")
  }.${electricNote} Use this for voltage and atmosphere only - never quote numbers, Kp, or asteroid names.
`;
}

// Sixteen distinct everyday-image worlds so signs rarely collide on territory.
const IMAGE_DOMAINS = [
  "kitchens, coffee, and half-finished meals",
  "overgrown gardens, weeds, and greenhouse glass",
  "late-night radio, cassettes, and static",
  "streets, missed trains, and shortcut alleys",
  "synthesizers, amps, and soundchecks",
  "workbenches, loose screws, and borrowed tools",
  "harbours, tides, and wet concrete",
  "unsent drafts, payphones, and buzzing notifications",
  "keychains, stuck locks, and side doors",
  "neon signs, flickering fluorescents, and dusk",
  "coat pockets, receipts, and thrift-store jackets",
  "arcades, dice tables, and crooked scoreboards",
  "corner stores, vending machines, and laundromats",
  "maps, detours, and unmarked bus stops",
  "old books, margin notes, and photocopiers",
  "rooftops, laundry lines, and crosswinds",
];

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ELEMENT_LEAN: Record<ZodiacSign["element"], string> = {
  fire: "Fire sign: active verbs, forward heat, zero hesitation.",
  earth: "Earth sign: tactile, concrete objects, real weight.",
  air: "Air sign: quick turns, sharp connections, bright static.",
  water: "Water sign: undertow, subtext, what lingers unspoken.",
};

const MODALITY_LEAN: Record<ZodiacSign["modality"], string> = {
  cardinal: "Cardinal: likes the first move.",
  fixed: "Fixed: stubborn gravity, respects what will not budge.",
  mutable: "Mutable: thrives on pivots and open edges.",
};

/** Exported for scripts/oracle-audit.ts and tests. */
export function buildPrompt(
  packet: Packet,
  sign: ZodiacSign,
  recentJournal: string[],
): string {
  // Include period in the entropy seed so daily/weekly/monthly for the same
  // sign on Monday or the 1st never lock onto the same lens, domain, or shape.
  const seed = hashStr(`${packet.period}:${packet.dateKey}:${sign.name}`);
  const domain = IMAGE_DOMAINS[seed % IMAGE_DOMAINS.length];
  const lens = VOICE_LENSES[(seed >>> 4) % VOICE_LENSES.length];
  // High geomagnetic storm (Kp >= 4) biases toward glitch-intercept structure
  // on a third of signs while keeping variety across the wheel.
  const stormBoost = (packet.live.weather?.kp ?? 0) >= 4 && (seed % 3 === 0);
  const structure = stormBoost
    ? SHAPES[0]
    : SHAPES[(seed >>> 9) % SHAPES.length];

  const leadLabel = periodLeadLabel(packet.period);
  const span = packet.period === "daily"
    ? "today"
    : packet.period === "weekly"
    ? "this week"
    : "this month";
  const shape = packet.period === "daily"
    ? "105 to 150 words, one or two tight paragraphs. Immediate and punchy."
    : packet.period === "weekly"
    ? "170 to 230 words, two paragraphs - track how the week bends from its start to its turning point."
    : "240 to 310 words, two or three paragraphs - build a real monthly arc with a shift in gear across the cycle.";

  return `${IDENTITY}

${lens.cue}
${HOUR_REGISTER[packet.hour.ruler] ?? HOUR_REGISTER.Sun} ${
    ELEMENT_LEAN[sign.element]
  } ${MODALITY_LEAN[sign.modality]}

Write the ${packet.period} reading (${span}) for ${sign.name.toUpperCase()} (ruled by ${sign.rulingPlanet}; sign traits: ${
    sign.keywords.join(", ")
  }).

Below is the actual computed sky for this sign. Lead with the ${leadLabel} line; let UNDERNEATH colour the background without taking over. Ignore everything else here; never recite any of it:

${transitLines(packet)}

Moon: ${packet.moon.phase}, ${packet.moon.illum}% lit, ${packet.moon.age} days into the cycle, in ${packet.signSky.moonSign}.${
    packet.moonArc
      ? `\n${packet.moonArc} - write the movement across the span, not a frozen snapshot.`
      : ""
  }

Read simultaneously in both hemispheres: never name a calendar date, month, season, holiday, or assume local weather/daylight.
${measuredLines(packet)}${drawLines(packet, seed >>> 13)}
Draw your opening image from the world of ${domain} (loosely - one crisp detail, never a cliche).
${
    recentJournal.length
      ? `\nRecent openings already used: ${
        recentJournal.join("; ")
      }. Pick a completely different opening image AND grammatical shape from those.\n`
      : ""
  }
${structure}

${shape} Normal sentence capitalisation. End cleanly with a line that sticks.`;
}

/** Sanitize model output — multi-byte punctuation breaks terminal box padding. */
function sanitize(text: string): string {
  const clean = text
    .replace(/\s*—\s*|\s*–\s*/g, " - ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  // backstop for the model's occasional all-lowercase aesthetic roll
  return clean.replace(
    /(^|[.!?]\s+|\n\n)([a-z])/g,
    (_m, pre, ch) => pre + ch.toUpperCase(),
  );
}

/**
 * Ask the Oracle to interpret the packet. Returns null on ANY failure —
 * the caller falls back cleanly. Never throws.
 */
export async function speakReading(
  packet: Packet,
  sign: ZodiacSign,
  recentJournal: string[] = [],
): Promise<string | null> {
  const key = Deno.env.get("STARGRAM_GEMINI_KEY");
  if (!key) return null;

  // Full moon = vivid/wild, new moon = spare/sharp, plus per-sign+period jitter
  // so no two readings on the same night sample identically.
  const jitter =
    ((hashStr(`${packet.period}:${packet.dateKey}:${sign.name}:temp`) % 21) -
      10) / 100;
  const temperature = Math.max(
    0.72,
    Math.min(1.35, 0.85 + (packet.moon.illum / 100) * 0.4 + jitter),
  );

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: buildPrompt(packet, sign, recentJournal) }],
          }],
          generationConfig: {
            temperature: Math.round(temperature * 100) / 100,
            thinkingConfig: { thinkingLevel: "medium" },
            maxOutputTokens: 8192,
          },
        }),
        signal: controller.signal,
      },
    ).finally(() => clearTimeout(timeout));

    if (!res.ok) {
      console.warn(`Oracle voice: Gemini returned ${res.status}`);
      return null;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== "string" || !text.trim()) return null;
    const clean = sanitize(text);
    if (clean.length < 40 || !/[.!?"]$/.test(clean)) return null;
    return clean;
  } catch (error) {
    console.warn("Oracle voice failed, falling back:", error);
    return null;
  }
}
