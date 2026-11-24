# Design Decision Gym (working title)

Build 11: Voice chat and focus mode in the whiteboard, on top of the Account pages, Onboarding, the Daily Set, Streak and XP, Lessons, the Learn section, the Progress pages, the Session Report, Decision Cards, Perspectives, Compare, Critique, the Whiteboard Simulator, the design foundation, landing page and Drill loop.

## Run

    npm install
    npm run dev

Open http://localhost:3000. Optional: copy `.env.example` to `.env.local` and add an
Anthropic key to turn on the AI Interviewer (see below).

## The Whiteboard Simulator

Route flow: `/challenges` (Browse, In progress, Completed) → `/challenges/[slug]` (Mode choice,
Start Challenge) → `/challenges/[slug]/attempts/[id]?stage=1..6` (immersive) → `.../report`.

| Stage | What happens |
| --- | --- |
| 1 Brief | Prompt, constraints, Mode. "Start the clock" starts the timer |
| 2 Clarify | Ask the AI Interviewer. It answers from the Brief, then background detail, then in character |
| 3 Assumptions | Assumptions list, one chosen user and why |
| 4 Sketch | tldraw canvas, or a photo upload (the only path on small screens) |
| 5 Write-up | Priorities, tradeoffs, what you cut, what you would test |
| 6 Submit | Optional follow-ups, checklist, Submit Attempt |

- **Interview mode:** strict wall-clock timer that does not pause, no hints. At zero, work locks and you
  are moved to Submit (you can submit whatever exists).
- **Practice mode:** hints one at a time, timer is only a guide.
- **Autosave and resume (WB-5):** every change is saved to this browser. The canvas saves itself in
  IndexedDB. Refresh, close the tab or go offline and the Attempt resumes at the same stage.
  Attempts are device-local until the backend exists; `lib/attempt.ts` is the seam to replace.
- **Interviewer (WB-2):** `app/api/interviewer/route.ts`. The Brief facts live in `lib/briefs.ts`
  (`server-only`, never sent to the browser), plus ordinary background detail in `lib/briefs-extra.ts`.
  With `ANTHROPIC_API_KEY` set it asks Claude to answer from those facts and, when they are silent, to
  improvise modest, plausible detail like a real interviewer, hand judgment calls back, or ask for the
  candidate's assumption. Without a key, or on any failure, it falls back to keyword matching over the
  same facts, then to in-character replies that never state a made-up number. Each Challenge also shows
  public `background` and `voices` in stage 1.
- **Level-aware prompts (WB-7):** each Challenge has a `targetLevel` (Junior, Mid, Senior). The Senior
  Challenge asks for a strategy, not a screen.

## Critique (CHL-04)

Submit Attempt leads to `/challenges/[slug]/attempts/[id]/critique`, with a second tab, Your Attempt, at `.../report`.

- **Scored on reasoning, never visuals,** against five fixed Rubric criteria (`lib/rubric.ts`, version
  `2026-10-a`): problem framing, prioritization, tradeoffs, communication, feasibility awareness.
  Scores are 1 to 5, judged against the level the Challenge is written for.
- **Page anatomy (IA 8.4):** summary, the single most important thing to improve, rubric scores with
  explanations, strengths, recommended Lesson and Drill linked to the weakest criterion, retry, rate,
  and flag as wrong or unhelpful (CR-6). A "How this is scored" disclosure shows the calibrated anchors.
- **Waiting state (SYS-06):** staged progress, never blank. A failure shows a retry and keeps the Attempt safe.
- **Two engines, honestly labeled:** `app/api/critique/route.ts` asks Claude (with `ANTHROPIC_API_KEY`),
  anchored by the Rubric's calibrated descriptions (CR-7), and validates the JSON strictly. Without a key,
  or if validation fails, it falls back to `lib/critique-basic.ts`, a rule-based check that looks at
  structure and signals, not meaning. The page says which one produced the Critique.
- **Checks:** `npm run check:critique` tests the basic scorer and the model-output parser.

## Perspectives and Compare (CHL-05, CHL-06)

Routes: `.../attempts/[id]/perspectives` and `.../compare`, next to Critique and Your Attempt in the results tabs.

- **Locked until you submit (PE-1):** before that, both pages show the same layout drawn as outlines, one sentence and one action (SYS-05). No answers are revealed.
- **Perspectives:** a Level selector (Junior, Mid, Senior, Lead; arrow keys work) and, per Level, how they framed
  it, questions asked, priorities, cuts, the tradeoff accepted (as the blue and amber pair), success measures,
  what they would refuse and a time split.
