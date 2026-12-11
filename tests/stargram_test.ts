import { assert, assertEquals } from "$std/assert/mod.ts";
import { injectHumanPauses } from "../utils/typewriterPauses.ts";
import { buildPacket, buildSky } from "../utils/oracle/compose.ts";
import { buildPrompt } from "../utils/oracle/voice.ts";
import { ZODIAC_SIGNS } from "../utils/zodiac.ts";
import {
  ERISIAN_SLACK_DECREES,
  getErisianSlackDecree,
} from "../utils/oracle/slack.ts";
import tarot from "../data/oracle/tarot.json" with { type: "json" };
import hexagrams from "../data/oracle/hexagrams.json" with { type: "json" };
import runes from "../data/oracle/runes.json" with { type: "json" };

Deno.test("injectHumanPauses pauses directly after sentence punctuation, never after next letter", () => {
  const fixedRng = () => 0.5;
  const input = "First sentence. Second sentence! Third? Fourth.";
  const out = injectHumanPauses(input, {
    rng: fixedRng,
    sentenceMinMs: 500,
    sentenceSpreadMs: 200,
    clauseMinMs: 170,
    clauseSpreadMs: 100,
  });

  // Pause marker lands RIGHT after `.`, `!`, `?` and BEFORE the space + next capital letter
  assertEquals(
    out,
    "First sentence.^600 Second sentence!^600 Third?^600 Fourth.",
  );
});

Deno.test("injectHumanPauses never mutates HTML tags, inline styles, or HTML entities", () => {
  const fixedRng = () => 0;
  const html =
    `<span style="color: #b179ff; display: block;">Don&#039;t rush, Libra. It&apos;s fine!</span>\n` +
    `<span style="color: #00ff9d; display: block;">Next line.</span>`;
  const out = injectHumanPauses(html, {
    rng: fixedRng,
    sentenceMinMs: 500,
    sentenceSpreadMs: 0,
    clauseMinMs: 170,
    clauseSpreadMs: 0,
  });

  // Style colons & semicolons must stay untouched
  assert(out.includes('style="color: #b179ff; display: block;"'));
  assert(out.includes('style="color: #00ff9d; display: block;"'));
  // Entities stay intact
  assert(out.includes("Don&#039;t"));
  assert(out.includes("It&apos;s"));
  // Comma and sentence pauses land cleanly right after punctuation
  assert(out.includes("Don&#039;t rush,^170 Libra.^500 It&apos;s fine!"));
  // Paragraph-end pause is placed AFTER </span> and BEFORE \n (never before `<`)
  assert(out.includes("It&apos;s fine!</span>^500\n<span"));
  assert(!out.includes("^500<"));
  assert(!out.includes("^500&"));
});

Deno.test("injectHumanPauses skips decimals, domains, abbreviations, ellipses mid-dots, and trailing punctuation", () => {
  const fixedRng = () => 0;
  const input = "Check stargram.app at 3.14 with Dr. Smith... Then go. Done.";
  const out = injectHumanPauses(input, {
    rng: fixedRng,
    sentenceMinMs: 500,
    sentenceSpreadMs: 0,
  });

  assert(out.includes("stargram.app"));
  assert(out.includes("3.14"));
  assert(out.includes("Dr. Smith...^500 Then go.^500 Done."));
  assert(!out.endsWith("^500"));
});

Deno.test("buildPrompt varies across signs and periods without Alan Watts lock", async () => {
  const now = new Date("2026-12-08T15:33:00Z");
  const sky = buildSky(now);
  const libra = ZODIAC_SIGNS.find((s) => s.name === "libra")!;
  const scorpio = ZODIAC_SIGNS.find((s) => s.name === "scorpio")!;

  const dailyLibra = await buildPacket(sky, libra, "daily", now);
  const weeklyLibra = await buildPacket(sky, libra, "weekly", now);
  const monthlyLibra = await buildPacket(sky, libra, "monthly", now);
  const dailyScorpio = await buildPacket(sky, scorpio, "daily", now);

  const pDaily = buildPrompt(dailyLibra, libra, []);
  const pWeekly = buildPrompt(weeklyLibra, libra, []);
  const pMonthly = buildPrompt(monthlyLibra, libra, []);
  const pScorpio = buildPrompt(dailyScorpio, scorpio, []);

  // No Alan Watts / Cainer / Sagan prescription
  assert(!pDaily.includes("Alan Watts"));
  assert(!pDaily.includes("Jonathan Cainer"));
  assert(!pDaily.includes("Carl Sagan"));

  // Period labels match their period (no hardcoded TODAY in weekly/monthly)
  assert(pDaily.includes("Lead with the TODAY line"));
  assert(pWeekly.includes("Lead with the THIS WEEK line"));
  assert(!pWeekly.includes("Lead with the TODAY line"));
  assert(pMonthly.includes("Lead with the THIS MONTH line"));
  assert(!pMonthly.includes("Lead with the TODAY line"));

  // Distinct prompts across periods & signs
  assert(pDaily !== pWeekly);
  assert(pWeekly !== pMonthly);
  assert(pDaily !== pScorpio);

  // Unified clear voice without persona/prop complexity theater
  assert(!pDaily.includes("VOICE LENS -"));
  assert(!pDaily.includes("STRUCTURE -"));
  assert(!pDaily.includes("Draw your opening image from the world of"));
  assert(pDaily.includes("Quiet background note"));
});

Deno.test("oracle datasets (tarot, hexagrams, runes, slack) are complete, crisp, and clean", () => {
  assertEquals(tarot.length, 78);
  assertEquals(hexagrams.length, 64);
  assertEquals(runes.length, 24);
  assertEquals(ERISIAN_SLACK_DECREES.length, 23);

  for (const card of tarot) {
    assert(card.meaning.length >= 25 && card.meaning.length <= 145, card.name);
    assert(
      card.reversed.length >= 25 && card.reversed.length <= 145,
      card.name,
    );
    assert(
      !card.meaning.includes("Querent"),
      `Stale 1910 copy in ${card.name}`,
    );
    assert(!card.meaning.includes("—"), `Em dash in ${card.name}`);
    assert(!card.reversed.includes("—"), `Em dash in ${card.name} reversed`);
  }

  for (const hex of hexagrams) {
    assertEquals(
      hex.name,
      hex.name.trim(),
      `Leading/trailing whitespace in #${hex.number}`,
    );
    assert(hex.judgment.length >= 25 && hex.judgment.length <= 145, hex.name);
    assert(
      !hex.judgment.includes("superior man"),
      `Stale copy in #${hex.number}`,
    );
    assert(!hex.judgment.includes("—"), `Em dash in #${hex.number}`);
  }

  for (const rune of runes) {
    assert(rune.meaning.length >= 25 && rune.meaning.length <= 145, rune.name);
    assert(!rune.meaning.includes("—"), `Em dash in ${rune.name}`);
  }

  // Slack decree varies across periods/signs
  const d1 = getErisianSlackDecree(3192, 17, "daily", "libra", 42);
  const d2 = getErisianSlackDecree(3192, 17, "weekly", "libra", 42);
  const d3 = getErisianSlackDecree(3192, 17, "monthly", "scorpio", 42);
  assert(d1.length >= 25);
  assert(new Set([d1, d2, d3]).size >= 2);
});
