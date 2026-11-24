# Design guidelines: Design Decision Gym (working title)

Oct 18, 2026 · @Dhruvvvv

This document explains how we think about design and why. `design.md` holds the exact tokens and component behavior. Read this first to understand the intent, then use `design.md` to build. If you hit a case neither covers, decide by the principles in Section 2 and note the decision.

---

## 1. The idea

The product trains judgment, so the experience should feel like a place where judgment happens: a designer's desk.

The landing page opens on a green cutting mat. Objects sit on it the way they would on a real desk: a sticky note, a timer, a card with two options, a set of level tags. You can pick them up and move them. Each one tells you one true thing about the product. Then a sheet of paper slides over the mat and the page goes calm. The rest of the site is paper, grid paper and white space.

The learner app keeps the paper and drops the desk. Once someone is practicing, the job of the design is to disappear and let them think.

That split is deliberate. The site is where we earn trust through taste. The app is where we protect focus.

---

## 2. Principles

**1. The experience leads, features follow.**
Every screen starts from what the person is trying to do and feel, not from what we want to show. If a feature makes a screen worse, the feature moves.

**2. Taste is mostly restraint.**
The reference sites feel expensive because of what they leave out: few colors, few type sizes, wide margins, one thing to look at. Spend boldness in one place per screen and keep everything around it quiet.

**3. Be physical, not decorative.**
The mat objects have weight, shadows that agree with each other, and a reason to exist. Nothing is on screen only to fill space. If an element does not carry meaning or invite an action, remove it.

**4. Motion answers the person.**
Things move because someone touched them, committed something, or needs to look somewhere. The one exception is the hero drop, which happens once. Motion that only says "this site has animations" is out.

**5. Meaning lives inside the sentence.**
The wax-seal letter reference shows the best idea in the set: mark the meaning where it is read. Our version is the pair of highlighted phrases, *optimizes for* and *gives up*, which appear wherever a decision is explained.

**6. Direct attention by subtraction.**
The hover video does not add an effect to the hovered item. It quiets everything else. Use that move whenever we want focus: reduce the rest instead of amplifying the one.

**7. No right answers, so no verdict colors.**
The product's thesis is that decisions are tradeoffs. The interface must never imply a decision is correct or wrong. That is why decisions use blue and amber (two different costs) rather than green and red.

**8. Quiet is a feature.**
No mascots, no confetti, no streak fireworks, no leagues. Progress is acknowledged with precision (a number moves, a line settles), not with celebration.

---

## 3. What we took from each reference

We borrow principles and structure. We do not borrow artwork, brand marks or specific object illustrations. Anything on our mat is drawn for our product.

| Reference | What it teaches | How we use it |
| --- | --- | --- |
| Acctual (green mat) | A surface with objects feels like a place. The type stays calm so the scene does the talking | The hero mat, object shadows, floating pill nav, single pill button |
| Grid paper (blank sheet) | A pale grid with crosshair marks reads as a drafting table without any green | The transition surface after the hero, and the Whiteboard canvas |
| Pantom | A serif italic mixed into sans type has instant personality. A plus-grid is a distinctive image built from one mark | Instrument Serif with General Sans. The plus mark echoes our grid-paper crosshairs |
| Sesame | Confidence from margin, gray body text and a single black line | The paper sections and the reading column |
| Wax-seal letter | Meaning highlighted in context; text fading to invite more reading | The highlighted-phrase component |
| Hover video | Focus by blurring the rest; a label morphing into an action; a preview rising | The focus row for the feature section |

Why not copy Acctual's green exactly: the mat is the signature, and a recognizable palette that belongs to another company would weaken ours. We keep green because you chose it, but we tune it (deeper, slightly cooler) and make every object ours.

---

## 4. The two surfaces

### 4.1 The site

Expressive, but still disciplined. It has exactly one memorable thing, the desk, and a calm page below it.

Page structure (draft):

```
 ┌──────────────────────────────────────────┐
 │  [ floating pill nav ]                   │
 │                                          │
 │   ▭ sticky      Practice the decisions   │  ← green mat, grid lines,
 │              ┌   behind the design.      │    objects on it,
 │      A|B     │   [ Start practicing ]    │    headline centered
 │   ▭ timer    └        Jr Mid Sr Lead ▭   │
 ╰──────────────────────────────────────────╯
 ╭ paper sheet slides over the mat ─────────╮
 │                                          │
 │   (generous whitespace)                  │
 │                                          │
 │   The loop, as a focus row               │  ← hover focus pattern
 │   Attempt · Critique · Perspectives ·    │
 │   Lesson                                 │
 │                                          │
 │   (grid paper band)                      │
 │   Same problem, four levels              │  ← highlighted phrases
 │                                          │
 │   Pricing, closing call to action        │
 └──────────────────────────────────────────┘
```

