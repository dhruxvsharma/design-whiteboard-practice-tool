"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * The designer's desk under the tablet: an oak table, a self-healing cutting
 * mat drawn in SVG (so it stays crisp at any size and carries our own type),
 * and window light across the table and mat, never the screen. Each object
 * casts its own shadow, all from the same light. The table is a photo
 * (public/desk/wood.webp), colour-graded in CSS (.ds-wood-*).
 * Styles: globals.css, "Desk scene".
 */

// Measured off a real A2 mat, scaled to the scene.
const CELL = 40; // one grid square (an "inch"), in px
const EDGE = 7; // mat edge to the printed border line
const RULE = 46; // printed border line to the grid: the ruler band
/**
 * The mat, bottom to top (styles: globals.css, "The mat"):
 *  - surface: a deep vinyl green with a cloudy mottle, as a real mat has;
 *  - light: the window's fall-off, a touch warmer and brighter toward the
 *    top left, deeper and cooler toward the bottom right;
 *  - print: grid, ruler band, numbers and angle guides (below);
 *  - tooth: the vinyl's fine pebbled texture, lit from the window, laid over
 *    the print so the ink sits in the surface rather than on top of it;
 *  - cuts: years of healed knife cuts, mostly along a ruler and often the
 *    same line twice, with knife-tip punctures, scuffs, dust and lint
 *    (public/desk/mat-*.webp, seamless tiles);
 *  - sheen: the satin of the vinyl, catching the window;
 *  - edge: the rounded top edge, lit on the window side, shaded on the other.
 * Outside, the mat sits on the table: a tight contact line all round, then a
 * short cast shadow down and right, then a broad soft one.
 *
 * Drawn at its real pixel size (measured), so lines land on whole pixels and
 * the numbers never stretch.
 */
export function CuttingMat() {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} aria-hidden className="ds-mat">
      <div className="ds-mat-surface" />
      <div className="ds-mat-light" />
      {size && <MatPrint w={size.w} h={size.h} />}
      <div className="ds-mat-tooth" />
      <div className="ds-mat-cuts-dark" />
      <div className="ds-mat-cuts-light" />
      <div className="ds-mat-sheen" />
      <div className="ds-mat-edge" />
    </div>
  );
}

/**
 * The print, after a real self-healing mat: one even grid of bright, crisp
 * lines (no minor/major), a ruler band all round with eighth-inch ticks
 * rising from a printed border line, a number at every grid line on all four
 * sides, and "inch" in the corner.
 */
function MatPrint({ w, h }: { w: number; h: number }) {
  const inner = EDGE + RULE;
  const cols = Math.floor((w - inner * 2) / CELL);
  const rows = Math.floor((h - inner * 2) / CELL);
  const gx = Math.round((w - cols * CELL) / 2);
  const gy = Math.round((h - rows * CELL) / 2);
  const gw = cols * CELL;
  const gh = rows * CELL;
  const px = (v: number) => Math.round(v) + 0.5; // land 1px lines on whole pixels

  // Grid: every line the same, with a short stub out into the ruler band.
  const stub = 7;
  const grid: string[] = [];
  for (let i = 0; i <= cols; i++) grid.push(`M${px(gx + i * CELL)} ${gy - stub}v${gh + stub * 2}`);
  for (let j = 0; j <= rows; j++) grid.push(`M${gx - stub} ${px(gy + j * CELL)}h${gw + stub * 2}`);

  // Border line, inset from the mat's edge.
  const bx = EDGE + 0.5;
  const border = `M${bx} ${bx}H${w - bx}V${h - bx}H${bx}Z`;

  // Ticks rise from the border line: inch, half, quarter, eighth.
  const tick = (k: number) => (k % 8 === 0 ? 13 : k % 4 === 0 ? 9 : k % 2 === 0 ? 6 : 3.5);
  const ticks: string[] = [];
  const step = CELL / 8;
  const firstX = gx - Math.floor((gx - EDGE) / step) * step;
  for (let x = firstX, k = Math.round((firstX - gx) / step); x <= w - EDGE; x += step, k++) {
    const len = tick(((k % 8) + 8) % 8);
    ticks.push(`M${px(x)} ${EDGE}v${len}`, `M${px(x)} ${h - EDGE}v${-len}`);
  }
  const firstY = gy - Math.floor((gy - EDGE) / step) * step;
  for (let y = firstY, k = Math.round((firstY - gy) / step); y <= h - EDGE; y += step, k++) {
    const len = tick(((k % 8) + 8) % 8);
    ticks.push(`M${EDGE} ${px(y)}h${len}`, `M${w - EDGE} ${px(y)}h${-len}`);
  }

  // Angle guides from the grid's top-right corner, as printed on real mats:
  // 30, 45 and 60 degrees, running down and to the left. Short enough to
  // stay in the mat's open margin beside the tablet.
  const ax = gx + gw;
  const ay = gy;
  const reach = CELL * 1.9;
  const angles = [30, 45, 60].map((deg) => {
    const a = (deg * Math.PI) / 180;
    const at = (d: number) => ({ x: ax - Math.cos(a) * d, y: ay + Math.sin(a) * d });
    return { deg, end: at(reach), label: at(reach + 15) };
  });

  const numBand = EDGE + 30; // distance of the numbers' centre line from the edge
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="ds-mat-print" shapeRendering="crispEdges">
      <path d={grid.join("")} className="ds-mat-grid" />
      <path d={border} className="ds-mat-border" />
      <path d={ticks.join("")} className="ds-mat-tick" />
      {/* diagonals need antialiasing, unlike the grid */}
      <g shapeRendering="geometricPrecision">
        <path
          d={angles.map((g) => `M${ax} ${ay}L${g.end.x.toFixed(1)} ${g.end.y.toFixed(1)}`).join("")}
          className="ds-mat-angle"
        />
        {angles.map((g) => (
          <text key={g.deg} x={g.label.x} y={g.label.y} textAnchor="middle" dominantBaseline="central" className="ds-mat-angle-label">
            {g.deg}°
          </text>
        ))}
      </g>
      <g className="ds-mat-num" textAnchor="middle" dominantBaseline="central">
        {Array.from({ length: cols - 1 }, (_, i) => i + 1).map((n) => (
          <g key={`c${n}`}>
            <text x={gx + n * CELL} y={numBand}>{n}</text>
            <text x={gx + n * CELL} y={h - numBand}>{n}</text>
          </g>
        ))}
        {Array.from({ length: rows - 1 }, (_, i) => i + 1).map((n) => (
          <g key={`r${n}`}>
            <text x={numBand} y={gy + n * CELL}>{n}</text>
            <text x={w - numBand} y={gy + n * CELL}>{rows - n}</text>
          </g>
        ))}
        <text x={numBand + 2} y={numBand} className="ds-mat-unit">inch</text>
      </g>
      <text x={w - numBand - 2} y={numBand} textAnchor="end" dominantBaseline="central" className="ds-mat-label">
        DG
      </text>
    </svg>
  );
}

