# design.md: Design Decision Gym (working title)

Oct 18, 2026 · @Dhruvvvv

The compact, implementable design spec. It holds tokens, rules and component behavior. The reasoning behind the choices lives in `design-guidelines.md`. When the two disagree, flag it instead of choosing silently.

Companion documents: `prd.md` (what we build), `information-architecture.md` (where things live, canonical names). Use the canonical names from the IA in code and labels.

---

## 0. Rules for the coding agent

1. Use only the tokens in this file. If a value is not here, ask. Do not invent colors, radii, shadows or easings.
2. Two surfaces, two personalities: the **site** (expressive) and the **app** (quiet). Set `data-surface="site"` or `data-surface="app"` on the root and let tokens switch (Section 12).
3. The green mat exists on the landing page hero only. Never use it, its objects or its grid inside the learner app.
4. Animate transforms with springs. Animate opacity and filter with tweens. Never spring opacity.
5. Every hover interaction needs a keyboard and touch equivalent. Every animation needs a reduced-motion fallback (Section 10).
6. Motion library: `motion` (motion.dev). Import from `motion/react`. Components using it are client components (`"use client"`).
7. No emoji as UI, no confetti, no mascots, no leagues (PRD RT-6).
8. Never label a decision correct or incorrect (IA Section 15). Use "optimizes for" and "gives up".

---

## 1. Direction in one paragraph

A designer's desk where decisions get made. The landing page opens on a green cutting mat with physical objects the visitor can pick up and move; each object reveals one true fact about the product. Below it, a sheet of paper slides over the mat and the page becomes calm: white space, grid paper, serif and sans type. The app is the same paper without the desk: quiet, focused, one idea per screen.

Reference observations (principles only, no copied assets): Acctual (objects on a mat, calm type), Pantom (serif/sans mix, plus-grid), Sesame (restraint and margin), the wax-seal letter (meaning highlighted inside the sentence), and the hover video (focus directed by blurring everything else).

---

## 2. Surfaces

| Aspect | Site (`data-surface="site"`) | App (`data-surface="app"`) |
| --- | --- | --- |
| Purpose | Make someone feel the product's taste, then sign up | Help someone think without distraction |
| Background | Mat (hero), grid paper, paper | Flat paper |
| Objects and drag | Yes, hero only | Never |
| Serif use | Headlines, large moments | Greeting, Drill scenario, Reveal headline only |
| Max spring bounce | 0.3 | 0.15 (0.25 allowed once: the Drill commit moment) |
| Shadows | Object shadows plus card shadow | Hairline borders, minimal shadow |
| Entrance motion | One orchestrated hero moment | None. State changes only |
| Accent color | Full semantic set | Ink primary. Blue/amber only for optimized-for / gave-up |
| Density | Generous (160px section gaps) | Comfortable (24 to 48px gaps) |

---

## 3. Color tokens

```css
:root {
  /* Mat (site hero only) */
  --mat: #1d5139;
  --mat-deep: #143a29;
  --mat-line-minor: rgba(255, 255, 255, 0.07);
  --mat-line-major: rgba(255, 255, 255, 0.14);
  --on-mat: #ffffff;
  --on-mat-2: rgba(255, 255, 255, 0.78);

  /* Paper */
  --paper: #f7f7f5;          /* default page */
  --paper-raised: #ffffff;   /* cards, inputs, sheet over mat */
  --paper-sunk: #efefec;     /* grid paper, wells */
  --hairline: #e4e4e0;
  --hairline-strong: #cfcfca;

  /* Ink */
  --ink: #1a1a1a;
  --ink-2: #5e5e5a;          /* secondary text */
  --ink-3: #8f8f8a;          /* tertiary, placeholder (not for essential text) */

  /* Semantic */
  --optimizes: #2f6fe4;      /* what a decision optimizes for */
  --optimizes-soft: #e6eefc;
  --gives-up: #c98408;       /* what a decision gives up */
  --gives-up-soft: #fbf0d8;
  --growth: #2e9b63;         /* improvement, rating up */
  --growth-soft: #e3f4ea;
  --danger: #d9402f;         /* system errors and destructive actions only */

  /* Mat objects (illustration colors, hero only) */
  --obj-sticky: #f6d84c;
  --obj-tape: #3c8de8;
  --obj-label: #e04a3a;
  --obj-clip: #8c2a20;

  /* Grid paper */
  --grid-minor: rgba(26, 26, 26, 0.045);
  --grid-cross: 0.35; /* opacity of crosshair marks */
}
```

