# Information Architecture: Design Decision Gym (working title)

Oct 18, 2026 · @Dhruvvvv

This document defines how the product is organized: its surfaces, navigation, pages, routes, content hierarchy, taxonomies and naming. It is the structural reference for design and engineering, and it cites PRD requirement IDs (such as WB-1 or DM-2) so every page traces back to a requirement. User flows and visual design come in later documents.

## 1. Purpose and how to use this document

| Question | Answer |
| --- | --- |
| What does this cover? | Surfaces, navigation, sitemap, page inventory, page content blocks, taxonomies, object model, access rules, search and filters, notification destinations, internal console, naming and labels |
| What does it not cover? | Step-by-step user flows, visual design, motion, copywriting, database schema detail, API design |
| Who is it for? | The coding agent and the designer. Anything not named here is unspecified and should be raised as a question, not invented |
| Source document | The Product Requirements Document for Design Decision Gym, which this document extends |

**Rules for the coding agent.**

1. Use the canonical names in Section 2 exactly, in routes, code identifiers and interface labels.
2. Use the page IDs in Section 7 (for example LRN-03) when naming files, tickets and tests.
3. Every page lists its PRD references. If a page has no PRD reference, ask before building it.
4. When this document and the PRD conflict, flag the conflict instead of choosing silently.

## 2. Canonical vocabulary

One name per concept. The last column lists terms that are banned in the interface and in code, because mixed vocabulary is the fastest way to make a product confusing.

| Term | Definition | Code and route name | Never call it |
| --- | --- | --- | --- |
| Skill | One of 8 capabilities the product measures and teaches | `skill` | topic, competency, module |
| Lesson | A 60-90 second interactive micro-lesson on one concept | `lesson` | card, course, unit |
| Drill | A 3-5 minute decision exercise with options and a reveal | `drill` | quiz, test, question |
| Challenge | A full whiteboard-style problem, 30-45 minutes | `challenge` | case, assignment, exam |
| Attempt | One user's run through a Challenge | `attempt` | submission, session, try |
| Brief | The fixed facts of a Challenge that the AI interviewer answers from | `brief` | prompt (reserved for AI prompts) |
| Critique | Rubric-scored feedback on one Attempt's reasoning | `critique` | grade, review, feedback |
| Perspective | One expert's solution to a Challenge at one Level | `perspective` | model answer, solution, sample |
| Level | Seniority of a Perspective: Junior, Mid, Senior, Lead/Principal | `level` | grade, rank |
| Decision Card | One extracted decision with its tradeoff (optimized for, gave up) | `decision_card` | takeaway, note |
| Decision Profile | The user's tendencies across decisions | `decision_profile` | personality, style |
| Tradeoff Map | Visual placing the user, peers and Perspectives on a tradeoff axis | `tradeoff_map` | spectrum, chart |
| Journal Entry | A real-work decision the user logs and later revisits | `journal_entry` | diary, log |
| Calibration | Comparison of stated confidence against actual result | `calibration` | accuracy, score |
| Rating | The chess-style number per Skill | `rating` | level (reserved for expert seniority) |
| XP | Points awarded for reasoning quality and improvement | `xp` | score, points |
| Streak | Consecutive days with the Daily Set completed | `streak` | chain |
| Daily Set | One Lesson plus three Drills, about 5 minutes | `daily_set` | daily challenge, daily quiz |
| Track | Company-style context: consumer, B2B, fintech, marketplace | `track` | industry, vertical |
| Round type | Format of a Challenge: whiteboard, app critique, portfolio, design-and-business case, cross-functional | `round_type` | mode |
| Mode | Interview mode (strict) or Practice mode (hints) | `mode` | difficulty |
| Difficulty | Beginner, Intermediate, Advanced | `difficulty` | level |
| Rubric | The fixed scoring criteria used by Critique | `rubric` | scorecard |
| Session Report | Summary after an Attempt: strengths, gaps, next steps | `session_report` | results, summary |
| Interviewer | The AI that answers clarifying questions and asks follow-ups | `interviewer` | bot, assistant |

## 3. Information architecture principles

