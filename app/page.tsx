import { Button } from "@/components/button";
import { GivesUp, Optimizes } from "@/components/highlight";
import { Surface } from "@/components/surface";
import { Hero } from "@/components/site/hero";
import { LoopRow } from "@/components/site/loop-row";
import { SiteNav } from "@/components/site/nav";
import { Perspectives } from "@/components/site/perspectives";

export default function Home() {
  return (
    <Surface value="site">
      <SiteNav />
      <main>
        <Hero />

        <div className="sheet-over-mat">
          <section className="py-24 md:py-40">
            <div className="mx-auto max-w-[40rem] px-6">
              <h2 className="t-h1">Judgment is the skill left to practice.</h2>
              <p className="t-lead mt-8 text-ink-2">
                Every product decision{" "}
                <Optimizes>optimizes for something</Optimizes> and{" "}
                <GivesUp>gives something up</GivesUp>. Most designers never
                practice naming both. Here you make the call first, then see
                how the reasoning looks at every level.
              </p>
            </div>
          </section>

          <section id="loop" className="scroll-mt-24 pb-24 md:pb-40">
            <div className="mx-auto max-w-[70rem] px-6">
              <h2 className="t-h2 mx-auto max-w-[30rem] text-center">
                Attempt, critique, compare, learn. Then try again.
              </h2>
              <div className="mx-auto mt-28 max-w-[56rem] md:mt-40">
                <LoopRow />
              </div>
            </div>
          </section>

          <section
            id="perspectives"
            className="grid-paper scroll-mt-4 py-24 md:py-40"
          >
            <div className="mx-auto max-w-[56rem] px-6">
              <h2 className="t-h1 max-w-[36rem]">
                Same problem. Four ways of thinking.
              </h2>
              <Perspectives />
            </div>
          </section>

          <section className="py-24 md:py-40">
            <div className="mx-auto max-w-[40rem] px-6">
              <h2 className="t-h1">Make your first call.</h2>
              <p className="t-lead mt-6 text-ink-2">
                Three minutes, one decision, and a clear look at what it gave up.
              </p>
              <div className="mt-9">
                <Button href="/today" size="lg">
                  Start practicing
                </Button>
              </div>
            </div>
          </section>

          <footer className="border-t border-hairline py-10">
            <div className="mx-auto flex max-w-[70rem] items-center justify-between px-6 t-small text-ink-2">
              <span>Design Decision Gym</span>
              <span>Working title</span>
            </div>
          </footer>
        </div>
      </main>
    </Surface>
  );
}