Rules:
- `--danger` never marks a decision. A decision is never "wrong". Red is for failed uploads, payment errors, deletions.
- `--optimizes` and `--gives-up` always appear as a pair, in that order.
- Never signal state with color alone. Pair with an underline style, icon or label (Section 9.5).
- Contrast: body text on paper must meet 4.5:1 (`--ink` and `--ink-2` pass). `--ink-3` is for non-essential hints only. On mat use `--on-mat` for text that matters.
- Disallowed: gradient washes as decoration, warm-cream backgrounds, tinted-black backgrounds.

---

## 4. Typography

| Role | Family | Weights |
| --- | --- | --- |
| Display and emphasis | **Instrument Serif** (Regular, Italic) | 400 only |
| UI and body | **General Sans** | 400, 500, 600 |

Sourcing: Instrument Serif from Google Fonts (OFL). General Sans from Fontshare; confirm its current license terms before launch. Self-host both with `next/font/local` (or `next/font/google` for Instrument Serif). Provide fallbacks: `"Instrument Serif", "Times New Roman", serif` and `"General Sans", system-ui, -apple-system, "Segoe UI", sans-serif`.

```css
:root {
  --font-serif: "Instrument Serif", "Times New Roman", serif;
  --font-sans: "General Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
}
```

### Scale (site)

| Token | Size / line height | Family | Tracking | Use |
| --- | --- | --- | --- | --- |
| `display` | clamp(56px, 9vw, 112px) / 0.96 | serif | -0.025em | Hero headline |
| `h1` | clamp(40px, 6vw, 72px) / 1.0 | serif | -0.02em | Section headline |
| `h2` | clamp(30px, 4vw, 48px) / 1.05 | serif | -0.015em | Sub-section |
| `h3` | 24px / 1.25 | sans 500 | -0.005em | Card title |
| `lead` | 20px / 1.5 | sans 400 | 0 | Intro paragraph |
| `body` | 17px / 1.55 | sans 400 | 0 | Body |
| `small` | 14px / 1.45 | sans 400 | 0 | Captions, helper text |
| `micro` | 12px / 1.4 | sans 500 | 0.01em | Pills, tags (sentence case) |

### Scale (app)

| Token | Size / line height | Family | Use |
| --- | --- | --- | --- |
| `app-title` | 32px / 1.1 | serif | Today greeting, Reveal headline |
| `app-scenario` | 26px / 1.25 | serif | Drill and Lesson scenario text |
| `app-h` | 20px / 1.3 | sans 600 | Section headings |
| `app-body` | 16px / 1.5 | sans 400 | Body |
| `app-small` | 14px / 1.45 | sans 400 | Secondary |
| `app-micro` | 12px / 1.4 | sans 500 | Chips, tags |

Rules:
- Instrument Serif is never used below 24px. It is a display face.
- Line length: 65 characters maximum for body (`max-width: 40rem`).
- Sentence case everywhere. No all-caps labels. No tracked-out eyebrows. No monospace labels.
- Mixing serif and sans in one headline: the switch happens at a **phrase boundary that mirrors meaning** (for example the reasoning phrase in italic serif). Never italicize or color a lone word for decoration.
- Numbers in the app (Ratings, XP, Streak) use General Sans with `font-variant-numeric: tabular-nums`.
- Text color on paper is `--ink` for primary and `--ink-2` for secondary. Do not go lighter for essential text.

---

## 5. Spacing and layout

Base unit 4px. Scale: `4 8 12 16 24 32 48 64 96 160`.

| Token | Value | Use |
| --- | --- | --- |
| `--space-section` (site) | 160px desktop / 96px mobile | Between site sections |
| `--space-block` | 48px | Between blocks inside a section |
| `--space-stack` | 16 to 24px | Between related elements |
| `--measure` | 40rem | Reading column |
| `--wide` | 70rem | Wide content |
| `--app-column` | 35rem | Immersive pages (Lesson, Drill) |
| `--app-shell` | 64rem | Today, Learn, Progress content |