1. **One home per thing.** Every object has one canonical page. Other pages link to it and do not duplicate it.
2. **The loop is the spine.** Attempt, Critique, Perspectives, Lesson, retry. Every page in the loop ends with a clear next step into the next stage.
3. **Skills are the connective tissue.** Lessons, Drills, Challenges, Critiques and Decision Cards all carry Skill tags, and Skill is how the product recommends the next thing.
4. **Gate by commitment, not by menu.** Perspectives, peer answers and Drill reveals sit in the same place for everyone, but stay locked until the user has committed an answer.
5. **Shallow depth.** No page is more than three levels below a primary section.
6. **Same content, different entry.** Beginners, interview candidates and working designers use the same sections. Their goal only changes what Today recommends.
7. **Learner and internal are separate.** The internal console is its own surface with its own navigation and never appears in learner navigation.
8. **Immersion where it matters.** Lesson, Drill and Whiteboard Simulator hide global navigation to protect focus.

## 4. Roles and access

| Role | Description | Surfaces |
| --- | --- | --- |
| Visitor | Not signed in | Public site only |
| New user | Signed in, diagnostic not yet completed | Public site and onboarding; the learner app is limited until onboarding ends |
| Free learner | Completed onboarding, free plan | Learner app with free-tier limits |
| Paid learner | Active subscription | Learner app, no limits |
| Expert contributor | Writes Perspectives; also a learner account | Learner app plus the Contributor area of the internal console |
| Reviewer | Reviews Critiques | Reviewer area of the internal console |
| Admin | Runs the product | All of the internal console |

**Access by plan.**

| Capability | Visitor | Free learner | Paid learner |
| --- | --- | --- | --- |
| Marketing pages | Yes | Yes | Yes |
| Diagnostic and first Lesson | After sign-up | Yes | Yes |
| Lessons and Drills | No | Yes (some Drills) | Yes (all) |
| Challenges with AI Critique | No | 1 per week | Unlimited |
| Perspectives | No | Locked until Attempt submitted, limited Levels | All Levels after Attempt submitted |
| Decision Profile and Journal analytics | No | Basic | Full |
| Human expert Critique | No | Purchase per review | Purchase per review |

Free-tier limits are placeholders until pricing is set (see PRD Section 13).

## 5. Product structure

### 5.1 Three surfaces

| Surface | Audience | Entry route |
| --- | --- | --- |
| Public site | Visitors | `/` |
| Learner app | Signed-in learners | `/today` |
| Internal console | Admin, reviewers, expert contributors | `/admin` |

### 5.2 Learner app: primary sections

Four primary sections plus an avatar menu. Section names are fixed.

**1. Today** (`/today`). The daily home.

- Daily Set card and Streak
- Resume (any unfinished Attempt, Lesson or Drill)
- Recommended next (from Skill weaknesses)
- Fading Skills reminder

**2. Learn** (`/learn`). Lessons and Drills, organized by Skill.

- Skill path (all 8 Skills, with progress)
- Skill page (Lessons and Drills for one Skill)
- Lesson player
- Drill player

**3. Challenges** (`/challenges`). The core flow.

- Challenge browser (filters: Round type, Track, Difficulty, Skill)
- Challenge detail (Brief overview, start)
- Whiteboard Simulator (inside an Attempt)
- Attempt results: Critique, Perspectives, Compare, Session Report, Peer Answers

**4. Progress** (`/progress`). Everything about the user's growth.

- Overview
- Skills (Ratings)
- Decisions: Decision Profile, Tradeoff Map, Decision Cards, Calibration
- Journal
- History

**Avatar menu** (`/account`). Profile and goal, plan and billing, notifications, privacy and data, help, sign out.

### 5.3 Where each PRD pillar lives

| PRD pillar | Primary home | Also appears in |
| --- | --- | --- |
| 1. Skill diagnostic and personal path | Onboarding, then Learn (Skill path) | Progress > Skills |
| 2. Learn (Lessons) | Learn | Today (Daily Set), Critique (recommended Lesson) |
| 3. Drill | Learn | Today (Daily Set), Critique (recommended Drill) |
| 4. Whiteboard Simulator | Challenges | Today (Resume, Recommended) |
| 5. Critique | Challenges > Attempt > Critique | Progress > History |
| 6. Perspectives | Challenges > Attempt > Perspectives | Drill reveals, Progress > Tradeoff Map |
| Decision-making system | Progress | Challenges (Decision Cards after an Attempt) |

## 6. Navigation model

### 6.1 Primary navigation

| Item | Label | Route | Desktop | Mobile |
| --- | --- | --- | --- | --- |
| 1 | Today | `/today` | Left sidebar | Bottom tab |
| 2 | Learn | `/learn` | Left sidebar | Bottom tab |
| 3 | Challenges | `/challenges` | Left sidebar | Bottom tab |
| 4 | Progress | `/progress` | Left sidebar | Bottom tab |
| 5 | Avatar menu | `/account` | Sidebar footer | Top-right avatar |

