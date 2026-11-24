import Link from "next/link";
import { Button } from "@/components/button";

/** Floating pill nav (docs/design.md 9.2). */
export function SiteNav() {
  return (
    <header className="fixed left-1/2 top-3 z-50 w-[min(64rem,calc(100%-24px))] -translate-x-1/2">
      <nav
        aria-label="Main"
        className="shadow-float flex h-14 items-center justify-between rounded-pill bg-paper-raised/90 pl-6 pr-2 backdrop-blur-md"
      >
        <Link href="/" className="font-serif text-[24px] leading-none text-ink">
          Decision Gym
        </Link>
        <div className="hidden items-center gap-7 text-[15px] text-ink-2 md:flex">
          <a href="#loop" className="hover:text-ink">
            How it works
          </a>
          <a href="#perspectives" className="hover:text-ink">
            Perspectives
          </a>
        </div>
        <Button href="/today" size="md">
          Start free
        </Button>
      </nav>
    </header>
  );
}