Alignment: site headlines center in the hero and left-align in the paper sections. App content is left-aligned. Do not justify text.

Breakpoints: `sm 480`, `md 768`, `lg 1100`, `xl 1440`. Mobile-first for site and for Lessons and Drills; the Whiteboard Simulator is desktop-first (IA 6.7).

---

## 6. Radius and shape

Radius follows hierarchy. Do not apply one radius to everything.

| Token | Value | Use |
| --- | --- | --- |
| `--r-pill` | 999px | Buttons, nav, chips |
| `--r-sheet` | 32px | Paper sheet over the mat (top corners) |
| `--r-card` | 20px | Site cards, note cards |
| `--r-panel` | 14px | App panels, Drill options |
| `--r-input` | 12px | Inputs |
| `--r-object-*` | per object | Sticky 3px, tag 14px, card 10px, coin 50% |

---

## 7. Elevation and shadow

Light source: top-left. Shadows fall down and to the right, everywhere, always.

```css
:root {
  /* Objects resting on the mat (layered for realism) */
  --shadow-object-rest:
    1px 1px 1px rgba(0,0,0,.18),
    3px 4px 5px rgba(0,0,0,.16),
    8px 12px 16px rgba(0,0,0,.14),
    18px 28px 36px rgba(0,0,0,.12);
  /* Picked up */
  --shadow-object-lift:
    2px 2px 2px rgba(0,0,0,.20),
    6px 10px 12px rgba(0,0,0,.18),
    16px 26px 30px rgba(0,0,0,.16),
    32px 52px 64px rgba(0,0,0,.14);

  /* Site cards on paper */
  --shadow-card: 0 1px 2px rgba(26,26,26,.04), 0 12px 32px rgba(26,26,26,.07);
  /* Floating nav and note cards */
  --shadow-float: 0 2px 4px rgba(0,0,0,.08), 0 16px 40px rgba(0,0,0,.16);
}
```

App: use `1px solid var(--hairline)` borders instead of shadows. The only app shadow is `--shadow-float` on popovers and modals.

---

## 8. Backgrounds (reusable)

### 8.1 Mat (hero)

```css
.mat {
  background-color: var(--mat);
  background-image:
    radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,.28) 100%),
    linear-gradient(var(--mat-line-major) 1px, transparent 1px),
    linear-gradient(90deg, var(--mat-line-major) 1px, transparent 1px),
    linear-gradient(var(--mat-line-minor) 1px, transparent 1px),
    linear-gradient(90deg, var(--mat-line-minor) 1px, transparent 1px);
  background-size: 100% 100%, 120px 120px, 120px 120px, 24px 24px, 24px 24px;
  color: var(--on-mat);
}
```

### 8.2 Grid paper (site transition surface, and the Whiteboard canvas)

```css
.grid-paper {
  background-color: var(--paper-sunk);
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cpath d='M36 40h8M40 36v8' stroke='%231a1a1a' stroke-opacity='.35' stroke-width='1'/%3E%3C/svg%3E"),
    linear-gradient(var(--grid-minor) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-minor) 1px, transparent 1px);
  background-size: 80px 80px, 8px 8px, 8px 8px;
}
```

The Whiteboard Simulator canvas (tldraw) uses the same grid paper so the product and the site share one drawing surface.

### 8.3 Sheet over mat

The first paper section overlaps the hero: `margin-top: -32px; border-radius: var(--r-sheet) var(--r-sheet) 0 0; background: var(--paper);` with `box-shadow: 0 -8px 32px rgba(0,0,0,.18)`. It reads as a sheet laid across the mat. No parallax.

---

## 9. Components

### 9.1 Buttons

| Variant | Light surface | On mat |
| --- | --- | --- |
| Primary | `--ink` fill, `--paper` text, pill | `--paper-raised` fill, `--ink` text, pill |
| Secondary | `--paper-raised` fill, `--hairline-strong` border, `--ink` text, pill | translucent white 14% fill, `--on-mat` text |
| Text | `--ink` text, underline on hover | `--on-mat` text |

