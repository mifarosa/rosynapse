#!/usr/bin/env node
/**
 * Builds the ad-free RoSynapse PWA into ./dist-pwa.
 *
 * 1. `expo export --platform web` bundles the game (the web build resolves
 *    `src/ads/index.tsx`, which contains no ad code at all).
 * 2. Every URL is rewritten to be relative, so the folder can be uploaded to
 *    any path of any static host (e.g. https://example.com/rosynapse/).
 * 3. A web manifest, icons and an offline-first service worker are added.
 *
 * Usage: npm run build:pwa
 */
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'dist-pwa');
const appJson = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;

const NAME = appJson.name;
const BACKGROUND = appJson.backgroundColor ?? '#0B090C';
const THEME = '#0B090C';
const DESCRIPTION = 'Tek dokunuşla zincirleme reaksiyon bulmacası. Sinapsları ateşle, ağı aydınlat.';

function run(command) {
  execSync(command, { cwd: root, stdio: 'inherit', env: { ...process.env, EXPO_OFFLINE: process.env.EXPO_OFFLINE ?? '1' } });
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const toUrl = (file) => relative(out, file).split(sep).join('/');

// 1. Bundle -------------------------------------------------------------------
rmSync(out, { recursive: true, force: true });
run(`npx expo export --platform web --output-dir dist-pwa --clear`);

// Some static hosts hide folders that start with "_", so move Expo's output.
if (existsSync(join(out, '_expo'))) {
  renameSync(join(out, '_expo'), join(out, 'app'));
}
for (const file of walk(out)) {
  if (/\.(html|js|css|json)$/.test(file)) {
    const text = readFileSync(file, 'utf8');
    const rewritten = text.replaceAll('/_expo/', '/app/');
    if (rewritten !== text) {
      writeFileSync(file, rewritten);
    }
  }
}

// 2. Static PWA files ------------------------------------------------------------
cpSync(join(root, 'web', 'icons'), join(out, 'icons'), { recursive: true });

const manifest = {
  name: NAME,
  short_name: NAME,
  description: DESCRIPTION,
  lang: 'tr',
  id: './',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'portrait',
  background_color: BACKGROUND,
  theme_color: THEME,
  categories: ['games', 'puzzle'],
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(join(out, 'manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);

// 3. index.html: relative URLs, PWA meta tags, desktop framing ------------------
const indexPath = join(out, 'index.html');
let html = readFileSync(indexPath, 'utf8');
html = html.replace('<html lang="en">', '<html lang="tr">');
html = html.replace(/(src|href)="\/(?!\/)/g, '$1="./');
html = html.replace(/<title>.*?<\/title>/, `<title>${NAME}</title>`);
html = html.replace(/<meta name="theme-color"[^>]*>/g, '');
html = html.replace(/<link rel="icon"[^>]*>/g, '');
html = html.replace(/<meta name="viewport"[^>]*>/, '');

const head = `
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
    <meta name="description" content="${DESCRIPTION}" />
    <meta name="theme-color" content="${THEME}" />
    <meta name="color-scheme" content="dark" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="${NAME}" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" type="image/png" href="./icons/favicon.png" />
    <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />
    <style>
      html, body { background: ${BACKGROUND}; overscroll-behavior: none; }
      body { -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; touch-action: manipulation; }
    </style>`;
html = html.replace('</head>', `${head}\n  </head>`);

const register = `
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('./sw.js').catch(function (error) {
            console.warn('[pwa] service worker registration failed', error);
          });
        });
      }
    </script>`;
html = html.replace('</body>', `${register}\n  </body>`);
writeFileSync(indexPath, html);

// 4. Service worker: precache everything, versioned by content hash -------------
const files = walk(out)
  .map(toUrl)
  .filter((url) => url !== 'sw.js' && !url.endsWith('.map'))
  .sort();
const hash = createHash('sha256');
for (const url of files) {
  hash.update(url);
  hash.update(readFileSync(join(out, url)));
}
const version = hash.digest('hex').slice(0, 12);
const precache = ['./', ...files.map((url) => `./${url}`)];

const sw = `/* RoSynapse service worker: offline-first, generated by scripts/build-pwa.mjs */
const CACHE = 'rosynapse-${version}';
const PRECACHE = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('rosynapse-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }
  if (request.mode === 'navigate') {
    // Fresh page when online, cached shell when offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('./', copy));
          return response;
        })
        .catch(() => caches.match('./', { ignoreSearch: true })),
    );
    return;
  }
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
`;
writeFileSync(join(out, 'sw.js'), sw);

const size = walk(out).reduce((sum, file) => sum + statSync(file).size, 0);
console.log(`\nPWA ready in dist-pwa/ (${files.length + 1} files, ${(size / 1024).toFixed(0)} KB, cache ${version}).`);
console.log('Upload the contents of dist-pwa/ to any folder of your site (HTTPS required for install/offline).');
