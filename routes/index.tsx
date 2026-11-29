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
        style="background: linear-gradient(135deg, #0a0a0a 0%, #151515 50%, #0a0a0a 100%);"
      >
        {/* Animated canvas background */}
        <BackgroundCanvas />

        <div class="relative z-10 flex flex-col flex-1 min-h-0 w-full">
          <h1 class="sr-only">Stargram — The Hyperdimensional Horoscope Terminal</h1>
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
