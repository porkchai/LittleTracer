// Offline support. Bump VERSION whenever you change the list below (make-audio.mjs does it for audio).
// Other edits reach the iPad on their own: files are served from the cache
// and refreshed in the background, so a change shows on the next launch.
const VERSION = 'v4';
const CACHE = 'tracer-' + VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'vendor/hanzi-writer.min.js',
  'fonts/fonts.css',
  'fonts/andika-700-latin.woff2',
  'fonts/baloo2-latin.woff2',
  'fonts/baloo2-latin-ext.woff2',
  'fonts/notosansmyanmar-700-myanmar.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  // Hanzi Writer stroke data: one file per Chinese character in use.
  'data/4e00.json',
  'data/4e09.json',
  'data/4e8c.json',
  'data/4eba.json',
  'data/5154.json',
  'data/5706.json',
  'data/5927.json',
  'data/5988.json',
  'data/5b50.json',
  'data/5c0f.json',
  'data/5c71.json',
  'data/5f62.json',
  'data/5fc3.json',
  'data/624b.json',
  'data/65b9.json',
  'data/65e5.json',
  'data/661f.json',
  'data/6708.json',
  'data/6811.json',
  'data/692d.json',
  'data/6b63.json',
  'data/6c34.json',
  'data/706b.json',
  'data/7238.json',
  'data/725b.json',
  'data/72d7.json',
  'data/732a.json',
  'data/732b.json',
  'data/7334.json',
  'data/76f4.json',
  'data/7ebf.json',
  'data/8001.json',
  'data/82b1.json',
  'data/864e.json',
  'data/86d9.json',
  'data/89d2.json',
  'data/8c61.json',
  'data/957f.json',
  'data/9752.json',
  'data/9a6c.json',
  'data/9c7c.json',
  'data/9e1f.json',
  'data/9e21.json',
  'data/9e2d.json',
  'data/9f20.json',
  // Recorded audio clips. tools/make-audio.mjs rewrites this block and bumps VERSION.
  // AUDIO-START
  'audio/my/big.mp3',
  'audio/my/bird.mp3',
  'audio/my/cat.mp3',
  'audio/my/chicken.mp3',
  'audio/my/circle.mp3',
  'audio/my/cow.mp3',
  'audio/my/dad.mp3',
  'audio/my/dog.mp3',
  'audio/my/duck.mp3',
  'audio/my/elephant.mp3',
  'audio/my/fire.mp3',
  'audio/my/fish.mp3',
  'audio/my/flower.mp3',
  'audio/my/frog.mp3',
  'audio/my/hand.mp3',
  'audio/my/heart.mp3',
  'audio/my/horse.mp3',
  'audio/my/line.mp3',
  'audio/my/mom.mp3',
  'audio/my/monkey.mp3',
  'audio/my/moon.mp3',
  'audio/my/mountain.mp3',
  'audio/my/mouse.mp3',
  'audio/my/one.mp3',
  'audio/my/oval.mp3',
  'audio/my/person.mp3',
  'audio/my/pig.mp3',
  'audio/my/rabbit.mp3',
  'audio/my/rectangle.mp3',
  'audio/my/small.mp3',
  'audio/my/square.mp3',
  'audio/my/star.mp3',
  'audio/my/sun.mp3',
  'audio/my/three.mp3',
  'audio/my/tiger.mp3',
  'audio/my/tree.mp3',
  'audio/my/triangle.mp3',
  'audio/my/two.mp3',
  'audio/my/water.mp3',
  // AUDIO-END
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('tracer-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: answer from the cache at once, then refresh it from the network.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true }) ||
      (req.mode === 'navigate' ? await cache.match('index.html') : undefined);
    // no-cache: skip the browser's HTTP cache (GitHub Pages sets max-age=600) and ask the
    // server; an unchanged file costs only a 304.
    const net = fetch(req.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
