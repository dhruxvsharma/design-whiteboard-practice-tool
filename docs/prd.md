# Product Requirements Document: Design Decision Gym (working title)

Oct 18, 2026 · @Dhruvvvv

This PRD defines a platform where designers practice product decisions, get critique on their reasoning, and see how designers at different levels would decide. Visual and UI design is out of scope here and will be added later.

## 1. Overview

**Vision.** A gym for product decision-making. After AI, the scarce skill is judgment: framing problems, choosing tradeoffs, prioritizing, and knowing what is feasible. The product trains that skill.

**One-line pitch.** Practice design thinking the way interviews test it, get real critique, and learn exactly the concepts you were missing.

**The problem.**

- Designers can consume endless good work (Mobbin, Dribbble, case studies) but cannot tell whether they can make good decisions under constraints.
- Whiteboard rounds in design interviews are hard to practice, and online challenges come with no critique.
- Beginners do not know what a tradeoff is or how to balance usability, feasibility and viability.
- Designers rarely see how other designers reason, especially at different seniority levels.

**The solution.** One loop: attempt a problem, get structured critique, compare with peers and experts at each level, learn the exact concept you were missing, and try again. Guiding principle: don't show designers the answer; give them a problem, let them think, then show them how differently others thought.

## 2. Goals, non-goals and success metrics

### 2.1 Goals

1. Give designers a realistic, on-demand way to practice whiteboard and product-design interview rounds.
2. Provide critique on reasoning (not visuals) that is consistent and specific.
3. Teach product and decision-making concepts through short, interactive practice rather than long content.
4. Show how designers at Junior, Mid, Senior and Lead levels approach the same problem.
5. Build a daily habit through drills, streaks and a personal decision profile that keeps value after interview prep ends.

### 2.2 Non-goals (v1)

- A pattern or screenshot library competing with Mobbin or Dribbble.
- A social network (no messaging, followers or feeds).
- A full-length video course or fixed curriculum.
- Grading visual polish or pixel-level craft.
- Native iOS and Android apps (the web app is installable instead).

### 2.3 Success metrics (proposed targets, to validate after launch)

| Metric | What it tells us | Initial target |
| --- | --- | --- |
| Diagnostic completion | Is onboarding frictionless? | 70% of sign-ups |
| First micro-lesson completion | Is the first experience engaging? | 60% |
| Drills answered beyond tap-only (chips, sentence or voice) | Will users express reasoning? | 40% |
| Day-1 / Day-7 / Day-30 return | Is the habit forming? | 40% / 20% / 10% |
| Drill-to-challenge conversion | Does practice lead to the core flow? | 25% |
| Challenge completion once started | Is the simulator usable? | 65% |
| Users who attempt a second challenge | Did critique feel valuable? | 50% |
| Rubric score improvement on repeat attempts | Is the product actually teaching? | Positive trend per skill |
| Free-to-paid conversion | Is the value worth paying for? | 3-5% |

## 3. Target users

| Segment | Situation | What they need | Entry point |
| --- | --- | --- | --- |
| Beginners | New or switching into design, little product thinking | Understand tradeoffs, usability, feasibility, viability | Diagnostic, then micro-lessons and drills |
| Interview candidates | Whiteboard or design-case round coming up | Realistic practice, critique, level-appropriate answers | Whiteboard simulator |
| Working designers | Employed, want to level up toward senior | Sharper judgment, seeing senior reasoning, decision tracking | Perspectives, decision journal, challenges |

All three share the same content. The only difference is where they enter. **Open decision:** which segment is the first launch audience (see Section 13).

## 4. Product principles

1. **Attempt first, teach second.** Struggle before instruction.
2. **Decisions, not screens.** Everything is framed as a decision with a tradeoff.
3. **No single correct answer.** Show what each choice optimizes for and gives up.
4. **Reasoning is the product.** Critique and comparison target thinking.
5. **Low effort in, high value out.** Every step is quick; the reward is personal.
6. **Teach what you were missing.** Lessons are triggered by the user's own weaknesses.
7. **Authentic expertise.** Expert answers are real, labeled, and never faked.

## 5. Core loop and user journey

**Core loop:** Problem, your attempt, critique, comparison with peers and experts by level, reasoning explained, targeted lesson, try again.

**New-user journey:**

1. Sign up and choose a goal (learn the basics, prep for interviews, level up).
2. Take the 10-minute diagnostic (taps and chips only).
3. See the skill profile and decision profile.
4. Complete a recommended first micro-lesson aimed at the weakest skill.
5. Start the daily set, or jump to a full whiteboard challenge.
6. After each challenge: critique, Perspectives reveal, and a lesson or drill linked to the weakest area.
7. Return daily via the streak, reminders and spaced drills.

