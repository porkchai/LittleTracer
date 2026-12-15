#!/usr/bin/env node
// Builds data/latin.json: stroke data for A-Z and a-z in Hanzi Writer's format, so English letters
// get the same watch-then-trace lessons as Chinese characters.
//
//   node tools/make-letters.mjs
//
// Letters are drawn on a four-line handwriting guide in a 1024 box with y pointing DOWN:
//   T = top line (capitals, ascenders), M = midline (x-height), B = baseline, D = descender line.
// Stroke order and directions follow common US school print (Zaner-Bloser style).
//
// Each stroke is { say, path }: `say` is spoken and shown while the stroke is taught, `path` a list
// of segments drawn one after another:
//   [x, y]                              a point (the first one is where the stroke starts)
//   ['arc', cx, cy, rx, ry, a0, a1]     an elliptical arc from angle a0 to a1 in degrees
//                                       (0 = right, 90 = down; a1 > a0 turns clockwise on screen)
// The output stores, per letter: medians (centrelines, which Hanzi Writer matches the child's
// stroke against), strokes (filled outlines it draws), and says (labels for the app).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GUIDE = { T: 140, M: 440, B: 760, D: 960 };
const { T, M, B, D } = GUIDE;
const WIDTH = 72;   // outline thickness, in 1024 units
const STEP = 28;    // spacing of median points along straight lines
const ARC_STEP = 9; // degrees between median points on arcs

const arc = (cx, cy, rx, ry, a0, a1) => ['arc', cx, cy, rx, ry, a0, a1];
const S = (say, ...path) => ({ say, path });

const LETTERS = {
  // ---------- capitals ----------
  A: [S('slant down', [512, T], [312, B]), S('slant down', [512, T], [712, B]), S('across', [383, 540], [641, 540])],
  B: [S('down', [332, T], [332, B]),
      S('around', [332, T], [520, T], arc(520, 295, 155, 155, -90, 90), [332, 450]),
      S('around', [332, 450], [540, 450], arc(540, 605, 155, 155, -90, 90), [332, B])],
  C: [S('around', arc(532, 450, 230, 310, -40, -320))],
  D: [S('down', [332, T], [332, B]), S('around', [332, T], [452, T], arc(452, 450, 260, 310, -90, 90), [332, B])],
  E: [S('down', [342, T], [342, B]), S('across', [342, T], [682, T]), S('across', [342, 450], [632, 450]), S('across', [342, B], [682, B])],
  F: [S('down', [342, T], [342, B]), S('across', [342, T], [682, T]), S('across', [342, 450], [632, 450])],
  G: [S('around, up and in', arc(532, 450, 230, 310, -40, -340), [748, 470], [570, 470])],
  H: [S('down', [312, T], [312, B]), S('down', [712, T], [712, B]), S('across', [312, 450], [712, 450])],
  I: [S('down', [512, T], [512, B])],
  J: [S('down and hook', [632, T], [632, 600], arc(482, 600, 150, 150, 0, 160))],
  K: [S('down', [332, T], [332, B]), S('slant in, slant out', [692, T], [332, 500], [702, B])],
  L: [S('down and across', [342, T], [342, B], [682, B])],
  M: [S('down', [292, T], [292, B]), S('slant down, up, and down', [292, T], [512, 600], [732, T], [732, B])],
  N: [S('down', [312, T], [312, B]), S('slant down and up', [312, T], [712, B], [712, T])],
  O: [S('around', arc(512, 450, 240, 310, -90, -450))],
  P: [S('down', [332, T], [332, B]), S('around', [332, T], [512, T], arc(512, 300, 160, 160, -90, 90), [332, 460])],
  Q: [S('around', arc(512, 450, 240, 310, -90, -450)), S('slant', [560, 600], [730, 800])],
  R: [S('down', [332, T], [332, B]), S('around', [332, T], [502, T], arc(502, 295, 155, 155, -90, 90), [332, 450]),
      S('slant', [470, 450], [702, B])],
  S: [S('curve', arc(512, 295, 200, 155, -30, -270), arc(512, 605, 210, 155, -90, 150))],
  T: [S('down', [512, T], [512, B]), S('across', [292, T], [732, T])],
  U: [S('down, around and up', [312, T], [312, 560], arc(512, 560, 200, 200, 180, 0), [712, T])],
  V: [S('slant down and up', [302, T], [512, B], [722, T])],
  W: [S('down, up, down, up', [252, T], [382, B], [512, 340], [642, B], [772, T])],
  X: [S('slant down', [322, T], [702, B]), S('slant down', [702, T], [322, B])],
  Y: [S('slant down', [302, T], [512, 450]), S('slant down and down', [722, T], [512, 450], [512, B])],
  Z: [S('across, slant, across', [322, T], [702, T], [322, B], [702, B])],

  // ---------- small letters ----------
  a: [S('around', arc(492, 600, 150, 160, -20, -370)), S('down', [642, M], [642, B])],
  b: [S('down', [362, T], [362, B]), S('around', arc(512, 600, 150, 160, -180, 180))],
  c: [S('around', arc(532, 600, 150, 160, -35, -325))],
  d: [S('around', arc(492, 600, 150, 160, -20, -370)), S('down', [642, T], [642, B])],
  e: [S('across and around', [362, 600], [662, 600], arc(512, 600, 150, 160, 0, -320))],
  f: [S('curve and down', arc(552, 250, 110, 110, -20, -180), [442, B]), S('across', [342, M], [602, M])],
  g: [S('around', arc(492, 600, 150, 160, -20, -370)), S('down and hook', [642, M], [642, 840], arc(522, 840, 120, 120, 0, 160))],
  h: [S('down', [362, T], [362, B]), S('over and down', arc(502, 580, 140, 140, 180, 360), [642, B])],
  i: [S('down', [512, M], [512, B]), S('dot', [512, 290], [512, 350])],
  j: [S('down and hook', [572, M], [572, 840], arc(452, 840, 120, 120, 0, 160)), S('dot', [572, 290], [572, 350])],
  k: [S('down', [382, T], [382, B]), S('slant in, slant out', [642, M], [382, 620], [652, B])],
  l: [S('down', [512, T], [512, B])],
  m: [S('down', [292, M], [292, B]), S('over and down', arc(387, 560, 95, 120, 180, 360), [482, B]),
      S('over and down', arc(577, 560, 95, 120, 180, 360), [672, B])],
  n: [S('down', [362, M], [362, B]), S('over and down', arc(502, 580, 140, 140, 180, 360), [642, B])],
  o: [S('around', arc(512, 600, 155, 160, -90, -450))],
  p: [S('down', [362, M], [362, D]), S('around', arc(512, 600, 150, 160, -180, 180))],
  q: [S('around', arc(492, 600, 150, 160, -20, -370)), S('down', [642, M], [642, D])],
  r: [S('down', [392, M], [392, B]), S('up and over', arc(512, 560, 120, 120, 180, 310))],
  s: [S('curve', arc(512, 520, 130, 80, -30, -270), arc(512, 680, 140, 80, -90, 150))],
  t: [S('down', [482, 240], [482, B]), S('across', [352, M], [612, M])],
  u: [S('down, around and up', [362, M], [362, 620], arc(502, 620, 140, 140, 180, 0), [642, M]), S('down', [642, M], [642, B])],
  v: [S('slant down and up', [352, M], [512, B], [672, M])],
  w: [S('down, up, down, up', [312, M], [412, B], [512, 560], [612, B], [712, M])],
  x: [S('slant down', [362, M], [662, B]), S('slant down', [662, M], [362, B])],
  y: [S('slant down', [362, M], [512, B]), S('slant down', [662, M], [412, D])],
  z: [S('across, slant, across', [362, M], [662, M], [362, B], [662, B])],
};