The default landing section after sign-in is Today. For users who chose "prep for interviews" at onboarding, Today leads with a Challenge recommendation.

### 6.2 Global elements (visible on every learner page except immersive pages)

| Element | Contents | Notes |
| --- | --- | --- |
| Streak indicator | Streak count and today's Daily Set progress | Taps through to `/today` |
| Global search | Searches Challenges, Lessons, Drills, Skills | P1; see Section 12 |
| Upgrade prompt | Plan status and upgrade link | Free learners only |
| Avatar menu | Account links | Always present |

### 6.3 Secondary navigation (tabs inside a section)

| Section | Tabs |
| --- | --- |
| Learn | Skill path, All Lessons, All Drills |
| Challenges | Browse, In progress, Completed |
| Attempt results | Critique, Perspectives, Compare, Report |
| Progress | Overview, Skills, Decisions, Journal, History |

### 6.4 Contextual links (the loop)

These links are required wherever the source page appears.

| From | Must link to |
| --- | --- |
| Today | Daily Set, Resume item, recommended Challenge |
| Critique | The recommended Lesson, the recommended Drill, retry the Challenge |
| Perspectives | Compare view, the Lesson on the Skill that separated the user from Senior reasoning |
| Drill reveal | Related Lesson, next Drill in the Skill, related Challenge |
| Decision Card | Source Attempt, related Skill page |
| Skill page | Lessons, Drills and Challenges tagged to that Skill |
| Session Report | Retry, next recommended Challenge, Progress > Skills |
| Journal Entry (revisit) | Related Decision Profile insight |

### 6.5 Immersive modes

| Page type | Primary navigation | Exit behavior |
| --- | --- | --- |
| Lesson player | Hidden | Close returns to the previous page; progress autosaves |
| Drill player | Hidden | Same as Lesson |
| Whiteboard Simulator | Hidden | Exit asks for confirmation; autosave keeps the Attempt as In progress (WB-5) |
| Onboarding diagnostic | Hidden | Cannot be skipped on first run; can be retaken later (ON-6) |

### 6.6 Breadcrumbs and back behavior

- Pages deeper than the section root show a breadcrumb: Section > Object > Subpage (for example Challenges > Checkout Shipping > Critique).
- Back returns to the previous screen in the learner's path, never to a different section.
- Attempt results tabs are siblings, so switching between them does not add history entries.

### 6.7 Mobile and desktop emphasis

| Area | Mobile | Desktop |
| --- | --- | --- |
| Today, Learn, Progress | Primary | Fully supported |
| Challenge browse and Challenge detail | Fully supported | Fully supported |
| Whiteboard Simulator | Supported, photo upload is the sketch path | Primary |
| Internal console | Not supported | Primary |

## 7. Sitemap and page inventory

Route conventions: lowercase kebab-case, `[param]` for dynamic segments, slugs for content and IDs for user-owned records. Tabs and steps use query parameters (for example `?tab=` or `?stage=`) rather than new pages, unless stated. Access shows the minimum role that can open the page.

### 7.1 Public site

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| PUB-01 | Landing | `/` | Pitch, the core loop in 4 steps, Perspectives teaser, sign-up call to action | Visitor | PRD 1 |
| PUB-02 | How it works | `/how-it-works` | Explains Learn, Drill, Challenge, Critique, Perspectives and the decision profile | Visitor | PRD 5, 6 |
| PUB-03 | Pricing | `/pricing` | Free, Paid and expert-review plans compared | Visitor | PRD 11 |
| PUB-04 | About | `/about` | Mission, why decision-making, how experts are recruited and labeled | Visitor | PE-3 |
| PUB-05 | Privacy policy | `/privacy` | Legal | Visitor | PRD 9 |
| PUB-06 | Terms of service | `/terms` | Legal | Visitor | PRD 9 |
| PUB-07 | Log in | `/login` | Email and social login | Visitor | AC-1 |
| PUB-08 | Sign up | `/signup` | Account creation | Visitor | AC-1 |
| PUB-09 | Reset password | `/reset-password` | Request and complete reset | Visitor | AC-1 |

