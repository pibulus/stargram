// ===================================================================
// ORACLE · compose.ts — packet builder + the never-blank fallback
// ===================================================================
// The packet is the full divination state for one (period, sign, date):
// computed sky, measured sky, moon, planetary hour, draws, sigil. The AI
// voice interprets it; if the voice ever fails, composeFallback() writes
// a readable reading from the same packet. This chain cannot go blank —
// that law was paid for in production on 2026-08-08.

import { type ZodiacSign } from "../zodiac.ts";
import {
  computeSky,
  type Ingress,
  type SignSky,
  type Sky,
  skyForSign,
  type Station,
} from "./sky.ts";
import {
  type MoonState,
  moonState,
  planetaryHour,
  type PlanetHour,
} from "./count.ts";
import { type DailyDraw, dailyDraw } from "./draw.ts";
import { type LiveSky, liveSky } from "./live-sky.ts";
import { mintSigil } from "./sigil.ts";

export type Period = "daily" | "weekly" | "monthly";

/**
 * A void moon has to have this many hours left at the rite to count. The
 * reading is divined once and served all day, so a void expiring shortly
 * after the rite would put a "let today be small" reading in front of readers
 * for whom it had already passed.
 */
const VOID_MIN_HOURS = 6;

export interface Packet {
  dateKey: string; // Melbourne calendar date "YYYY-MM-DD" (or week/month key)
  period: Period;
  sign: string;
  signSky: SignSky;
  moon: MoonState;
  hour: PlanetHour; // planetary hour at rite time — tunes the voice register
  draw: DailyDraw;
  /** For weekly/monthly: the moon's arc across the span, not one frozen instant. */
  moonArc?: string;
  /** Moon has no aspects left before it changes sign — "nothing will come of it". */
  moonVoid: boolean;
  /** Hours until the Moon changes sign. */
  moonSignHoursLeft: number;
  /** The sign the Moon moves into next. */
  moonNextSign: string;
  /** Planets turning direction this week. Rare, and worth a whole reading. */
  stations: Station[];
  /** Sign boundaries being crossed, nearest first. */
  ingresses: Ingress[];
  sigil: string; // braille talisman
  retrogrades: string[]; // bodies walking backwards right now
  live: LiveSky; // the measured sky: geomagnetic field, solar flux, visitor
}

/** Melbourne "today" as YYYY-MM-DD — the rite lives on Melbourne time. */
export function melbourneDateKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Melbourne",
  }).format(now);
}

export function periodKey(period: Period, now = new Date()): string {
  const day = melbourneDateKey(now); // "YYYY-MM-DD"
  if (period === "daily") return day;
  if (period === "monthly") return day.slice(0, 7); // "YYYY-MM"
  // weekly: the Monday of the current Melbourne week
  const d = new Date(`${day}T00:00:00Z`);
  const shift = (d.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  d.setUTCDate(d.getUTCDate() - shift);
  return d.toISOString().slice(0, 10);
}

/**
 * The instant a period should be read from. A monthly reading divined at 1:33am
 * on the 3rd used to describe the 3rd's sky and moon phase, then call itself a
 * month (docs/ORACLE_AUDIT.md) — consecutive monthly prompts came out 97.8%
 * identical. Reading from the middle of the span is the cheap honest fix.
 */
export function periodMidpoint(period: Period, now = new Date()): Date {
  if (period === "daily") return now;
  const key = periodKey(period, now);
  if (period === "weekly") {
    // key is the Monday; the middle of the week is three and a half days on
    return new Date(new Date(`${key}T00:00:00Z`).getTime() + 3.5 * 86400000);
  }
  // monthly: key is "YYYY-MM"
  return new Date(`${key}-15T12:00:00Z`);
}

/** Boundaries of the period, for describing an arc rather than an instant. */
function periodSpan(period: Period, now = new Date()): [Date, Date] {
  const mid = periodMidpoint(period, now);
  const half = period === "weekly" ? 3.5 : 15;
  return [
    new Date(mid.getTime() - half * 86400000),
    new Date(mid.getTime() + half * 86400000),
  ];
}

/** Where in a span something falls, in words rather than dates. */
function whereInSpan(fraction: number): string {
  if (fraction < 0.2) return "right at the start";
  if (fraction < 0.4) return "early on";
  if (fraction < 0.6) return "around the middle";
  if (fraction < 0.8) return "later on";
  return "near the end";
}

/**
 * How the moon actually moves across a week or a month.
 *
 * A week is short enough to read as a line from one phase to another. A month
 * is a full synodic cycle, so its endpoints land on nearly the same phase and
 * describing them as an arc says nothing — what matters there is WHERE the new
 * and full moons fall inside the span.
 */
function moonArcFor(period: Period, now: Date): string | undefined {
  if (period === "daily") return undefined;
  const [start, end] = periodSpan(period, now);
  const total = end.getTime() - start.getTime();
  const steps = period === "weekly" ? 14 : 60;

  const marks: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i <= steps; i++) {
    const t = new Date(start.getTime() + total * (i / steps));
    const phase = moonState(t).phase;
    if ((phase === "New Moon" || phase === "Full Moon") && !seen.has(phase)) {
      seen.add(phase);
      marks.push(`a ${phase.toLowerCase()} ${whereInSpan(i / steps)}`);
    }
  }

  if (period === "weekly") {
    const a = moonState(start), b = moonState(end);
    return `across this week the moon goes from ${a.phase.toLowerCase()} (${a.illum}% lit) to ${b.phase.toLowerCase()} (${b.illum}% lit)${
      marks.length ? `, with ${marks.join(" and ")}` : ""
    }`;
  }
  return marks.length
    ? `this month runs a full lunar cycle: ${marks.join(", then ")}`
    : "this month runs a full lunar cycle";
}