- Height 44px minimum (48px on the site hero). Horizontal padding 20px. Label in General Sans 500, sentence case, no trailing arrows or symbols.
- Press: scale 0.97 with `spring.press`. No hover color change beyond a 4% darken/lighten (tween 120ms).
- Labels come from IA Section 15 (Start Challenge, Submit Attempt, Try again, See how others solved it).

### 9.2 Floating nav (site)

Pill-shaped bar, `--paper-raised` at 88% opacity with `backdrop-filter: blur(12px)`, `--shadow-float`, 12px from the top, max width 64rem. Logo left, links center, Log in (text) and Start free (primary) right. On scroll it stays; no shrink animation.

### 9.3 Desk object (hero)

A draggable item on the mat. Each object has: an illustration, a resting rotation (-14° to +14°), `--shadow-object-rest`, and optionally a **fact**.

| Object | Fact (draft, must stay true to the product) |
| --- | --- |
| Sticky note | The interviewer answers like a real colleague, so ask good questions. |
| Timer tag | Interview mode runs 30 to 45 minutes with a strict timer and no hints. |
| A / B card | No correct answer. Each option optimizes for something and gives up something. |
| Level tags (Jr, Mid, Sr, Lead) | See the same problem solved at four levels of seniority. |
| Critique stamp | Critique scores your reasoning, never your visuals. |
| Sketch card | Draw on the canvas or upload a photo of your sketch. |
| Binder clip, tape strip | No fact. Decorative and draggable. |

Facts: 14 words or fewer, one sentence, no marketing adjectives, every one verifiable against the PRD.

Behavior (spec in Section 11.1).

### 9.4 Note card (hover fact)

`--paper-raised`, `--r-card`, `--shadow-float`, padding 14px 16px, max width 240px, `small` text in `--ink`. A 10px tail points to its object. No icon, no title. One sentence.

### 9.5 Highlighted phrase (inline meaning)

Meaning marked inside a sentence, like the wax-seal letter reference.

| Kind | Style | Marker |
| --- | --- | --- |
| Optimizes for | `--optimizes-soft` background, `--optimizes` text, solid 2px underline | Small filled dot before |
| Gives up | `--gives-up-soft` background, `--gives-up` text, dashed 2px underline | Small hollow dot before |

Radius 6px, padding 0 6px, inline. Used in Drill reveals, Decision Cards, the Tradeoff Map legend and the landing page. Always shown as a pair.

### 9.6 Focus row (from the hover video)

A row of items (icon, label pill). On hover or focus of one item:
1. Its label pill morphs into an action pill (shared `layoutId`, `spring.snap`).
2. Siblings fade to opacity 0.35 and blur 4px (tween 200ms). Nearby body text does the same.
3. A preview rises above the item (y 16 to 0, scale 0.96 to 1, `spring.settle`) with a title, one line of description and a button.
4. On leave, reverse. Total reverse time under 250ms.

Limits: six items maximum. Blur is disabled below `md` and when `prefers-reduced-motion` or low-power; use opacity only there. Touch: tap selects, tap outside closes.

### 9.7 App: Drill option

`--r-panel`, `--paper-raised`, 1px `--hairline` border, padding 20px, `app-body` text. Selected: border `--ink`, 1.5px, no fill change. Commit button below. After commit, options freeze and the Reveal expands in place (`spring.soft`).

### 9.8 App: Chip (tradeoff chips)

Pill, 32px high, `app-micro`, 1px `--hairline-strong` border. Selected as "optimized for": `--optimizes-soft` fill, `--optimizes` text. Selected as "gave up": `--gives-up-soft` fill, `--gives-up` text. A chip can be one or the other, never both.

### 9.9 App: Confidence slider

3px track in `--hairline-strong`, filled part `--ink`, 24px thumb `--paper-raised` with `--shadow-float`. Five unlabeled stops with soft detents (thumb eases to nearest, `spring.press`). Value label appears above the thumb while dragging.

### 9.10 App: Locked state