The loop section may use numbering because it is a real sequence (Attempt, Critique, Perspectives, Lesson). Nothing else on the site is numbered.

Hero headline candidates (draft, for you to pick or replace):
- Practice the decisions behind the design.
- Where designers train their judgment.
- Make the call. Then see how others made it.

### 4.2 The app

Paper only. One idea per screen. The serif appears in a few chosen places (the greeting on Today, the scenario text in a Drill, the Reveal headline) so the app keeps a thread to the site without performing. Everything else is General Sans.

Immersive pages (Lesson, Drill, Whiteboard Simulator, diagnostic) hide navigation and sit in a narrow centered column. The only decoration is the paper.

The Whiteboard canvas uses the grid paper. It is the one place the site's drawing surface and the product are the same thing.

---

## 5. Designing the hero desk

The desk is a toy with a purpose. Design it like one.

**Objects.** Eight items. Six carry a fact, two (binder clip, tape) are pure tactility. Every fact is one sentence, 14 words or fewer, and true to the PRD. We never make claims the product does not back up.

**Layout.** Objects sit mostly toward the edges, leaving the center for the headline and button. Rotations vary between about -14° and +14°. Some overlap the edge of the viewport, as in the Acctual reference, so the mat feels bigger than the screen. Nothing sits on the button.

**Physicality.**
- Light comes from the top-left, always. Shadows fall down and right. This one rule does most of the work of making it feel real.
- Resting shadows are layered (four layers), not a single blur. Lifted shadows are longer and softer.
- Objects overlap like paper. They do not collide or push each other.

**Discoverability.** Visitors should learn the desk is interactive in under three seconds without instructions. Two cues do this: the drop animation at load (objects arrive, so they are obviously loose), and a subtle lift on hover (the cursor changes to a grab hand, the object rises). No "drag me" label.

**Facts as a reward.** Hover (or tap) reveals the note card. It is a tiny reward for curiosity and it teaches the product. Keep the note card text plain. Do not put calls to action in it.

**What not to do on the desk:** no physics engine, no objects flying around by themselves, no sound, no cursor trail, no tilt-toward-cursor on every object. The hero drop and the drag are enough. One more effect would turn taste into noise.

---

## 6. Motion

You chose spring physics with a little overshoot, imported from motion.dev. Here is how to keep it tasteful.

**Overshoot is seasoning.** Bounce is 0.15 to 0.3. At 0.15 a button press feels alive. At 0.3 a dropped object feels like it landed. Beyond that it feels like a cartoon, which is the wrong tone for a product about judgment.

**Springs for movement, tweens for light.** Position, scale and rotation use springs. Opacity and blur use short tweens, because an opacity spring that overshoots looks like a glitch.

**Duration beats stiffness numbers.** The tokens use Motion's `duration` and `bounce` so the feel is predictable and easy to tune from two numbers.

**The app is quieter.** Maximum bounce drops to 0.15, with a single exception: the moment someone commits a Drill answer and sees the Reveal. That is the product's central moment and it earns a slightly livelier settle (0.25).

**Orchestrate one moment, not ten.** The hero drop is the single entrance sequence on the site. Sections below do not fade up as you scroll. If a section feels dead without an entrance animation, the section needs better content or layout, not motion.

**Performance is part of taste.** Only transform, opacity and filter animate. Blur is limited and disabled on small screens. If the frame rate drops on a mid-range phone, we cut effects before we cut smoothness.

**Reduced motion is a real design.** It is not "no animation". Objects appear in place, notes fade, the focus row swaps without blur. The experience stays complete.

---

## 7. Interaction patterns

| Pattern | Where | Summary |
| --- | --- | --- |
| Drag and settle | Hero desk | Grab an object, it lifts and rotates slightly, comes to the front, settles on release |
| Hover fact | Hero desk | After 80ms, a note card springs in with one sentence |
| Focus row | Site feature section | Hovered item's label becomes an action; others blur back; preview rises |
| Highlighted pair | Reveals, Decision Cards, site | Optimizes for (blue, solid underline) beside gives up (amber, dashed underline) |
| Commit and reveal | Drill | Commit locks the answer; the Reveal expands in place; the user's point lands on the Tradeoff Map last |
| Locked outline | Perspectives, Peer Answers, Compare | Same layout as unlocked, structure drawn as an outline, one sentence and one action |
| Waiting line | Critique pending | A thin progress line with plain-language stages; never a blank screen |

