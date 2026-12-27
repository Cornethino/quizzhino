// Notifications : activation sur cet appareil, choix de ce que l'on reçoit, rappel de la série.
// L'envoi se fait dans supabase/functions/notifier, l'affichage dans sw.js.
let nt = null; // { cle, appareils, direct, defi, mot, serie }, ou null tant que la base ne connaît pas les notifications
const GENRES_NOTIF = [['direct', 'Matchs en direct', 'Quand un ami ouvre une salle'], ['defi', 'Défis', 'Quand on vous défie, et quand un ami a joué'], ['mot', 'Petits mots', 'Ceux de vos amis de la ligue'], ['serie', 'Ma série de jours', 'À 19 h, si elle s\'arrête le soir même']];
const surAppareil = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
const applePasInstalle = !surAppareil && (/iPhone|iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushPossible = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const actives = () => pushPossible && Notification.permission === 'granted' && lireLocal('quiz-notifs') === moi?.id;

async function abonnement() { return pushPossible ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null; }
async function abonnerAppareil() {
  const reg = await navigator.serviceWorker.ready, brut = Uint8Array.from(atob(nt.cle.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  let s = await reg.pushManager.getSubscription();
  const k = s?.options?.applicationServerKey; if (k && String(new Uint8Array(k)) !== String(brut)) { await s.unsubscribe(); s = null; } // la clé du serveur a changé
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: brut });
  const { endpoint, keys } = s.toJSON(), sans = x => x.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await S.abonner(endpoint, sans(keys.p256dh), sans(keys.auth), Intl.DateTimeFormat().resolvedOptions().timeZone || null); ecrireLocal('quiz-notifs', moi.id);
}
// Demande au serveur mes réglages, et réinscrit l'appareil si son adresse a changé
async function majNotifs() {
  if (!moi || !connecte) { nt = null; return; }
  const qui = moi.id; try { const x = await S.mesNotifs(); if (moi?.id !== qui) return; nt = x.cle ? x : null; } catch (x) { if (!ancienneBase(x)) throw x; nt = null; }
  if (nt && actives()) { await abonnerAppareil(); nt.appareils ||= 1; } await noterSerie();
}
// Le serveur ne connaît de la série que le dernier jour joué et sa longueur
async function noterSerie() {
  if (!nt?.appareils || !moi || !connecte) return; const j = M.jour(), n = M.serie(e, j), v = JSON.stringify([moi.id, n ? M.faits(e, j) ? j : j - 1 : null, n]);
  if (v === lireLocal('quiz-serie-dite')) return; await S.noterSerie(JSON.parse(v)[1], n); ecrireLocal('quiz-serie-dite', v);
}
async function oublierAppareil() { // avant une déconnexion : plus rien n'arrive ici pour ce compte
  const s = await abonnement().catch(() => null); ecrireLocal('quiz-notifs', null); ecrireLocal('quiz-serie-dite', null); nt = null; if (!s) return;
  await S.desabonner(s.endpoint).catch(() => {}); await s.unsubscribe().catch(() => {});
}

// ---- Écrans ----
const CLOCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4"/></svg>';
const etapesApple = '<ol class="etapes"><li>Ouvrez ce site dans Safari et touchez <strong>Partager</strong>.</li><li>Choisissez <strong>Sur l\'écran d\'accueil</strong>.</li><li>Ouvrez le jeu depuis sa nouvelle icône, connectez-vous et revenez ici.</li></ol>';
function reglagesNotifs(dire = '') {
  if (!nt) return ''; let h;
  if (applePasInstalle) h = `<p>Sur iPhone et iPad, les notifications marchent une fois le jeu ajouté à l'écran d'accueil.</p>${etapesApple}`;
  else if (!pushPossible) h = '<p>Ce navigateur n\'accepte pas les notifications. Essayez avec Chrome, Firefox, Edge ou Safari.</p>';
  else if (Notification.permission === 'denied') h = '<p>Les notifications de ce site sont bloquées sur cet appareil. Autorisez-les dans les réglages du navigateur ou du téléphone, puis revenez ici.</p>';
  else if (!actives()) h = '<p>Soyez prévenu quand un ami vous attend en direct, vous défie ou vous écrit, et quand votre série va s\'arrêter.</p><button class="go" data-notif="activer">Activer les notifications</button>';
  else h = `<p>Activées sur cet appareil.</p>${GENRES_NOTIF.map(([k, t, d]) => `<label class="vent"><input type="checkbox" data-genre="${k}" ${nt[k] ? 'checked' : ''}><span><strong>${t}</strong><small>${d}</small></span></label>`).join('')}<div class="row"><button class="alt" data-notif="essayer">Envoyer un essai</button><button class="alt" data-notif="couper">Désactiver sur cet appareil</button></div>`;
  return `<h2>Notifications</h2>${h}<p class="msg" role="status" id="ntmsg">${dire}</p>`;
}
const blocNotifs = () => `<section id="notifs">${reglagesNotifs()}</section>`;
function peindreNotifs(dire) { const z = document.getElementById('notifs'); if (z) z.innerHTML = reglagesNotifs(dire); document.querySelector('.encart.cloche')?.remove(); }
const montrerNotifs = () => majNotifs().then(() => { if (!nt) return; peindreNotifs(); if (surLigue() && fiches && !partie && !document.activeElement?.matches('input,select') && !document.querySelector('dialog')) ligue(); }, x => console.warn('Notifications', x));
// Proposition dans la ligue, une fois par mois au plus si elle est refusée
const proposerNotifs = () => nt && !actives() && (applePasInstalle || pushPossible && Notification.permission !== 'denied') && !(lireLocal('quiz-notifs-non') > Date.now())
  ? `<div class="encart cloche">${CLOCHE}<div><strong>Ne ratez pas un match</strong><small>Une notification quand un ami vous attend ou vous défie.</small><div class="row">${applePasInstalle ? '<a class="go" href="#compte">Voir comment faire</a>' : '<button class="go" data-notif="activer">Activer</button>'}<button class="alt" data-notif="plustard">Plus tard</button></div></div></div>` : '';

async function agirNotifs(b) {
  const quoi = b.dataset.notif; b.disabled = true;
  if (quoi === 'plustard') { ecrireLocal('quiz-notifs-non', Date.now() + 2592e6); return b.closest('.encart').remove(); }
  try {
    if (quoi === 'activer') {
      if (await Notification.requestPermission() !== 'granted') { peindreNotifs('Les notifications restent désactivées.'); b.disabled = false; return; }
      await abonnerAppareil(); nt.appareils = (nt.appareils || 0) + 1; peindreNotifs('C\'est activé. Envoyez un essai pour vérifier.'); await noterSerie();
    } else if (quoi === 'essayer') { await S.essayerNotif(); document.getElementById('ntmsg').textContent = 'Essai envoyé. La notification arrive dans quelques secondes.'; setTimeout(() => { b.disabled = false; }, 4000); }
    else { const garde = nt; await oublierAppareil(); nt = garde; nt.appareils = Math.max(0, nt.appareils - 1); peindreNotifs('Les notifications sont désactivées sur cet appareil.'); }
  } catch (x) {
    console.warn('Notifications', x); b.disabled = false; const t = x?.name === 'AbortError' || x?.name === 'NotAllowedError' ? 'Votre navigateur a refusé les notifications. Vérifiez ses réglages, puis réessayez.' : S.expliquer(x);
    const z = document.getElementById('ntmsg') || document.querySelector('.msg'); if (z) z.textContent = t;
  }
}
document.addEventListener('click', ev => { const b = ev.target.closest('[data-notif]'); if (b) agirNotifs(b); });
document.addEventListener('change', async ev => {
  const c = ev.target, k = c.dataset?.genre; if (!k || !nt) return; const avant = nt[k]; nt[k] = c.checked;
  try { await S.reglerNotifs(nt.direct, nt.defi, nt.mot, nt.serie); document.getElementById('ntmsg').textContent = 'C\'est enregistré.'; } catch (x) { console.warn('Notifications', x); nt[k] = c.checked = avant; document.getElementById('ntmsg').textContent = S.expliquer(x); }
});
// Une notification touchée pendant que le jeu est ouvert : sw.js donne la page à montrer
navigator.serviceWorker?.addEventListener('message', ev => { const h = ev.data?.aller; if (typeof h !== 'string' || h[0] !== '#') return; if (location.hash === h) { if (pret) vue(); } else location.hash = h; });
