#!/usr/bin/env node
// Generates the recorded word clips (audio/<lang>/<id>.mp3) with Azure AI Speech neural voices,
// then lists them in sw.js so they work offline.
//
//   PowerShell:  $env:AZURE_SPEECH_KEY = '<key>'; $env:AZURE_SPEECH_REGION = '<region>'
//                node tools/make-audio.mjs
//   bash:        AZURE_SPEECH_KEY=<key> AZURE_SPEECH_REGION=<region> node tools/make-audio.mjs
//
// Options:
//   --lang my             which language's words to voice (default my; en and zh also work)
//   --voice <name>        Azure voice (default: my-MM-NilarNeural, female; my-MM-ThihaNeural is male)
//   --rate <percent>      speaking rate change, e.g. -10 for slower (default -10)
//   --only id1,id2        just these items
//   --force               remake clips that already exist (default: skip them)
//   --sw-only             don't call Azure; only refresh the clip list in sw.js
//
// The words come from `const D` in index.html, so edit them there. Never commit the key.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VOICES = { my: 'my-MM-NilarNeural', zh: 'zh-CN-XiaoxiaoNeural', en: 'en-US-AvaNeural' };
const LOCALES = { my: 'my-MM', zh: 'zh-CN', en: 'en-US' };

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf('--' + name); return i < 0 ? undefined : args[i + 1]; };
const flag = name => args.includes('--' + name);
const lang = opt('lang') || 'my';
if (!LOCALES[lang]) fail(`Unknown --lang ${lang}. Use one of: ${Object.keys(LOCALES).join(', ')}`);
const voice = opt('voice') || VOICES[lang];
const rate = Number(opt('rate') ?? -10);
const only = opt('only') ? new Set(opt('only').split(',')) : null;

function fail(msg) { console.error('Error: ' + msg); process.exit(1); }

function loadItems() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = html.match(/const D=(\{[\s\S]*?\n\});/);
  if (!m) fail('Could not find `const D={...};` in index.html');
  const D = Function(`"use strict";return (${m[1]})`)(); // our own file: a plain object literal
  return Object.values(D).flat().filter(it => it[lang] && (!only || only.has(it.id)));
}

const xml = s => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

async function synth(text) {
  const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION;
  // The portal's "Endpoint" (…api.cognitive.microsoft.com) is not the text-to-speech host, so
  // AZURE_SPEECH_ENDPOINT is ignored. TTS_TEST_ENDPOINT exists only to point at a local mock server.
  const endpoint = (process.env.TTS_TEST_ENDPOINT || `https://${region}.tts.speech.microsoft.com`).replace(/\/+$/, '');
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${LOCALES[lang]}">` +
    `<voice name="${xml(voice)}"><prosody rate="${rate >= 0 ? '+' : ''}${rate}%">${xml(text)}</prosody></voice></speak>`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${endpoint}/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'little-tracer-audio',
      },
      body: ssml,
    });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 500) throw new Error(`Azure returned only ${buf.length} bytes`);
      return buf;
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 2000 * attempt;
      console.log(`  Azure said ${res.status}; retrying in ${Math.round(wait / 1000)}s`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }
    const hint = res.status === 401 ? ' (check AZURE_SPEECH_KEY and that AZURE_SPEECH_REGION matches the resource)'
      : res.status === 400 ? ` (check the voice name "${voice}")` : '';
    throw new Error(`Azure returned ${res.status} ${res.statusText}${hint}`);
  }
}

// Rewrite the AUDIO block in sw.js with every clip on disk; bump VERSION if it changed.
function updateServiceWorker() {
  const swPath = path.join(ROOT, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8');
  const audioDir = path.join(ROOT, 'audio');
  const files = fs.existsSync(audioDir)
    ? fs.readdirSync(audioDir).filter(d => fs.statSync(path.join(audioDir, d)).isDirectory()).sort()
        .flatMap(d => fs.readdirSync(path.join(audioDir, d)).filter(f => f.endsWith('.mp3')).sort().map(f => `audio/${d}/${f}`))
    : [];
  const re = /( *)\/\/ AUDIO-START\n[\s\S]*?\/\/ AUDIO-END/;
  const m = sw.match(re);
  if (!m) fail('sw.js has no // AUDIO-START ... // AUDIO-END block');
  const pad = m[1];
  const block = `${pad}// AUDIO-START\n${files.map(f => `${pad}'${f}',\n`).join('')}${pad}// AUDIO-END`;
  if (block === m[0]) { console.log('sw.js already lists these clips.'); return; }
  let out = sw.replace(re, block);
  out = out.replace(/const VERSION = 'v(\d+)';/, (_, n) => `const VERSION = 'v${Number(n) + 1}';`);
  fs.writeFileSync(swPath, out);
  console.log(`sw.js now lists ${files.length} clip(s); ${out.match(/const VERSION = '(v\d+)'/)[1]}.`);
}

async function main() {
  if (!flag('sw-only')) {
    if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION)
      fail('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (see the top of this file).');
    const items = loadItems();
    if (!items.length) fail('No items to voice.');
    const dir = path.join(ROOT, 'audio', lang);
    fs.mkdirSync(dir, { recursive: true });
    let made = 0, skipped = 0;
    console.log(`Voicing ${items.length} ${lang} item(s) with ${voice}, rate ${rate}%`);
    for (const it of items) {
      const file = path.join(dir, `${it.id}.mp3`);
      if (fs.existsSync(file) && !flag('force')) { skipped++; continue; }
      const buf = await synth(it[lang]);
      fs.writeFileSync(file, buf);
      made++;
      console.log(`  ${it.id}.mp3  ${it[lang]}  (${(buf.length / 1024).toFixed(1)} KB)`);
      await new Promise(r => setTimeout(r, 300)); // stay well inside the free tier's rate limit
    }
    console.log(`Made ${made}, skipped ${skipped} that already existed${skipped ? ' (use --force to remake)' : ''}.`);
  }
  updateServiceWorker();
}

main().catch(e => fail(e.message));