Same layout as unlocked. Content is replaced by a quiet outline of its structure at 50% `--hairline-strong`, with a single sentence and the action ("Commit to unlock", "Submit Attempt to unlock"). No padlock icon. No blur on real content (never render real content under blur).

### 9.11 App: Waiting state (Critique pending)

A determinate-looking progress line (2px, `--ink`) with the current stage named in plain words ("Reading your write-up"). Never a blank screen (IA SYS-06). Respect reduced motion by stepping, not animating.

---

## 10. Motion

```ts
// motion/tokens.ts
export const spring = {
  press:  { type: "spring", duration: 0.28, bounce: 0.15 }, // buttons, chips, toggles
  snap:   { type: "spring", duration: 0.40, bounce: 0.25 }, // pill morph, note card
  settle: { type: "spring", duration: 0.60, bounce: 0.30 }, // dropped objects, previews
  soft:   { type: "spring", duration: 0.70, bounce: 0.10 }, // layout and reveal in app
} as const;

export const tween = {
  fast:  { duration: 0.12, ease: [0.22, 1, 0.36, 1] }, // hide, hover color
  base:  { duration: 0.20, ease: [0.22, 1, 0.36, 1] }, // opacity, blur
  slow:  { duration: 0.35, ease: [0.22, 1, 0.36, 1] }, // page-level fades
} as const;

export const drag = {
  elastic: 0.12,
  transition: { bounceStiffness: 420, bounceDamping: 24 },
} as const;
```

Rules:
1. Springs for transform (x, y, scale, rotate, layout). Tweens for opacity and filter. A spring that overshoots opacity or blur looks broken.
2. Bounce above 0.3 is not allowed anywhere. In the app, above 0.15 only for the Drill commit.
3. Only animate `transform`, `opacity`, `filter`. Never animate width, height, top or left (use `layout` instead).
4. One orchestrated moment per page load on the site (the hero drop). No fade-up on each section. No hover transitions on every card.
5. Motion answers an action (open, drag, commit, reveal) or directs attention. If it does neither, remove it.
6. `will-change: transform` only on objects during drag or intro, removed after.

### Reduced motion

Use `useReducedMotion()`. When true:
- Hero intro: objects appear in place with a 150ms opacity tween. No drop.
- Drag: allowed, but no rotation, no momentum, no overshoot.
- Note card: opacity tween only.
- Focus row: opacity only, no blur, no morph (swap).
- App: all springs become `tween.fast`.

---

## 11. Interaction specs

### 11.1 Hero desk

Intro (once per session, never repeated on navigation):
- Mat is visible immediately. Headline and button fade in (`tween.slow`) at t=0.
- Objects drop in a stagger of 70ms, starting 200ms later. Each starts at `y: -48, scale: 1.08, rotate: rest + 6, opacity: 0` with a large soft shadow, and settles to rest with `spring.settle`. The shadow tightens as it lands.
- Total sequence under 1.4s. The page is interactive from t=0.

Hover (pointer):
- 80ms intent delay, then the note card appears (`scale 0.92 to 1`, `y 8 to 0`, `spring.snap`, transform-origin at the object).
- Object lifts 3px and scales 1.02 (`spring.press`). Shadow becomes `--shadow-object-lift`.
- Leave: card hides with `tween.fast`.

Drag:
- `drag`, constrained to the mat, `dragElastic: 0.12`, `dragMomentum: true`.
- `whileDrag`: scale 1.05, rotate +2° in the direction of travel, `--shadow-object-lift`.
- The dragged object comes to the front. Z-order persists for the session in memory only.
- Starting a drag hides its note card.
- On release the object settles with `drag.transition`.
- Objects do not collide. They may overlap, like paper.

Touch:
- Tap toggles the note card. Drag works on the object only (`touch-action: none` on objects, page scroll unaffected elsewhere). Tapping elsewhere closes the card.

Keyboard:
- Objects are focusable (`role="button"`, `aria-describedby` pointing at the fact). Enter or Space toggles the note card. Arrow keys nudge 8px, Shift plus arrow nudges 32px. Escape closes the card. Visible focus ring (Section 13).
- Decorative objects without facts are `aria-hidden` and not focusable.

Performance: object illustrations are SVG or WebP at 2x, under 60KB each. The mat is CSS. No video, no WebGL in v1.