export async function buildPacket(
  sky: Sky,
  sign: ZodiacSign,
  period: Period,
  now = new Date(),
): Promise<Packet> {
  const dateKey = periodKey(period, now);
  const seed = `${period}:${dateKey}:${sign.name}`;
  // daily reads the sky it was handed; longer periods re-cut it at their middle
  const at = periodMidpoint(period, now);
  const periodSky = period === "daily" ? sky : computeSky(at);
  return {
    dateKey,
    period,
    sign: sign.name,
    signSky: skyForSign(
      periodSky,
      sign.rulingPlanet,
      sign.name,
      period === "daily" ? "day" : period === "weekly" ? "week" : "month",
    ),
    moon: moonState(at),
    moonArc: moonArcFor(period, now),
    // Void-of-course is an hours-long condition, so it only means anything to
    // a daily reading; a week does not have one mood about it. It also has to
    // still be running for a decent part of the day the reading is locked for
    // - a void that expires an hour after the rite is not the day's character.
    moonVoid: period === "daily" && periodSky.moonVoid &&
      periodSky.moonSignHoursLeft >= VOID_MIN_HOURS,
    moonSignHoursLeft: periodSky.moonSignHoursLeft,
    moonNextSign: periodSky.moonNextSign,
    stations: periodSky.stations,
    ingresses: periodSky.ingresses.sort((a, b) =>
      Math.abs(a.daysAway) - Math.abs(b.daysAway)
    ),
    hour: planetaryHour(now),
    draw: dailyDraw(`${period}:${dateKey}`, sign.name),
    sigil: await mintSigil(seed),
    retrogrades: periodSky.placements.filter((p) => p.retrograde).map((p) =>
      p.body
    ),
    live: await liveSky(),
  };
}

export function buildSky(now = new Date()): Sky {
  return computeSky(now);
}

// ------------------------------------------------------------------
// Deterministic fallback composer — same packet, no AI, never blank
// ------------------------------------------------------------------

const PLANET_DOMAIN: Record<string, string> = {
  Sun: "your sense of self",
  Moon: "the feeling underneath everything",
  Mercury: "your words and quick thoughts",
  Venus: "what you love and what you're worth",
  Mars: "your drive and your heat",
  Jupiter: "your luck and your reach",
  Saturn: "the structures holding you",
  Uranus: "the part of you that wants to break pattern",
  Neptune: "your dreams and soft edges",
  Pluto: "the deep currents you don't talk about",
};

const ASPECT_VERB: Record<string, string> = {
  conjunction: "fuses with",
  opposition: "stands across from",
  square: "grinds against",
  trine: "flows easily with",
  sextile: "works quietly with",
};

