import { Button } from "@/components/button";

/** Honest placeholder for sections that are not built yet. */
export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h1 className="app-title">{title}</h1>
      <p className="app-body mt-2 max-w-[32rem] text-ink-2">{text}</p>
      <div className="mt-8">
        <Button href="/today" variant="secondary">
          Practice a Drill
        </Button>
      </div>
    </>
  );
}