### 7.2 Onboarding (immersive)

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| ONB-01 | Choose goal | `/onboarding/goal` | Three goals: learn the basics, prep for interviews, level up | New user | ON-1 |
| ONB-02 | Diagnostic | `/onboarding/diagnostic?step=n` | Tap-and-chip decision scenarios across the 8 Skills | New user | ON-2, ON-3 |
| ONB-03 | Results | `/onboarding/results` | Skill profile and Decision Profile | New user | ON-3, ON-4 |
| ONB-04 | Recommended start | `/onboarding/start` | Recommended first Lesson for the weakest Skill, plus alternate entry to a Challenge | New user | ON-5 |

### 7.3 Today

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| TDY-01 | Today | `/today` | Daily Set card, Streak, Resume, recommended next, fading Skills | Free learner | RT-1, RT-2, RT-5 |
| TDY-02 | Daily Set player | `/today/set` | Runs the Lesson plus 3 Drills in sequence (immersive) | Free learner | RT-1, RT-3 |
| TDY-03 | Daily Set complete | `/today/set/complete` | XP earned, Streak update, next suggestion | Free learner | RT-2, RT-4 |

### 7.4 Learn

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| LRN-01 | Skill path | `/learn` | All 8 Skills with progress and the recommended next item | Free learner | SK-2, ON-5 |
| LRN-02 | All Lessons | `/learn/lessons` | Browse and filter Lessons (tab of Learn) | Free learner | LE-4 |
| LRN-03 | All Drills | `/learn/drills` | Browse and filter Drills (tab of Learn) | Free learner | DR-9 |
| LRN-04 | Skill page | `/learn/skills/[skill-slug]` | One Skill: description, user's Rating, its Lessons, Drills and Challenges | Free learner | LE-4, SK-1 |
| LRN-05 | Lesson player | `/learn/lessons/[lesson-slug]` | 4-6 screens: scenario, choice, reveal, apply, takeaway (immersive) | Free learner | LE-1, LE-2 |
| LRN-06 | Drill player | `/learn/drills/[drill-slug]` | Scenario, options, chips, optional sentence, confidence slider, locked reveal (immersive) | Free learner | DR-1 to DR-10 |

The Drill reveal is a state of LRN-06, not a separate page. It shows the peer distribution, junior and senior reasoning, the Tradeoff Map position, and links to the related Lesson and Challenge.

### 7.5 Challenges

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| CHL-01 | Challenge browser | `/challenges` | All Challenges with filters; tabs Browse, In progress, Completed | Free learner | WB-6, WB-7, WB-8 |
| CHL-02 | Challenge detail | `/challenges/[challenge-slug]` | Brief overview, Round type, Track, Difficulty, Skills tested, estimated time, Mode choice, start | Free learner | WB-1 |
| CHL-03 | Whiteboard Simulator | `/challenges/[challenge-slug]/attempts/[attempt-id]?stage=` | The 6-stage interview round (immersive); see Section 8.3 | Free learner | WB-1 to WB-9 |
| CHL-04 | Critique | `/challenges/[challenge-slug]/attempts/[attempt-id]/critique` | Rubric scores, top improvement, linked Lesson and Drill | Free learner | CR-1 to CR-3 |
| CHL-05 | Perspectives | `/challenges/[challenge-slug]/attempts/[attempt-id]/perspectives` | Expert answers by Level, locked until Attempt submitted | Free learner (limited Levels), Paid learner (all) | PE-1 to PE-4 |
| CHL-06 | Compare | `/challenges/[challenge-slug]/attempts/[attempt-id]/compare` | The user's answer beside each Level, with the level comparison view and Tradeoff Map | Free learner | PE-2, PE-5, DM-2 |
| CHL-07 | Session Report | `/challenges/[challenge-slug]/attempts/[attempt-id]/report` | Strengths, gaps, next steps, Decision Cards extracted | Free learner | WB-10, DM-1 |
| CHL-08 | Peer Answers | `/challenges/[challenge-slug]/peer-answers` | Other users' answers, visible only after the user's own Attempt is submitted | Free learner | CM-1, CM-2 |
| CHL-09 | Expert critique request | `/challenges/[challenge-slug]/attempts/[attempt-id]/expert-review` | Purchase and track a human review | Free learner | CR-5, AC-4 |

