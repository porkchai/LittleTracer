# Little tracer

A tracing app for young children, used on an iPad with finger or Apple Pencil. It covers words, animals and shapes in three languages: English, Chinese (simplified) and Myanmar (Burmese). It's for personal and family use only and won't go on the App Store. The plan is to ship it as a web app that gets added to the iPad Home Screen.

## Files

- `index.html`: the whole app (HTML, CSS and JS in one file, no build step).
- `data/<hex codepoint>.json`: Hanzi Writer stroke data for each Chinese character in use, copied from the `hanzi-writer-data` npm package. The file name is the character's code point in hex, for example `5927.json` is 大.
- `tracing-test-data.json`: the original test content (shapes, animals, words) with pinyin and rough Burmese romanization. The same data is inlined as `const D` in `index.html`.

Run it locally with `python3 -m http.server`. Opening it as `file://` breaks the `fetch()` calls for the stroke data.

## How it works

- **Categories:** Words, Animals, Shapes. **Languages:** ABC, 中文, မြန်မာ.
- **English, Myanmar and shapes** use coverage-based tracing on a canvas:
  - The guide is the text, drawn with `fillText` in Andika or Noto Sans Myanmar (Google Fonts), or an SVG path in a 200×200 viewBox for shapes.
  - The ink is drawn at the same time onto a quarter-resolution canvas.
  - Score: the item passes when at least 78% of the mask is covered and no more than 22% of the ink is outside the tolerance band (a dilated mask).
  - Shapes start at a green dot at the first `M` point of the path.
- **Chinese** uses Hanzi Writer 3.7.3, loaded from jsDelivr. `charDataLoader` reads the files in `data/`.
  - Demo: the app speaks the word, then the character, then animates each stroke with `animateStroke(i)` while speaking that stroke's name.
  - Quiz: `showHintAfterMisses: 1`, `leniency: 1.5`. The label shows the next stroke. On the first miss, it speaks the stroke name.
  - Multi-character words go one character at a time.
- **Stroke names:** the `SN` map in `index.html` is written by hand. Hanzi Writer has no stroke-type data. Each character's count matches its data file (checked). Keep them in sync when adding characters.
- **Speech:** uses `speechSynthesis` (zh-CN / en-US / my-MM). iOS needs one tap before speech works; a pointerdown handler unlocks it. There is a Voice on/off toggle, saved in localStorage. The iPad probably has no Burmese voice.
- **Palm rejection:** after the first Pencil event, touch input is ignored on the canvas.
- **Progress:** finished items are saved in localStorage key `tracer.done`, and stars are based on mistakes.

## Still to check

- Burmese spellings and romanization: have a native speaker confirm.
- Hand-written stroke names for complex characters, especially 鼠 and 虎. Check them against a stroke-order dictionary.
- The Burmese font hasn't been checked on a real iPad.

## Next steps (planned)

1. Make it a PWA: `manifest.webmanifest`, app icons, and a service worker that precaches `index.html`, `data/*`, the Hanzi Writer script and the fonts. Self-host the fonts and Hanzi Writer so it works fully offline.
2. Host it on GitHub Pages (or Netlify/Cloudflare Pages). On the iPad, open it in Safari and use Share → Add to Home Screen.
3. To add more Chinese characters: copy their JSON from `hanzi-writer-data` into `data/` (named by hex code point) and add entries to `SN`.
4. Optional: stroke-order arrows for English letters, recorded audio clips (better than device TTS for Burmese), and a parent settings screen.

## Constraints from the first version

It was first published as a claude.ai artifact. That sandbox blocks service workers and cross-origin `fetch`, so the stroke data is shipped as local files. Neither limit applies once the app is self-hosted.
