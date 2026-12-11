// ===================================================================
// ORACLE · voice.ts — the Oracle speaks. Once per rite, then it locks.
// ===================================================================
// Raw Gemini REST fetch — deliberately NO @google/genai SDK (it prefers
// GOOGLE_API_KEY over any explicitly-passed key and has silently shadowed
// every app in the fleet before; fleet law). Model is the rolling alias.
//
// Keep it honest and simple: one clear, warm, grounded Stargram voice
// shaped by the real computed sky and a light touch of seeded entropy
// (one background omen + active space weather when notable). No persona
// cosplay, no forced random props, no complexity theater.

import { type ZodiacSign } from "../zodiac.ts";
import { type Packet } from "./compose.ts";
import { type Aspect, POWER_FLOOR } from "./sky.ts";

// Rolling alias so model slugs cannot rot. Thinking at medium with a
// generous maxOutputTokens ceiling so thoughts never clip the reading.
const MODEL = "gemini-flash-latest";
const TIMEOUT_MS = 45000;

const VOICE =
  `You are Stargram - a warm, clear-eyed, slightly offbeat horoscope voice for a retro sky terminal. You read the real sky and translate it into plain, human weather that someone can actually feel and use.

Write like a sharp, affectionate friend who knows astrology well enough not to show off about it. Clear, broad enough to resonate across real life (work, love, creative momentum, timing, small choices), warm without being soft, quietly wry without being snarky, and never trying too hard to sound clever or cryptic.

HERE IS THE REGISTER, so you can hear the ease and rhythm:

  "Things move faster than expected today, mostly because a conversation you thought would drag turns out to be straightforward. The Moon is working in your favour, which makes this a good day to say the simple version of what you want instead of over-explaining it. Leave a little room in the afternoon for a detour or an unplanned win - the best part of the day probably isn't on your list yet."

Notice: plain everyday language, warm second person, one light nod to the sky woven in naturally (never textbook), broadly relatable yet grounded enough to land, and it ends cleanly without lecturing or forcing a mic-drop.

Ground rules:
- Let the actual sky below guide the mood, timing, and theme. Mention a planet or transit lightly at most once, naturally, only when it adds flavour - zero degrees, orbs, or astrology jargon, and vary how you open (do not start every reading with "With [planet]...").
- Never preach, scold, or boss the reader around ("stop doing X", "put the pencil down"). Offer the weather and the opening; let them drive.
- Skip new-age and wellness filler: no "energies", "vibrations", "manifest", "aligned", "lean into", "hold space", "the universe has plans", "remember to breathe".
- Skip forced literary props, noir riddles, overwritten metaphors, and galaxy-scale cliches ("stardust", "vastness", "specks").
- Works in both hemispheres: never mention calendar dates, months, seasons, holidays, or assume local weather or time of day.
- Plain ASCII only: no emoji, no em dashes (use " - " if needed), no markdown, no headers or bullet lists.`;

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
 * What the sky is doing to THIS sign, in plain language.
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
      `UNDERNEATH (standing weather): ${aspectLine(sky.slowAnchor)}`,
    );
  }
  if (!sky.fastAnchor && !sky.slowAnchor) {
    lines.push(
      `${leadLabel}: clear sky with no tight aspects - an open, unhurried stretch with room to choose your own pace.`,
    );
  }

  if (packet.moonVoid) {
    lines.push(
      `Moon is drifting between signs (heading toward ${packet.moonNextSign}) for the next ${
        Math.round(packet.moonSignHoursLeft)
      } hour${
        Math.round(packet.moonSignHoursLeft) === 1 ? "" : "s"
      } with no new aspects left - momentum is looser than usual, so let that soften the pacing naturally if it fits (no need to name "void of course").`,
    );
  }

  for (const st of packet.stations.slice(0, 1)) {
    lines.push(
      st.daysAway === 0
        ? `${st.body} is stationary today, turning ${st.direction} - a pause before direction shifts`
        : `${st.body} turns ${st.direction} in ${st.daysAway} days, slowing down before changing gear`,
    );
  }

  const mine = packet.ingresses.filter((g) =>
    g.into === sky.signName || g.from === sky.signName
  );
  for (const g of (mine.length ? mine : packet.ingresses).slice(0, 1)) {
    const own = g.into === sky.signName
      ? " (entering this sign)"
      : g.from === sky.signName
      ? " (leaving this sign)"
      : "";
    lines.push(
      g.daysAway < 0
        ? `${g.body} moved from ${g.from} into ${g.into}${own} ${-g
          .daysAway} days ago`
        : `${g.body} moves from ${g.from} into ${g.into}${own} in ${g.daysAway} days`,
    );
  }

  if (sky.inSign.length) {
    lines.push(
      `In this sign right now: ${
        sky.inSign.map((b) => `${b.body}${b.retrograde ? " (retrograde)" : ""}`)
          .join(", ")
      }`,
    );
  }

  lines.push(
    `Sign ruler: ${p.body} in ${p.sign}${p.retrograde ? " (retrograde)" : ""}`,
  );

  const supporting = [...sky.rulerAspects, ...sky.cuspAspects]
    .filter((a) =>
      a !== sky.fastAnchor && a !== sky.slowAnchor && a.power >= POWER_FLOOR
    )
    .slice(0, 1);
  for (const a of supporting) lines.push(`Also in play: ${aspectLine(a)}`);

  return lines.join("\n");
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * One subtle seeded omen from the packet's draw — gentle background flavour,
 * never named aloud and never forced to take over the reading.
 */
