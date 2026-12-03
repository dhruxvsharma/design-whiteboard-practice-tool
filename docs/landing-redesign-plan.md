# Landing page redesign plan

Dec 3, 2026 · draft for discussion

Built from a study of ten reference sites. Nothing here is built yet. Decisions still open are listed at the end.

---

## 1. What the references do well

| Reference | What's worth taking | What to leave |
|---|---|---|
| **Woblo** | The product acts on its own headline: on load, an inspector box measures the H1 and a colour swatch pops out. A bento where every tile has a tiny working UI inside it. Glossy primary button with an inner highlight. Mono labels for small metadata. | Logo and review walls we can't honestly fill yet |
| **Promptwatch** | Two-tone headlines (ink, then accent on the second phrase). An icon slot inside the headline that swaps. Tabbed product showcase. A stat row with hairline dividers. Small coloured section labels. | Length (17 screens) and the logo grid |
| **Patensify** | Blur-to-sharp headline reveal. Mono numbering ("01 · the connection"). Split headers: bold title left, quiet paragraph right. A product mock that assembles on scroll, with callout notes pointing at parts. | Dark-only, 23 screens long |
| **Shuttle** | Calm black canvas and one font (Inter) used at 500 with tight tracking. Scroll-scrubbed headline words. A file in a window opening into a full photo, a single satisfying transition. | Very little information |
| **Uncle Rudy** | Personality. A character with a voice that roasts you, sticker-style objects with white outlines, a notification stack that tells the story. A dense bento of real UI tiles. | iOS-only look, too many stickers |
| **Qatchup** | The "open letter" section: a short bold statement left, a personal paragraph right, written like a person. Small handwritten labels above headings ("Listen!", "Hear it out"). Doodle illustration. | Title Case headlines, cookie banner clutter |
| **IconJar** | A handwritten note from the founders, with signatures and a scribbled annotation in the margin. Rounded bold type. Bento tiles that each show a different material (3D, gradient, grid). One warm gradient bloom used once. | Dark grey everywhere |
| **Durable** | Soft grey bento tiles with real UI and real photography. Clear, generous section rhythm. | Its serif headline (you've ruled out serif) |
| **Abhay Singh** | Handwritten title with scattered polaroid photos, a floating pill breadcrumb nav, a narrow reading column. Gabarito + Hanken Grotesk + Geist Mono. | It's a portfolio case study, not a product page |
| **ChatGPT Atlas** | The browser redirected to a login page, so I couldn't study this one. | — |

### Patterns they share

- **Type:** every non-serif reference uses one grotesk (Inter, Geist, Aeonik, Aspekta, SF) at weight 500–700 with tracking around -2.5% to -3% at display sizes. Headlines are 48–64px, not giant. Body is grey, not black.
- **Three voices, used with discipline:** a grotesk for everything, mono for tiny metadata, and (in the best ones) a handwritten face for human asides.
- **Layout:** a centred hero with a two-line headline, one line of support, one or two buttons, then a large product frame that peeks above the fold. Sections open with a centred title and one sentence, or a split title-left, text-right.
- **Bento:** tiles hold real, tiny, working UI, not icons and paragraphs.
- **Colour:** near-white or near-black canvas, one accent, gradients as small local blooms (behind the hero, inside one tile), never page washes.
- **Motion:** one signature moment in the hero, then motion that explains something (a mock assembling, a file opening). Nothing fades up on every scroll.
- **Personality:** the memorable ones have a human voice: a roast, a letter, a signature, a scribble.

---

## 2. Our direction: "Annotated whiteboard"

A clean, light product page in one grotesk, with one human layer on top: **handwritten marker annotations**, the way an interviewer marks up a whiteboard. This takes the best idea from Woblo (the product acting on the page), IconJar and Qatchup (a human voice), and Patensify (callouts on a mock). It's specific to us, since whiteboarding is literally marker on a board.

The annotations are the seasoning, not the meal: a few per page, each one saying something useful.

### Typography

| Role | Font | Spec |
|---|---|---|
| Display and headings | **Geist** (free) or **Aspekta** (free) | 600, H1 64px / 1.0 / -0.035em, H2 44px / 1.05 / -0.03em, H3 20px / 1.3 / -0.01em |
| Body | Same family | 400, 17px / 1.55, grey `#5c5c5c` |
| Metadata | **Geist Mono** | 12px, sentence case: "01 · ask", "30 min", "Mid level" |
| Annotations | One handwritten marker face (Gochi Hand, Caveat or Kalam) | 20px and up only, never for anything you must read to use the page |

Detail work: balanced headline wrapping, no orphans, real quotes and dashes, tabular figures for timers and scores, optical tightening on large sizes, a highlighter-yellow text selection colour.

### Colour

| Token | Use |
|---|---|
| Paper `#fafaf9`, white `#ffffff`, sunk `#f2f2f0` | Page, cards, bento tiles |
| Ink `#111111` | Headings and primary buttons |
| Grey `#5c5c5c` / `#8f8f8a` | Body and hints |
| **Marker red** `#e5484d` | Interviewer annotations only |
| Blue `#2f6fe4` + amber `#c98408` | Keep as the "optimizes for / gives up" pair only |
| One warm bloom | A single soft gradient behind the final call to action |

Light page with one dark band (the final call to action) for rhythm. Shadows: soft and layered on cards, a glossy inner highlight on the primary button.

---

## 3. The page, section by section

### 1. Nav
Floating pill (Abhay, Shuttle): logo, How it works, Compare, Challenges, FAQ, and a "Start practicing" button. A small dot slides under the link for the section you're in.

### 2. Hero
- **Headline (two lines):** "Practice the whiteboard round / before the real one." Second line in grey, the Promptwatch two-tone move.
- **Support line:** "An AI interviewer to question, a canvas to sketch on, critique on your reasoning, and a look at how designers at every level solved the same problem."
- **Buttons:** "Start a challenge" (glossy ink) and "See how it works".
- **The signature moment (Woblo's idea, in our language):** half a second after load, a red marker circles "whiteboard round" and a handwritten note appears beside it: *"Who's the user?"* The interviewer, questioning the headline. Hovering other key phrases brings up different interviewer questions. It plays once, then stays still.
- Headline enters with Patensify's blur-to-sharp, about 600ms.
- The top edge of the product frame (section 3) peeks above the fold.

### 3. Product frame
One large app window, recreated in code (crisp at every size, not screenshots), with tabs: **Interviewer · Sketch · Critique · Compare** (Promptwatch). It auto-advances with a thin progress line on the active tab and pauses on hover. Marker callouts point at the parts that matter (Patensify).

### 4. Open letter
Two columns (Qatchup, IconJar). Left, bold: "Whiteboard rounds are hard to practice alone." Right, in larger body type: there's nobody to ask questions, no feedback on your reasoning, and you never see how a senior designer would have approached it. Signed with a handwritten signature. It's the human moment on the page.

### 5. How it works
Three steps with mono numbering (Patensify): **01 · Ask and sketch**, **02 · Get critique**, **03 · Compare**. Each is a split row: title left, one sentence right, a small mock below that builds as it scrolls into view, once.

### 6. Bento
Uneven grid; every tile has a tiny live UI (Woblo, Uncle Rudy, Durable):

| Tile | What it does on hover |
|---|---|
| AI interviewer with voice | A voice waveform plays and a question types out |
| Interview vs practice mode | A toggle you can flip; the timer switches from strict to guide |
| Sketch canvas and focus mode | A shape draws itself |
| Critique on five criteria | The bars fill to their scores |
| Decision cards | The "optimizes for / gives up" pair highlights |
| Skill ratings | The sparkline draws and the number ticks up |
| Daily drills and streak | Today's dot fills |

### 7. Compare (centrepiece)
"Same problem. Four ways to solve it." One prompt, a level switcher (Junior, Mid, Senior, Lead) with a sliding pill, and for each level: how they framed it, what they asked, what they cut, and the tradeoff as the blue and amber pair. "Your answer" sits beside it as a sample. Clearly labelled as sample answers until real designers write them.

### 8. Challenges
A horizontal row of real prompt cards (title, track, level, minutes in mono). Drag or scroll; hover tilts the card slightly and shows "Start". Ends with "See all challenges".

### 9. Facts row
Promptwatch's stat row, but only true numbers: "10 challenges · 5 rubric criteria · 4 levels · 8 skills". No user counts, stars or logos until they're real.

### 10. FAQ
A short accordion: Is it free? Who writes the perspectives? Do I need a microphone? Is my work private?

### 11. Final call to action
The one dark band, with a warm gradient bloom (IconJar). "Your next round starts here." A single button, and a last handwritten note from the interviewer: *"Take your time. Actually, you have 30 minutes."*

### 12. Footer
Small, quiet, with mono metadata.

About 7–8 screens in total; none of the references needed more than that to feel complete.

---

## 4. Interaction inventory

- **Buttons:** glossy inner highlight, press to 0.97 with a short spring, a 1px lift on hover.
- **Links:** underline draws from left on hover.
- **Text selection:** highlighter yellow.
- **Annotations:** marker strokes draw on, not fade; notes rotate slightly (-3° to 3°).
- **Numbers:** timers and scores roll their digits, tabular figures.
- **Tabs and switchers:** one sliding pill, never a hard swap.
- **Product frame:** auto-advance with progress, pauses on hover, keyboard arrows work.
- **Tab title:** becomes "Your interviewer is waiting…" when the visitor switches away.
- **Copy a prompt:** a small "Copied" note in marker.
- **Focus rings:** crisp 2px ink with offset, everywhere.
- **Reduced motion:** strokes appear complete, notes fade, nothing moves.

Rules: every animation answers a hover, a click or a scroll into view, and plays once. Only transform, opacity and filter animate.

---

## 5. Open decisions

1. **Light page with one dark band** (recommended) **or fully dark** (Shuttle, Patensify, Uncle Rudy).
2. **Font:** Geist (familiar, very clean) or Aspekta (a little warmer and more distinctive). Both are free.
3. **Handwritten annotations:** yes as described, or drop them and stay purely typographic.
4. **Hero copy:** the headline above or an alternative.
5. **Product name:** still "Design Decision Gym (working title)".