/**
 * One window, one light, over the whole scene: table, mat and tablet alike.
 * Sun comes through a four-pane window to the upper left. Where it lands, the
 * scene is lit; everywhere else sits in the room's shade, and the window's
 * cross bars throw soft shadows across whatever is under them, the tablet
 * included. Drawn as a shade layer with the panes cut out, skewed to the
 * sun's angle and blurred for a soft penumbra. Multiply blend, neutral
 * colour, so it darkens without tinting. Drifts very slowly; still with
 * reduced motion.
 */
export function WindowLight() {
  return (
    <div aria-hidden className="ds-window">
      <svg className="ds-window-svg" viewBox="0 0 1000 700" preserveAspectRatio="none">
        <defs>
          <mask id="ds-panes" maskUnits="userSpaceOnUse" x="-2400" y="-200" width="3800" height="3200">
            <rect x="-2400" y="-200" width="3800" height="3200" fill="#fff" />
            <g fill="#000" filter="url(#ds-penumbra)">
              <rect x="210" y="70" width="282" height="272" />
              <rect x="514" y="70" width="282" height="272" />
              <rect x="210" y="362" width="282" height="272" />
              <rect x="514" y="362" width="282" height="272" />
            </g>
          </mask>
          <filter id="ds-penumbra" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <rect x="-2400" y="-200" width="3800" height="3200" className="ds-window-shade" mask="url(#ds-panes)" />
      </svg>
    </div>
  );
}

/**
 * The table: a walnut photo, graded to sit with the mat and stay in the
 * background. Layers, bottom to top:
 *  - photo: darkened and desaturated so it never competes with the tablet;
 *  - wear: what years of use leave on a desk, from a seamless generated tile
 *    (public/desk/wear-*.webp): open walnut pores along the grain, fine
 *    patina scratches gathered where hands and things slide, a few deeper
 *    tapered scratches, soft dings, faint cup rings in the lacquer, dust
 *    and lint. Lit edges screen in, groove shadows multiply in; scratches
 *    show most toward the window, where light catches them;
 *  - soft: a blurred copy of photo and wear takes over toward the edges, so
 *    the wear softens with the table's depth of field;
 *  - lacquer: the finish is never perfectly even: a faint low mottle;
 *  - tie: a faint green-grey wash in the mat's own tone, so table and mat
 *    read as one scene;
 *  - haze: soft window light falling in from the top left;
 *  - vignette: the edges fall off into shadow, pulling the eye to the middle;
 *  - grain: fine film grain over everything, as in a photograph.
 */