### 7.6 Progress

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| PRG-01 | Overview | `/progress` | Summary: ratings, streak, recent Attempts, latest Decision Profile insight | Free learner | SK-1, SK-4 |
| PRG-02 | Skills | `/progress/skills` | Rating per Skill over time | Free learner | SK-1, SK-2 |
| PRG-03 | Skill detail | `/progress/skills/[skill-slug]` | History for one Skill and linked content | Free learner | SK-1 |
| PRG-04 | Decision Profile | `/progress/decisions` | Tendencies, with the Decisions tab as the group root | Free learner (basic), Paid learner (full) | DM-6 |
| PRG-05 | Tradeoff Map | `/progress/decisions/tradeoff-map` | The user's decisions placed against peers and Levels | Free learner | DM-2 |
| PRG-06 | Decision Cards | `/progress/decisions/cards` | All extracted decisions, filterable by Skill and tradeoff | Free learner | DM-1 |
| PRG-07 | Decision Card detail | `/progress/decisions/cards/[card-id]` | One decision with its source Attempt | Free learner | DM-1 |
| PRG-08 | Calibration | `/progress/decisions/calibration` | Confidence vs result over time | Paid learner | DM-4 |
| PRG-09 | Journal | `/progress/journal` | List of Journal Entries | Free learner (basic), Paid learner (analytics) | DM-3 |
| PRG-10 | New Journal Entry | `/progress/journal/new` | Log a real decision: chose, rejected, expected | Free learner | DM-3 |
| PRG-11 | Journal Entry | `/progress/journal/[entry-id]` | Entry detail and the revisit step with the outcome | Free learner | DM-3 |
| PRG-12 | History | `/progress/history` | All Attempts, Lessons and Drills completed | Free learner | SK-4 |

### 7.7 Account (avatar menu)

| ID | Page | Route | Purpose and content | Access | PRD refs |
| --- | --- | --- | --- | --- | --- |
| ACC-01 | Profile and goal | `/account/profile` | Name, goal, level of experience | Free learner | ON-1 |
| ACC-02 | Plan and billing | `/account/plan` | Current plan, upgrade, invoices, cancel | Free learner | AC-2 to AC-5 |
| ACC-03 | Notifications | `/account/notifications` | Email and push controls by type | Free learner | NT-3 |
| ACC-04 | Privacy and data | `/account/privacy` | Export data, delete account | Free learner | AC-6 |
| ACC-05 | Help | `/account/help` | Support and feedback | Free learner | CR-6 |

### 7.8 System pages and states

| ID | Page or state | Route or trigger | Notes |
| --- | --- | --- | --- |
| SYS-01 | Not found | any unknown route | Links back to Today or the landing page |
| SYS-02 | Error | unhandled error | Offers retry, keeps drafts safe |
| SYS-03 | Offline | no connection | Autosaved Attempt and Drill progress resume later (WB-5) |
| SYS-04 | Upgrade prompt | free limit reached | Modal explaining the limit and the Paid plan |
| SYS-05 | Locked state | Perspectives, Peer Answers or Drill reveal before commitment | Same layout as unlocked, with a clear "submit to unlock" action |
| SYS-06 | Critique pending | critique still generating | Waiting state with progress, never a blank screen |
| SYS-07 | Maintenance | planned downtime | Static page |

## 8. Page anatomy

Content blocks per key page, in priority order from top to bottom. This is the content hierarchy, not the visual layout. Blocks marked (state) change with user data.

### 8.1 Today (TDY-01)

1. Greeting and Streak (state)
2. Daily Set card: progress, time estimate, start or continue (state)
3. Resume: unfinished Attempt, Lesson or Drill (state; hidden when none)
4. Recommended next: one Lesson or Challenge chosen from the weakest Skill, with the reason shown (state)
5. Fading Skills: Skills not practiced recently, with a 2-minute action (state)
6. Latest insight from the Decision Profile (state)

### 8.2 Learn pages

**Skill page (LRN-04).**

1. Skill name and one-sentence definition
2. User's Rating and trend (state)
3. Lessons in this Skill, in recommended order
4. Drills in this Skill
5. Challenges that test this Skill
6. Common mistakes in this Skill

**Lesson player (LRN-05).** Screens in fixed order: scenario, choice, reveal, apply, takeaway. Each screen holds one idea and under 25 words (LE-1). A progress indicator is always visible.

**Drill player (LRN-06).**

1. Scenario
2. Options (2-3)
3. Chips for "optimized for" and "gave up" (tier 2)
4. Optional sentence starter or voice (tier 3 and 4)
5. Confidence slider
6. Commit action
7. Reveal (locked until commit): peer distribution, junior reasoning, senior reasoning, personalized note, Tradeoff Map position
8. Next actions: related Lesson, next Drill, related Challenge

### 8.3 Whiteboard Simulator (CHL-03)

One page with six stages. The stage is held in the URL (`?stage=`) so refresh and resume return to the same point.