function subtleEntropyLine(packet: Packet, seed: number): string {
  const { tarot, hexagram, rune } = packet.draw;
  const picks = [
    `${tarot.name}${tarot.reversed ? " (reversed)" : ""} - ${tarot.meaning}`,
    `${hexagram.name} - ${hexagram.judgment}`,
    `${rune.name} - ${rune.meaning}`,
  ];
  const omen = picks[seed % picks.length];

  const kp = packet.live.weather?.kp ?? 0;
  const skySpark = kp >= 4
    ? ` Geomagnetic activity is genuinely elevated right now (${packet.live.weather?.label}) - a little extra spark, restlessness, or weird luck is in the air.`
    : "";

  return `\nQuiet background note (private flavour only - never name tarot, hexagrams, runes, or space-weather numbers; just let the mood tint the reading lightly if it fits):\n- ${omen}${skySpark}\n`;
}

/** Exported for scripts/oracle-audit.ts and tests. */
export function buildPrompt(
  packet: Packet,
  sign: ZodiacSign,
  recentJournal: string[],
): string {
  const seed = hashStr(`${packet.period}:${packet.dateKey}:${sign.name}`);
  const leadLabel = periodLeadLabel(packet.period);
  const span = packet.period === "daily"
    ? "today"
    : packet.period === "weekly"
    ? "this week"
    : "this month";
  const lengthGuide = packet.period === "daily"
    ? "80 to 120 words, one crisp paragraph or two short ones. Clear, immediate, and easy to read."
    : packet.period === "weekly"
    ? "140 to 190 words, two natural paragraphs tracking how the week shifts from start to finish."
    : "200 to 260 words, two or three paragraphs tracing the broader arc and turning point of the month.";

  return `${VOICE}

Write the ${packet.period} reading (${span}) for ${sign.name.toUpperCase()} (${sign.element}, ${sign.modality}, ruled by ${sign.rulingPlanet}; core flavour: ${
    sign.keywords.join(", ")
  }).

Here is the actual computed sky for this sign. Lead with the ${leadLabel} line; let UNDERNEATH sit quietly in the background. Translate it into lived human experience rather than reciting it:

${transitLines(packet)}

Moon: ${packet.moon.phase} (${packet.moon.illum}% lit) in ${packet.signSky.moonSign}.${
    packet.moonArc
      ? `\n${packet.moonArc} - write the movement across the span, not a frozen snapshot.`
      : ""
  }
${subtleEntropyLine(packet, seed)}${
    recentJournal.length
      ? `\nRecent openings already used across other signs: ${
        recentJournal.join("; ")
      }. Start with a fresh angle and sentence shape.\n`
      : ""
  }
${lengthGuide} Normal sentence capitalisation. End cleanly.`;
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

  // Gentle moon-modulated temperature in a sane, grounded band (0.76..0.98)
  const jitter =
    ((hashStr(`${packet.period}:${packet.dateKey}:${sign.name}:temp`) % 9) -
      4) / 100;
  const temperature = Math.max(
    0.74,
    Math.min(0.98, 0.78 + (packet.moon.illum / 100) * 0.16 + jitter),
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
