// Permet de jouer hors connexion : le réseau d'abord, la dernière copie enregistrée sinon.
const CACHE = 'quiz-8';
const FICHIERS = ['/', 'style.css', 'config.js', 'supabase.js', 'serveur.js', 'moteur.js', 'lieux.js', 'voyage.js', 'ballon.js', 'ligue.js', 'infos.js', 'direct.js', 'notifs.js', 'app.js', 'manifest.webmanifest',
  'questions.json', 'pays.json', 'lettres.json', 'categories.json', 'drapeaux-0.webp', 'drapeaux-1.webp', 'drapeaux-2.webp', 'drapeaux-3.webp',
  'polices/alfa-slab-one.woff2', 'polices/figtree.woff2', 'icones/icone-192.png', 'icones/pastille.png'];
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
// Notifications : { titre, texte, url, tag }. Deux messages de même tag se remplacent.
self.addEventListener('push', ev => {
  let d = {}; try { d = ev.data.json(); } catch {}
  ev.waitUntil(self.registration.showNotification(d.titre || 'Quiz du jour', { body: d.texte || '', tag: d.tag || 'jeu', renotify: true, icon: 'icones/icone-192.png', badge: 'icones/pastille.png', lang: 'fr', data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', ev => {
  ev.notification.close(); const u = new URL(ev.notification.data?.url || '/', location.origin); if (u.origin !== location.origin) return;
  ev.waitUntil((async () => {
    const [f] = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => new URL(c.url).pathname === '/').sort((a, b) => b.focused - a.focused);
    if (f) try { await f.focus(); return f.postMessage({ aller: u.hash || '#aujourdhui' }); } catch {}
    return self.clients.openWindow(u.pathname + u.hash);
  })());
});