function pickBy(seedNum: number, options: string[]): string {
  return options[seedNum % options.length];
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Compose a readable reading from the packet alone. The floor, not the goal. */
export function composeFallback(packet: Packet, sign: ZodiacSign): string {
  const { signSky, moon } = packet;
  const seed = hashStr(`${packet.dateKey}:${packet.sign}`);
  const ruler = signSky.rulerPlacement;
  const parts: string[] = [];
  const span = packet.period === "daily"
    ? "today"
    : packet.period === "weekly"
    ? "this week"
    : "this month";

  const openers = [
    `Here's the shape of ${span}, ${cap(sign.name)}.`,
    `${cap(span)} has a particular lean to it, ${cap(sign.name)}.`,
    `A few things about ${span}, ${cap(sign.name)}.`,
    `${cap(span)} reads clearer than most, ${cap(sign.name)}.`,
    `Something is worth saying plainly about ${span}, ${cap(sign.name)}.`,
    `${cap(sign.name)}: ${span} is not complicated, but it is specific.`,
    `Short version of ${span}, ${cap(sign.name)}.`,
    `${cap(span)} asks one thing of you, ${cap(sign.name)}.`,
  ];
  parts.push(pickBy(seed, openers));

  parts.push(
    `${ruler.body}, your ruling planet, moves through ${ruler.sign}` +
      (ruler.retrograde
        ? " in retrograde - old themes circle back for another look."
        : "."),
  );

  // the sign's own sector, when something is actually transiting it — this is
  // the line that stops taurus and libra reading identically
  if (signSky.inSign?.length) {
    const visitor = signSky.inSign[0];
    parts.push(
      `${visitor.body} is moving through your own sign right now${
        visitor.retrograde ? ", backwards" : ""
      } - which puts the spotlight on ${
        PLANET_DOMAIN[visitor.body] ?? "something of yours"
      }.`,
    );
  }

  // lead on the fast anchor (what is true today), not the slowest thing in orb
  const top = signSky.fastAnchor ?? signSky.slowAnchor ??
    signSky.rulerAspects[0];
  if (top && PLANET_DOMAIN[top.a] && ASPECT_VERB[top.type]) {
    const other = top.b === ruler.body ? top.a : top.b;
    const tails = [
      "worth noticing what surfaces there",
      "keep half an eye on it",
      "no drama, just useful to know",
      "it explains a lot if the day feels off",
      "you do not have to do anything about it",
      "it passes, but not before it is noticed",
    ];
    const motion = top.applying ? "building" : "easing off";
    // a cusp aspect's partner is the sign itself, which has no planetary domain
    const isCusp = !PLANET_DOMAIN[top.b];
    const lands = isCusp
      ? "which lands close to home"
      : `which tends to show up in ${PLANET_DOMAIN[other]}`;
    parts.push(
      `${top.a} ${ASPECT_VERB[top.type]} ${
        isCusp ? "your sign" : top.b
      } right now and ${motion}, ${lands} - ${pickBy(seed >>> 5, tails)}.`,
    );
  }

  if (packet.moonVoid) {
    parts.push(
      "The moon is void of course for the rest of the day - the old advice is " +
        "not to start anything new, which is really just permission to let today stay weird and unscheduled.",
    );
  }

  parts.push(
    `The ${moon.phase.toLowerCase()} in ${signSky.moonSign} means ${
      moon.illum >= 50
        ? `feelings sit close to the surface ${span}`
        : `feelings run quieter than usual ${span}`
    }.`,
  );

  const closers = [
    "No need to overthink it - the signal is already on the table.",
    "Small moves count double under this sky.",
    "Give it a little room; the snag loosens faster than expected.",
    `For what it's worth: ${lowerFirst(sign.motto)}`,
    "You already know which part of this is the real part.",
    "Leave the big verdict on the shelf until tomorrow.",
    "Take the weirder of the two exits; it is not a detour this time.",
    `${cap(sign.keywords[0])} is not a flaw here, it is the method.`,
  ];
  parts.push(pickBy(seed >>> 3, closers));

  return parts.join(" ");
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