## 6. Functional requirements

Priority key: **P0** = required at launch, **P1** = launch if capacity allows, **P2** = fast follow. Everything is intended to ship together, so priorities guide build order and cuts.

### 6.1 Onboarding and skill diagnostic

A 10-minute, tap-and-chip diagnostic that produces a skill profile and a first recommendation.

| ID | Requirement | Priority |
| --- | --- | --- |
| ON-1 | User selects a goal at sign-up: learn the basics, prep for interviews, or level up | P0 |
| ON-2 | Diagnostic of decision scenarios using taps and chips only, no required writing | P0 |
| ON-3 | Output: score across 8 skills (problem framing, user prioritization, tradeoffs, feasibility, business viability, prioritization and scoping, communication, systems thinking) | P0 |
| ON-4 | Results screen presents a personal decision profile, for example "strong on user focus, weak on feasibility" | P0 |
| ON-5 | Recommends a first micro-lesson aimed at the weakest skill | P0 |
| ON-6 | Diagnostic can be skipped and retaken later | P1 |

### 6.2 Learn: micro-lessons

Each lesson takes 60-90 seconds and runs 4-6 screens. It reveals the concept after the user has made a choice.

**Structure of a lesson:**

1. A one-line scenario with an image.
2. The user taps a choice.
3. A reveal that names the concept as the explanation of what they just did.
4. An apply step (tap the tradeoff, drag a slider, sort items into "optimized for" and "gave up").
5. A one-line takeaway.

| ID | Requirement | Priority |
| --- | --- | --- |
| LE-1 | One idea and under 25 words per screen; no scrolling within a screen | P0 |
| LE-2 | Interactive over text: taps, sliders, sorting, spot-the-flaw | P0 |
| LE-3 | Video only as optional depth, never the main path | P1 |
| LE-4 | Each lesson tagged to one or more skills | P0 |
| LE-5 | Lessons recommended automatically from critique and drill results | P0 |
| LE-6 | Concepts at launch: tradeoffs, usability vs feasibility vs viability, reversible vs irreversible decisions, scoping an MVP, choosing a primary user, problem framing, prioritization | P0 |

### 6.3 Drill: decision reps

A 3-5 minute decision exercise: a scenario, 2-3 options, the user picks one and states what they optimized for and gave up.

**Effort tiers (so nobody faces a blank box):**

| Tier | Input | Time | Used in |
| --- | --- | --- | --- |
| 1 | Tap an option | 1 second | Every drill (required) |
| 2 | Tap preset chips for "optimized for" and "gave up" (Speed, Control, Trust, Simplicity, Cost) | 5 seconds | Every drill |
| 3 | One-sentence starter: "I chose \_\_\_ because \_\_\_, even though it costs \_\_\_" | 20 seconds | Optional in drills |
| 4 | Free write or voice | Longer | Challenges |

| ID | Requirement | Priority |
| --- | --- | --- |
| DR-1 | Reveal is locked until the user commits an answer | P0 |
| DR-2 | Reveal shows peer distribution plus how a junior and a senior reasoned | P0 |
| DR-3 | Reveal references the user's own answer (personalized, not generic) | P0 |
| DR-4 | Optional "predict what seniors chose" step before the reveal | P1 |
| DR-5 | Confidence slider before the reveal | P0 |
| DR-6 | Voice input with transcript for tier 3 and 4 | P1 |
| DR-7 | AI turns chips into a sentence the user can edit in one tap | P1 |
| DR-8 | Soft 60-second timer | P1 |
| DR-9 | Spaced repetition: weak skills resurface in drills over days | P0 |
| DR-10 | No right or wrong labels; show where the answer sits on the tradeoff map | P0 |

### 6.4 Whiteboard simulator (core flow)

A timed 30-45 minute mock interview round, desktop-first.

**Stages:**

1. Timed prompt.
2. **Clarifying questions**, answered by an AI interviewer. This teaches the skill beginners lack most.
3. Assumptions and chosen user.
4. Sketch on a canvas, or upload a photo of a sketch.
5. Structured write-up: priorities, tradeoffs, what you cut, what you would test.
6. Optional voice mode with follow-up questions such as "why not X?"

