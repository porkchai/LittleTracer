#!/usr/bin/env node
// Checks the hand-written Chinese stroke names (SN in index.html) against the Hanzi Writer data:
//   - each character has as many names as strokes in data/<hex>.json
//   - each name's first part matches the direction the stroke actually starts in
//     (横 right, 竖 down, 撇 down-left, 点/捺 down-right, 提 up-right, ...)
//   - names with 折/钩/弯 turn, plain names don't
//
//   node tools/check-strokes.mjs            check every character in SN
//   node tools/check-strokes.mjs 脸 牙       also print each stroke's measured direction and turn
//
// It catches wrong counts and most swapped or wrong names, not every subtle one (for example
// 点 vs 捺, or 横折钩 vs 横折), so a stroke-order dictionary is still the final word.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SN = JSON.parse(html.match(/const SN=(\{.*?\});/)[1]);

// Screen degrees: 0 right, 90 down, 180 left, -90 up. The data's strokes start with a small brush
// "entry", so plain strokes are judged by their overall start-to-end direction, and compound strokes
// (横折, 竖钩, ...) by the heading over their first quarter, with looser ranges.
const OVERALL = { 横: [-35, 25], 竖: [62, 118], 撇: [88, 185], 点: [10, 155], 捺: [10, 75], 提: [-80, -3] };
const FIRST = [['横', [-40, 35]], ['竖', [45, 130]], ['撇', [45, 190]], ['点', [0, 150]], ['斜', [20, 140]], ['卧', [0, 140]], ['弯', [20, 140]]];
const inRange = (v, [lo, hi]) => (v >= lo && v <= hi) || (v + 360 >= lo && v + 360 <= hi);

function analyse(points) {
  // points are Hanzi Writer coords (y up); flip to screen (y down)
  const p = points.map(([x, y]) => [x, -y]);
  const seg = [0];
  for (let i = 1; i < p.length; i++) seg.push(seg[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const len = seg[seg.length - 1];
  const at = d => { let k = 1; while (k < p.length - 1 && seg[k] < d) k++; const t = (d - seg[k - 1]) / ((seg[k] - seg[k - 1]) || 1); return [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t]; };
  const ang = (u, v) => Math.atan2(v[1] - u[1], v[0] - u[0]) * 180 / Math.PI;
  const overall = ang(p[0], p[p.length - 1]), first = ang(at(0), at(len * 0.25));
  // largest change in heading between the first and any later quarter of the stroke
  const q = [0, .25, .5, .75, 1].map(f => at(len * f)), heads = [1, 2, 3].map(i => ang(q[i], q[i + 1]));
  const h0 = ang(q[0], q[1]);
  const turn = Math.max(...heads.map(h => Math.abs(((h - h0 + 540) % 360) - 180)));
  return { overall: Math.round(overall), first: Math.round(first), turn: Math.round(turn), len: Math.round(len) };
}

// Reviewed and correct despite the rules: 脚 stroke 2 is the 横折钩 of a narrow 月 radical, whose 横 is so
// short that the stroke effectively starts downward.
const REVIEWED = new Set(['脚2']);

function check(n, s) {
  const issues = [];
  if (OVERALL[n]) {
    if (!inRange(s.overall, OVERALL[n])) issues.push(`goes ${s.overall}°, expected ${OVERALL[n].join('..')}°`);
    // Short strokes (under 250 units) are skipped: their brush entry alone can bend them 60-80°.
    if (/^[横竖提]$/.test(n) && s.turn > 60 && s.len >= 250) issues.push(`plain ${n} but turns ${s.turn}°`);
  } else {
    const rule = FIRST.find(([k]) => n.startsWith(k));
    if (!rule) issues.push('unknown name');
    else if (!inRange(s.first, rule[1])) issues.push(`starts ${s.first}°, expected ${rule[1].join('..')}° for ${rule[0]}`);
    if (s.turn < 30) issues.push(`named ${n} but turns only ${s.turn}°`);
  }
  return issues;
}

const detail = new Set(process.argv.slice(2).join('').replace(/\s/g, ''));
let problems = 0;
for (const [ch, names] of Object.entries(SN)) {
  const file = path.join(ROOT, 'data', ch.codePointAt(0).toString(16) + '.json');
  if (!fs.existsSync(file)) { console.log(`${ch}: no data file`); problems++; continue; }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const list = names.split(' ');
  if (list.length !== data.medians.length) { console.log(`${ch}: ${list.length} names but ${data.medians.length} strokes`); problems++; continue; }
  data.medians.forEach((m, i) => {
    const n = list[i], s = analyse(m), issues = REVIEWED.has(ch + (i + 1)) ? [] : check(n, s);
    if (issues.length) { console.log(`${ch} stroke ${i + 1} ${n}: ${issues.join('; ')}`); problems++; }
    if (detail.has(ch)) console.log(`  ${ch} ${i + 1} ${n.padEnd(5, '　')} overall ${String(s.overall).padStart(4)}°  first ${String(s.first).padStart(4)}°  turn ${String(s.turn).padStart(3)}°  len ${s.len}`);
  });
}
console.log(problems ? `${problems} problem(s) in ${Object.keys(SN).length} characters` : `All ${Object.keys(SN).length} characters look consistent.`);
process.exit(problems ? 1 : 0);