Every pattern must work with keyboard and touch, not only a mouse.

---

## 8. Typography in practice

Instrument Serif is the voice. General Sans is the clear speaker.

- Serif for headlines and a few app moments, at 24px and above. It is a display face and gets thin and fussy when small.
- Sans for everything you read at length or tap.
- The mix inside a headline happens at a phrase boundary that mirrors meaning. For example, a headline about reasoning can set the reasoning phrase in italic serif. It should never be a single italic or colored word added for decoration, which reads as a template trick.
- Sentence case, always. No all-caps labels, no tracked-out eyebrows above headings, no monospace for small labels. Structure comes from hierarchy and space.
- Body copy keeps to about 65 characters per line.

---

## 9. Color in practice

- **Green** belongs to the mat and nowhere else except the small growth color (`--growth`), which marks improvement in the app. They are different greens on purpose: one is a material, the other is a signal.
- **Paper tones** do the heavy lifting. Page, raised, sunk. Most screens use two of the three.
- **Ink** is the primary action color. A near-black pill is the calmest strong signal available on paper.
- **Blue and amber** are reserved for the pair *optimizes for* and *gives up*. If we use them for anything else, they stop meaning something.
- **Red** appears only for system errors and destructive actions. It never marks a decision.

---

## 10. Writing

Words are interface. Treat them with the same care as spacing.

- Say what will happen. "Start Challenge", "Submit Attempt", "Try again", "See how others solved it". The same action keeps the same name from button to toast to confirmation.
- Use the canonical vocabulary from the IA. Never "quiz", "test", "solution", "grade".
- Never "correct" or "incorrect". Say what a decision optimizes for and what it gives up.
- Errors state what happened and what to do next, without apology or drama.
- Empty states are invitations: say the one action to take.
- Hover facts are the copy most likely to feel like marketing. Keep them concrete and checkable.
- Avoid: "unlock your potential", "supercharge", "welcome to", exclamation marks in the app.

---

## 11. Accessibility is part of the taste

- Contrast is checked on the mat as well as on paper.
- Everything revealed on hover is also revealed on focus and on tap.
- Dragging is never required. Arrow keys nudge objects, and every fact is reachable with Tab.
- Highlighted phrases differ by underline style and marker shape, not only by color.
- Reduced motion has its own designed behavior (Section 6).
- Targets are at least 44px.

A site that only works with a mouse and good eyesight is not tasteful, however good it looks.

---

## 12. Anti-patterns (things that make a site look generated)

If you notice any of these, remove them.

- An all-caps, tracked-out label above every heading
- Every section fading up on scroll, and a hover lift on every card
- A grid of identical rounded cards with the same soft gray shadow
- Gradient washes used as decoration
- One border radius on everything
- Monospace labels for small data
- "→" appended to every link and button
- A single word in a headline made italic or colored for no reason
- Numbered 01 / 02 / 03 markers on content that is not a sequence
- Warm cream backgrounds with a terracotta accent
- Mascots, confetti, badges and fireworks

---

## 13. How we review a screen

Before anything ships, ask:

1. What is the one memorable thing on this screen? Is everything else quiet?
2. Does each animation respond to an action or direct attention?
3. Does it work with keyboard, touch and reduced motion?
4. Does it use only the tokens in `design.md`?
5. Would it still feel like this product with the images removed?
6. What is the one accessory we can take off?

The last question is the most important. When in doubt, take it off.

---

## 14. Decisions made and open questions

Decided:
- Mat color is green.
- Type: Instrument Serif and General Sans.
- Motion: spring physics with slight overshoot, using the `motion` library.
- The mat and objects exist only on the landing page hero.
- The app is much quieter than the site.

Open:
1. Final product name, logo and favicon.
2. Hero headline (three candidates in Section 4.1).
3. How the seven objects are drawn: hand-built SVG, or rendered 3D. This affects the realism budget and load weight.
4. Whether the A / B card on the desk should link to a free sample Drill.
5. Confirmation of General Sans licensing for production.
6. Dark mode for the app, as a deliberate later pass.

---

## 15. Suggested next step

Build the hero as a working prototype before anything else. It carries the most taste risk: the mat, the object shadows, the drop, the drag and the note cards. If it feels right, the rest of the site has a standard to meet. If it does not, we find out in a day instead of after the whole build.