| ID | Requirement | Priority |
| --- | --- | --- |
| WB-1 | Interview mode (strict timer, no hints) and practice mode (hints available) | P0 |
| WB-2 | AI interviewer answers clarifying questions consistently with a fixed brief. It answers from the brief first, shares ordinary background detail when asked, and otherwise stays in character like a real interviewer: it may add a plausible, modest detail, grant a stated assumption, or ask the candidate to assume. It never contradicts the brief or its own earlier answers | P0 |
| WB-3 | Embedded canvas with photo-upload alternative | P0 |
| WB-4 | Structured write-up fields so reasoning can be compared and scored | P0 |
| WB-5 | Autosave and resume, including after connection loss | P0 |
| WB-6 | Round types: product design whiteboard, app critique, portfolio presentation, design-and-business case, cross-functional round | P1 |
| WB-7 | Level-aware prompts (a senior prompt probes strategy, not just a screen) | P0 |
| WB-8 | Company-style tracks (consumer, B2B, fintech, marketplace); no named companies | P1 |
| WB-9 | Voice interview with AI follow-up questions | P1 |
| WB-10 | Post-session mock interview report: strengths, gaps, next steps | P0 |

### 6.5 Critique system

Critique scores reasoning, not visuals, against a fixed rubric: problem framing, prioritization, tradeoffs, communication, feasibility awareness.

| ID | Requirement | Priority |
| --- | --- | --- |
| CR-1 | Every submission receives AI first-pass critique scored against the rubric | P0 |
| CR-2 | Each critique names the single most important thing to improve | P0 |
| CR-3 | Each critique links to the matching micro-lesson and suggests a next drill | P0 |
| CR-4 | A human reviewer samples AI critiques for quality and flags drift | P0 |
| CR-5 | Paid human-expert critique available as a premium option | P1 |
| CR-6 | Users can rate a critique and flag it as wrong or unhelpful | P0 |
| CR-7 | Calibrated sample critiques at each score level used to anchor the AI | P0 |

### 6.6 Perspectives: how designers at different levels solved it

After submitting, the user unlocks the same problem as solved at Junior, Mid, Senior and Lead/Principal levels.

**Each perspective shows:**

- how they framed the problem
- the questions they asked before designing
- what they prioritized and what they cut
- the tradeoff they accepted and why
- how they would measure success
- what they would refuse to do
- how they split their time

| ID | Requirement | Priority |
| --- | --- | --- |
| PE-1 | Perspectives locked until the user submits their own attempt | P0 |
| PE-2 | Level comparison view showing what changes in reasoning between levels | P0 |
| PE-3 | Real recruited designers at each level, labeled by level and domain | P0 |
| PE-4 | Any AI-generated perspective is clearly labeled as AI | P0 |
| PE-5 | The user's own answer is placed alongside the levels on the tradeoff map | P0 |
| PE-6 | Real-product examples shown as evidence after the attempt, not before | P2 |

### 6.7 Decision-making system

This is the thesis of the product and runs through every flow.

| ID | Feature | Description | Priority |
| --- | --- | --- | --- |
| DM-1 | Decision cards | Every challenge ends by extracting key decisions, each with its tradeoff | P0 |
| DM-2 | Tradeoff map | Visual placing the user, peers and experts on axes such as speed vs control | P0 |
| DM-3 | Decision journal | Users log real decisions (chose, rejected, expected), then revisit with the outcome | P1 |
| DM-4 | Confidence calibration | Confidence rated before results; over time shows whether confidence matches judgment | P1 |
| DM-5 | Frameworks in context | Reversible vs irreversible, pre-mortems, cost of delay, constraint-first thinking | P0 |
| DM-6 | Decision profile | Personal tendencies, such as "you optimize for speed over safety," updated as they practice | P0 |

### 6.8 Skill profile and progression

| ID | Requirement | Priority |
| --- | --- | --- |
| SK-1 | A rating per skill (chess-style) that moves with performance | P0 |
| SK-2 | Visible skill path showing what is mastered and what remains | P0 |
| SK-3 | Challenges increase in difficulty (more constraints, ambiguity, stakeholders) as the profile improves | P1 |
| SK-4 | History of attempts, critiques and decision cards per user | P0 |

### 6.9 Retention and motivation

| ID | Requirement | Priority |
| --- | --- | --- |
| RT-1 | Daily set: one micro-lesson plus three drills, about 5 minutes | P0 |
| RT-2 | Streak with a freeze option | P0 |
| RT-3 | Instant feedback after every action | P0 |
| RT-4 | XP awarded for reasoning quality, improvement in weak skills and calibration, not mere completion | P0 |
| RT-5 | Smart reminders tied to fading skills (for example, "2 minutes to refresh tradeoffs") | P0 |
| RT-6 | No leagues, hearts or mascots in v1; gamification stays light | Decision |