- **Compare:** your answer beside any Level, row by row on the same dimensions; what changes from Junior to Lead;
  and the Tradeoff Map. You place your own answer on it with a Speed to Control slider, since the app cannot
  infer it from text (PE-5). Peers appear once there are enough real answers. "Where to work next" follows your
  Critique's lowest score until real peer and expert comparisons exist.
- **Placeholder content, clearly labeled (PE-4):** all 12 Perspectives in `lib/perspectives.ts` were written by
  AI to build and test these pages. Every page shows a "Placeholder answers" banner and every answer carries an
  "AI-written placeholder" label, driven by the `ai` flag on each Perspective. Replace them with recruited
  designers (PE-3) and set `ai: false` only for answers a named human wrote.
- **Note:** the placeholder answers ship in the client bundle. The lock is a learning mechanic, not a security
  one. Serve them from the server after a real backend can verify submission.

## Session Report and Decision Cards (CHL-07, DM-1)

`.../attempts/[id]/report` is now the Session Report, the last tab after Compare. In the order the IA specifies:

1. **Strengths and gaps,** from the Critique (gaps are criteria scored 3 or lower).
2. **Decision Cards,** drafted from the Attempt and editable before saving: decision, optimized for, gave up,
   tradeoff chips. Add, edit or remove cards, then save. Saved cards appear at `/progress/decisions/cards`
   (PRG-06), filterable by Skill and tradeoff chip. With `ANTHROPIC_API_KEY` set, Claude drafts them
   (`app/api/decision-cards/route.ts`, strict validation). Without a key it uses the learner's own sentences
   and suggests chips from keywords, and says so. It never invents a decision.
3. **Rating changes per Skill.** Each Skill starts at 500. A rubric score of 3 holds the Rating and each point
   above or below moves it by 10 (`lib/ratings-calc.ts`). Applying the same Attempt twice does nothing. When the
   Critique was the basic check, changes are marked provisional. Skills the rubric does not measure are named.
4. **Next steps:** the next Challenge (preferring one that tests the weakest Skill), the Lesson placeholder, a Drill,
   and Try again. The read-only record of the Attempt sits below, collapsed.

`/progress` now shows Skill Ratings and a way into Decision Cards. Checks: `npm run check:cards`.
Drills do not create Decision Cards yet.

## Progress (PRG-01 to PRG-12)

Tabs: Overview, Skills, Decisions (Decision Profile, Tradeoff Map, Decision Cards, Calibration), Journal, History.

- **Overview:** Ratings with sparklines, recent Attempts, the Decision Profile insight, a Calibration highlight (paid).
- **Skills and Skill detail:** a Rating per Skill over time, the Attempts that moved it, and the Drills,
  Challenges, Decision Cards and Lesson placeholder linked to it. Ratings now apply as soon as a Critique exists.
- **Decision Profile:** tendencies from your own Decision Cards, such as "You tend to trade control for speed
  (2 of 3 decisions)". Needs 3 decisions with chips. Free sees the top insight; paid sees the full breakdown and the
  decisions behind it. Counts and patterns only, never verdicts.
