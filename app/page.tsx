import { Surface } from "@/components/surface";
import { FeatureBento } from "@/components/site/feature-bento";
import { Hero } from "@/components/site/hero";
import { HowItWorks } from "@/components/site/how-it-works";
import { Closing } from "@/components/site/closing";
import { Faq } from "@/components/site/faq";
import { BriefLibrary } from "@/components/site/brief-library";
import { PracticeBento } from "@/components/site/practice-bento";
import { SiteNav } from "@/components/site/nav";

export default function Home() {
  return (
    <Surface value="site" className="site-v2">
      <SiteNav />
      <main>
        <Hero />

        {/* Tucked 2px under the hero, which ends in this same colour, so the
            hero's edge (on a fractional pixel) never shows as a seam. */}
        <div className="relative -mt-[2px] bg-[#fafaf9]">
          <FeatureBento />
          <HowItWorks />
          <PracticeBento />
          <BriefLibrary />
          <Faq />
          <Closing />
        </div>
      </main>
    </Surface>
  );
}
