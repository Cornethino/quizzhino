// Envoie les notifications en attente dans la base (table notifs) aux appareils abonnés.
// N'accepte aucune donnée : l'appeler ne fait que vider la file. Écrite sans dépendance (Web Push : RFC 8291, 8188 et 8292).
const URL_BASE = Deno.env.get('SUPABASE_URL'), SITE = 'https://quizzhino.cyril-cornet1999.workers.dev';
const CLE = (() => { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'); return k.default || Object.values(k)[0]; } catch { return null; } })() || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const DUREE = { direct: 600, serie: 14400 }; // secondes pendant lesquelles un téléphone éteint peut encore recevoir la notification ; un jour sinon

const octets = s => new TextEncoder().encode(s);
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const coller = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };

async function rpc(nom, args = {}) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${nom}`, { method: 'POST', headers: { apikey: CLE, 'content-type': 'application/json', ...(CLE.startsWith('sb_') ? {} : { authorization: `Bearer ${CLE}` }) }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

// La paire de clés est créée au premier appel, puis gardée dans une table fermée.
async function cles() {
  let k = await rpc('garder_vapid');
  if (!k) {
    const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
    k = await rpc('garder_vapid', { publique: b64(await crypto.subtle.exportKey('raw', p.publicKey)), privee: (await crypto.subtle.exportKey('jwk', p.privateKey)).d });
  }
  const u = de64(k.publique), jwk = { kty: 'EC', crv: 'P-256', x: b64(u.slice(1, 33)), y: b64(u.slice(33)), d: k.privee };
  return { publique: k.publique, privee: await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
}
async function signer(k, adresse) {
  const t = `${b64(octets('{"typ":"JWT","alg":"ES256"}'))}.${b64(octets(JSON.stringify({ aud: new URL(adresse).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE })))}`;
  return `vapid t=${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privee, octets(t)))}, k=${k.publique}`;
}

async function deriver(secret, sel, info, n) {
  const k = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, k, n * 8));
}
// Le service d'envoi (Google, Apple…) transporte le message sans pouvoir le lire : seul l'appareil a la clé.
async function chiffrer(texte, p256dh, auth) {
  const lui = de64(p256dh), p = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), ma = new Uint8Array(await crypto.subtle.exportKey('raw', p.publicKey));
  const commun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', lui, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, p.privateKey, 256));
  const ikm = await deriver(commun, de64(auth), coller(octets('WebPush: info\0'), lui, ma), 32), sel = crypto.getRandomValues(new Uint8Array(16));
  const cle = await crypto.subtle.importKey('raw', await deriver(ikm, sel, octets('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const code = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await deriver(ikm, sel, octets('Content-Encoding: nonce\0'), 12) }, cle, coller(octets(texte), new Uint8Array([2]))));
  return coller(sel, new Uint8Array([0, 0, 16, 0, 65]), ma, code);
}

// Renvoie l'adresse si l'appareil n'existe plus
async function envoyer(k, n) {
  const corps = await chiffrer(JSON.stringify({ titre: n.titre, texte: n.texte, url: n.url, tag: n.tag }), n.p256dh, n.auth);
  for (let essai = 0; essai < 2; essai++) {
    const r = await fetch(n.adresse, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), body: corps,
      headers: { authorization: await signer(k, n.adresse), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(DUREE[n.genre] || 86400), urgency: n.genre === 'direct' ? 'high' : 'normal' } });
    if (r.status === 404 || r.status === 410) return n.adresse;
    if (r.ok) return null;
    console.warn('Envoi refusé', new URL(n.adresse).host, r.status, (await r.text()).slice(0, 200));
    if (r.status < 500 && r.status !== 429) return null;
    await new Promise(s => setTimeout(s, 1500));
  }
  return null;
}

Deno.serve(async () => {
  try {
    const k = await cles();
    for (let tour = 0; tour < 20; tour++) {
      const lot = await rpc('prendre_notifs'); if (!lot.length) break;
      const finis = await Promise.all(lot.filter(n => n.adresse).map(n => envoyer(k, n).catch(x => { console.warn('Envoi impossible', x.message); return null; })));
      const morts = finis.filter(Boolean); if (morts.length) await rpc('retirer_abonnements', { adresses: morts });
    }
    return new Response('ok');
  } catch (x) { console.error(x); return new Response('erreur', { status: 500 }); }
});
