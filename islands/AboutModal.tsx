import { signal } from "@preact/signals";
import { ModalShell } from "../components/modal/ModalShell.tsx";
import { sounds } from "../utils/sounds.ts";
import { openKofiModal } from "./KofiModal.tsx";

/**
 * 🎸 About Modal Component
 *
 * Terminal-styled about card — CRT language with Hexbloop chromatic glow
 * and subtle torn-signal / glitch texture. Machinery (Escape, backdrop
 * close, scroll-lock, focus trap, animations) lives in ModalShell.
 *
 * Built by Pablo for SoftStack apps 🎸
 */

export const aboutModalOpen = signal(false);

export function openAboutModal() {
  aboutModalOpen.value = true;
}

export function closeAboutModal() {
  aboutModalOpen.value = false;
}

export function AboutModal() {
  return (
    <ModalShell
      open={aboutModalOpen.value}
      onClose={closeAboutModal}
      labelledby="about-modal-title"
      maxWidth="40rem"
      showClose={false}
    >
      <style>
        {`
          .about-shell {
            position: relative;
            background:
              radial-gradient(120% 75% at 18% 0%, rgba(168, 85, 247, 0.22) 0%, transparent 56%),
              radial-gradient(90% 65% at 88% 8%, rgba(236, 72, 153, 0.16) 0%, transparent 54%),
              radial-gradient(80% 60% at 50% 100%, rgba(0, 245, 255, 0.08) 0%, transparent 60%),
              rgba(7, 6, 15, 0.98);
            border-color: rgba(192, 132, 252, 0.72);
            box-shadow:
              0 0 0 1px rgba(0, 245, 255, 0.18),
              0 0 38px rgba(168, 85, 247, 0.34),
              0 0 76px rgba(236, 72, 153, 0.16),
              0 28px 90px rgba(0, 0, 0, 0.78),
              inset 0 1px 0 rgba(255, 254, 247, 0.12),
              inset 0 0 72px rgba(0, 0, 0, 0.62);
          }

          .about-chromatic {
            position: relative;
            color: #fffef7;
            text-shadow:
              -2px 0 0 rgba(0, 245, 255, 0.78),
              2px 0 0 rgba(236, 72, 153, 0.78),
              0 0 22px rgba(168, 85, 247, 0.55);
          }

          .about-chromatic::before,
          .about-chromatic::after {
            content: attr(data-text);
            position: absolute;
            inset: 0;
            pointer-events: none;
            opacity: 0;
          }

          .about-chromatic::before {
            color: #00f5ff;
            clip-path: polygon(0 14%, 100% 14%, 100% 42%, 0 42%);
            animation: aboutGlitchSliceA 6.4s steps(2, end) infinite;
          }

          .about-chromatic::after {
            color: #ff69b4;
            clip-path: polygon(0 58%, 100% 58%, 100% 82%, 0 82%);
            animation: aboutGlitchSliceB 6.4s steps(2, end) infinite;
          }

          @keyframes aboutGlitchSliceA {
            0%, 91%, 100% { opacity: 0; transform: translate3d(0, 0, 0); }
            92% { opacity: 0.85; transform: translate3d(-4px, -1px, 0); }
            94% { opacity: 0.7; transform: translate3d(3px, 1px, 0); }
            96% { opacity: 0; transform: translate3d(0, 0, 0); }
          }

          @keyframes aboutGlitchSliceB {
            0%, 92%, 100% { opacity: 0; transform: translate3d(0, 0, 0); }
            93% { opacity: 0.85; transform: translate3d(4px, 1px, 0); }
            95% { opacity: 0.65; transform: translate3d(-3px, 0, 0); }
            97% { opacity: 0; transform: translate3d(0, 0, 0); }
          }

          .about-torn-edge {
            position: relative;
            height: 12px;
            width: 100%;
            overflow: hidden;
          }

          .about-torn-card {
            position: relative;
            background: linear-gradient(
              155deg,
              rgba(168, 85, 247, 0.13) 0%,
              rgba(17, 13, 30, 0.88) 55%,
              rgba(236, 72, 153, 0.08) 100%
            );
            border: 2px solid rgba(196, 181, 253, 0.34);
            box-shadow:
              inset 0 1px 0 rgba(255, 254, 247, 0.08),
              0 8px 24px rgba(0, 0, 0, 0.42);
          }

          .about-torn-card::before {
            content: "";
            position: absolute;
            top: 0;
            left: 10%;
            right: 10%;
            height: 1px;
            background: linear-gradient(
              90deg,
              transparent,
              rgba(0, 245, 255, 0.55),
              rgba(236, 72, 153, 0.55),
              transparent
            );
            pointer-events: none;
          }

          .about-kofi-btn {
            background: linear-gradient(
              135deg,
              rgba(236, 72, 153, 0.24) 0%,
              rgba(168, 85, 247, 0.28) 55%,
              rgba(0, 245, 255, 0.18) 100%
            );
            border-color: rgba(244, 114, 182, 0.78);
            color: #fffef7;
            box-shadow:
              -2px 0 14px rgba(0, 245, 255, 0.22),
              2px 0 16px rgba(236, 72, 153, 0.32),
              inset 0 1px 0 rgba(255, 254, 247, 0.22);
          }

          .about-kofi-btn:hover {
            box-shadow:
              -3px 0 18px rgba(0, 245, 255, 0.38),
              3px 0 22px rgba(236, 72, 153, 0.48),
              inset 0 1px 0 rgba(255, 254, 247, 0.3);
          }

          .about-close-pill {
            background: rgba(196, 181, 253, 0.14);
            color: #fffef7;
            border: 1.5px solid rgba(196, 181, 253, 0.35);
            transition:
              transform 150ms cubic-bezier(0.34, 1.8, 0.64, 1),
              background-color 150ms ease,
              border-color 150ms ease;
          }

          .about-close-pill:hover {
            transform: scale(1.1);
            background: rgba(236, 72, 153, 0.28);
            border-color: rgba(244, 114, 182, 0.75);
          }

          .about-close-pill:active {
            transform: scale(0.88);
          }

          @media (prefers-reduced-motion: reduce) {
            .about-chromatic::before,
            .about-chromatic::after {
              animation: none;
              display: none;
            }
          }
        `}
      </style>

      {/* Terminal shell */}
      <div class="about-shell border-[3px] sm:border-4 rounded-[20px] sm:rounded-3xl overflow-hidden">
        {/* Terminal title bar */}
        <div
          class="flex items-center gap-3 px-4 sm:px-6 py-3 border-b-2"
          style="border-color: rgba(196, 181, 253, 0.24); background: rgba(4, 3, 10, 0.92);"
        >
          <div class="flex gap-2 items-center">
            <button
              type="button"
              onClick={() => {
                sounds.click();
                closeAboutModal();
              }}
              onMouseEnter={() => sounds.hover()}
              class="w-3 h-3 rounded-full bg-[#ff5f56] transition-all hover:scale-125 hover:shadow-[0_0_8px_#ff5f56] active:scale-90 focus:outline-none cursor-pointer"
              title="Close modal"
              aria-label="Close about dialog"
            />
            <button
              type="button"
              onClick={() => {
                sounds.click();
                closeAboutModal();
              }}
              onMouseEnter={() => sounds.hover()}
              class="w-3 h-3 rounded-full bg-[#ffbd2e] transition-all hover:scale-125 hover:shadow-[0_0_8px_#ffbd2e] active:scale-90 focus:outline-none cursor-pointer"
              title="Close modal"
              aria-label="Close about dialog"
            />
            <span class="w-3 h-3 rounded-full bg-[#27c93f] opacity-65" />
          </div>
          <div
            class="flex-1 text-xs sm:text-sm font-mono tracking-[0.16em] uppercase truncate"
            style="color: #d8b4fe;"
          >
            ~/cosmic/about.txt
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.click();
              closeAboutModal();
            }}
            onMouseEnter={() => sounds.hover()}
            class="about-close-pill w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-lg leading-none font-mono font-bold cursor-pointer"
            aria-label="Close about dialog"
          >
            ✕
          </button>
        </div>

        {/* Terminal content */}
        <div class="relative z-10 p-5 sm:p-7 space-y-5 font-mono">
          {/* Hero block with chromatic aberration */}
          <div class="space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="about-modal-title"
                data-text="STARGRAM"
                class="about-chromatic text-2xl sm:text-3xl font-black tracking-[0.22em] uppercase leading-none"
              >
                STARGRAM
              </h2>
              <span
                class="px-2.5 py-1 rounded-md border text-[10px] uppercase tracking-[0.2em]"
                style="color: #74fba4; border-color: rgba(116, 251, 164, 0.35); background: rgba(0, 255, 65, 0.07);"
              >
                1:33AM RITE · LIVE SKY
              </span>
            </div>
            <p
              class="text-xs sm:text-sm leading-relaxed"
              style="color: rgba(255, 254, 247, 0.86);"
            >
              <span style="color: #74fba4;" aria-hidden="true">$</span>{" "}
              Computed planetary ephemeris, geomagnetic weather, and occult omen
              pulls — printed straight to phosphor.
            </p>
          </div>

          {/* Torn-signal jagged divider */}
          <div class="about-torn-edge" aria-hidden="true">
            <svg
              viewBox="0 0 600 14"
              preserveAspectRatio="none"
              class="w-full h-full block"
            >
              <polyline
                fill="none"
                stroke="rgba(0, 245, 255, 0.42)"
                stroke-width="1.5"
                points="0,8 22,4 44,10 68,5 94,11 118,4 146,9 172,3 204,10 232,5 266,11 294,4 328,9 356,3 388,10 416,5 448,11 478,4 512,9 544,4 574,10 600,6"
                transform="translate(-1.5, 0)"
              />
              <polyline
                fill="none"
                stroke="rgba(236, 72, 153, 0.48)"
                stroke-width="1.5"
                points="0,8 22,4 44,10 68,5 94,11 118,4 146,9 172,3 204,10 232,5 266,11 294,4 328,9 356,3 388,10 416,5 448,11 478,4 512,9 544,4 574,10 600,6"
                transform="translate(1.5, 0)"
              />
              <polyline
                fill="none"
                stroke="rgba(255, 254, 247, 0.35)"
                stroke-width="1"
                points="0,8 22,4 44,10 68,5 94,11 118,4 146,9 172,3 204,10 232,5 266,11 294,4 328,9 356,3 388,10 416,5 448,11 478,4 512,9 544,4 574,10 600,6"
              />
            </svg>
          </div>

          {/* Two-column editorial cards */}
          <div class="grid gap-3.5 sm:grid-cols-2">
            <div class="about-torn-card rounded-2xl p-4 space-y-2">
              <p
                class="text-[10px] font-bold uppercase tracking-[0.24em]"
                style="color: #f472b6;"
              >
                THE ENGINE
              </p>
              <p
                class="text-xs leading-relaxed"
                style="color: rgba(255, 254, 247, 0.84);"
              >
                Real orbital positions, lunar arcs, NOAA solar flux, and a
                seeded four-fold draw (Tarot, I Ching, Elder Futhark, Erisian
                Slack). Cast once per cycle — same sky for everyone.
              </p>
            </div>

            <div class="about-torn-card rounded-2xl p-4 space-y-2">
              <p
                class="text-[10px] font-bold uppercase tracking-[0.24em]"
                style="color: #67e8f9;"
              >
                THE SIGNAL
              </p>
              <p
                class="text-xs leading-relaxed"
                style="color: rgba(255, 254, 247, 0.84);"
              >
                Free, local-friendly, zero accounts, zero ad-tech. Copy any
                reading as plain terminal text or export a glowing CRT card as
                PNG.
              </p>
            </div>
          </div>

          {/* Telemetry strip */}
          <div
            class="px-3.5 py-2.5 rounded-xl border border-dashed flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em]"
            style="border-color: rgba(196, 181, 253, 0.28); background: rgba(0, 0, 0, 0.45); color: rgba(216, 180, 254, 0.85);"
          >
            <span>EPHEMERIS · MOON · NOAA · JPL</span>
            <span style="color: #74fba4;">SIGNAL :: OPEN</span>
          </div>

          {/* Footer */}
          <div
            class="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t"
            style="border-color: rgba(196, 181, 253, 0.2);"
          >
            <p
              class="text-xs tracking-[0.08em]"
              style="color: rgba(255, 254, 247, 0.7);"
            >
              Made by Pablo in Melbourne 🎸
            </p>
            <button
              type="button"
              onClick={() => {
                sounds.click();
                closeAboutModal();
                openKofiModal();
              }}
              onMouseEnter={() => sounds.hover()}
              class="about-kofi-btn inline-flex items-center gap-2 px-4 py-2 min-h-[44px] border-2 rounded-xl font-mono font-bold text-xs sm:text-sm tracking-[0.06em] transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              ☕ Buy me a coffee
            </button>
          </div>
        </div>

        {/* CRT scanlines overlay */}
        <div
          class="absolute inset-0 pointer-events-none rounded-[20px] sm:rounded-3xl"
          style="background: repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.03) 1px, transparent 1px, transparent 2px); opacity: 0.35;"
        />
      </div>

      {/* Footer hint */}
      <div class="text-center mt-3.5">
        <p
          class="text-xs font-mono"
          style="color: rgba(216, 180, 254, 0.72);"
        >
          Tap outside or press ESC to close
        </p>
      </div>
    </ModalShell>
  );
}