| Stage | Name | Content | Timer | Autosave |
| --- | --- | --- | --- | --- |
| 1 | Brief | The prompt and constraints; Mode shown | Starts on entering stage 2 | Yes |
| 2 | Clarify | Chat with the Interviewer answering from the Brief | Running | Yes |
| 3 | Assumptions and user | Assumptions list; the chosen user | Running | Yes |
| 4 | Sketch | Canvas, or photo upload | Running | Yes |
| 5 | Write-up | Fields: priorities, tradeoffs, what you cut, what you would test | Running | Yes |
| 6 | Follow-ups and submit | Optional voice follow-up questions; confirm and submit | Stops on submit | Yes |

Practice mode adds a hints panel to every stage. Interview mode hides hints and enforces the timer.

### 8.4 Attempt results (CHL-04 to CHL-07)

**Critique (CHL-04).**

1. Overall summary and the single most important thing to improve
2. Rubric scores: problem framing, prioritization, tradeoffs, communication, feasibility awareness, each with a short explanation
3. Strengths
4. Recommended Lesson and Drill, linked to the weakest rubric item
5. Request expert review (Paid or purchasable)
6. Rate this Critique and flag as unhelpful (CR-6)

**Perspectives (CHL-05).**

1. Level selector: Junior, Mid, Senior, Lead/Principal
2. For the selected Level: how they framed the problem, questions asked, priorities and cuts, tradeoff accepted, success measures, what they would refuse, time split
3. Expert label: Level, domain, and an AI label if applicable (PE-4)
4. Link to Compare

**Compare (CHL-06).**

1. The user's answer beside each Level, row by row on the same dimensions
2. Level comparison: what changes in reasoning from Junior to Lead/Principal
3. Tradeoff Map with the user, Perspectives and peers
4. The Skill where the user's reasoning differs most, with a Lesson link

**Session Report (CHL-07).**

1. Strengths and gaps
2. Decision Cards extracted from the Attempt (user can edit before saving)
3. Rating changes per Skill
4. Next steps: retry, next Challenge, Lesson or Drill

### 8.5 Progress pages

**Overview (PRG-01).** Ratings summary, Streak, recent Attempts, Decision Profile insight, Calibration highlight (Paid).

**Decision Profile (PRG-04).** Tendencies (for example "you optimize for speed over safety"), evidence from specific Decision Cards, and a link to the Tradeoff Map.

## 9. Taxonomies

Every content item is tagged with these. Tag values are fixed lists managed in the internal console.

### 9.1 Skills (8)

| Slug | Name |
| --- | --- |
| `problem-framing` | Problem framing |
| `user-prioritization` | User prioritization |
| `tradeoffs` | Tradeoffs |
| `feasibility` | Feasibility |
| `business-viability` | Business viability |
| `scoping` | Prioritization and scoping |
| `communication` | Communication |
| `systems-thinking` | Systems thinking |

### 9.2 Other tag sets

| Tag set | Values | Applied to |
| --- | --- | --- |
| Level | Junior, Mid, Senior, Lead/Principal | Perspectives; Drill reveal reasoning |
| Difficulty | Beginner, Intermediate, Advanced | Lessons, Drills, Challenges |
| Round type | Whiteboard, App critique, Portfolio, Design-and-business case, Cross-functional | Challenges |
| Track | Consumer, B2B, Fintech, Marketplace | Challenges |
| Mode | Interview, Practice | Attempts |
| Tradeoff chips | Speed, Control, Trust, Simplicity, Cost (extendable) | Drills, Decision Cards |
| Tradeoff axes | Speed vs Control (additional axes to be defined) | Tradeoff Map |
| Goal | Learn the basics, Prep for interviews, Level up | User profile |

### 9.3 Tagging rules

1. Every Lesson and Drill has exactly one primary Skill and up to two secondary Skills.
2. Every Challenge has 2 to 4 Skills it tests.
3. Every Critique rubric item maps to one Skill.
4. Every Decision Card carries the Skills of its source Attempt or Drill.

## 10. Object model and content hierarchy

How the objects relate. This is a structural reference for the data layer, not a database schema.