### 6.10 Community (gated)

| ID | Requirement | Priority |
| --- | --- | --- |
| CM-1 | Peer solutions visible only after the user submits | P0 |
| CM-2 | Upvotes reward "best reasoning," not visual appeal | P1 |
| CM-3 | No messaging, followers or open feeds in v1 | Decision |

### 6.11 Accounts, plans and payments

| ID | Requirement | Priority |
| --- | --- | --- |
| AC-1 | Sign-up and login by email and social providers | P0 |
| AC-2 | Free tier: diagnostic, micro-lessons, some drills, one AI-critiqued challenge per week | P0 |
| AC-3 | Paid tier: unlimited challenges, full Perspectives, decision profile and journal analytics | P0 |
| AC-4 | Premium add-on: human expert critique, purchased per review | P1 |
| AC-5 | Subscription management and receipts | P0 |
| AC-6 | Data export and account deletion | P0 |

### 6.12 Notifications

| ID | Requirement | Priority |
| --- | --- | --- |
| NT-1 | Email: welcome, critique ready, receipts | P0 |
| NT-2 | Push reminders for streaks and fading skills | P0 |
| NT-3 | User controls to set frequency and turn each type off | P0 |

### 6.13 Admin and content tooling (internal)

Content is the product, so tooling to produce it is a requirement, not an extra.

| ID | Requirement | Priority |
| --- | --- | --- |
| AD-1 | Expert submission screen for level-tagged answers, with the structured fields Perspectives needs | P0 |
| AD-2 | Challenge, lesson and drill editor with skill tagging | P0 |
| AD-3 | Reviewer queue: assign critiques, score them, compare against AI output | P0 |
| AD-4 | Expert payment tracking per contributed answer | P1 |
| AD-5 | Rubric and AI prompt versioning with the ability to roll back | P0 |
| AD-6 | Moderation of user-submitted content and flagged critiques | P0 |

## 7. Content requirements

Content volume is the largest cost and the main moat. Launch content:

| Content | Launch quantity | Notes |
| --- | --- | --- |
| Whiteboard challenges | 30-40 | Based on what real interviews ask; tagged by skill, difficulty and track |
| Expert answers | 100+ (3-4 levels per challenge) | Real designers, paid per challenge, labeled by level and domain |
| Micro-lessons | 15-20 | One concept each, interactive |
| Drills | 60-100 | Scenario, options, preset chips, reveal content at junior and senior level |
| Rubric and calibrated sample critiques | 1 rubric, samples at each score band | Anchors the AI and trains human reviewers |
| Interviewer briefs | One per challenge | Fixed facts so the AI answers clarifying questions consistently |

**Authenticity rule.** Expert answers must come from real designers at the labeled level. AI-generated fill-ins are allowed only if clearly labeled as AI.

## 8. AI requirements

| Function | Behavior | Guardrails |
| --- | --- | --- |
| AI interviewer | Answers clarifying questions from the challenge brief; asks follow-ups in voice mode | Never contradicts the brief or its earlier answers; improvises only modest, plausible detail; hands judgment calls back instead of evaluating or hinting; sometimes asks the candidate to state an assumption |
| First-pass critique | Scores against the rubric, names the top improvement, links lesson and drill | Anchored to calibrated samples; scores cannot be drawn from visual taste |
| Drill reveal personalization | References the user's own choice and reasoning | Never labels an answer correct or incorrect |
| Chip-to-sentence drafting | Turns selected chips into an editable sentence | User always edits before submitting |

**Quality controls.**

- Human reviewers sample critiques on a regular schedule and compare against AI output.
- Users can rate and flag any critique.
- Rubric and prompts are versioned, and changes are tested against the sample set before release.
- Rate limits per user protect cost.
- User content is not used to train external models without consent.

## 9. Platform and technical requirements

**Platform.** Responsive web app, installable to the home screen (PWA) with push notifications. Mobile-first for lessons and drills; desktop-first for the whiteboard simulator. Native apps are deferred.

**Proposed stack** (can change after an engineering review):