### 11.2 Hero to paper transition

No scroll-jacking. The paper sheet slides over the mat by normal scroll. Nothing else moves.

### 11.3 Page transitions (app)

None. Route changes swap content with `tween.fast` opacity. Lessons and Drills advance screen to screen with `spring.soft` (x 24 to 0 with opacity tween).

### 11.4 Drill commit and reveal (app)

Commit button press: `spring.press`. On commit: options freeze, the confidence value locks, the Reveal expands below (`spring.soft`, height via `layout`), then its parts enter in order (peer distribution, junior reasoning, senior reasoning, Tradeoff Map position) with a 60ms stagger and `tween.base` opacity. The user's own point on the Tradeoff Map settles last with `spring.snap`. This is the one place bounce reaches 0.25.

---

## 12. Surface switching

```css
[data-surface="site"] { --page-bg: var(--paper); --radius-default: var(--r-card); }
[data-surface="app"]  { --page-bg: var(--paper); --radius-default: var(--r-panel); }
```

```ts
export const surfaceMotion = {
  site: { maxBounce: 0.3 },
  app:  { maxBounce: 0.15 },
};
```

Shared components (Button, Chip) read the surface and pick their spring from `surfaceMotion`.

---

## 13. Accessibility

- Contrast: 4.5:1 for body text, 3:1 for large text and UI boundaries. On the mat, text uses `--on-mat` or `--on-mat-2`.
- Focus ring: 2px `--ink` with 2px offset on paper. On mat: 2px `#ffffff` with 2px offset. Never remove focus outlines.
- Hit targets 44px minimum (chips may be 32px visible with a 44px hit area).
- Anything that appears on hover also appears on focus and on tap.
- Color is never the only signal (Section 9.5 uses underline style and dot fill).
- `prefers-reduced-motion` handled per Section 10. `prefers-color-scheme: dark` is out of scope for v1 (paper only), and should be added as a deliberate pass, not an inversion.
- Drag has a non-drag equivalent (arrow-key nudging) and is never required to learn anything. Facts are reachable by Tab.
- All images have alt text or are `aria-hidden` if decorative.
- Screen reader order on the hero: headline, button, then objects.

---

## 14. Voice and copy

- Sentence case. Plain verbs. Active voice.
- Name things with the canonical vocabulary (Challenge, Attempt, Critique, Perspective). Never "quiz", "test", "solution", "grade".
- Buttons say exactly what happens: Start Challenge, Submit Attempt, Try again.
- Errors say what happened and how to fix it. They do not apologize.
- Empty states invite an action (IA Section 11.2).
- Never "correct", "incorrect", "wrong", "perfect". Use "optimizes for" and "gives up".
- No exclamation marks in the app. Rare on the site.
- No filler like "Welcome to", "Unlock your potential", "supercharge".
- Hover facts follow Section 9.3.

---

## 15. Assets to produce

| Asset | Format | Notes |
| --- | --- | --- |
| Hero objects (7) | SVG or WebP @2x | Original illustrations only; do not reuse reference-site artwork. Consistent top-left light |
| Logo | SVG | TBD (name not final) |
| Favicon / PWA icon | SVG + PNG | TBD |
| Open Graph image | PNG 1200x630 | Mat with 3 objects |
| Skill icons (8) | SVG, 20px, 1.5px stroke | App only, monochrome |

---

## 16. Quality checklist (before any screen ships)

1. Does it use only tokens from this file?
2. Is there one clear memorable thing on the screen, with everything else quiet?
3. Does every animation answer an action or direct attention?
4. Reduced motion, keyboard and touch all work?
5. Is there any all-caps label, eyebrow, mono label, arrow suffix, gradient wash, identical card grid or fade-up-on-scroll? Remove it.
6. Does any label say correct, incorrect, quiz, test or solution? Fix it.
7. Remove one accessory.

---

## 17. Open items

1. Final product name and logo.
2. Whether any hero object should carry a link (for example the A / B card to a sample Drill).
3. Illustration approach for the objects: hand-built SVG or rendered 3D.
4. General Sans license confirmation for production.
5. Dark mode pass for the app (post-v1).
