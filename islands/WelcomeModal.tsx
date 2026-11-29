import { useEffect } from "preact/hooks";
import { signal } from "@preact/signals";
import { sounds } from "../utils/sounds.ts";
import { useModalShell } from "../components/modal/useModalShell.ts";

/**
 * ✨ Terminal-styled Welcome Modal
 * First-open modal with cosmic CRT terminal aesthetic.
 *
 * Custom skeleton on the chassis useModalShell hook (the escape hatch):
 * keeps the unique CRT terminal-in/out animations, scanlines, and
 * no-backdrop-dismiss behavior while the hook owns Escape, scroll-lock,
 * focus trap, and the close-out clock.
 */

// Global signal for modal state
export const welcomeModalOpen = signal(false);

// Check if user has seen welcome before
const WELCOME_SEEN_KEY = "stargram-welcome-seen";

export function checkWelcomeStatus() {
  if (typeof localStorage !== "undefined") {
    const seen = localStorage.getItem(WELCOME_SEEN_KEY);
    if (!seen) {
      welcomeModalOpen.value = true;
    }
  }
}

export function WelcomeModal() {
  const isOpen = welcomeModalOpen.value;

  const shell = useModalShell({
    open: isOpen,
    onClose: () => {
      welcomeModalOpen.value = false;
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(WELCOME_SEEN_KEY, "true");
      }
    },
  });

  const handleStart = () => {
    sounds.openPortal();
    shell.requestClose();
  };

  // The hook owns Escape-to-close; this listener only adds the click sound.
  useEffect(() => {
    if (!isOpen) return;
    const clickOnEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") sounds.click();
    };
    document.addEventListener("keydown", clickOnEscape);
    return () => document.removeEventListener("keydown", clickOnEscape);
  }, [isOpen]);

  if (!shell.mounted) return null;

  return (
    <>
      {/* Backdrop (no click-to-dismiss — the button or Escape closes) */}
      <div
        ref={shell.backdropRef}
        class="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto px-3 sm:px-4"
        style="background: rgba(10, 10, 14, 0.92); backdrop-filter: blur(18px); padding-top: max(1rem, env(safe-area-inset-top)); padding-bottom: max(1rem, env(safe-area-inset-bottom));"
        role="presentation"
      >
        {/* Terminal Modal */}
        <div
          ref={shell.dialogRef}
          class={`relative w-full max-w-2xl my-auto terminal-modal ${
            shell.closing ? "animate-terminal-out" : "animate-terminal-in"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to Stargram"
          tabindex={-1}
        >
          {/* Terminal shell */}
          <div
            class="border-[3px] sm:border-4 rounded-[18px] sm:rounded-3xl overflow-y-auto"
            style="background: rgba(2, 4, 12, 0.98); border-color: #8B5CF6; box-shadow: 0 0 45px rgba(139, 92, 246, 0.3), 0 25px 90px rgba(0,0,0,0.7), inset 0 0 80px rgba(0,0,0,0.6);"
          >
            {/* Terminal title bar */}
            <div
              class="flex items-center gap-3 px-6 py-3 border-b-3"
              style="border-color: rgba(139, 92, 246, 0.3); background: rgba(0, 0, 0, 0.9);"
            >
              <div class="flex gap-0.5 items-center">
                <button
                  type="button"
                  onClick={handleStart}
                  onMouseEnter={() => sounds.hover()}
                  class="w-9 h-9 -m-1.5 flex items-center justify-center rounded-full transition-all hover:scale-110 active:scale-90 cursor-pointer"
                  title="Close welcome"
                  aria-label="Close welcome dialog"
                >
                  <span class="w-3 h-3 rounded-full bg-[#ff5f56]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleStart}
                  onMouseEnter={() => sounds.hover()}
                  class="w-9 h-9 -m-1.5 flex items-center justify-center rounded-full transition-all hover:scale-110 active:scale-90 cursor-pointer"
                  title="Close welcome"
                  aria-label="Close welcome dialog"
                >
                  <span class="w-3 h-3 rounded-full bg-[#ffbd2e]" aria-hidden="true" />
                </button>
                <span class="w-9 h-9 -m-1.5 flex items-center justify-center" aria-hidden="true">
                  <span class="w-3 h-3 rounded-full bg-[#27c93f] opacity-60" />
                </span>
              </div>
              <div
                class="text-sm font-mono tracking-wider uppercase"
                style="color: #c4b5fd;"
              >
                ~/cosmic/welcome.sh
              </div>
            </div>

            {/* Terminal content */}
            <div class="p-4 sm:p-8 space-y-5 sm:space-y-6">
              {/* ASCII Title */}
              <pre
                aria-hidden="true"
                class="font-mono text-center text-[5px] min-[390px]:text-[5.7px] sm:text-sm leading-tight mb-3 sm:mb-4 overflow-hidden"
                style="color: #c4b5fd; text-shadow: 0 0 12px rgba(139, 92, 246, 0.6);"
              >{`
███████╗████████╗ █████╗ ██████╗  ██████╗ ██████╗  █████╗ ███╗   ███╗
██╔════╝╚══██╔══╝██╔══██╗██╔══██╗██╔════╝ ██╔══██╗██╔══██╗████╗ ████║
███████╗   ██║   ███████║██████╔╝██║  ███╗██████╔╝███████║██╔████╔██║
╚════██║   ██║   ██╔══██║██╔══██╗██║   ██║██╔══██╗██╔══██║██║╚██╔╝██║
███████║   ██║   ██║  ██║██║  ██║╚██████╔╝██║  ██║██║  ██║██║ ╚═╝ ██║
╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝
              `}</pre>

              <div class="space-y-4 font-mono">
                <p class="text-sm" style="color: #ddd6fe;">
                  <span style="color: #4ade80;" aria-hidden="true">$</span>{" "}
                  Horoscopes that look as good as they read
                </p>

                {/* AI-Free Badge */}
                <div
                  class="p-4 border-2 rounded-xl"
                  style="background: rgba(139, 92, 246, 0.14); border-color: rgba(196, 181, 253, 0.35);"
                >
                  <p
                    class="text-sm font-bold text-center"
                    style="color: #f472b6;"
                  >
                    COMPUTED, NOT SCRAPED
                  </p>
                  <p
                    class="text-xs text-center mt-2"
                    style="color: #ddd6fe;"
                  >
                    Real planetary math, divined nightly at 1:33am.<br />
                    One reading per day. Same sky for everyone.
                  </p>
                </div>

                {/* Features as terminal commands */}
                <div class="space-y-2 text-xs sm:text-sm">
                  <p style="color: #c4b5fd;">
                    <span style="color: #4ade80;" aria-hidden="true">{">"}</span>{" "}
                    Pick your sign (daily/weekly/monthly)
                  </p>
                  <p style="color: #c4b5fd;">
                    <span style="color: #4ade80;" aria-hidden="true">{">"}</span>{" "}
                    Watch cosmic typewriter effect
                  </p>
                  <p style="color: #c4b5fd;">
                    <span style="color: #4ade80;" aria-hidden="true">{">"}</span>{" "}
                    Get random lucky numbers + vibes
                  </p>
                </div>

                {/* Action button */}
                <button
                  type="button"
                  onClick={handleStart}
                  onMouseEnter={() => sounds.hover()}
                  class="w-full min-h-[52px] px-5 sm:px-6 py-4 border-3 rounded-xl font-mono font-bold text-sm sm:text-base transition-all hover:scale-105 active:scale-95"
                  style="background: rgba(109, 40, 217, 0.55); color: #f5f3ff; border-color: #c4b5fd; box-shadow: 0 0 16px rgba(139, 92, 246, 0.4);"
                  aria-label="Start exploring horoscopes"
                >
                  <span style="color: #4ade80;" aria-hidden="true">{">"}</span>{" "}CHECK THE STARS
                </button>

                {/* Footer */}
                <p
                  class="text-center text-xs"
                  style="color: #c4b5fd;"
                >
                  Quick. Free. Yours.
                </p>
              </div>
            </div>
          </div>

          {/* CRT scanlines overlay */}
          <div class="terminal-scanlines" />
        </div>
      </div>

      <style>
        {`
          @keyframes terminal-in {
            0% {
              opacity: 0;
              transform: scale(0.95) translateY(20px);
              filter: brightness(1.5);
            }
            100% {
              opacity: 1;
              transform: scale(1) translateY(0);
              filter: brightness(1);
            }
          }

          @keyframes terminal-out {
            0% {
              opacity: 1;
              transform: scale(1);
            }
            100% {
              opacity: 0;
              transform: scale(0.98);
            }
          }

          .animate-terminal-in {
            animation: terminal-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          }

          .animate-terminal-out {
            animation: terminal-out 0.3s ease-out forwards;
          }

          .terminal-modal {
            position: relative;
            /* Exit timing — the hook reads this token off the card. */
            --charm-modal-close-ms: 300ms;
          }

          .terminal-modal:focus {
            outline: none;
          }

          .terminal-scanlines {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background: repeating-linear-gradient(
              0deg,
              rgba(255, 255, 255, 0.03),
              rgba(255, 255, 255, 0.03) 1px,
              transparent 1px,
              transparent 2px
            );
            opacity: 0.3;
            border-radius: 1.5rem;
          }
        `}
      </style>
    </>
  );
}
