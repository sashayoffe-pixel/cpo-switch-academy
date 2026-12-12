/* Offline support: caches every file of the app so it works with no internet once installed
   ("Add to Home Screen"). Bump VERSION whenever files change so tablets pick up the update. */
const VERSION = 'cpo-academy-v21';
const FILES = [
    './',
    'index.html',
    'manifest.webmanifest',
    'icons/icon-180.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'css/arch.css',
    'css/base.css',
    'css/budgets.css',
    'css/dataflow.css',
    'css/factory.css', 'css/lecture.css',
    'css/glossary.css',
    'css/kpis.css',
    'css/noise.css',
    'js/arch/engine.js',
    'js/arch/nodes-core.js',
    'js/arch/nodes-optics.js',
    'js/arch/nodes-ptc.js',
    'js/core.js',
    'js/scenario.js',
    'js/analogies.js', 'js/equations.js', 'js/equation-params.js', 'js/lecture.js', 'js/course-engine.js',
    'js/data/glossary.js',
    'js/sections/budgets.js',
    'js/sections/cases-course.js',
    'js/sections/cpo-course-appendix.js',
    'js/sections/cpo-course.js',
    'js/sections/dataflow.js',
    'js/sections/elec-course-appendix.js',
    'js/sections/elec-course.js',
    'js/sections/factory-appendix.js',
    'js/sections/factory.js', 'js/sections/comp-course.js', 'js/sections/gpu-course.js', 'js/sections/sipho-course.js',
    'js/sections/glossary.js',
    'js/sections/guide.js',
    'js/sections/home.js',
    'js/sections/kpis.js',
    'js/sections/thermal-course.js',
    'js/sections/optics-mfg-course.js',
    'js/sections/firmware-course.js',
    'js/sections/reliability-course.js',
    'js/sections/requirements-course.js',
    'js/sections/landscape-course.js',
    'js/sections/interview-course.js',
    'js/sections/plan90-course.js',
    'js/sections/net-course-appendix.js',
    'js/sections/net-standards.js',
    'js/sections/net-course.js',
    'js/sections/cc-course.js',
    'js/sections/noise.js',
];
self.addEventListener('install', e => {
  // cache: 'reload' bypasses the browser's HTTP cache so a new version never stores stale copies
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// The page asks how many app files are saved, to show "Saved for offline use".
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'offline-status') return;
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.match(f)))).then(hits => {
    e.source.postMessage({ type: 'offline-status', cached: hits.filter(Boolean).length, total: FILES.length, version: VERSION });
  }));
});
// Cache first (works offline); refresh the cached copy in the background when online.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