// Sample a stroke's path into a dense polyline (y down).
function sample(stroke) {
  const pts = [];
  const push = p => { const q = pts[pts.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5) pts.push(p); };
  for (const seg of stroke.path) {
    if (seg[0] === 'arc') {
      const [, cx, cy, rx, ry, a0, a1] = seg;
      const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / ARC_STEP));
      for (let i = 0; i <= n; i++) {
        const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
        push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
      }
    } else {
      const last = pts[pts.length - 1];
      if (last) {
        const n = Math.max(1, Math.ceil(Math.hypot(seg[0] - last[0], seg[1] - last[1]) / STEP));
        for (let i = 1; i <= n; i++) push([last[0] + (seg[0] - last[0]) * i / n, last[1] + (seg[1] - last[1]) * i / n]);
      } else push(seg);
    }
  }
  return pts;
}

// Hanzi Writer's box: x 0..1024, y -124..900 with y UP.
const toHW = ([x, y]) => [Math.round(x), Math.round(900 - y)];

// Outline = union of a rectangle along every segment plus round discs at the ends and at sharp
// corners (smooth bends need none: the gap is under a unit), all wound the same way so the nonzero
// fill has no holes where pieces overlap.
function outline(pts) {
  const r = WIDTH / 2, f = v => Math.round(v);
  const turn = i => {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const d1 = Math.atan2(b[1] - a[1], b[0] - a[0]), d2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    return Math.abs(Math.atan2(Math.sin(d2 - d1), Math.cos(d2 - d1))) * 180 / Math.PI;
  };
  const parts = pts
    .filter((p, i) => i === 0 || i === pts.length - 1 || turn(i) > 15)
    .map(([x, y]) => `M${f(x + r)} ${f(y)}A${r} ${r} 0 1 0 ${f(x - r)} ${f(y)}A${r} ${r} 0 1 0 ${f(x + r)} ${f(y)}Z`);
  // One rectangle per straight run (collinear points merged), each stretched 2 units at both ends
  // so neighbours overlap: edges that only touch leave faint anti-aliasing seams.
  const run = pts.filter((p, i) => i === 0 || i === pts.length - 1 || turn(i) > 0.5);
  for (let i = 1; i < run.length; i++) {
    let [x0, y0] = run[i - 1], [x1, y1] = run[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (!len) continue;
    const ux = (x1 - x0) / len * 2, uy = (y1 - y0) / len * 2;
    x0 -= ux; y0 -= uy; x1 += ux; y1 += uy;
    const nx = -(y1 - y0) / (len + 4) * r, ny = (x1 - x0) / (len + 4) * r;
    let q = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
    const area = q.reduce((s, p, k) => { const n = q[(k + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
    if (area > 0) q = q.reverse(); // match the discs (sweep flag 0: negative area)
    parts.push('M' + q.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z');
  }
  return parts.join('');
}

export function build() {
  const out = { _guide: GUIDE };
  for (const [ch, strokes] of Object.entries(LETTERS)) {
    const medians = strokes.map(s => sample(s).map(toHW));
    out[ch] = { strokes: medians.map(outline), medians, says: strokes.map(s => s.say) };
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = build();
  const file = path.join(ROOT, 'data', 'latin.json');
  fs.writeFileSync(file, JSON.stringify(data));
  const n = Object.keys(data).length - 1;
  console.log(`Wrote ${path.relative(ROOT, file)}: ${n} letters, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
