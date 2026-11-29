import { Head } from "$fresh/runtime.ts";

export default function Error500() {
  return (
    <>
      <Head>
        <title>Cloud cover | Stargram</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main
        id="main-content"
        class="min-h-[100dvh] flex items-center justify-center px-4 py-8 font-mono"
        style="background: var(--color-base, #0a0a0a); color: var(--color-text, #faf9f6)"
      >
        <div
          class="max-w-md w-full flex flex-col items-center text-center gap-4 p-8 border-4 rounded-3xl shadow-brutal-xl"
          style="border-color: var(--color-border, #a855f7); background-color: var(--color-secondary, #1a1a1a)"
        >
          <p class="text-sm tracking-widest" style="color: #c4b5fd">
            SIGNAL ROOM · 500
          </p>
          <h1 class="text-4xl font-black">Cloud cover.</h1>
          <p style="color: #e9e4f8">
            The sky chart flickered for a beat. Reload or tune back to the main
            terminal.
          </p>
          <a
            href="/"
            class="mt-2 inline-flex items-center justify-center min-h-[46px] px-6 py-3 border-4 rounded-2xl font-black transition-all hover:scale-105 active:scale-95"
            style="background-color: #6d28d9; border-color: #c4b5fd; color: #faf9f6"
          >
            Back to Stargram
          </a>
        </div>
      </main>
    </>
  );
}
