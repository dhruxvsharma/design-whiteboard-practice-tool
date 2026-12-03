# Design Decision Gym

**Practice the whiteboard round before the real one.**

A practice tool for product designers getting ready for design interviews. Take a real prompt, question an AI
interviewer, sketch your answer, and get critique on your reasoning, not your pixels.

![The landing page: a tablet on a cutting mat showing "Practice the whiteboard round before the real one"](docs/images/hero.webp)

> A working prototype. "Design Decision Gym" is a working title.

## Why

The whiteboard round is hard to rehearse alone. A list of prompts doesn't push back, hold information until you
ask for it, or tell you where your argument was thin. This does those three things.

## How a round works

1. **Question the brief.** Every brief leaves things out on purpose. Ask the interviewer, by typing or by voice,
   until you know who you're designing for.
2. **Make the call.** Pick a user, sketch on the canvas or upload a photo of paper, and write what you're
   optimizing for and what you're giving up.
3. **See it marked up.** Get critique on your reasoning, then compare how the same problem could be framed at
   Junior, Mid, Senior and Lead.

**Interview mode** runs a strict clock with no pausing and no hints. **Practice mode** gives hints one at a time,
and the timer is only a guide.

## What's inside

| | |
| --- | --- |
| **8 briefs** | Consumer, B2B, fintech and marketplace problems, 30 to 45 minutes each |
| **AI interviewer** | Answers from facts the brief holds back, with voice input and read-aloud |
| **Critique** | Problem framing, prioritization, tradeoffs, communication and feasibility, scored 1 to 5, plus the one thing to fix first |
| **Level comparisons** | Your answer beside Junior to Lead framings, row by row, and a tradeoff map |
| **Decision cards** | What you decided, what it optimized for and what it gave up |
| **Daily set** | One lesson and three drills, about five minutes, with a streak |
| **16 lessons, 15 drills** | Short, interactive practice across eight skills |
| **Progress** | Skill ratings, a Decision Profile of your habits, a journal and confidence calibration |

The eight skills: problem framing, user prioritization, tradeoffs, feasibility, business viability,
prioritization and scoping, communication, and systems thinking.

## Where it stands

Worth knowing before you rely on it:

- **No accounts or backend database.** Your work is saved in your browser, on that device. You can export it or
  delete it from the Privacy page.
- **AI is optional.** With an Anthropic API key, Claude plays the interviewer, writes critiques and drafts
  decision cards. Without one, simpler rule-based versions run, and critiques say which one produced them.
- **The level comparisons are AI-written placeholders**, labeled as such in the app, until real designers
  answer the briefs.
- **Content is starter material.** The briefs are fictional, and peer numbers in drills are samples.
- **No payments.** Free and paid views exist as a prototype switch.
- **Not built yet:** peer answers, expert review, voice follow-ups and other interview round types.

## Run it locally

You need Node.js 20.9 or later.

```bash
git clone https://github.com/dhruxvsharma/design-whiteboard-practice-tool.git
cd design-whiteboard-practice-tool
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To turn on the AI features, copy `.env.example` to `.env.local` and fill it in:

| Variable | Required | What it does |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | No | Turns on the AI interviewer, critique and decision card drafts |
| `ANTHROPIC_MODEL` | No | Overrides the model |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | No | Adds an "Email it" link to feedback on the Help page |

When AI is on, the text of your questions and answers goes to the app's server and on to Anthropic. Brief facts
stay on the server and are never sent to the browser.

## Built with

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, tldraw and Lucide icons.

## Project layout

| Path | Contents |
| --- | --- |
| `app/` | Pages and the three API routes (interviewer, critique, decision cards) |
| `components/site/` | Landing page |
| `components/app/` | The learner app and the whiteboard simulator |
| `lib/` | Content, scoring, ratings and on-device storage |
| `scripts/` | Logic and content checks |
| `docs/` | Product requirements, information architecture, design guidelines and build notes |

## Checks

```bash
npm run build
npm run check:critique
```

There is a `check:*` script for each area: `critique`, `cards`, `progress`, `lessons`, `daily`, `today`,
`onboarding`, `notifications`, `voice`, `content` and `interviewer`.

## Before a production deploy

- **tldraw license:** the canvas is free in development. Production needs a tldraw license key, passed as
  `licenseKey` in `components/app/simulator/sketch-canvas.tsx`.
- **General Sans:** the learner app expects `public/fonts/GeneralSans-Variable.woff2`. See
  `public/fonts/README.md`.

## More detail

- [Build notes](docs/build-notes.md): how each part works
- [Product requirements](docs/prd.md)
- [Information architecture](docs/information-architecture.md)
- [Design guidelines](docs/design-guidelines.md)