- **Tradeoff Map:** your decisions and their average against the average of each Level. Peers appear later.
- **Decision Card detail** (with remove), and Cards filterable by Skill and tradeoff via the page or `?skill=`.
- **Calibration (paid):** stated confidence against the result. An Attempt's confidence is asked at Submit,
  before the Critique, and its result is the mean Rubric score. A Journal Entry's result is how well it turned out.
  Needs 5 answers (the IA's placeholder is 10; `MIN_CALIBRATION_ENTRIES`).
- **Journal:** log a real decision (chose, rejected, expected, confidence, chips, when to revisit), revisit it with
  the outcome, filter by status and date. Analytics are paid.
- **History:** every Attempt and Drill, filterable by type, Skill and date.
- **Drills now save.** A committed Drill is stored (History, Tradeoff Map) and creates a Decision Card.
- **Plan:** there is no billing. A "Prototype only" switch at the bottom of Progress toggles free and paid; it
  defaults to paid. Upgrade opens a dialog saying payments are not built.
- Checks: `npm run check:progress` (profile, calibration, rating history).

## Lessons and Learn (LRN-01 to LRN-05, PRD 6.2)

- **Lesson player** (`/learn/lessons/[slug]`, immersive): five screens, scenario, choice, reveal, apply, takeaway.
  One idea per screen, 25 words or fewer, no scrolling (tested at desktop and phone size), progress always visible,
  autosaves so closing and reopening resumes. Closing returns to the previous page.
- **Three apply interactions:** sort items into two buckets, pick the best fit, drag a slider to a calculated value.
- **10 Lessons** in `lib/lessons.ts` covering all 8 Skills, each with one primary Skill and up to two secondary.
  The concepts are the PRD's: tradeoffs, reversible vs irreversible, usable/buildable/worth it, scoping an MVP,
  choosing a primary user, problem framing, prioritization, plus cost of delay, pre-mortem and leading with the
  decision. **This is starter content written for the build.** Review and replace it, the PRD asks for 15 to 20.
- **Learn:** Skill path (Recommended next with the reason, progress per Skill), All Lessons and All Drills with
  filters, and a Skill page per Skill (definition, Rating, Lessons, Drills, Challenges, common mistakes).
- **Recommendation:** the first unfinished Lesson in the Skill with the lowest Rating, with the reason shown
  (`lib/learn.ts`). It also appears on Today, with Resume for an unfinished Lesson.
- **Lessons are linked everywhere that used to say "Lessons arrive in a later build":** Critique, Compare, the
  Session Report, the Progress Skill page and the Drill reveal (Related Lesson). Completed Lessons appear in History.
- Lessons do not move Ratings (they have no right or wrong score), and there is no XP or Streak.
- Checks: `npm run check:lessons` enforces the word budget, tagging rules and the recommendation logic.

## Daily Set, Streak and XP (TDY-01 to TDY-03, RT-1, RT-2, RT-4)

- **Today** is now built around the Daily Set card (start or continue, 4-step progress, "about 5 minutes"), Resume,
  and a Recommended Challenge with the reason. A first-time learner sees a short explanation.
- **Daily Set player** (`/today/set`, immersive): the Lesson, then three Drills, with one progress bar. Each step reuses
  its normal player in an embedded mode. The step is saved, so a reload resumes. A finished set redirects to its results.
- **The set is chosen once per day and saved** (`lib/daily-set.ts`): the recommended next Lesson, then Drills in that
  Lesson's Skill first, then the ones done least recently. Drill answers are saved as usual and create Decision Cards.
- **Complete page** (`/today/set/complete`): XP earned with a breakdown, the Streak update, and a next suggestion.
- **Streak** (`lib/streak.ts`): consecutive local days with a completed Daily Set. A freeze keeps it alive across one
  missed day. You earn one per 7 days of streak and hold at most 2. Today being open never breaks it. The indicator
  (count and today's progress) is in the sidebar, on Today for small screens, and on the Progress overview.
- **XP** (`lib/xp.ts`) rewards reasoning, not finishing: Lesson points for the apply step, more when it matches the
  scenario; Drill points, more when you name both what you optimized for and what you gave up; a bonus when the
  Lesson is in your lowest-rated Skill. The complete page explains this. Calibration XP waits for results.
- Checks: `npm run check:daily` covers the Streak and freezes, XP, set selection and the Challenge recommendation.

## Onboarding (ONB-01 to ONB-04, PRD ON-1 to ON-7)

`/onboarding/goal` → `/onboarding/diagnostic?step=n` → `/onboarding/results` → `/onboarding/start`.

- **Goal** (three choices from the IA). It only changes what Today shows first: for interview prep, the Recommended
  Challenge sits above the Daily Set, and the start screen leads with a Challenge. Everyone gets the same content.
- **Diagnostic:** eight tap-and-chip scenarios, one per Skill, no writing. Choose an option (0 to 2 points for the
  strength of the reasoning move), then up to two reason chips (1 point if one is sound). Answers autosave, and
  arriving without a step resumes at the first unanswered question.
- **Results:** a Skill profile and one plain sentence, "Strong on problem framing and user prioritization. Most room
  to grow in feasibility and business viability." Scores set **starting Ratings of 450 to 550** (`setBaseline`).
- **Start:** the first Lesson for the weakest Skill (ties go to path order, the same rule as the sentence), with a
  Challenge as the other way in.
- **The gate** (`OnboardingGate`) holds a new learner in onboarding from every learner route (IA role table).
  Anyone with activity already on the device counts as onboarded, so existing data is never locked out.
- **Cannot be skipped on a first run, retake allowed** (ON-6). The IA table says this and the PRD says "can be
  skipped"; this build follows the IA. A retake (from Profile or the Skills page) clears answers, shows a Cancel
  link, re-estimates only Skills a Critique has not scored, and leaves earned Ratings alone.
- **Profile** (`/account/profile`): name, goal, level of experience, retake. Reachable from the sidebar.
- The scenarios in `lib/diagnostic.ts` are **starter content**. The PRD wants a 10-minute diagnostic, this one takes
  about 5. It is plain data, so more scenarios per Skill can be added without touching the logic.
- Checks: `npm run check:onboarding`.

## Account: Notifications, Plan, Privacy, Help (ACC-01 to ACC-05)

`/account` has five tabs: Profile, Plan and billing, Notifications, Privacy and data, Help.

- **Notifications (NT-3):** email and push per type with an off switch for each: Critique ready, Expert review ready,
  Streak at risk (with a "remind me from" hour), Fading Skill (after 3, 5, 7 or 14 days, at most 1 to 3 a week),
  Journal revisit, and Receipts and plan changes. Quiet hours (may wrap midnight), Turn everything off, Reset.
- **What actually works without a server:** there is no email or push service yet, so a "push" reminder is shown on
  Today (streak at risk, Journal revisit, fading Skills, each dismissible) and as a browser notification while the app
  is open and in the background, if the learner allows them. Browser notifications respect quiet hours and fire
  once per reminder. Email choices are saved and start working with the backend. The page says all this.
- **Fading Skills** (PRD RT-5): a Skill fades when it was last practiced (Attempt, Drill, completed Lesson, Rating
  change) longer ago than the chosen period. Reminders are capped per week and never repeat once dismissed.
- **Plan and billing:** the current plan, the Free and Paid comparison from the IA access table, and the prototype plan
  switch. Billing, invoices and cancelling need the backend and the page says so. Free limits are not enforced.
- **Privacy and data (AC-6):** what is stored and what leaves the device (text sent to this app's server, and to
  Anthropic only if an AI key is set), **Export** as a JSON file, and **Delete everything** (type "delete" to confirm).
  Delete removes every stored key and the sketch canvases, then reloads.
- **Help:** common questions, and feedback saved on the device. Set `NEXT_PUBLIC_SUPPORT_EMAIL` to get an "Email it"
  link. Flagging a Critique stays on the Critique page (CR-6).
- Checks: `npm run check:notifications`.

## Whiteboard: voice with the interviewer, and focus mode

Note: the canvas is **tldraw** (the library the PRD specifies), not Excalidraw.

- **Ask the interviewer while you work.** On the Assumptions, Sketch, Write-up and Submit stages a floating **Ask
  interviewer** button (bottom-right, beside Hints in Practice mode) opens a chat panel. It shares the Attempt's
  conversation with the Clarify stage, so a question asked mid-sketch counts the same as an earlier one. Opening
  Hints closes the chat panel and the reverse. Escape closes the panel.
- **Speech to text:** a microphone button in the panel and in the Clarify stage. Tap to talk, it ends on a pause, and
  with "Send when I stop speaking" on (the default) the question goes straight to the interviewer. It uses the
  browser's speech recognition (Chrome, Edge, Safari; not Firefox). Where it is missing the microphone is hidden and
  typing works. Blocked microphones, no speech, no microphone and no network each get a plain message.
- **Text to speech:** answers can be read aloud: when I ask by voice (default), always, or never; choose an English
  voice; hear a sample; replay any answer; stop mid-sentence. Speech stops when you start talking.
- **Focus mode** (Sketch stage, desktop canvas only): a full-screen canvas with an **Exit focus mode** button and the
  clock always visible, so timing is never hidden. The interviewer and Hints buttons stay available. The rest of the
  page is hidden from keyboard and screen reader navigation while it is on. It **opens in focus mode by default** and
  remembers your choice (`ddg:sketch:v1`); there is also a Focus mode switch in the stage header. To change the
  default, edit `focusOn` in `lib/speech-logic.ts`.
- Time up in Interview mode locks the chat input and microphone like every other input.
- Voice settings are remembered on the device (`ddg:voice:v1`). Checks: `npm run check:voice`.

## Not built yet

Peer Answers,  the free-tier limit on Levels shown, expert review (CR-5), human sampling (CR-4),  voice follow-ups (WB-9),
other round types and tracks (WB-6, WB-8), auth, Supabase, Lessons, Daily Set, payments.


## Things to decide or do

- **tldraw license:** free in development. A production deploy needs a tldraw license key (the canvas
  shows a "Get a license for production" notice without one). Pass it as the `licenseKey` prop in
  `components/app/simulator/sketch-canvas.tsx`.
- **General Sans:** not on npm. Add `public/fonts/GeneralSans-Variable.woff2`, see `public/fonts/README.md`.
- **Content:** the three Challenges and their Briefs in `lib/challenges.ts` and `lib/briefs.ts` are
  fiction written for this build. Peer numbers and junior/senior reasoning in `lib/drills.ts` are samples.

## Source of truth

`docs/` holds the PRD, information architecture, `design.md` and `design-guidelines.md`.
