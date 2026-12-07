// ===================================================================
// TYPEWRITER PAUSES — Exact post-punctuation pause injection for typed.js
// ===================================================================
// typed.js natively supports `^<ms>` pause markers inside strings. Using them
// avoids the MutationObserver + stop() off-by-one bug: typed.js schedules its
// next character timer *before* MutationObserver microtasks run, so stop()
// always let the first letter of the next sentence sneak out before pausing.
//
// Invariant for typed.js HTML mode:
//   typed.js strips `^<ms>` and then immediately calls keepTyping(t, s, 1)
//   without re-running typeHtmlChars(). Therefore the character IMMEDIATELY
//   after `^<ms>` MUST be a plain text character (specifically whitespace like
//   " " or "\n") — NEVER `<` or `&`.

const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "st",
  "jr",
  "sr",
  "prof",
  "vs",
  "etc",
  "fig",
  "no",
  "vol",
]);

function isAbbreviation(text: string, dotIndex: number): boolean {
  let start = dotIndex - 1;
  while (start >= 0 && /[A-Za-z]/.test(text[start])) {
    start--;
  }
  const word = text.slice(start + 1, dotIndex).toLowerCase();
  if (!word) return false;
  if (ABBREVIATIONS.has(word)) return true;
  // Single-letter initials like "e.g." or "J. K."
  if (word.length === 1 && (start < 0 || !/[A-Za-z]/.test(text[start]))) {
    return true;
  }
  return false;
}

export interface PauseOptions {
  /** Random source in [0, 1); injectable for deterministic tests. */
  rng?: () => number;
  /** Minimum / range in ms for sentence endings (. ? !) */
  sentenceMinMs?: number;
  sentenceSpreadMs?: number;
  /** Minimum / range in ms for clause boundaries (, ; :) */
  clauseMinMs?: number;
  clauseSpreadMs?: number;
}

/**
 * Inject `^<ms>` pause directives right after sentence and clause punctuation,
 * strictly before whitespace so typed.js pauses ON the punctuation mark and
 * never leaks the first character of the next sentence or splits an HTML tag.
 */