export function Wood() {
  return (
    <div aria-hidden className="ds-wood">
      <div className="ds-wood-photo" />
      <div className="ds-wood-pores" />
      <div className="ds-wood-wear" />
      <div className="ds-wood-photo ds-wood-soft" />
      <div className="ds-wood-pores ds-wear-soft" />
      <div className="ds-wood-wear ds-wear-soft" />
      <div className="ds-wood-lacquer" />
      <div className="ds-wood-tie" />
      <div className="ds-wood-haze" />
      <div className="ds-wood-vignette" />
      <div className="ds-wood-grain" />
    </div>
  );
}

/**
 * Focus: everything under the tablet darkens toward the edges, so the tablet
 * stays the subject. Sits between the mat and the tablet, so the tablet is
 * untouched. (The radial blur lives on the table photo itself, .ds-wood-soft:
 * a blurred copy that takes over toward the edges, like a shallow depth of
 * field. A backdrop blur here left a milky halo round the mat.)
 */
export function Focus() {
  return (
    <>
      <div aria-hidden className="ds-focus-vignette" />
    </>
  );
}

/**
 * One grade over the finished scene, tablet included, the way a photo is
 * graded as a whole: a faint warm tone to sit everything in the same light,
 * and fine film grain so the photographed table, the drawn mat and the
 * screen read as one picture.
 */
export function Grade() {
  return (
    <div aria-hidden className="ds-grade">
      <div className="ds-grade-tone" />
      <div className="ds-grade-grain" />
    </div>
  );
}

/**
 * The stationery around the tablet: two A5 sheets with a pencil across them
 * and its shavings by the tip, on the left; a 30 cm steel ruler on the right.
 * Every prop is sized to the mat's own inch (CELL), so the set reads at one
 * true scale.
 *
 * The photos were shot flat in a studio, so each one is rebuilt for this
 * room (styles: globals.css, "Props"):
 *  - grade: brightness, warmth and saturation matched to the table and mat;
 *  - light: the window's fall-off across each object, by its form (a round
 *    pencil gets a highlight and a core shadow, steel a bevel and a sheen);
 *  - texture: paper tooth, wood and brushed steel, masked to the object;
 *  - shadow: on an outer, unrotated box, so every shadow falls the same way
 *    as the tablet's (down and right), however the prop is turned, and is as
 *    long as the object is tall: sheets barely, the pencil most.
 * Mounted inside the stage, under the focus vignette and the window light,
 * so they darken toward the edges and catch the window bars like everything
 * else. Each has its own hover: the sheets slide, the pencil rolls, the
 * ruler slides and glints, a shaving flicks.
 */
export function Props() {
  return (
    <div className="ds-props" aria-hidden>
      <Prop name="paper" w={640} h={858} />
      <Prop name="shaving-1" src="shaving-1" w={140} h={128} />
      <Prop name="shaving-2" src="shaving-3" w={140} h={145} />
      <Prop name="pencil" w={900} h={39} />
      <Prop name="ruler" w={1300} h={97} />
    </div>
  );
}

function Prop({ name, src = name, w, h }: { name: string; src?: string; w: number; h: number }) {
  const url = `/desk/${src}.webp`;
  return (
    <div className={`ds-prop ds-${name}`} style={{ "--src": `url(${url})` } as CSSProperties}>
      <div className="ds-prop-body">
        <Image src={url} alt="" width={w} height={h} loading="eager" unoptimized className="ds-prop-img" />
        <span className="ds-prop-tex" />
        <span className="ds-prop-light" />
      </div>
    </div>
  );
}

/**
 * The table gives way to the page. Under the mat the scene dissolves into
 * the page's own paper colour (#fafaf9) in three moves, so it never passes
 * through a muddy grey-brown:
 *  - blur: the wood grain softens in steps, then melts away, so no dirty
 *    texture is left in the mid-tones;
 *  - lift: warm light, screened over the wood, takes the brown toward a
 *    pale tan rather than toward grey;
 *  - curve: the sides go light a touch earlier than the middle, so the
 *    fade bows into a shallow U instead of a flat line;
 *  - fade: the page colour comes in on a long eased curve, slow to start
 *    under the mat, and fully opaque at the section's edge, so the next
 *    section joins it without a seam.
 * Sits over the grade and the window light, so neither shows on the white.
 */
export function FadeToPage() {
  return (
    <div aria-hidden className="ds-fade">
      <div className="ds-fade-blur ds-fade-blur-1" />
      <div className="ds-fade-blur ds-fade-blur-2" />
      <div className="ds-fade-blur ds-fade-blur-3" />
      <div className="ds-fade-lift" />
      <div className="ds-fade-curve" />
      <div className="ds-fade-page" />
    </div>
  );
}