| Object | Belongs to | Contains | Key attributes | Canonical page |
| --- | --- | --- | --- | --- |
| Skill | Nothing (root) | Lessons, Drills, Challenges (by tag) | slug, name, definition | LRN-04 |
| Lesson | Skill | 4-6 screens | slug, title, Difficulty, primary Skill, secondary Skills | LRN-05 |
| Drill | Skill | Scenario, 2-3 options, chip set, reveal content (peer distribution, junior and senior reasoning) | slug, Difficulty, Skills | LRN-06 |
| Challenge | Skills (2-4), Track, Round type | Brief, Rubric version, Perspectives | slug, Difficulty, time estimate, Track, Round type | CHL-02 |
| Brief | Challenge | Facts the Interviewer answers from, constraints | version | CHL-03 stage 1 |
| Perspective | Challenge, Level | Framing, questions, priorities, cuts, tradeoff, success measures, refusals, time split | Level, domain, expert, AI label flag | CHL-05 |
| Attempt | User, Challenge | Clarifying Q and A, assumptions, chosen user, sketch, write-up, follow-ups, Mode, timer data | status (in progress, submitted), Mode, timestamps | CHL-03 |
| Critique | Attempt | Rubric scores, top improvement, recommendations, reviewer flags | Rubric version, source (AI or human), rating by user | CHL-04 |
| Session Report | Attempt | Strengths, gaps, next steps, Rating changes | created at | CHL-07 |
| Decision Card | User, source (Attempt or Drill) | Decision, optimized for, gave up | Skills, chips | PRG-07 |
| Decision Profile | User | Tendencies, linked Decision Cards | updated at | PRG-04 |
| Journal Entry | User | Chose, rejected, expected, outcome (added on revisit) | status, revisit date | PRG-11 |
| Rating | User, Skill | Value, history | value, date | PRG-03 |
| Daily Set | User, date | 1 Lesson, 3 Drills | completion state | TDY-02 |
| Streak | User | Daily completion history | count, freeze state | TDY-01 |
| Subscription | User | Plan, status | plan, renewal date | ACC-02 |

**Hierarchy in one line.** Skill > (Lesson, Drill, Challenge) > Attempt > (Critique, Session Report, Decision Cards) > Decision Profile.

## 11. Gating, locked states and empty states

### 11.1 Unlock rules

| Content | Locked until | Locked state shows |
| --- | --- | --- |
| Drill reveal | User commits an option | Preview of what the reveal holds, and a commit action |
| Perspectives | User submits the Attempt | Level names with a "submit to unlock" action |
| Peer Answers | User submits the Attempt | Same |
| Compare | User submits the Attempt | Same |
| Additional Perspective Levels (free tier) | Paid plan | Level names with an upgrade action |
| Calibration view | Paid plan | Preview with an upgrade action |
| Unlimited Challenges | Paid plan | Weekly limit message with an upgrade action |

### 11.2 Empty states

| Page | Empty state message intent | Primary action |
| --- | --- | --- |
| Today (no Daily Set yet) | Welcome, explain Daily Set | Start Daily Set |
| Challenges > In progress | Nothing in progress | Browse Challenges |
| Challenges > Completed | No completed Attempts yet | Start a Challenge |
| Progress > Decision Cards | Decision Cards appear after your first Attempt or Drill | Start a Drill |
| Progress > Journal | Log your first real decision | New entry |
| Progress > Calibration | Needs 10 answers with confidence ratings (placeholder number) | Start a Drill |
| Peer Answers (none yet) | Be among the first to answer | None |

## 12. Search and filters

Global search is P1. Filters are P0 on the pages listed.

| Surface | Searches or filters | Fields |
| --- | --- | --- |
| Global search | Challenges, Lessons, Drills, Skills | Title, Skill, concept keywords |
| Challenge browser (CHL-01) | Filters | Round type, Track, Difficulty, Skill, status (new, in progress, completed) |
| All Lessons (LRN-02) | Filters | Skill, Difficulty, status |
| All Drills (LRN-03) | Filters | Skill, Difficulty, status |
| Decision Cards (PRG-06) | Filters | Skill, tradeoff chip, date |
| Journal (PRG-09) | Filters | Status (open, revisited), date |
| History (PRG-12) | Filters | Type (Attempt, Lesson, Drill), Skill, date |

Search results are grouped by object type and labeled with the canonical name (Challenge, Lesson, Drill, Skill).

## 13. Notification map

| Notification | Trigger | Channel | Destination route |
| --- | --- | --- | --- |
| Welcome | Sign-up complete | Email | `/onboarding/goal` or `/today` |
| Critique ready | Critique finished generating | Email, push | `/challenges/[slug]/attempts/[id]/critique` |
| Expert review ready | Human review returned | Email, push | Same as above |
| Streak at risk | No Daily Set completed by evening (user local time) | Push | `/today/set` |
| Fading Skill | Skill not practiced for a set period | Push, email | `/learn/skills/[slug]` |
| Journal revisit | Revisit date reached | Push, email | `/progress/journal/[id]` |
| Receipt and plan changes | Billing events | Email | `/account/plan` |

