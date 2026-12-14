# Little tracer

A tracing app for young children, used on an iPad with finger or Apple Pencil. It covers words, animals and shapes in three languages: English, Chinese (simplified) and Myanmar (Burmese). It's for personal and family use only and won't go on the App Store. The plan is to ship it as a web app that gets added to the iPad Home Screen.

## Files

- `index.html`: the whole app (HTML, CSS and JS in one file, no build step).
- `data/<hex codepoint>.json`: Hanzi Writer stroke data for each Chinese character in use, copied from the `hanzi-writer-data` npm package. The file name is the character's code point in hex, for example `5927.json` is 大.
- `tracing-test-data.json`: the original test content (shapes, animals, words) with pinyin and rough Burmese romanization. The same data is inlined as `const D` in `index.html`.
- `sw.js`: service worker for offline use. It precaches every file the app needs (listed in `FILES`), serves from the cache and refreshes it in the background.
- `manifest.webmanifest` and `icons/`: Home Screen app metadata. `icons/icon.svg` is the source; the PNGs (192, 512, and 180 for `apple-touch-icon.png`) were rendered from it.
- `fonts/`: self-hosted Google Fonts (OFL), with only the subsets in use: Andika latin, Baloo 2 latin and latin-ext (needed for pinyin tone marks; one variable file covers weights 600–800), Noto Sans Myanmar myanmar. `fonts/fonts.css` declares them.
- `vendor/hanzi-writer.min.js`: Hanzi Writer 3.7.3 (MIT), copied from jsDelivr.

Run it locally with `python3 -m http.server` (or any static server). Opening it as `file://` breaks the `fetch()` calls for the stroke data, and the service worker only registers over http(s).

The app makes no cross-origin requests; everything is served from this folder.

## How it works

- **Categories:** Words, Animals, Shapes. **Languages:** ABC, 中文, မြန်မာ.
- **English, Myanmar and shapes** use coverage-based tracing on a canvas:
  - The guide is the text, drawn with `fillText` in Andika or Noto Sans Myanmar (self-hosted in `fonts/`), or an SVG path in a 200×200 viewBox for shapes.
  - The ink is drawn at the same time onto a quarter-resolution canvas.
  - Score: the item passes when at least 78% of the mask is covered and no more than 22% of the ink is outside the tolerance band (a dilated mask).
  - Shapes start at a green dot at the first `M` point of the path.
- **Chinese** uses Hanzi Writer 3.7.3, self-hosted in `vendor/`. `charDataLoader` reads the files in `data/`.
  - Demo: the app speaks the word, then the character, then animates each stroke with `animateStroke(i)` while speaking that stroke's name.
  - Quiz: `showHintAfterMisses: 1`, `leniency: 1.5`. The label shows the next stroke. On the first miss, it speaks the stroke name.
  - Multi-character words go one character at a time.
- **Stroke names:** the `SN` map in `index.html` is written by hand. Hanzi Writer has no stroke-type data. Each character's count matches its data file (checked). Keep them in sync when adding characters.
- **Speech:** uses `speechSynthesis` (zh-CN / en-US / my-MM). iOS needs one tap before speech works; a pointerdown handler unlocks it. There is a Voice on/off toggle, saved in localStorage. The iPad probably has no Burmese voice.
  - `bestVoice(code)` ranks the installed voices instead of leaving the choice to the device (which picks its basic compact voice): exact language match first, then Premium > Enhanced/neural, a short list of good-sounding names, and penalties for macOS novelty and Eloquence voices and for Siri voices (listed on some iOS versions but may not speak from a web page). Cantonese (zh-HK) is never used for Chinese. Offline, network-only voices are skipped.
  - For better voices, download them on the iPad: Settings → Accessibility → Spoken Content → Voices (Chinese (China mainland) and English, an Enhanced or Premium one). Turning Voice off and on shows which voice the app picked.
  - Speaking speed: 0.85 for the Chinese demo and stroke names, 0.9 for "Say it".
- **Palm rejection:** after the first Pencil event, touch input is ignored on the canvas.
- **Progress:** finished items are saved in localStorage key `tracer.done`, and stars are based on mistakes.
- **Offline:** `sw.js` uses stale-while-revalidate, revalidating with `cache: 'no-cache'` to skip GitHub Pages' 10-minute HTTP cache. After a deploy, the first online load still shows the old version and refreshes the cache; the next load shows the new one. An iPad Home Screen app may resume rather than reload, so swipe it closed to force a fresh load. When you add, remove or rename a file, update `FILES` in `sw.js` and bump `VERSION`.
- **iPad Home Screen:** `viewport-fit=cover` with a translucent status bar, so the header and the bottom strip pad themselves with `env(safe-area-inset-*)`.

## Still to check

- Burmese spellings and romanization: have a native speaker confirm.
- Hand-written stroke names for complex characters, especially 鼠 and 虎. Check them against a stroke-order dictionary.
- The Burmese font hasn't been checked on a real iPad.
- Baloo 2 draws ī (U+012B) with the macron offset to the right, so pinyin like yī looks odd. This is in the font itself, not the self-hosting.
- Offline mode and Add to Home Screen haven't been tried on a real iPad yet.
- Voice picking was tested with a simulated iPad voice list only. Check on the iPad which voices Safari actually exposes (Enhanced, Premium, Siri).

## Next steps (planned)

1. Host it on GitHub Pages from the `main` branch root (repo: porkchai/LittleTracer). On the iPad, open it in Safari and use Share → Add to Home Screen.
2. To add more Chinese characters: copy their JSON from `hanzi-writer-data` into `data/` (named by hex code point), add entries to `SN`, then add the files to `FILES` in `sw.js` and bump `VERSION`.
3. Optional: stroke-order arrows for English letters, recorded audio clips (better than device TTS for Burmese), and a parent settings screen.

## Constraints from the first version

It was first published as a claude.ai artifact. That sandbox blocks service workers and cross-origin `fetch`, so the stroke data is shipped as local files. Neither limit applies once the app is self-hosted.
