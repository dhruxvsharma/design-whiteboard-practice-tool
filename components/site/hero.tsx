import { Button } from "@/components/button";
import { HeroDesk } from "./hero-desk";

export function Hero() {
  return (
    <section className="mat on-mat relative flex min-h-[max(100svh,60rem)] items-center justify-center overflow-hidden px-6 pb-44 pt-60 md:min-h-svh md:pb-40 md:pt-36">
      <div className="relative z-10 mx-auto max-w-[56rem] text-center">
        <h1 className="t-display">
          Practice the decisions <em>behind the design.</em>
        </h1>
        <p className="t-lead mx-auto mt-6 max-w-[34rem] text-on-mat-2">
          Make the call on real product problems, get critique on your
          reasoning, then see how designers at four levels would decide.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button href="/today" onMat size="lg">
            Start practicing
          </Button>
          <Button href="#loop" onMat variant="text" size="lg">
            How it works
          </Button>
        </div>
      </div>
      <HeroDesk />
    </section>
  );
}
