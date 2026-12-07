import { Head } from "$fresh/runtime.ts";
import HomeIsland from "../islands/HomeIsland.tsx";
import BackgroundCanvas from "../islands/BackgroundCanvas.tsx";
import { WelcomeModal } from "../islands/WelcomeModal.tsx";
import WelcomeChecker from "../islands/WelcomeChecker.tsx";
import { StructuredData } from "../components/StructuredData.tsx";

export default function Home() {
  return (
    <>
      <Head>
        <link rel="canonical" href="https://stargram.app/" />
        <StructuredData />
      </Head>
      <div
        class="h-[100dvh] w-full flex flex-col relative overflow-hidden"
        style="background: radial-gradient(85% 65% at 18% 12%, rgba(139, 92, 246, 0.16) 0%, transparent 58%), radial-gradient(75% 60% at 84% 84%, rgba(236, 72, 153, 0.12) 0%, transparent 56%), radial-gradient(60% 50% at 50% 50%, rgba(0, 245, 255, 0.04) 0%, transparent 65%), #07060d;"
      >
        {/* Animated canvas background */}
        <BackgroundCanvas />

        <div class="relative z-10 flex flex-col flex-1 min-h-0 w-full">
          <h1 class="sr-only">
            Stargram — The Hyperdimensional Horoscope Terminal
          </h1>
          {/* Global atmospheric effects removed for crisper terminal */}

          {/* Check if first visit and show welcome */}
          <WelcomeChecker />

          {/* First-visit welcome modal */}
          <WelcomeModal />

          {/* Main interactive content */}
          <HomeIsland />
        </div>
      </div>
    </>
  );
}
