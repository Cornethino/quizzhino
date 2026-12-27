// Permet de jouer hors connexion : le réseau d'abord, la dernière copie enregistrée sinon.
const CACHE = 'quiz-7';
const FICHIERS = ['/', 'style.css', 'config.js', 'supabase.js', 'serveur.js', 'moteur.js', 'lieux.js', 'voyage.js', 'ballon.js', 'ligue.js', 'infos.js', 'direct.js', 'app.js', 'manifest.webmanifest',
  'questions.json', 'pays.json', 'lettres.json', 'categories.json', 'drapeaux-0.webp', 'drapeaux-1.webp', 'drapeaux-2.webp', 'drapeaux-3.webp',
  'polices/alfa-slab-one.woff2', 'polices/figtree.woff2', 'icones/icone-192.png'];
self.addEventListener('install', ev => { self.skipWaiting(); ev.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); });
self.addEventListener('activate', ev => ev.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', ev => {
  const r = ev.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // Supabase n'est jamais mis en cache
  const reseau = fetch(r).then(async x => { if (x.ok && !x.redirected) { const c = await caches.open(CACHE); await c.put(r, x.clone()); } return x; });
  ev.waitUntil(reseau.catch(() => {}));
  ev.respondWith((async () => {
    const copie = await caches.match(r, { ignoreSearch: true });
    if (!copie) return reseau;
    const lent = new Promise(ok => setTimeout(ok, 4000, copie)); // réseau trop lent : on n'attend pas
    return Promise.race([reseau.catch(() => copie), lent]);
  })());
});