Every notification type can be turned off individually at `/account/notifications` (NT-3).

## 14. Internal console

Separate surface under `/admin`, desktop only, with its own left navigation. Access by role: Admin sees all, Reviewer sees Reviews, Expert contributor sees Contributor.

| ID | Area | Route | Purpose | Role | PRD refs |
| --- | --- | --- | --- | --- | --- |
| ADM-01 | Dashboard | `/admin` | Queue sizes, content gaps, critique quality flags | Admin | AD-3 |
| ADM-02 | Challenges | `/admin/challenges` | Create and edit Challenges, Briefs, tags | Admin | AD-2 |
| ADM-03 | Lessons | `/admin/lessons` | Lesson editor with Skill tagging | Admin | AD-2 |
| ADM-04 | Drills | `/admin/drills` | Drill editor: options, chips, reveal content | Admin | AD-2 |
| ADM-05 | Perspectives | `/admin/perspectives` | All expert answers, review and publish, AI label control | Admin | AD-1, PE-3, PE-4 |
| ADM-06 | Contributor workspace | `/admin/contribute` | Expert submits a Perspective using the structured fields | Expert contributor | AD-1 |
| ADM-07 | Reviews | `/admin/reviews` | Reviewer queue: assign, score, compare with AI output | Reviewer, Admin | AD-3, CR-4 |
| ADM-08 | Flagged critiques | `/admin/flags` | Critiques users rated unhelpful or flagged | Admin, Reviewer | CR-6, AD-6 |
| ADM-09 | Rubric and prompts | `/admin/rubric` | Version the Rubric and AI prompts, test against samples, roll back | Admin | AD-5, CR-7 |
| ADM-10 | Taxonomies | `/admin/taxonomies` | Manage Skills, Tracks, chips and axes | Admin | PRD 9 |
| ADM-11 | Users | `/admin/users` | Look up users, plans, role assignment | Admin | AC-3 |
| ADM-12 | Contributor payments | `/admin/payments` | Track what is owed per contributed answer | Admin | AD-4 |
| ADM-13 | Moderation | `/admin/moderation` | Peer Answers and user-submitted content | Admin | AD-6, CM-1 |

## 15. Naming and labeling conventions

**Interface labels.**

| Action or state | Label | Never |
| --- | --- | --- |
| Begin a Challenge | Start Challenge | Begin test, Take exam |
| Complete an Attempt | Submit Attempt | Finish, Done |
| Retry a Challenge | Try again | Redo, Retake |
| Unlock Perspectives | See how others solved it | Show answer |
| Attempt status | In progress, Submitted | Draft, Pending |
| Journal status | Open, Revisited | Active, Closed |
| Critique source | AI Critique, Expert Critique | Auto review |
| Perspective source | Expert answer, AI-generated (labeled) | Official solution |

**Naming rules.**

1. Interface labels use sentence case. Section names (Today, Learn, Challenges, Progress) are single words.
2. Never use "correct" or "incorrect" for a decision. Use "optimizes for" and "gives up" (PRD principle: no single correct answer).
3. Routes use plural nouns for collections (`/challenges`) and slugs for items (`/challenges/checkout-shipping`).
4. Code identifiers use the snake\_case names in Section 2.
5. Page IDs (PUB, ONB, TDY, LRN, CHL, PRG, ACC, SYS, ADM) are stable. A removed page keeps its ID retired, never reused.

## 16. Open questions and next documents

**Open IA questions.**

1. Should the Challenge browser also show a public preview for visitors (useful for sharing and SEO), or stay fully behind sign-up?
2. Are Peer Answers a separate page (CHL-08) or a tab inside Compare?
3. Which additional Tradeoff Map axes beyond Speed vs Control are needed at launch?
4. How many Skills per Daily Set Drill, and does the Daily Set mix Skills or stay within one?
5. Free-tier numbers (weekly Challenges, Drills, Perspective Levels) are placeholders until pricing is set.
6. Does the product need a public Perspectives or expert profile page, or do experts stay labeled only by Level and domain?

**Next documents.**

1. User flows (each core journey step by step, using the page IDs above)
2. Data model and schema
3. Design specification (visual identity, UI, motion), to be added to the PRD later