export function injectHumanPauses(
  input: string,
  options: PauseOptions = {},
): string {
  if (!input) return input;

  const rng = options.rng ?? Math.random;
  const sentenceMin = options.sentenceMinMs ?? 500;
  const sentenceSpread = options.sentenceSpreadMs ?? 240;
  const clauseMin = options.clauseMinMs ?? 170;
  const clauseSpread = options.clauseSpreadMs ?? 110;

  // Tokenize into HTML tags (<...>), HTML entities (&...;), and plain text.
  // Tags and entities are preserved verbatim so style attributes (`color: ...;`)
  // and escaped characters (`&#039;`, `&quot;`) are never touched.
  const tokens = input.match(/<[^>]+>|&[A-Za-z0-9#]+;|[^<&]+/g);
  if (!tokens) return input;

  const isTag = (t: string) => t.startsWith("<");
  const isEntity = (t: string) => t.startsWith("&") && t.endsWith(";");

  // Check whether any visible non-whitespace text appears after token index `idx`
  // (so we don't pause at the very end of the entire reading).
  const hasVisibleTextAfter = (idx: number): boolean => {
    for (let k = idx + 1; k < tokens.length; k++) {
      const tok = tokens[k];
      if (isTag(tok)) continue;
      if (isEntity(tok) || /\S/.test(tok)) return true;
    }
    return false;
  };

  // Find whether a closing-tag sequence immediately after `idx` is followed by
  // a whitespace-leading text token (e.g., `</span>\n<span>Next`) so paragraph
  // endings also get a clean beat right after the final period, with `^<ms>`
  // safely placed AFTER `</span>` and BEFORE `\n`.
  const paragraphPauseTargets = new Map<number, number>();

  const out: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];

    // If a previous text token ended a sentence right before closing tags,
    // prepend the deferred pause right before the whitespace of this token.
    const deferredPause = paragraphPauseTargets.get(i);
    if (isTag(tok) || isEntity(tok)) {
      out.push(tok);
      continue;
    }

    let rewritten = "";
    if (deferredPause && /^\s/.test(tok)) {
      rewritten += `^${deferredPause}`;
    }

    let j = 0;
    while (j < tok.length) {
      const ch = tok[j];

      // Sentence end: `.`, `?`, `!`, or ellipsis `...`, optionally followed by
      // closing quote/paren like `."` or `!)`
      if (ch === "." || ch === "?" || ch === "!") {
        // Consume consecutive dots/bangs/questions as one punctuation cluster
        // (e.g. `...`, `?!`, `!!`) so we only pause once after the cluster.
        let end = j + 1;
        while (
          end < tok.length &&
          (tok[end] === "." || tok[end] === "?" || tok[end] === "!")
        ) {
          end++;
        }
        const cluster = tok.slice(j, end);
        const isSingleDot = cluster === ".";

        // Include immediate closing quote/bracket if present (`."`, `?)`, `!]`)
        let closeEnd = end;
        while (closeEnd < tok.length && /["')\]]/.test(tok[closeEnd])) {
          closeEnd++;
        }

        const nextChar = tok[closeEnd];
        const hasMoreInToken = closeEnd < tok.length &&
          /\S/.test(tok.slice(closeEnd));
        const hasMoreLater = hasMoreInToken || hasVisibleTextAfter(i);

        // Case 1: punctuation followed directly by whitespace inside this text
        // token (standard mid-paragraph sentence boundary). Excludes decimals
        // (`2026.08`), domains (`stargram.app`), and common abbreviations.
        if (
          nextChar !== undefined &&
          /\s/.test(nextChar) &&
          hasMoreLater &&
          !(isSingleDot && isAbbreviation(tok, j))
        ) {
          const pauseMs = Math.round(sentenceMin + rng() * sentenceSpread);
          rewritten += tok.slice(j, closeEnd) + `^${pauseMs}`;
          j = closeEnd;
          continue;
        }

        // Case 2: punctuation at the very end of this text token, followed by
        // optional closing quote entities (`&quot;`, `&#039;`) and/or closing
        // HTML tag(s) and then a whitespace token (e.g. `</span>\n<span>` or
        // `&quot; Next`) with more visible text after. Defer `^<ms>` to right
        // before the whitespace so the char immediately after `^<ms>` is
        // whitespace (never `<` or `&`).
        if (
          closeEnd === tok.length &&
          hasVisibleTextAfter(i) &&
          !(isSingleDot && isAbbreviation(tok, j))
        ) {
          let k = i + 1;
          while (
            k < tokens.length &&
            (/^<\/[^>]+>$/.test(tokens[k]) ||
              tokens[k] === "&quot;" ||
              tokens[k] === "&#039;" ||
              tokens[k] === "&apos;")
          ) {
            k++;
          }
          if (
            k < tokens.length &&
            !isTag(tokens[k]) &&
            !isEntity(tokens[k]) &&
            /^\s/.test(tokens[k])
          ) {
            const pauseMs = Math.round(sentenceMin + rng() * sentenceSpread);
            paragraphPauseTargets.set(k, pauseMs);
          }
        }

        rewritten += tok.slice(j, closeEnd);
        j = closeEnd;
        continue;
      }

      // Clause punctuation: `,`, `;`, `:` followed by whitespace + more text
      if (ch === "," || ch === ";" || ch === ":") {
        const nextChar = tok[j + 1];
        const hasMoreInToken = j + 1 < tok.length &&
          /\S/.test(tok.slice(j + 1));
        if (
          nextChar !== undefined &&
          /\s/.test(nextChar) &&
          (hasMoreInToken || hasVisibleTextAfter(i))
        ) {
          const pauseMs = Math.round(clauseMin + rng() * clauseSpread);
          rewritten += ch + `^${pauseMs}`;
          j++;
          continue;
        }
      }

      rewritten += ch;
      j++;
    }

    out.push(rewritten);
  }

  return out.join("");
}