| Layer | Choice | Purpose |
| --- | --- | --- |
| Frontend | Next.js (React, TypeScript), Tailwind CSS, shadcn/ui | App framework, styling, accessible components |
| Animation | Motion (motion.dev) | Interface animation; detailed motion rules come in the design phase |
| Canvas | tldraw | Whiteboard sketching |
| Database, auth, storage | Supabase (Postgres) | Users, content, attempts, sketch files |
| Background jobs | Inngest or Trigger.dev | Runs slow critique generation without blocking the screen |
| Rate limiting | Upstash Redis | Protects AI cost |
| AI | Anthropic API (Claude) | Interviewer, critique, drill personalization |
| Speech | Deepgram, Whisper or browser speech API; ElevenLabs optional | Voice answers and spoken interviewer |
| Payments | Stripe | Subscriptions and one-time expert reviews |
| Email | Resend | Transactional email |
| Analytics and errors | PostHog, Sentry | Funnels, retention, bug alerts |
| Hosting | Vercel | Deployment |

**API keys and secrets.** Anthropic, Stripe, Supabase service key, speech and email provider keys are server-only and held as environment variables, never in frontend code. Public keys (Supabase public key, PostHog project key, Stripe publishable key) are safe in the browser.

**Core data entities.** Users, skills, concepts, lessons, drills, challenges, attempts, rubric scores, decision cards, expert solutions (tagged by level), journal entries, reviewer assignments, subscriptions.

**Non-functional requirements.**

| Area | Requirement |
| --- | --- |
| Performance | Interaction feedback feels instant; critique returns within about 30 seconds, with a clear waiting state |
| Reliability | Whiteboard autosaves; failed critique jobs retry automatically |
| Accessibility | Keyboard and screen-reader support, adequate contrast, reduced-motion respected |
| Privacy and legal | Privacy policy, terms of service, consent for storing sketches and answers, contributor agreement for experts |
| Security | Secrets server-side only; row-level access rules so users see only their own data |
| Analytics | Event tracking in place at launch for the funnel in Section 2.3 |

## 10. Competitive landscape

Features below are from general knowledge and should be verified before external use.

| Existing type | What it does | Gap this product fills |
| --- | --- | --- |
| Mobbin, Dribbble | Examples to browse | No practice, no judgment |
| Growth.Design | Teaches psychology and patterns | User does not decide first |
| Challenge sites (for example Daily UI) | Prompts | No critique |
| ADPList-style mentoring | Human mock interviews | Scheduling, variable quality, expensive to scale |
| Interview-prep platforms | Mostly PM or general | Not design-specific reasoning |

**Differentiation.** No single product combines attempt-first practice, structured critique on reasoning, level-based expert perspectives, and a personal decision-skill profile.

## 11. Business model

| Plan | Includes |
| --- | --- |
| Free | Diagnostic, micro-lessons, some drills, one AI-critiqued challenge per week |
| Paid subscription | Unlimited challenges, full Perspectives layer, decision profile and journal analytics |
| Premium add-on | Human expert critique, per review |

The free tier stays generous because junior designers have limited budgets. Pricing is not yet set.

## 12. Build order and risks

### 12.1 Suggested build order

Even for a single launch, each stage depends on the one before:

1. Accounts, database, and whiteboard simulator with critique
2. Perspectives layer and expert tooling
3. Micro-lessons and drills
4. Decision profile, journal, calibration
5. Payments, notifications, analytics, polish

### 12.2 Risks and mitigations

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Critique quality | Generic feedback destroys trust | Tight rubric, calibrated samples, human review sampling, user flagging |
| Content volume | 100+ real expert answers is slow and costly | Start with a core set, pay contributors per answer, build admin tooling early |
| Scope | Six pillars at once is heavy | Follow build order; cut P1 items first |
| Users skip writing | Reduces reasoning data | Tiered input, chips carry enough structure to teach from |
| Retention after interview prep | Users leave once hired | Drills, decision journal, decision profile, skill ratings |
| AI cost | Critique and voice are usage-based | Rate limits, free-tier cap, background queue |
| Expert authenticity | Fake expertise breaks trust | Real recruited designers, level labels, AI labeled as AI |

## 13. Open questions

1. **First audience:** beginners, interview candidates, or both with separate paths?
2. **Experts:** who will produce answers at each level, and is there access to senior designers?
3. **Reviewers:** who reviews critiques and how will they be paid?
4. **Team and timeline:** is this built solo or with a team, and by when?
5. **Platform emphasis:** will most users come on mobile or desktop?
6. **Pricing:** price points for subscription and expert reviews.
7. **Product name and branding.**

## 14. Out of scope and future work

- **Design specification:** visual identity, UI, motion and interaction design will be added to this PRD later.
- Native iOS and Android apps.
- Leagues, social features and heavier gamification.
- Named-company interview tracks.
- Real-product examples as evidence (PE-6) if not ready at launch.
