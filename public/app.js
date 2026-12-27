const M = Moteur, V = Voyage, L = Ligue, S = Serveur, $ = document.getElementById('app'), CLE = 'quiz-du-jour';
const esc = s => String(s).replace(/« /g, '«\u00a0').replace(/ (?=[»:;?!])/g, '\u00a0').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// Les drapeaux sont rangés dans l'ordre de pays.json sur 4 planches de 7 × 7 cases (408 × 306 px, dont une marge de 4 × 3 px).
let rang = {};
const img = (k, c = '') => { const i = rang[k], n = i % 49; return `<span class="fl ${c}" role="img" aria-label="${c === 'big' ? 'Drapeau à reconnaître' : 'Drapeau'}" style="background-image:url(drapeaux-${Math.floor(i / 49)}.webp);background-position:${(n % 7 * 408 + 4) / 24.56}% ${(Math.floor(n / 7) * 306 + 3) / 18.42}%"></span>`; };
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const GROUPES = { 'Monde': ['geo', 'flag', 'cap', 'map', 'geo', 'monde', 'fr', 'mon'], 'Histoire et société': ['hist', 'hist', 'civ', 'myt', 'cul', 'auto', 'mode'], 'Arts et lettres': ['art', 'art', 'lit', 'lang', 'let'], 'Sciences et nature': ['sci', 'sci', 'corps', 'ani', 'nat', 'inf'], 'Loisirs': ['loi', 'cin', 'ser', 'mus', 'bd', 'jeu', 'gas', 'boi'], 'Sport': ['spo', 'spo', 'foot', 'ten', 'jo'], 'Divers et dépaysement': ['div', 'div', 'esp', 'pir', 'enq', 'mys', 'jap', 'eni', 'dev'] }; // le premier élément est l'icône
const icone = t => ICONES[t] || ICONES[Object.values(GROUPES).find(g => g.indexOf(t, 1) > 0)[0]];
const groupeDe = t => Object.values(GROUPES).findIndex(g => g.indexOf(t, 1) > 0);
const nb = n => Math.round(n).toLocaleString('fr-FR');
const lieu = (d, c = '') => `<svg class="lieu ${c}" viewBox="0 0 200 120" aria-hidden="true">${V.dessin(d)}</svg>`;
const ballon = { toString: () => Ballon.svg(e?.o) }; // toujours avec l'équipement du moment
// Un timbre : catégorie t, niveau n ; vide s'il n'est pas encore gagné
const timbre = (t, n, vide, c = '') => `<span class="tim g${groupeDe(t)} ${vide ? 'vide' : ''} ${c}" ${c.includes('mini') ? `role="img" aria-label="Timbre ${M.NIVEAUX[n].toLowerCase()} ${vide ? 'à gagner' : 'gagné'}"` : ''}><span class="ti">${t === 'let' ? '<b>A</b>' : icone(t)}<span class="et" aria-hidden="true">${'★'.repeat(n)}</span></span></span>`;
// Un badge de catégorie : la forme indique la famille, l'anneau et les points le palier
const FORMES = ['M50 4a46 46 0 1 0 .01 0z', 'M50 3l42 12v36c0 24-18 38-42 48C26 89 8 75 8 51V15z', 'M50 4l11 8 14-2 6 13 13 6-2 14 6 11-8 11 1 14-14 5-6 13-14-1-11 7-11-7-14 1-6-13-14-5 1-14-6-11 6-11-2-14 13-6 6-13 14 2z', 'M50 2l42 24v48L50 98 8 74V26z', 'M29 5h42l25 25v41L71 96H29L4 71V30z', 'M50 98C20 78 6 58 6 34A22 22 0 0 1 50 22 22 22 0 0 1 94 34c0 24-14 44-44 64z', 'M50 2l15 13 20-1 2 20 11 16-11 16-2 20-20-1-15 13-15-13-20 1-2-20L2 50l11-16 2-20 20 1z'];
const medaille = (t, p, c = '') => `<svg class="bdg m${p} g${groupeDe(t)} ${c}" viewBox="0 0 100 116" aria-hidden="true"><path d="${FORMES[groupeDe(t)]}" class="an"/><path d="${FORMES[groupeDe(t)]}" class="fo" transform="translate(50 50) scale(.8) translate(-50 -50)"/>${t === 'let' ? '<text x="50" y="66" text-anchor="middle">A</text>' : `<g transform="translate(26 26) scale(2)" class="ic">${icone(t).replace(/<\/?svg[^>]*>/g, '')}</g>`}${p ? Array.from({ length: p }, (_, i) => `<circle cx="${50 + (i - (p - 1) / 2) * 15}" cy="108" r="5" class="pt"/>`).join('') : ''}</svg>`;
const etatBadge = b => b.p === 4 ? 'Diamant, palier maximal' : `${b.p ? M.PALIERS[b.p][2] + ', ' : ''}${Math.min(b.n, b.but)} sur ${b.but} pour ${b.p ? "l'" .repeat(+/^[AO]/.test(M.PALIERS[b.p + 1][2])) || 'le ' : 'le '}${M.PALIERS[b.p + 1][2].toLowerCase()}`;
const barre = (v, b) => `<span class="barre"><i style="width:${Math.min(100, v / b * 100)}%"></i></span>`;
const onglets = (L, h) => `<div class="ong">${L.map(([k, n]) => `<a href="#${k}" ${k === h ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
const pl = n => `${n} acquise${n > 1 ? 's' : ''}`;
const nomDe = t => t === 'let' ? 'Tout en une lettre' : M.THEMES[t];
const acquis = p => p.filter(x => e.q[x.id]?.[0] && !e.q[x.id][3]).length;
const COUPE = svg('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 1 6 4 6M17 5h4c0 4-1 6-4 6M12 15v4M8 20h8"/>');
const ICONES = {
  monde: svg('<path d="M4 8h16v12H4zM9 8V5h6v3M9 8v12M15 8v12"/>'),
  fr: svg('<path d="M12 2l3 3 5 1-2 5 2 5-3 3-5-1-2 3-5-2 1-6-4-4 5-2z"/>'),
  mon: svg('<path d="M12 2v4M10 6h4l1 7 4 8h-4a3 3 0 0 0-6 0H5l4-8zM8 13h8"/>'),
  myt: svg('<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>'),
  cul: svg('<path d="M4 8h5a2.5 2.5 0 1 1 5 0h6v5a2.5 2.5 0 1 0 0 4v4H4z"/>'),
  mode: svg('<path d="M10 5a2 2 0 1 1 2 3v2L3 17h18l-9-7"/>'),
  ser: svg('<path d="M3 8h18v12H3zM8 3l4 5 4-5M17 12v4"/>'),
  bd: svg('<path d="M2 8c3-2 6-2 10 0 4-2 7-2 10 0 0 6-3 9-6 9-2 0-3-2-4-3-1 1-2 3-4 3-3 0-6-3-6-9zM6 11h3M15 11h3"/>'),
  jeu: svg('<path d="M7 7h10a5 5 0 0 1 0 11c-2 0-3-2-5-2s-3 2-5 2A5 5 0 0 1 7 7zM8 10v4M6 12h4M15 13h.1M18 11h.1"/>'),
  gas: svg('<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3"/>'),
  mus: svg('<path d="M9 18V5l11-2v13M9 9l11-2"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  spo: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8l4 3-1.5 4.500h-5L8 11zM12 3v5M20.5 10L16 11M17.5 19l-3-3.500M6.5 19l3-3.500M3.5 10L8 11"/>'),
  lit: svg('<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>'),
  lang: svg('<path d="M3 4h18v12H11l-5 5v-5H3zM8 9h8M8 12h5"/>'),
  ani: svg('<path d="M12 12c-3 0-6 4-5 7 1 2 3 0 5 0s4 2 5 0c1-3-2-7-5-7z"/><circle cx="5" cy="11" r="1.7"/><circle cx="9" cy="6" r="1.9"/><circle cx="15" cy="6" r="1.9"/><circle cx="19" cy="11" r="1.7"/>'),
  nat: svg('<path d="M5 20c0-10 5-16 16-16 0 11-6 16-14 14M5 20c2-5 5-8 9-10"/>'),
  corps: svg('<path d="M12 20S3 14 3 8.500A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.500C21 14 12 20 12 20z"/>'),
  auto: svg('<path d="M3 16v-4l2-1 2-5h10l2 5 2 1v4zM5 11h14"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>'),
  inf: svg('<path d="M3 4h18v12H3zM9 21h6M12 16v5"/>'),
  flag: svg('<path d="M5 22V3M5 4c5-3 9 3 14 0v10c-5 3-9-3-14 0"/>'),
  cap: svg('<path d="M12 22s7-7.5 7-13A7 7 0 0 0 5 9c0 5.5 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/>'),
  hist: svg('<path d="M3 21h18M4 9h16L12 3zM6 9v9M10 9v9M14 9v9M18 9v9M4 18h16"/>'),
  sci: svg('<path d="M9 3h6M10 3v7L4 20c0 1 1 1 1 1h14s1 0 1-1l-6-10V3M7 16h10"/>'),
  art: svg('<path d="M12 3a9 9 0 0 0 0 18c2 0 2-2 1.5-3s0-2.5 2-2.500H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><path d="M7.5 12h.1M9.5 7.500h.1M14.5 7.500h.1"/>'),
  geo: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>'),
  dev: svg('<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 4H9c0-2 0-3-1-4z"/>'),
  map: svg('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>'),
  civ: svg('<path d="M2 20L12 4l10 16zM12 4l3 16M7 12l6-1M5 16l9-1"/>'),
  boi: svg('<path d="M7 3h10c1 6-1 10-5 10S6 9 7 3zM12 13v7M8 21h8M7 7h10"/>'),
  foot: svg('<path d="M2 6h20v13M2 6v13M7 6v5M12 6v5M17 6v5M2 11h20"/><circle cx="12" cy="17.500" r="3.500"/>'),
  ten: svg('<ellipse cx="9.500" cy="8.500" rx="6" ry="6.500"/><path d="M13 14l6 7M5 6h9M4 10h11M8 2.500v12M12 3v11"/><circle cx="19.500" cy="6" r="1.800"/>'),
  jo: svg('<circle cx="6" cy="9" r="3.700"/><circle cx="12" cy="9" r="3.700"/><circle cx="18" cy="9" r="3.700"/><circle cx="9" cy="14" r="3.700"/><circle cx="15" cy="14" r="3.700"/>'),
  div: svg('<path d="M12 3l2.200 6.300L21 9.500l-5.300 4.200L17.500 20 12 16.200 6.500 20l1.800-6.300L3 9.500l6.800-.2z"/>'),
  esp: svg('<circle cx="12" cy="12" r="5"/><path d="M8 15c-4 3-6 4-6.500 3S4 13 10 9.500 21.500 5 22 6s-1 3-5 6"/>'),
  pir: svg('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 10h8M4 13c0 5 3 8 8 8s8-3 8-8M4 13l-2 3M4 13l3 2M20 13l2 3M20 13l-3 2"/>'),
  enq: svg('<circle cx="10" cy="10" r="6.500"/><path d="M15 15l6 6M7 10a3 3 0 0 1 3-3"/>'),
  mys: svg('<path d="M5 21V10a7 7 0 0 1 14 0v11l-2.500-2-2 2-2.500-2-2.500 2-2-2zM9.500 10v1M14.500 10v1"/>'),
  jap: svg('<path d="M2 5c6 2 14 2 20 0M4 9.500h16M7 6.300V21M17 6.300V21M12 6.500v3"/>'),
  eni: svg('<path d="M8.500 8.500a3.500 3.500 0 1 1 5 3.200c-1.200.6-1.500 1.300-1.500 2.800M12 18v.5"/><circle cx="12" cy="12" r="10"/>'),
  loi: svg('<path d="M3 9h18v11H3zM3 9l1-5 17-1-1 6M8 4l2 5M14 3.500l2 5.5M10 12.500v4l4-2z"/>')
};
let e, partie = null, pret = false;

// ---- Sauvegarde : dans le navigateur, et dans le compte pour suivre d'un appareil à l'autre ----
// Chaque compte a sa propre copie dans le navigateur ; sans compte, on joue en invité.
let moi = null, connecte = false; // moi : { id, email } du dernier compte utilisé ici, connu même hors connexion
const lireLocal = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const ecrireLocal = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const cle = (j = moi) => CLE + (j ? ':' + j.id : '');
const vide = () => ({ v: 1, q: {}, d: {}, x: {}, k: {}, w: {}, c: {}, b: {} });
let file = []; // parties terminées, pas encore envoyées à la ligue
const ouvrirCopie = () => { const s = lireLocal(cle()); e = migrer(s?.q ? M.fusion(vide(), s) : vide()); file = lireLocal(cle() + ':parties') || []; };
const local = () => { ecrireLocal(cle(), e); ecrireLocal(cle() + ':parties', file.length ? file : null); };
moi = S.actif ? lireLocal('quiz-joueur') : null; ouvrirCopie();

let version = null, encours = null, encore = false, minuteur;
// Échange avec le compte. Un seul échange à la fois ; un appel pendant un échange en déclenche un autre à la suite. Renvoie true si tout est à jour.
function synchro(ecrire = true) {
  if (encours) { encore = encore || ecrire; return encours; }
  return encours = echanger(ecrire).catch(x => { console.warn('Synchronisation impossible', x); return false; }).then(ok => { encours = null; if (encore) { encore = false; return synchro(); } return ok; });
}
async function echanger(ecrire) {
  if (!moi) return true;
  const qui = moi.id, change = () => moi?.id !== qui; // le joueur a pu se déconnecter pendant l'échange
  const u = await S.joueur(); if (change()) return false;
  connecte = u?.id === qui; if (!connecte) return false;
  const v = await S.versionProgres(qui); if (change()) return false;
  if (v && v !== version) {
    const loin = await S.lireProgres(qui); if (change()) return false;
    if (loin?.etat?.q) { M.initialiser(loin.etat, M.jour()); migrer(loin.etat); e = M.fusion(e, loin.etat); preparer(); peindre(); } version = loin?.maj;
  }
  if (ecrire) { const n = await S.ecrireProgres(qui, e); if (change()) return false; version = n; }
  local(); await envoyerParties(); noterSerie().catch(() => {}); return !change();
}
async function envoyerParties() {
  if (!file.length || !connecte) return;
  const qui = moi.id, lot = file.slice(0, 100); await S.envoyerParties(lot); if (moi?.id !== qui) return;
  const ids = new Set(lot.map(x => x.id)); file = file.filter(x => !ids.has(x.id)); local(); fiches = null; if (file.length) await envoyerParties();
}
const sauver = vite => { M.alleger(e, M.jour()); local(); clearTimeout(minuteur); minuteur = setTimeout(() => { minuteur = 0; synchro(); }, vite ? 0 : 20000); };
async function relier() {
  if (!S.actif || !moi) return;
  await synchro(Object.keys(e.q).length > 0); voirAttente(); montrerNotifs();
  if (pret && !partie && !document.activeElement?.matches('input')) vue();
}
// Après une inscription ou une connexion : ce qui a été joué en invité rejoint le compte
async function entrer(j) {
  const invite = e, parties = file, etaitInvite = !moi;
  if (etaitInvite) { ecrireLocal(cle(), null); ecrireLocal(cle() + ':parties', null); }
  moi = j; connecte = true; version = null; fiches = page = null; ecrireLocal('quiz-joueur', j); ouvrirCopie();
  if (etaitInvite) { e = M.fusion(e, invite); file.push(...parties); }
  preparer(); local(); peindre(); await synchro(); montrerNotifs();
}
function sortir(effacer) {
  if (effacer) { ecrireLocal(cle(), null); ecrireLocal(cle() + ':parties', null); }
  clearTimeout(minuteur); moi = null; connecte = false; version = null; fiches = page = null; attente = 0; nouvelles = []; montrerAttente(); ligueVue = null; envoyee = ''; ecrireLocal('quiz-joueur', null); ouvrirCopie(); preparer(); peindre();
}

// ---- Écrans ----
const entete = () => {
  const n = M.serie(e, M.jour()); document.getElementById('streak').textContent = n ? `${n} jour${n > 1 ? 's' : ''} de suite` : ''; const k = document.getElementById('km'); k.textContent = nb(M.solde(e)) + ' km'; k.setAttribute('aria-label', `${nb(M.solde(e))} km à dépenser, voir la boutique`);
};
// Le paysage : ciel, montgolfière, collines et prochaine escale à l'horizon
const scene = (dessin, contenu = '') => `<div class="scene"><svg viewBox="0 0 1200 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="astres"><circle cx="705" cy="70" r="1.5"/><circle cx="560" cy="40" r="2"/><circle cx="300" cy="90" r="2"/><circle cx="180" cy="50" r="1.5"/><circle cx="900" cy="60" r="2"/><circle cx="1010" cy="130" r="1.5"/><circle cx="640" cy="120" r="1.5"/><circle cx="1120" cy="70" r="2"/><circle cx="60" cy="140" r="2"/><circle cx="455" cy="22" r="1.5"/></g><circle cx="930" cy="250" r="54" class="soleil"/>
  <g class="nuage"><path d="M210 150h150a20 20 0 0 0-6-39 34 34 0 0 0-62-14 28 28 0 0 0-46 14 20 20 0 0 0-36 39zM905 120h130a17 17 0 0 0-5-33 29 29 0 0 0-54-11 24 24 0 0 0-39 11 17 17 0 0 0-32 33zM640 62h84a11 11 0 0 0-3-21 19 19 0 0 0-35-7 15 15 0 0 0-25 7 11 11 0 0 0-21 21z"/></g>
  <path d="M0 290q90-70 190-20t210-26 220 24 210-34 190 26 180-20v140H0z" class="h1"/><g transform="translate(498 168) scale(1.15)" class="lieu">${V.dessin(dessin)}</g><path d="M0 330q150-60 330-24t330-4 300-8 240 10v80H0z" class="h2"/><path d="M0 366q200-50 420-20t400-6 380 4v40H0z" class="h3"/></svg>${ballon}${contenu}</div>`;
const jaugeKm = p => `<div class="etape"><p><strong>En route ${p.b.vers}</strong><span>encore ${nb(p.etape - p.fait)} km</span></p><div class="barre"><i style="width:${Math.max(2, p.part * 100)}%"></i></div></div>`;
const missions = j => `<ul class="mis">${M.missionsDu(j).map(m => { const [but, txt] = M.MISSIONS[m], v = Math.min(but, e.c[j]?.[m] || 0), ok = v >= but; return `<li class="${ok ? 'ok' : ''}"><span class="coche" aria-hidden="true">${ok ? '✓' : ''}</span><span>${txt}${but > 1 && !ok ? `<small>${v} sur ${but}</small>` : ''}</span><b>+${M.GAINS.mission} km</b></li>`; }).join('')}</ul>`;
const niv = z => M.NIVEAUX[z.n || 2];
const cap1 = s => s[0].toUpperCase() + s.slice(1);

const manque = n => `Il vous manque ${nb(n - M.solde(e))} km`;
const sauverSerie = j => { const n = M.sauvable(e, j), p = M.BONUS.serie[0], ok = M.solde(e) >= p; return n ? `<div class="sauve"><p><strong>Votre série de ${n} jours s'est arrêtée hier</strong>${ok ? 'Vous pouvez la reprendre là où elle en était.' : `${manque(p)} pour la reprendre aujourd'hui.`}</p><button class="go" data-serie ${ok ? '' : 'disabled'}>Sauver ma série, ${p} km</button></div>` : ''; };
function bonus() {
  const k = M.solde(e), B = Object.entries(M.BONUS);
  $.innerHTML = `<h1>Votre tour du monde</h1>${onglets(VOYAGE, 'bonus')}<div class="solde"><b>${nb(k)} km</b><p>à dépenser en bonus ou à la boutique. Vos dépenses ne font reculer ni votre voyage (${nb(M.km(e))} km parcourus), ni votre place dans la ligue.</p></div>
  <h2>Les bonus</h2><ul class="tarif">${B.map(([c, [p, nom, , t]]) => `<li><div><strong>${nom}</strong><p>${t}${c === 'vent' ? ' Rentable à partir de 7 bonnes réponses sur 10. Le double pour les quiz de 20 questions.' : ''}</p></div><b>${c === 'vent' ? `${M.prixVent(1, 10)} à ${M.prixVent(4, 10)} km` : p + ' km'}</b></li>`).join('')}</ul>
  <p class="note">Chaque utilisation est payante. Sauf indication contraire, les bonus se trouvent sous la question, pendant le quiz.</p>`;
}

const MODES = [['sessions', 'Sessions', '10 à 20 questions, plein de thèmes', ['cul', 4]], ['chrono', 'Chrono', 'Répondez avant la fin du temps', [svg('<circle cx="12" cy="13" r="8"/><path d="M12 13V8M10 2h4M18 6l1.500 1.500"/>'), 1]], ['devinettes', 'Devinettes', 'Énigmes, charades et emojis', ['dev', 6]], ['reviser', 'Réviser', '', ['cul', 0]]];
const jaugeGrade = () => { const g = M.grade(e); return `<div class="etape grade"><p><strong>Grade ${g.n} : ${g.nom}</strong><span>${g.suivant ? `encore ${nb(g.reste)} km` : 'grade maximal'}</span></p><div class="barre"><i style="width:${Math.max(2, g.part * 100)}%"></i></div></div>`; };
const carteDevinette = j => { const z = e.d[j]?.dev, ok = M.fini(z), q = M.question(M.devinetteDu(j), 'd' + j, 2); return `<div class="encart dv"><p class="k">La devinette du jour</p><p class="txt ${q.type === 'emoji' ? 'emo' : ''}">${esc(q.q)}${q.type === 'qui' ? '…' : ''}</p>${ok ? `<p><strong>${M.points(z) ? 'Trouvé' : 'La réponse'} : ${esc(q.bon)}</strong></p>` : '<button class="go" data-dvj>Répondre</button>'}</div>`; };
function coffre(j) { const n = M.missionsFaites(e, j), g = e.c[j]?.coffre; return `<div class="encart cf ${n === 3 && !g ? 'pret' : ''}">${svg('<path d="M3 11V9a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2M3 11h18v9H3zM10 11v3h4v-3"/>')}<div><strong>Coffre du jour</strong><small>${g ? `Ouvert : ${g} km gagnés. Un nouveau coffre demain.` : n === 3 ? 'Il est à vous !' : `Faites les 3 missions pour l'ouvrir (${n} sur 3).`}</small></div>${n === 3 && !g ? '<button class="go" data-coffre>Ouvrir</button>' : ''}</div>`; }
const carteDefi = j => { const d = M.defi(e, j); return `<div class="encart"><div><strong>Défi de la semaine</strong><small>${d.nom}${d.ok ? '. Réussi !' : `, ${d.v} sur ${d.but}`}</small>${barre(d.v, d.but)}</div><b class="prix">+${M.GAINS.semaine} km</b></div>`; };
// ---- Modes de jeu ----
const prefs = { n: 1, q: 10, ...lireLocal('quiz-prefs') };
const segments = (nom, titre, L, v) => `<fieldset class="seg"><legend>${titre}</legend><div>${L.map(([k, n]) => `<label><input type="radio" name="${nom}" value="${k}" ${k === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>`;
const choixNiveau = () => segments('pn', 'Niveau', [1, 2, 3, 4].map(i => [i, M.NIVEAUX[i]]), prefs.n);
const teteModes = h => `<h1>Modes de jeu</h1>${onglets(MODES.map(m => [m[0], m[1]]), h)}`;
const tuile = (attr, g, ic, nom, texte, bas = '') => `<button ${attr}><span class="tim g${g}"><span class="ti">${ic}</span></span><span><strong>${nom}</strong><small>${texte}</small>${bas ? `<small class="rec">${bas}</small>` : ''}</span></button>`;
function sessions() {
  $.innerHTML = `${teteModes('sessions')}<p>Une partie, plusieurs thèmes. Choisissez la longueur et le niveau, puis touchez une session.</p>${segments('pq', 'Nombre de questions', [[10, '10'], [15, '15'], [20, '20']], prefs.q)}${choixNiveau()}
  <div class="cats deuxcol">${M.SESSIONS.map(([k, n, t, T]) => tuile(`data-session="${k}"`, T ? groupeDe(T[0]) : 4, icone(T ? T[0] : 'cul'), n, t)).join('')}</div>`;
}
const CHRONOS = [['chrono', 'Question chrono', n => `10 questions, ${DELAI[n]} secondes pour chacune. Une réponse rapide rapporte 5 km de plus.`, 'record : # sur 10'], ['sprint', 'Sprint', () => '90 secondes pour donner le plus de bonnes réponses, 20 questions au maximum.', 'record : # bonnes réponses'], ['survie', 'Trois vies', n => `20 questions, ${DELAI[n]} secondes pour chacune. Trois erreurs et la partie s'arrête.`, 'record : # bonnes réponses']];
const DELAI = [0, 20, 17, 14, 12];
function chrono() {
  $.innerHTML = `${teteModes('chrono')}<p>Le temps est compté, et les thèmes sont mélangés. Les bonus ne sont pas disponibles ici.</p>${choixNiveau()}<div class="cats">${CHRONOS.map(([k, n, t, b], i) => tuile(`data-chrono="${k}"`, [1, 4, 3][i], MODES[1][3][0], n, t(prefs.n), e.b[k] ? cap1(b.replace('#', e.b[k])) : '')).join('')}</div>`;
}
const TYPES = [['', 'Un peu de tout', 'Tous les types mélangés', 'dev'], ['enigme', 'Énigmes', 'Logique et questions pièges', 'eni'], ['charade', 'Charades', 'Mon premier, mon second, mon tout', 'lang'], ['emoji', 'Emojis', 'Films, contes, pays et expressions', 'cin'], ['qui', 'Qui suis-je ?', 'Des indices, un personnage ou une chose', 'enq']];
function devinettes() {
  $.innerHTML = `${teteModes('devinettes')}${carteDevinette(M.jour())}<h2>Séries de 10</h2><p>Les indices sont gratuits. Trouver sans indice rapporte 10 km de plus.</p>${choixNiveau()}<div class="cats">${TYPES.map(([k, n, t, ic], i) => tuile(`data-dev="${k}"`, [6, 5, 2, 4, 1][i], icone(ic), n, t)).join('')}</div>`;
}
function lancerMode(mode, cle) {
  const n = prefs.n, g = mode[0] + Date.now(), rejouer = () => lancerMode(mode, cle), plus = { mode, rejouer };
  if (mode === 'session') { const s = M.SESSIONS.find(x => x[0] === cle); return jouerLibre(s[1], M.melanger(e, s[3], prefs.q, g, n), n, undefined, 0, 0, plus); }
  if (mode === 'dev') return jouerLibre('Devinettes', M.choisir(e, 'dev', 10, g, n, 0, cle), n, 'dev', 0, 0, plus);
  jouerLibre(CHRONOS.find(x => x[0] === mode)[1], M.melanger(e, null, mode === 'chrono' ? 10 : 20, g, n, 1), n, undefined, 0, 0, { ...plus, vite: 1, ...(mode === 'sprint' ? { fin: Date.now() + 9e4, duree: 9e4 } : { delai: DELAI[n] * 1e3 }), ...(mode === 'survie' ? { vies: 3 } : {}) });
}
function jouerDevinette() { const j = M.jour(), jr = e.d[j] ||= {}, z = jr.dev ||= { q: [M.devinetteDu(j)], a: [], n: 2 }; partie = { suite: 0, troph: gagnes(), nom: 'La devinette du jour', cle: 'dev', t: 'dev', j, g: 'd' + j, n: 2, z }; M.fini(z) ? vue() : poser(); }
function accueil() {
  const j = M.jour(), d = M.date(j), f = o => new Intl.DateTimeFormat('fr-FR', o).format(d), jr = e.d[j] || {}, L = M.duJour(j), n = M.faits(e, j);
  const du = M.aRevoir(e, j).length;
  const p = V.position(parcours()), fini = L.every(q => M.fini(jr[q.cle]));
  $.innerHTML = `${blocSalles()}${scene(p.b.dessin, `<div class="cal"><div class="m">${cap1(f({ month: 'long' }))}</div><b>${d.getDate()}</b><div class="w">${cap1(f({ weekday: 'long' }))}</div></div>`)}<a class="carte" href="#voyage">${jaugeKm(p)}${jaugeGrade()}</a>
  <div class="modes">${MODES.slice(0, 3).map(([h, n, t, ic]) => `<a href="#${h}" class="g${ic[1]}">${ICONES[ic[0]] || ic[0]}<strong>${n}</strong><small>${t}</small></a>`).join('')}</div>
  <div class="home"><section><h1>${fini ? 'Page complète, à demain' : 'Les quiz du jour'}</h1><ul class="list">${L.map(q => {
    const z = jr[q.cle], ok = M.fini(z), nom = q.lettre ? 'Tout en ' + q.lettre : M.THEMES[q.t];
    return `<li class="${ok ? 'done' : ''}"><button data-q="${q.cle}"><span class="tim g${groupeDe(q.t)}"><span class="ti">${q.lettre ? `<b>${q.lettre}</b>` : icone(q.t)}</span></span><span><strong>${nom}</strong><small>${q.lettre ? `20 mots en ${q.lettre}` : '10 questions'}${z ? ', ' + niv(z).toLowerCase() : ''}</small></span><span class="st">${ok ? `${M.points(z)}/${z.t ?? z.q.length}` : z?.a.length ? 'Reprendre' : 'Jouer'}</span></button></li>`; }).join('')}</ul><p class="note"><strong>Demain :</strong> ${M.duJour(j + 1).map(q => q.lettre ? 'tout en ' + q.lettre : M.THEMES[q.t]).map(cap1).join(' · ')}</p></section>
  <section>${sauverSerie(j)}${carteDevinette(j)}<h2>Missions du jour</h2>${missions(j)}${coffre(j)}${carteDefi(j)}<p class="bonus">${fini ? 'Les sept quiz sont terminés : 300 km de bonus gagnés.' : `Terminez les sept quiz du jour pour gagner ${M.GAINS.page} km de plus.`}</p>
  <a class="amis" href="#${attente ? 'duels' : 'ligue'}">${ballon}<span><strong>${attente ? `${attente} défi${attente > 1 ? 's vous attendent' : ' vous attend'}` : e.l?.l.length ? 'Votre ligue' : 'Défiez vos amis'}</strong>${e.l?.l.length ? 'Matchs en direct, défis et course de la semaine' : 'Créez une ligue et comparez vos kilomètres'}</span></a>
  ${du ? `<div class="row"><button class="alt" data-rev>Réviser ${du} question${du > 1 ? 's' : ''} ratée${du > 1 ? 's' : ''}</button></div>` : ''}</section></div>`;
}
const vus = () => Math.min(V.N, V.rangAbsolu(parcours())); // étapes déjà atteintes, retour compris
const objet = (x, c = '') => `<svg class="obj ${c}" viewBox="0 0 48 48" aria-hidden="true">${x.objet}</svg>`;
function voyage() {
  const k = parcours(), p = V.position(k), [bx, by] = V.point(p.i, p.part), n = vus();
  $.innerHTML = `<h1>Votre tour du monde</h1>${onglets(VOYAGE, 'voyage')}<p>Chaque bonne réponse fait avancer la montgolfière. ${p.tour ? `Tour numéro ${p.tour + 1}. ` : ''}Vous avez vu <strong>${Math.min(n, V.N - 1) + 1} lieu${n ? "x" : ""} sur ${V.N}</strong>.</p>
  <div class="monde" tabindex="0" role="img" aria-label="Carte du voyage, en route ${p.b.vers}"><svg viewBox="0 0 1000 392"><path d="${V.TERRES}" class="terres"/>${V.ESCALES.slice(1).map((x, i) => i < p.i ? `<path d="${V.trace(i, 0, 1)}" class="vu"/>` : i > p.i ? `<path d="${V.trace(i, 0, 1)}" class="avenir"/>` : `<path d="${V.trace(i, p.part, 1)}" class="avenir"/>${p.part ? `<path d="${V.trace(i, 0, p.part)}" class="vu"/>` : ''}`).join('')}${V.ESCALES.slice(0, V.N).map((x, i) => `<circle cx="${V.X(x.lo)}" cy="${V.Y(x.la)}" r="3.4" class="${i <= p.i ? 'pv' : 'pa'}"/>`).join('')}${[p.i + 1].map(i => { const x = V.ESCALES[i]; const X = V.X(x.lo), d = X > 850; return `<circle cx="${X}" cy="${V.Y(x.la)}" r="6" class="pv"/><text x="${X + (d ? -9 : 9)}" y="${V.Y(x.la) + 16}" ${d ? 'text-anchor="end"' : ''}>${x.nom}</text>`; }).join('')}<g transform="translate(${bx - 17} ${by - 46}) scale(.34)">${Ballon.dessin(e.o)}</g></svg></div>
  <div class="carte seule">${jaugeKm(p)}</div>
  <h2>${p.i || p.tour ? 'Votre dernière étape' : 'Votre point de départ'}</h2>${carteLieu(p.a)}
  <h2>Les prochaines étapes</h2><ul class="fil">${V.ESCALES.slice(p.i + 1, p.i + 6).map(x => `<li>${objet(x, 'non')}<p><strong>${x.nom}</strong><small>${x.pays}, dans ${nb(x.km - k % V.TOUR)} km</small></p></li>`).join('')}</ul>
  <div class="row"><a class="go" href="#salle">Ma salle des trophées</a></div>`;
  const m = document.querySelector('.monde'); m.scrollLeft = bx / 1000 * m.scrollWidth - m.clientWidth / 2;
}
const wiki = x => `<div class="bulles"><span>En savoir plus</span><button data-info="${esc(x.nom.replace(/^Les /, ''))}" aria-expanded="false"><i aria-hidden="true">i</i>${x.nom}</button></div>`;
const carteLieu = x => `<div class="cp large" data-q-texte="${esc(x.pays)}"><div class="vue">${lieu(x.dessin)}</div><div class="txt"><p><strong>${x.nom}</strong><em>${x.pays}</em>${esc(x.fait)}</p><p class="souv">${objet(x)}<span>Rapporté de ce voyage :<b>${x.souvenir}</b></span></p>${wiki(x)}</div></div>`;
// ---- Salle des trophées : un souvenir rapporté de chaque lieu ----
function salle() {
  const n = vus();
  $.innerHTML = `<h1>Votre tour du monde</h1>${onglets(VOYAGE, 'salle')}<h2>${Math.min(n, V.N) + 1} trophée${n ? 's' : ''} sur ${V.N + 1}</h2><p>Vous rapportez un objet de chaque lieu visité. Touchez-le pour relire son histoire.</p>
  ${V.REGIONS.map(R => { const T = V.ESCALES.slice(R.de, R.a).map((x, i) => [x, R.de + i]), v = T.filter(([, i]) => i <= n).length; return `<section class="vitrine ${v === T.length ? 'pleine' : ''}"><h3>${R.nom}<span>${v} sur ${T.length}</span></h3><div class="etageres">${T.map(([x, i]) => i <= n ? `<button data-lieu="${i}" aria-label="${x.souvenir}, ${x.nom}">${objet(x)}<small>${x.nom}</small></button>` : `<div>${objet(x, 'non')}<small>${i === n + 1 ? x.nom : '?'}</small></div>`).join('')}</div></section>`; }).join('')}`;
}
// ---- Boutique : dépenser ses kilomètres pour sa montgolfière ----
let essai = null; // article essayé, pas encore acheté : { k: rayon, i: numéro }
const ARTICLES = { b: ['Couleurs', L.BALLONS.map(x => [x[2], x[3] || 0])], ...Ballon.RAYONS };
const possede = (k, i) => !ARTICLES[k][1][i][1] || !!e.a?.[k + i], porte = k => k === 'b' ? maCouleur() : equipement()[k];
const apercu = (k, i, pres = false, o = equipement()) => { const c = k === 'b' ? i : maCouleur(); return `<span class="bal" style="${couleurs(c)}">${Ballon.svg(k === 'b' ? o : { ...o, [k]: i }, pres)}</span>`; };
function boutique() {
  const s = M.solde(e), x = essai, a = x && ARTICLES[x.k][1][x.i];
  $.innerHTML = `<h1>Votre tour du monde</h1>${onglets(VOYAGE, 'boutique')}
  <div class="etal"><div class="vue">${x ? apercu(x.k, x.i) : apercu('b', maCouleur())}</div><div><b class="cagnotte">${nb(s)} km</b><p>${x ? `<strong>${a[0]}</strong>${s < a[1] ? `${manque(a[1])}.` : 'Il vous va bien ?'}` : 'Touchez un article pour l\'essayer. Dépenser ne fait reculer ni votre voyage, ni votre place dans la ligue.'}</p>${x ? `<div class="row"><button class="go" data-achat ${s < a[1] ? 'disabled' : ''}>Acheter, ${nb(a[1])} km</button><button class="alt" data-rendre>Annuler</button></div>` : ''}</div></div><p class="msg" role="status"></p>
  <h2>Améliorations</h2><ul class="tarif">${Object.entries(Ballon.AMELIORATIONS).map(([k, [nom, effet]]) => { const n = e.a?.[k] || 0, p = Ballon.NIVEAUX[n + 1]; return `<li><div><strong>${nom}</strong> <small>niveau ${n} sur 5</small><p>${n ? `${effet(n)}.` : ''} ${p ? `${n ? 'Ensuite' : 'Au niveau 1'} : ${effet(n + 1)}.` : 'Niveau maximal.'}</p><span class="crans" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span></div>${p ? `<button class="go" data-ameliorer="${k}" ${s < p ? 'disabled' : ''} aria-label="Améliorer ${nom}, ${p} km">${nb(p)} km</button>` : ''}</li>`; }).join('')}</ul><p class="note">Les améliorations comptent pour votre voyage, pas pour la ligue.</p>
  ${Object.entries(ARTICLES).map(([k, [nom, T]]) => `<h2>${nom}</h2><div class="rayon">${T.map(([n, p], i) => { const a = possede(k, i), o = porte(k) === i; return `<button data-article="${k}-${i}" class="${o ? 'porte' : ''} ${x?.k === k && x.i === i ? 'vise' : ''}" aria-pressed="${o}">${apercu(k, i, k === 'n' || k === 'c')}<strong>${n}</strong><small>${o ? 'Porté' : a ? 'À vous' : `${nb(p)} km`}</small></button>`; }).join('')}</div>`).join('')}`;
}
function porter(k, i) { e.o = { ...equipement(), b: maCouleur(), [k]: i, maj: Date.now() }; if (k === 'b' && e.l) e.l.b = i; essai = null; peindre(); sauver(true); }
function acheter(cle, prix, niveau = 1) { if (!M.depenser(e, M.jour(), prix)) return false; (e.a ||= {})[cle] = niveau; return true; }
const garderPlace = f => { const y = scrollY; f(); scrollTo(0, y); };
function reviser() { pageRevision(); $.insertAdjacentHTML('afterbegin', teteModes('reviser')); const h = $.querySelector('.quiz h1'); if (h) h.outerHTML = `<h2>${h.innerHTML}</h2>`; }
function pageRevision() {
  const j = M.jour(), du = M.aRevoir(e, j).length, tot = M.enCours(e).length;
  $.innerHTML = `<div class="quiz"><h1>${du ? `${du} question${du > 1 ? 's' : ''} à revoir` : 'Rien à revoir aujourd\'hui'}</h1>
  <p>Chaque question ratée revient le lendemain, puis 3, 7 et 21 jours plus tard. Quand vous l'avez réussie à chaque fois, elle est acquise.</p>
  <p>${tot ? `${tot} question${tot > 1 ? 's sont' : ' est'} en cours d'apprentissage.` : 'Vos prochaines erreurs apparaîtront ici.'}</p>
  <div class="row">${du ? '<button class="go" data-rev>Commencer la révision</button>' : tot ? '<button class="go" data-revtout>Les revoir dès maintenant</button>' : '<a class="go" style="text-decoration:none" href="#aujourdhui">Voir les quiz du jour</a>'}</div></div>`;
}
const VOYAGE = [['voyage', 'Voyage'], ['salle', 'Trophées'], ['boutique', 'Boutique'], ['bonus', 'Bonus']];
const CARNET = [['progres', 'Badges'], ['timbres', 'Timbres'], ['trophees', 'Exploits'], ['stats', 'Bilan']];
const teteCarnet = h => `<h1>Votre carnet</h1>${onglets(CARNET, h)}`;
function progres() {
  const A = M.acquisPar(e), n = M.nbBadges(e);
  $.innerHTML = `${teteCarnet('progres')}<h2>${n} badge${n > 1 ? 's' : ''} sur ${M.nbThemes()}</h2><p>Chaque question réussie fait avancer le badge de sa catégorie. Une question ratée compte à nouveau dès que vous l'avez apprise.</p>
  <ul class="pal">${M.PALIERS.slice(1).map((p, i) => `<li class="m${i + 1}"><i></i><strong>${p[2]}</strong> ${p[0]} questions</li>`).join('')}</ul><p class="note">Un peu moins dans les catégories qui ont peu de questions.</p>
  ${Object.entries(GROUPES).map(([g, [, ...l]]) => `<h2>${g}</h2><div class="bgs">${l.map(t => { const b = M.badge(e, t, A[t] || 0); return `<button data-cat="${t}" class="${b.p ? '' : 'non'}">${medaille(t, b.p)}<strong>${b.nom}</strong><small>${nomDe(t)}</small>${b.p < 4 ? barre(b.n, b.but) : ''}<small>${etatBadge(b)}</small></button>`; }).join('')}</div>`).join('')}`;
}
function timbres() {
  $.innerHTML = `${teteCarnet('timbres')}<h2>${Object.keys(e.w).length} timbre${Object.keys(e.w).length > 1 ? 's' : ''} sur ${M.nbThemes() * 4}</h2><p>Un timbre par catégorie et par niveau, dès 8 bonnes réponses sur 10. Touchez une ligne pour jouer.</p><div class="album">${Object.keys(M.THEMES).sort((a, b) => groupeDe(a) - groupeDe(b)).map(t => `<button data-cat="${t}"><strong>${nomDe(t)}</strong><span class="trio">${[1, 2, 3, 4].map(n => timbre(t, n, !e.w[t + n], 'mini')).join('')}</span></button>`).join('')}</div>`;
}
function trophees() {
  const T = M.trophees(e);
  $.innerHTML = `${teteCarnet('trophees')}<h2>${T.filter(t => t[2] >= t[3]).length} sur ${T.length} exploits</h2><div class="tro">${T.map(([n, d, v, b]) => `<div class="${v >= b ? 'ok' : ''}">${COUPE}<span><strong>${n}</strong><small>${d}</small>${v >= b ? '' : barre(v, b)}</span></div>`).join('')}</div>`;
}
function stats() {
  const j = M.jour(), v = Object.values(e.q), b = v.reduce((s, x) => s + x[0], 0), t = v.reduce((s, x) => s + x[0] + x[1], 0);
  const lundi = j - (M.date(j).getDay() + 6) % 7 - 28;
  const jours = Array.from({ length: 35 }, (_, i) => { const k = lundi + i, n = k > j ? 0 : M.faits(e, k); return `<span class="${k > j ? 'h' : n >= 4 ? 'f' : n ? 'p' : ''}${k === j ? ' t' : ''}" title="${n} quiz">${M.date(k).getDate()}</span>`; }).join('');
  $.innerHTML = `${teteCarnet('stats')}<div class="nums"><div><b>${M.serie(e, j)}</b>jour${M.serie(e, j) > 1 ? 's' : ''} de suite</div><div><b>${t}</b>réponses données</div><div><b>${t ? Math.round(b / t * 100) + ' %' : '–'}</b>de bonnes réponses</div></div>
  <h2>Cinq dernières semaines</h2><div class="days">${['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(x => `<i>${x}</i>`).join('')}${jours}</div><p class="note">En rouge, au moins quatre quiz du jour terminés. En clair, au moins un.</p>
  <h2>Par catégorie</h2>${Object.keys(M.THEMES).map(k => { const p = M.duTheme(k); return { k, p, v: p.reduce((s, x) => s + (e.q[x.id]?.[0] || 0) + (e.q[x.id]?.[1] || 0), 0), b: p.reduce((s, x) => s + (e.q[x.id]?.[0] || 0), 0) }; }).filter(x => x.v).sort((a, b) => b.v - a.v).map(x => `<div class="th"><strong>${nomDe(x.k)}</strong><div class="g"><i style="width:${x.b / x.v * 100}%"></i></div><span>${Math.round(x.b / x.v * 100)} % de réussite, ${pl(acquis(x.p))} sur ${x.p.length}</span><button class="alt" data-cat="${x.k}">Jouer</button></div>`).join('') || '<p>Vos résultats par catégorie apparaîtront après votre premier quiz.</p>'}
  <p class="note">${moi ? 'Votre progression est enregistrée dans votre compte et vous suit sur vos appareils.' : `Votre progression est enregistrée dans ce navigateur.${S.actif ? ' <a href="#compte">Créez un compte</a> pour ne pas la perdre.' : ''}`}</p>`;
}
// ---- Ligue entre amis ----
// Le classement vient du serveur, qui recalcule les kilomètres de chaque partie.
let fiches = null, page = null, ligueVue = null, message = '', ajout = false, envoyee = '', invitation = lireLocal('quiz-invitation'), nouvelles = [], attente = 0;
const parLigue = () => e.l?.l.includes(ligueVue) ? ligueVue : e.l?.l[0];
const couleurs = i => { const [a, b] = L.BALLONS[i] || L.BALLONS[0]; return `--b1:${a};--b2:${b}`; };
const maCouleur = () => e.o?.b ?? e.l?.b ?? 0, equipement = () => ({ t: 0, n: 0, d: 0, c: 0, ...e.o });
const monDeco = () => { const { t, n, d, c } = equipement(); return { t, n, d, c, g: M.grade(e).n, s: M.serie(e, M.jour()) }; };
// La base de données peut avoir une version de retard sur le site : la ligue se limite alors à la course.
const ancienneBase = x => ['PGRST202', '23514'].includes(x?.code);
// Demande au serveur mes ligues, puis le détail de la ligue affichée
async function majLigue() {
  const qui = moi.id; if (!connecte) connecte = (await S.joueur())?.id === qui; if (!connecte) return;
  const t = e.l && JSON.stringify([qui, e.l.p, maCouleur(), M.nbBadges(e), monDeco()]);
  if (t && t !== envoyee) { try { await S.profil(e.l.p, maCouleur(), M.nbBadges(e)); await S.equiper(monDeco()); envoyee = t; } catch (x) { if (!ancienneBase(x)) throw x; await S.profil(e.l.p, Math.min(5, maCouleur()), Math.min(27, M.nbBadges(e))); } }
  await envoyerParties(); await envoyerMatchs().catch(x => { if (!ancienneBase(x)) throw x; });
  const F = (await S.mesLigues(L.semaine(M.jour()))).map(L.verifier); if (moi?.id !== qui) return;
  fiches = F; const m = F.find(f => f.id === qui);
  if (m) { e.l = { p: m.p, b: m.b, l: m.l, maj: Date.now() }; local(); peindre(); }
  const c = parLigue(); if (!c) { page = null; attente = 0; return montrerAttente(); }
  try { const P = await S.pageLigue(c, M.jour()); if (moi?.id !== qui) return; page = { ...P, code: c }; attente = await S.attente(); await majSalles(); } catch (x) { if (!ancienneBase(x)) throw x; page = null; return; }
  montrerAttente(); primes();
}
const montrerAttente = () => { const p = document.getElementById('attente'), n = attente + aRejoindre(); p.hidden = !n; p.textContent = n; p.setAttribute('aria-label', `${n} défi${n > 1 ? 's' : ''} à jouer`); };
const voirAttente = () => { if (moi && connecte && e.l?.l.length) Promise.all([S.attente(), majSalles()]).then(([n]) => { attente = n; montrerAttente(); if (n + (salles?.ouverts.length || 0) && !partie && pret && ['', '#aujourdhui'].includes(location.hash)) accueil(); }, () => {}); };
// Récompenses de la ligue, en kilomètres de voyage. Chacune n'est donnée qu'une fois.
function primes() {
  const j = M.jour(), s = L.semaine(j), c = page.code, F = fiches, gagner = (t, km) => { M.gagner(e, j, km); nouvelles.push([t, km]); }, avant = nouvelles.length, ma = page.membres.find(m => m.id === moi.id);
  const av = L.classement(F, c, s - 1).filter(x => x.km), r = av.find(x => x.id === moi.id);
  if ((e.b.sem || 0) < s - 1 && r && av.length > 1 && M.jour(new Date(ma.depuis)) < L.lundi(s)) { e.b.sem = s - 1; if (L.PRIMES.rang[r.rang]) gagner(`${r.rang === 1 ? 'Vous avez gagné la course de la semaine dernière' : `Vous avez fini ${r.rang === 2 ? 'deuxième' : 'troisième'} la semaine dernière`}`, L.PRIMES.rang[r.rang]); }
  const C = L.classement(F, c, s), tot = C.reduce((a, x) => a + x.km, 0);
  if (C.length > 1 && tot >= L.objectif(C.length) && (e.b.obj || 0) < s) { e.b.obj = s; gagner('Objectif de la ligue atteint', L.PRIMES.objectif); }
  let vu = e.b.duel || 0; for (const d of [...page.defis].reverse()) { const x = L.issue(d, moi.id), f = L.finDe(d); if (x === null || f <= (e.b.duel || 0)) continue; vu = Math.max(vu, f); if (x > 0) gagner(`Défi gagné contre ${pseudo(d.a === moi.id ? d.c : d.a)}`, L.PRIMES.defi); }
  e.b.duel = vu;
  const H = page.membres.filter(m => m.hier).map(m => ({ id: m.id, b: m.hier[0], d: m.hier[1] })).sort(L.comparer);
  if (H.length > 1 && H[0].id === moi.id && (e.b.epr || 0) < j - 1) { e.b.epr = j - 1; gagner('Meilleur score à l\'épreuve d\'hier', L.PRIMES.epreuve); }
  if (nouvelles.length > avant) { sauver(true); entete(); fete(); }
}
// ---- Matchs : un défi ou l'épreuve du jour. Un seul essai, repris là où il en était si la page est fermée ----
const matchs = () => lireLocal(cle() + ':matchs') || {}, garderMatch = (id, m) => { const x = matchs(); if (m) x[id] = m; else delete x[id]; ecrireLocal(cle() + ':matchs', x); };
function lancerMatch({ id, nom, q, g, n }) {
  try { M.planifier(q, g, n, 1).forEach((f, i) => M.question(q[i], g, n, f)); } catch { message = 'Ce défi utilise des questions plus récentes que votre version du jeu. Rechargez la page.'; return ligue(); }
  const m = matchs()[id] || { a: [], d: 0, jour: M.jour() }; garderMatch(id, m); if (m.a.length >= q.length) return ouvrirLigue();
  jouerLibre(nom, q, n, undefined, 0, 0, { g, mode: 'match', match: id, temps: m.d, vite: 1, delai: DELAI[n] * 1e3, z: { q, a: [...m.a] } });
}
async function envoyerMatchs() {
  for (const [id, m] of Object.entries(matchs())) {
    if (m.a.length < 10) { if (m.jour < M.jour() - 8) garderMatch(id); continue; }
    try { await (id.startsWith('epr') ? S.jouerEpreuve(+id.slice(3), m.a, m.d) : S.repondreDefi(id, m.a, m.d)); garderMatch(id); }
    catch (x) { if (x?.message === 'defi_ferme') garderMatch(id); else throw x; }
  }
}
const jouerEpreuve = () => { const j = M.jour(), g = 'epr' + j; lancerMatch({ id: g, nom: 'L\'épreuve du jour', q: M.melanger(vide(), null, 10, g, 2, 1), g, n: 2 }); };
const nomTheme = t => t === 'melange' ? 'Grand mélange' : M.THEMES[t] || 'Culture générale';
const jouerDefi = id => { const d = page?.defis.find(x => x.id === id); if (d?.q) lancerMatch({ id, nom: 'Défi : ' + nomTheme(d.t), q: d.q, g: d.g, n: d.n }); };
async function creerDefi(b, cible, t, n) {
  const g = 'd' + Date.now().toString(36); b.disabled = true;
  try { const id = await S.lancerDefi({ code: parLigue(), cible: cible || null, theme: t, niveau: n, graine: g, questions: M.melanger(e, t === 'melange' ? null : [t], 10, g, n, 1) }); await majLigue(); document.querySelector('dialog')?.close(); jouerDefi(id); }
  catch (x) { console.warn('Ligue', x); b.disabled = false; message = S.expliquer(x); const m = document.querySelector('.msg'); if (m) m.textContent = message; }
}
// Après un match : envoie le résultat et le compare à ceux déjà connus
async function resultatMatch(p) {
  const z = document.getElementById('match'); if (!z) return; const lien = `<a class="go" href="#${p.match.startsWith('epr') ? 'ligue' : 'duels'}" data-versligue>Voir la ligue</a>`;
  try {
    await majLigue(); if (partie !== p) return;
    const d = page?.defis.find(x => x.id === p.match), T = p.match.startsWith('epr') ? tableau(page.membres.filter(m => m.jour).map(m => ({ j: m.id, b: m.jour[0], d: m.jour[1] }))) : d ? tableau(d.r) : '', i = d && L.issue(d, moi.id);
    z.innerHTML = `<h2>${i > 0 ? 'Défi gagné !' : i < 0 ? 'Défi perdu, à vous la revanche' : i === 0 ? 'Égalité parfaite' : d?.c ? 'Résultat envoyé' : 'Le classement'}</h2>${d?.c && i === null ? `<p>${pseudo(d.a === moi.id ? d.c : d.a)} a sept jours pour faire mieux.</p>` : ''}${T}<div class="row">${lien}</div>`;
    if (i > 0) fete();
  } catch (x) { console.warn('Ligue', x); z.innerHTML = `<h2>Résultat gardé sur cet appareil</h2><p>${S.expliquer(x)} Il sera envoyé à la prochaine ouverture de la ligue.</p><div class="row">${lien}</div>`; }
}
// ---- Affichage de la ligue ----
const ordinal = n => n === 1 ? '1<sup>er</sup>' : `${n}<sup>e</sup>`;
const fiche = id => fiches?.find(f => f.id === id), pseudo = id => esc(id === moi?.id ? 'Vous' : fiche(id)?.p || 'Un ancien membre');
const ballonDe = id => { const f = fiche(id) || { b: 0, a: {} }; return `<span class="bal" style="${couleurs(f.b)}">${Ballon.svg(f.a)}</span>`; };
const tableau = R => R.length ? `<ol class="tab">${[...R].filter(r => r.b !== undefined).sort(L.comparer).map((r, i) => `<li class="${r.j === moi.id ? 'moi' : ''}"><b>${i + 1}</b>${ballonDe(r.j)}<strong>${pseudo(r.j)}</strong><span>${r.b} sur 10, ${L.duree(r.d)}</span></li>`).join('')}</ol>` : '';
const ilya = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'à l\'instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const profil = () => `<fieldset class="prof"><legend>Votre équipage</legend><label for="pseudo">Pseudo visible par vos amis</label><input id="pseudo" maxlength="20" autocomplete="off" value="${esc(e.l?.p || '')}"><div class="bals" role="radiogroup" aria-label="Les couleurs de votre ballon">${L.BALLONS.map((b, i) => i > 5 && !e.a?.['b' + i] ? '' : `<label style="${couleurs(i)}"><input type="radio" name="bal" value="${i}" aria-label="${b[2]}" ${i === maCouleur() ? 'checked' : ''}>${Ballon.svg(e.o)}</label>`).join('')}</div></fieldset>`;
const entrees = () => `<div class="deux"><form data-f="creer"><h2>Créer une ligue</h2><label for="nl">Nom de la ligue</label><input id="nl" maxlength="30" autocomplete="off" placeholder="Les copains du lundi"><button class="go">Créer</button></form>
  <form data-f="rejoindre"><h2>Rejoindre une ligue</h2><label for="cl">Code reçu d'un ami</label><input id="cl" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234" value="${esc(invitation || '')}"><button class="go">Rejoindre</button></form></div>`;
const LIGUE = [['ligue', 'Course'], ['duels', 'Défis'], ['palmares', 'Palmarès'], ['equipe', 'Équipe']], surLigue = () => LIGUE.some(x => '#' + x[0] === location.hash);
const inviter = (c, seul) => `<div class="inv"><div><h2>${seul ? 'Invitez vos amis' : 'Inviter un ami'}</h2><p>${seul ? 'La course commence à deux. Envoyez ce lien, ou donnez' : 'Envoyez ce lien, ou donnez'} le code à saisir dans Ligue.</p></div><input readonly value="${c}" aria-label="Code de la ligue"><button class="go" data-copie>Envoyer le lien</button></div>`;
function ligue() {
  const F = fiches || [], c = parLigue(), info = `<p class="msg" role="status">${message}</p>`, h = location.hash.slice(1);
  if (!moi || !fiches) {
    const [titre, texte, suite] = !S.actif ? ['La ligue ouvre bientôt', 'Vous pourrez y faire la course avec vos amis.', '']
      : !moi || !connecte && !message ? [invitation ? 'Un ami vous invite dans sa ligue' : 'Faites la course entre amis', `Course de la semaine, défis à deux sur les mêmes questions, épreuve du jour et palmarès. ${moi ? 'Reconnectez-vous' : 'Créez un compte'} pour participer.`, `<a class="go" href="#compte">${moi ? 'Me reconnecter' : 'Créer mon compte'}</a>`]
      : ['Votre ligue', message ? '' : 'Chargement du classement…', message ? '<button class="go" data-lrel>Réessayer</button>' : ''];
    $.innerHTML = `<h1>${titre}</h1>${info}<p>${texte}</p><div class="row">${suite}</div>`; return;
  }
  if (!c || ajout || invitation) {
    $.innerHTML = `<h1>${invitation ? 'Un ami vous invite dans sa ligue' : c ? 'Une autre ligue' : 'Faites la course entre amis'}</h1><p>Chaque semaine, du lundi au dimanche, le ballon qui a parcouru le plus de kilomètres gagne. Tout le monde repart de zéro le lundi.</p>${info}${profil()}${entrees()}${c ? '<div class="row"><button class="alt" data-lv>Retour à la ligue</button></div>' : ''}<p class="note">Les membres de vos ligues, et eux seuls, verront votre pseudo, votre ballon, votre grade, votre série de jours, votre nombre de badges, vos kilomètres et vos résultats aux défis et à l'épreuve du jour. Vos réponses ne sont jamais montrées.</p>`;
    return;
  }
  const s = L.semaine(M.jour()), C = L.classement(F, c, s), P = page?.code === c ? page : null;
  $.innerHTML = `<h1>${esc(L.nomDe(F, c) || 'Votre ligue')}</h1>${e.l.l.length > 1 ? `<div class="row lgs">${e.l.l.map(k => `<button class="alt" data-lv="${k}" aria-pressed="${k === c}">${esc(L.nomDe(F, k) || k)}</button>`).join('')}</div>` : ''}
  ${onglets(LIGUE, h).replace('>Défis<', `>Défis${attente ? ` <i class="pastille">${attente}</i>` : ''}<`)}${info}${nouvelles.map(([t, km]) => `<p class="trophee">${COUPE}<span><strong>${t}</strong> +${km} km pour votre voyage</span></p>`).join('')}${({ duels, palmares, equipe }[h] || course)(c, C, P, s, F)}`;
}
function course(c, C, P, s, F) {
  const j = M.jour(), f = k => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(M.date(k)), ma = C.find(x => x.id === moi.id), i = C.indexOf(ma), avant = ma.s[s - 1] || 0, max = Math.max(1, ...C.map(x => x.km)), r = L.lundi(s) + 6 - j, tot = C.reduce((a, x) => a + x.km, 0), but = L.objectif(C.length);
  const membre = id => P?.membres.find(m => m.id === id), auj = j - L.lundi(s), devant = C.slice(0, i).reverse().find(x => x.km > ma.km), derriere = C.slice(i + 1)[0];
  const rangee = (x, cl, rg, n, d, id) => `<li class="${cl}">${id ? `<button data-ami="${id}" aria-label="Voir la fiche de ${n}">` : '<div class="lig">'}<span class="rg">${rg}</span><span class="cor"><span class="l1"><strong>${n}</strong><b>${nb(x.km)} km</b></span><span class="piste"><span class="bal" style="${couleurs(x.b)};left:calc((100% - 34px) * ${Math.min(1, x.km / max)})">${Ballon.svg(x.a)}</span></span><small>${d}</small></span>${id ? '</button>' : '</div>'}</li>`;
  const ecart = C.length < 2 ? '' : devant ? `Encore ${nb(devant.km - ma.km + 1)} km pour doubler ${esc(devant.p)}, soit environ ${Math.ceil((devant.km - ma.km + 1) / 30)} bonnes réponses en intermédiaire.` : ma.km && derriere && derriere.km < ma.km ? `Vous êtes en tête, avec ${nb(ma.km - derriere.km)} km d'avance sur ${esc(derriere.p)}.` : 'La course est ouverte : la prochaine partie peut tout changer.';
  return `${blocSalles()}${epreuve(P)}${blocDirect()}${proposerNotifs()}<h2>La course de la semaine</h2><p>Du ${f(L.lundi(s))} au ${f(L.lundi(s) + 6)}. ${r ? `Encore ${r + 1} jours de course.` : 'Dernier jour de course.'} ${ecart}</p>
  <ol class="course">${C.map(x => { const m = membre(x.id), k = m?.jours[auj]; return rangee(x, x.id === moi.id ? 'moi' : '', ordinal(x.rang), esc(x.p) + (x.id === moi.id ? ' (vous)' : ''), [x.a.g ? M.nomGrade(x.a.g) : `${x.n} badge${x.n > 1 ? 's' : ''}`, k ? `+${nb(k)} km aujourd'hui` : '', m?.v ? `${m.v} victoire${m.v > 1 ? 's' : ''}` : ''].filter(Boolean).join(', '), P && x.id); }).join('')}${avant ? rangee({ b: ma.b, a: ma.a, km: avant }, 'fant', '', 'Votre semaine dernière', 'À battre') : ''}</ol>
  ${C.length > 1 ? `<div class="encart"><div><strong>Objectif commun : ${nb(but)} km</strong><small>${tot >= but ? `Atteint, avec ${nb(tot)} km ! Chacun a gagné ${L.PRIMES.objectif} km.` : `${nb(tot)} km réunis cette semaine. Si la ligue y arrive, chacun gagne ${L.PRIMES.objectif} km.`}</small>${barre(Math.min(tot, but), but)}</div></div>` : inviter(c, true)}
  ${P && C.length > 1 ? fil(P) : ''}
  <p class="note">Au plus ${nb(L.PLAFOND)} km comptent par jour, pour que la régularité l'emporte. La ligue compte les bonnes réponses, les enchaînements et les sans-faute. Le reste fait avancer votre voyage, pas votre ballon de course. Le lundi, les trois premiers gagnent 500, 300 et 150 km de voyage.</p>`;
}
function epreuve(P) {
  if (!P) return ''; const R = P.membres.filter(m => m.jour), fait = P.membres.find(m => m.id === moi.id)?.jour, m = matchs()['epr' + M.jour()], hier = P.membres.filter(m => m.hier).map(m => ({ j: m.id, b: m.hier[0], d: m.hier[1] })).sort(L.comparer);
  return `<div class="encart ep"><p class="k">L'épreuve du jour</p>${fait ? `<strong>${R.length > 1 ? 'Le classement du jour' : 'Vous ouvrez le classement du jour'}</strong>${tableau(R.map(m => ({ j: m.id, b: m.jour[0], d: m.jour[1] })))}` : `<strong>10 questions, les mêmes pour tout le monde</strong><small>Un seul essai. À égalité, le plus rapide passe devant. ${R.length ? `${R.length} membre${R.length > 1 ? 's ont' : ' a'} déjà joué : ${R.map(m => pseudo(m.id)).join(', ')}.` : 'Personne n\'a encore joué.'}</small><button class="go" data-epreuve>${m?.a.length ? 'Reprendre' : 'Jouer l\'épreuve'}</button>`}${hier.length > 1 ? `<small>Hier, victoire : ${pseudo(hier[0].j)}, ${hier[0].b} sur 10 en ${L.duree(hier[0].d)}.</small>` : ''}</div>`;
}
// Le fil : ce qui s'est passé récemment dans la ligue, et les petits mots
function fil(P) {
  const L1 = [...P.mots.map(m => [m.quand, m.j, `${m.c ? `à ${m.c === moi.id ? 'vous' : pseudo(m.c)} : ` : ''}${esc(`« ${L.MOTS[m.m] || '…'} »`)}`]),
    ...P.membres.filter(m => Date.now() - m.depuis < 12096e5).map(m => [m.depuis, m.id, m.id === moi.id ? 'avez rejoint la ligue' : 'a rejoint la ligue']),
    ...P.defis.filter(d => L.issue(d, moi.id) !== null).map(d => { const i = L.issue(d, moi.id), a = pseudo(d.a === moi.id ? d.c : d.a); return [L.finDe(d), moi.id, `${i > 0 ? 'avez gagné un défi contre' : i < 0 ? 'avez perdu un défi contre' : 'avez fait match nul contre'} ${a}`]; }),
    ...P.defis.filter(d => !d.c).map(d => [d.cree, d.a, `${d.a === moi.id ? 'avez' : 'a'} défié toute la ligue : ${nomTheme(d.t)}`])].sort((a, b) => b[0] - a[0]).slice(0, 12);
  return `<h2>Le fil de la ligue</h2><ul class="fil">${L1.map(([t, j, x]) => `<li>${ballonDe(j)}<p><strong>${pseudo(j)}</strong> ${x}<small>${ilya(t)}</small></p></li>`).join('')}</ul>${mots('')}`;
}
const mots = id => `<div class="motsp" role="group" aria-label="Envoyer un petit mot"><p>${id ? `Envoyer un petit mot à ${pseudo(id)}` : 'Envoyer un petit mot à toute la ligue'}</p>${L.MOTS.map((m, i) => `<button class="alt" data-mot="${i}" data-pour="${id}">${esc(m)}</button>`).join('')}</div>`;
// ---- Défis ----
const nd = { qui: '', t: 'melange', n: 2 }; // défi en préparation
function choixDefi(C, id) {
  const T = Object.entries(M.THEMES).filter(([t]) => !['let', 'dev'].includes(t)).sort((a, b) => a[1].localeCompare(b[1]));
  return `<form class="defi" data-f="defi" ${id ? `data-qui="${id}"` : ''}>${id ? '' : `<label for="dq">Adversaire</label><select id="dq"><option value="">Toute la ligue</option>${C.filter(x => x.id !== moi.id).map(x => `<option value="${x.id}" ${nd.qui === x.id ? 'selected' : ''}>${esc(x.p)}</option>`).join('')}</select>`}<label for="dt${id || ''}">Thème</label><select id="dt${id || ''}"><option value="melange">Grand mélange</option>${T.map(([t, n]) => `<option value="${t}" ${nd.t === t ? 'selected' : ''}>${n}</option>`).join('')}</select>${segments('dn', 'Niveau', [1, 2, 3, 4].map(i => [i, M.NIVEAUX[i]]), nd.n)}<button class="go">Lancer et jouer</button></form>`;
}
function duels(c, C, P) {
  if (!P) return '<p>Les défis ouvrent bientôt.</p>'; if (C.length < 2) return `${blocSalles()}${blocDirect()}<p class="note">Il faut être au moins deux pour se défier.</p>${inviter(c, true)}`;
  const mien = d => d.r.find(r => r.j === moi.id), D = P.defis, aJouer = D.filter(d => d.ouvert && !mien(d)), enCours = D.filter(d => d.ouvert && mien(d) && !L.fini(d)), finis = D.filter(d => !aJouer.includes(d) && !enCours.includes(d)), M1 = matchs();
  const reste = d => { const h = Math.max(1, Math.round((d.cree + 6048e5 - Date.now()) / 36e5)); return h < 48 ? `encore ${h} h` : `encore ${Math.round(h / 24)} jours`; };
  const titre = d => `${nomTheme(d.t)}, ${M.NIVEAUX[d.n].toLowerCase()}`, autre = d => d.a === moi.id ? d.c : d.a, carte = (d, t, bas, cl = '') => `<li class="${cl}">${ballonDe(d.c ? autre(d) : d.a)}<div><strong>${t}</strong><small>${titre(d)}</small>${bas}</div></li>`;
  return `${blocSalles()}${blocDirect()}${proposerNotifs()}<h2>Défis à distance</h2><p>Dix questions chronométrées, les mêmes pour chacun, un seul essai, quand vous voulez. Une victoire à deux rapporte ${L.PRIMES.defi} km de voyage.</p>
  ${aJouer.length ? `<h2>À vous de jouer</h2><ul class="dfs">${aJouer.map(d => carte(d, d.a === moi.id ? `Votre défi ${d.c ? `à ${pseudo(d.c)}` : 'à la ligue'}` : `${pseudo(d.a)} ${d.c ? 'vous défie' : 'défie toute la ligue'}`, `<small>${d.r.length ? `${d.r.map(r => pseudo(r.j)).join(', ')} : déjà joué, ` : ''}${reste(d)}</small><button class="go" data-defi="${d.id}">${M1[d.id]?.a.length ? 'Reprendre' : 'Jouer'}</button>`, 'pret')).join('')}</ul>` : ''}
  <h2>Lancer un défi</h2>${choixDefi(C)}
  ${enCours.length ? `<h2>En attente</h2><ul class="dfs">${enCours.map(d => carte(d, d.c ? `${pseudo(autre(d))} n'a pas encore joué` : 'Défi à toute la ligue', `${tableau(d.r)}<small>${reste(d)}</small>`)).join('')}</ul>` : ''}
  ${finis.length ? `<h2>Terminés</h2><ul class="dfs">${finis.slice(0, 20).map(d => { const i = L.issue(d, moi.id); return carte(d, d.c ? i > 0 ? `Gagné contre ${pseudo(autre(d))}` : i < 0 ? `Perdu contre ${pseudo(autre(d))}` : i === 0 ? `Égalité avec ${pseudo(autre(d))}` : `Défi avec ${pseudo(autre(d))} expiré` : 'Défi à toute la ligue', `${tableau(d.r)}${d.c && fiche(autre(d)) ? `<button class="alt" data-revanche="${d.id}">Revanche</button>` : ''}`, i > 0 ? 'gagne' : ''); }).join('')}</ul>` : ''}${derniersDirects(c)}`;
}
// ---- Palmarès ----
function palmares(c, C, P, s, F) {
  if (!P) return '<p>Le palmarès ouvre bientôt.</p>';
  const S1 = {}; for (const x of P.palmares) (S1[x.s] ||= []).push(x); const av = L.classement(F, c, s - 1).filter(x => x.km); if (av.length && !S1[s - 1]) S1[s - 1] = av.slice(0, 3).map(x => ({ j: x.id, km: x.km, r: x.rang }));
  const T = [...P.membres].sort((a, b) => b.v - a.v || b.po - a.po), f = k => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(M.date(k)), semaines = Object.keys(S1).sort((a, b) => b - a).slice(0, 12);
  return semaines.length ? `<h2>Tableau d'honneur</h2><ol class="tab grand">${T.map((m, i) => `<li class="${m.id === moi.id ? 'moi' : ''}"><b>${i + 1}</b>${ballonDe(m.id)}<strong>${pseudo(m.id)}</strong><span>${m.v} victoire${m.v > 1 ? 's' : ''}, ${m.po} podium${m.po > 1 ? 's' : ''}</span></li>`).join('')}</ol><p class="note">Une semaine entre au tableau d'honneur trois jours après sa fin, quand les parties jouées hors connexion sont arrivées.</p>
  <h2>Semaine par semaine</h2>${semaines.map(k => `<h3>Du ${f(L.lundi(+k))} au ${f(L.lundi(+k) + 6)}</h3><div class="podium">${[2, 1, 3].map(r => { const x = S1[k].filter(y => y.r === r); return `<div class="p${r}">${x.map(y => `${ballonDe(y.j)}<strong>${pseudo(y.j)}</strong><small>${nb(y.km)} km</small>`).join('') || '<small>–</small>'}<b>${ordinal(r)}</b></div>`; }).join('')}</div>`).join('')}` : '<h2>Le premier podium se joue cette semaine</h2><p>Le classement sera gardé ici chaque lundi, avec les victoires et les podiums de chacun.</p>';
}
// ---- Équipe : invitation, membres, réglages ----
function equipe(c, C, P, s, F) {
  const chef = P?.chef === moi.id;
  return `${inviter(c, C.length < 2)}<h2>${C.length} membre${C.length > 1 ? 's' : ''}</h2><ul class="fil">${C.map(x => `<li><button data-ami="${x.id}">${ballonDe(x.id)}<span><strong>${pseudo(x.id)}</strong><small>${[P?.chef === x.id ? 'Chef de la ligue' : '', x.a.g ? M.nomGrade(x.a.g) : '', `${x.n} badge${x.n > 1 ? 's' : ''}`].filter(Boolean).join(', ')}</small></span></button></li>`).join('')}</ul>
  <form data-f="profil">${profil()}<div class="row"><button class="go">Enregistrer</button><a class="alt" href="#boutique">Équiper mon ballon</a></div></form>
  ${chef ? `<form class="defi" data-f="renommer"><label for="nn">Nom de la ligue</label><input id="nn" maxlength="30" autocomplete="off" value="${esc(L.nomDe(F, c) || '')}"><button class="alt">Renommer</button></form>` : ''}
  <div class="row"><button class="alt" data-lplus>Créer ou rejoindre une autre ligue</button><button class="alt" data-lquit>Quitter cette ligue</button></div>
  <p class="note">Le chef est le plus ancien membre de la ligue. Il peut la renommer et retirer un membre, depuis la fiche de celui-ci.</p>`;
}
// Fiche d'un membre
function ouvrirFiche(id) {
  const x = fiche(id), m = page?.membres.find(y => y.id === id); if (!x || !m) return; const s = L.semaine(M.jour()), km = m.jours, max = Math.max(1, ...km), lui = id !== moi.id;
  const D = page.defis.map(d => d.c && [d.a, d.c].includes(id) ? L.issue(d, moi.id) : null).filter(i => i !== null), g = D.filter(i => i > 0).length, p = D.filter(i => i < 0).length;
  dialogue(`<div class="fami"><div class="vue">${ballonDe(id)}</div><h2>${esc(x.p)}</h2><p>${[x.a.g ? `${M.nomGrade(x.a.g)}, grade ${x.a.g} sur 12` : '', page.chef === id ? 'chef de la ligue' : ''].filter(Boolean).join(', ')}</p>
  <div class="nums"><div><b>${x.n}</b>badge${x.n > 1 ? 's' : ''}</div><div><b>${x.a.s || 0}</b>jour${x.a.s > 1 ? 's' : ''} de suite</div><div><b>${m.v}</b>victoire${m.v > 1 ? 's' : ''}</div></div>
  <h3>${nb(x.s[s] || 0)} km cette semaine</h3><div class="hist" role="img" aria-label="${km.map((k, i) => `${JOURS[i]} ${k} km`).join(', ')}">${km.map((k, i) => `<span><i style="height:${k ? Math.max(6, k / max * 100) : 0}%"></i><small>${JOURS[i][0]}</small></span>`).join('')}</div>
  ${lui ? `${D.length ? `<p>Vos défis : ${g} gagné${g > 1 ? 's' : ''}, ${p} perdu${p > 1 ? 's' : ''}.</p>` : ''}<p class="msg" role="status"></p><details><summary>Défier ${esc(x.p)}</summary>${choixDefi([], id)}</details>${mots(id)}${page.chef === moi.id ? `<div class="row"><button class="alt" data-exclure="${id}">Retirer de la ligue</button></div>` : ''}` : ''}</div>`);
}
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
// Fenêtre posée sur la page ; se ferme avec la croix, Échap ou en touchant autour
function dialogue(html) {
  document.querySelector('dialog')?.remove(); const d = document.createElement('dialog'); d.innerHTML = `<button class="fermer" data-fermer aria-label="Fermer">×</button>${html}`;
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', ev => { if (ev.target === d) d.close(); }); $.append(d); d.showModal(); d.scrollTop = 0;
}
async function envoyerMot(b) {
  const Z = b.closest('.motsp'); Z.querySelectorAll('button').forEach(x => { x.disabled = true; }); const p = Z.querySelector('p');
  try { await S.envoyerMot(parLigue(), b.dataset.pour || null, +b.dataset.mot); p.textContent = 'Envoyé !'; await majLigue(); if (!document.querySelector('dialog')) ligue(); }
  catch (x) { console.warn('Ligue', x); p.textContent = S.expliquer(x); }
}
async function agirLigue(action, ok) { try { await action(); await majLigue(); message = ok; } catch (x) { console.warn('Ligue', x); message = S.expliquer(x); } document.querySelector('dialog')?.close(); ligue(); }
async function ouvrirLigue() { ligue(); nouvelles = []; if (!moi) return; try { await majLigue(); message = ''; } catch (x) { console.warn('Ligue', x); message = S.expliquer(x); } if (salleInvite && fiches && e.l?.l.includes(salleInvite.code) && !partie) { oublierInvitation(); return rejoindreSalle(salleInvite.id); } if (surLigue() && !partie && !document.activeElement?.matches('input,select') && !document.querySelector('dialog')) ligue(); }
async function formLigue(f) {
  if (f.dataset.f === 'salle') return creerSalle(f.querySelector('.go'), nd.t, nd.n, parLigue());
  if (f.dataset.f === 'defi') return creerDefi(f.querySelector('.go'), f.dataset.qui || nd.qui, nd.t, nd.n);
  if (f.dataset.f === 'renommer') return agirLigue(() => S.renommerLigue(parLigue(), f.querySelector('input').value), 'La ligue a changé de nom.');
  const p = L.texte(document.getElementById('pseudo').value, 20), b = +(document.querySelector('[name=bal]:checked')?.value || 0), quoi = f.dataset.f, v = quoi === 'creer' ? L.texte(f.querySelector('input').value, 30) : quoi === 'rejoindre' ? L.lireCode(f.querySelector('input').value) : 1;
  const dire = (t, id) => { document.querySelector('.msg').textContent = message = t; const i = document.getElementById(id); i?.focus(); };
  if (!p) return dire('Choisissez d\'abord un pseudo.', 'pseudo'); if (!v) return dire(quoi === 'creer' ? 'Donnez un nom à votre ligue.' : 'Saisissez le code de la ligue.', quoi === 'creer' ? 'nl' : 'cl');
  const bouton = f.querySelector('button'); bouton.disabled = true;
  try {
    await S.profil(p, b, M.nbBadges(e)).catch(x => { if (!ancienneBase(x)) throw x; return S.profil(p, Math.min(5, b), Math.min(27, M.nbBadges(e))); }); envoyee = ''; e.l = { l: [], ...e.l, p, b, maj: Date.now() }; e.o = { ...e.o, b, maj: Date.now() };
    if (quoi === 'creer') ligueVue = await S.creerLigue(v);
    if (quoi === 'rejoindre') { await S.rejoindreLigue(v); ligueVue = v; }
    await majLigue();
  } catch (x) { console.warn('Ligue', x); bouton.disabled = false; return dire(S.expliquer(x), quoi === 'rejoindre' ? 'cl' : 'pseudo'); }
  oublierInvitation(); message = quoi === 'profil' ? 'Votre équipage est enregistré.' : ''; ajout = false; sauver(); document.activeElement?.blur(); if (salleInvite && e.l.l.includes(salleInvite.code)) return rejoindreSalle(salleInvite.id); ligue(); scrollTo(0, 0);
}
const oublierInvitation = () => { invitation = null; ecrireLocal('quiz-invitation', null); };
// ---- Compte ----
let inscription = true, installer = null;
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installer = ev; if (location.hash === '#compte' && !document.activeElement?.matches('input')) compte(); });
function compte() {
  const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '' : `<h2>Installer le jeu</h2>${installer ? '<p>Ajoutez le jeu à votre écran d\'accueil, comme une application.</p><button class="alt" data-inst>Installer</button>' : /iPhone|iPad/.test(navigator.userAgent) ? '<p>Dans Safari, touchez Partager, puis « Sur l\'écran d\'accueil ».</p>' : '<p>Dans le menu de votre navigateur, choisissez « Installer » ou « Ajouter à l\'écran d\'accueil ».</p>'}`;
  const bas = `${inst}<p class="note"><a href="confidentialite.html">Confidentialité et données personnelles</a></p>`;
  if (!S.actif) { $.innerHTML = `<div class="quiz"><h1>Votre compte</h1><p>Les comptes ouvrent bientôt. En attendant, votre progression est enregistrée dans ce navigateur.</p>${bas}</div>`; return; }
  if (moi && connecte) {
    $.innerHTML = `<div class="quiz"><h1>Votre compte</h1><p>Connecté avec <strong>${esc(moi.email)}</strong>. Votre progression vous suit sur tous vos appareils.</p><p class="msg" role="status"></p>
    <div class="row"><button class="alt" data-sortir>Me déconnecter</button><button class="alt" data-suppr>Supprimer mon compte</button></div>${blocNotifs()}${bas}</div>`; return;
  }
  const neuf = inscription && !moi;
  $.innerHTML = `<div class="quiz"><h1>${neuf ? 'Créer un compte' : 'Se connecter'}</h1><p>${moi ? 'Votre session a expiré, ou vous êtes hors connexion. Vous pouvez continuer à jouer.' : neuf ? 'Gratuit. Il garde votre progression, la partage entre vos appareils et ouvre la ligue entre amis. Ce que vous avez déjà joué ici est conservé.' : 'Retrouvez votre progression et vos ligues.'}</p>
  <form class="cpt" data-f="compte"><label for="mail">Adresse e-mail</label><input id="mail" type="email" required autocomplete="email" value="${esc(moi?.email || '')}"><label for="mdp">Mot de passe${neuf ? ', 8 caractères au moins' : ''}</label><input id="mdp" type="password" required ${neuf ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'}>${neuf ? '<p class="note">Notez bien votre mot de passe : il ne peut pas encore être réinitialisé.</p>' : ''}<p class="msg" role="status"></p><button class="go">${neuf ? 'Créer mon compte' : 'Me connecter'}</button></form>
  <div class="row">${moi ? '<button class="alt" data-oubli>Utiliser un autre compte</button>' : `<button class="alt" data-bascule>${neuf ? 'J\'ai déjà un compte' : 'Créer un compte'}</button>`}</div>${bas}</div>`;
}
async function formCompte(f) {
  const neuf = inscription && !moi, mail = document.getElementById('mail').value.trim(), mdp = document.getElementById('mdp').value, b = f.querySelector('button'); b.disabled = true;
  try { const j = await (neuf ? S.inscrire : S.connecter)(mail, mdp); if (moi && moi.id !== j.id) sortir(); await entrer(j); }
  catch (x) { console.warn('Compte', x); b.disabled = false; f.querySelector('.msg').textContent = S.expliquer(x); return; }
  document.activeElement?.blur(); location.hash = invitation ? '#ligue' : '#aujourdhui';
}
async function quitterCompte(b) {
  b.disabled = true; clearTimeout(minuteur); const ok = await synchro() && !file.length;
  if (!ok && !b.dataset.sur) { b.dataset.sur = 1; b.disabled = false; document.querySelector('.msg').textContent = 'Vos dernières parties n\'ont pas pu être enregistrées dans votre compte. Elles resteront sur cet appareil.'; b.textContent = 'Me déconnecter quand même'; return; }
  await oublierAppareil(); await S.deconnecter(); sortir(ok); inscription = false; location.hash = '#aujourdhui'; vue();
}
async function supprimerCompte(b) {
  if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Confirmer : tout effacer'; document.querySelector('.msg').textContent = 'Votre compte, votre progression et votre place dans les ligues seront effacés définitivement.'; return; }
  b.disabled = true; clearTimeout(minuteur);
  try { if (encours) await encours; await S.supprimer(); await oublierAppareil(); } catch (x) { console.warn('Compte', x); b.disabled = false; document.querySelector('.msg').textContent = S.expliquer(x); return; }
  sortir(true); inscription = true; location.hash = '#aujourdhui'; vue();
}
const peindre = () => { const [a, b] = L.BALLONS[maCouleur()] || L.BALLONS[0]; const r = document.documentElement.style; r.setProperty('--b1', a); r.setProperty('--b2', b); };
function categories() {
  const A = M.acquisPar(e);
  $.innerHTML = `<h1>Toutes les catégories</h1><p>Jouez autant que vous voulez, au niveau de votre choix.</p>${Object.entries(GROUPES).map(([g, [ic, ...l]]) => `<h2>${g}</h2><div class="cats">${l.map(k => { const p = M.duTheme(k); return `<button data-cat="${k}">${`<span class="tim g${groupeDe(k)}"><span class="ti">${k === 'let' ? '<b>A</b>' : icone(k)}</span></span>`}<span><strong>${nomDe(k)}</strong><small class="etoiles" role="img" aria-label="${[1, 2, 3, 4].filter(n => e.w[k + n]).length} timbre sur 4">${[1, 2, 3, 4].map(n => `<i class="${e.w[k + n] ? 'on' : ''}">★</i>`).join('')}</small><small>${pl(A[k] || 0)} sur ${p.length}</small></span>${medaille(k, e.g[k] || 0)}</button>`; }).join('')}</div>`).join('')}
  <p class="note">La plupart des questions viennent d'<a href="https://www.openquizzdb.org">OpenQuizzDB</a> (Philippe Bresoux et contributeurs), sélectionnées et modifiées. Elles sont partagées sous <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr">licence CC BY-SA 4.0</a>, comme l'ensemble des questions de ce site.</p>`;
}
// Choix du niveau, avant chaque quiz
function depart(q) {
  partie = { choix: q };
  const f = M.THEMES[q.t], n = q.lettre || q.t === 'let' ? 20 : 10;
  const D = { flag: ['Les drapeaux les plus célèbres', 'Des pays connus', 'Des pays moins connus', 'Des pays rares, face à leurs voisins'], dev: ['Des devinettes pour s\'échauffer', 'Un peu de logique et des jeux de mots', 'Il faut se creuser la tête', 'Des énigmes coriaces'], map: ['Les pays les plus connus, à 1 200 km près', 'Des pays connus, à 900 km près', 'Des pays moins connus, à 600 km près', 'Des pays rares, à 450 km près'], cap: ['Les grandes capitales', 'Des pays connus', 'Des pays moins connus et des capitales pièges', 'Des pays rares, face à leurs voisins'], let: ['Un tiers des lettres est affiché', 'Le début du mot est affiché', 'Un indice si vous le demandez', 'Aucun indice'] }[q.t] || ['Des classiques, et quelques questions un peu plus dures', 'De la culture générale, avec quelques pièges', 'Pour ceux qui connaissent le sujet', 'Des questions pointues, souvent sans proposition'];
  document.getElementById('nav').hidden = false;
  $.innerHTML = `<div class="quiz"><div class="top"><button data-quit>← Retour</button></div><div class="sheet"><p class="k">${n} questions</p><h1>${q.lettre ? 'Tout en ' + q.lettre : q.t === 'let' ? nomDe('let') : f}</h1><p>Choisissez votre niveau. ${n === 20 ? '16 bonnes réponses sur 20' : '8 bonnes réponses sur 10'} rapportent le timbre.</p>${(b => `<div class="vers">${medaille(b.t, b.p)}<div><strong>Badge ${b.nom}</strong>${b.p < 4 ? barre(b.n, b.but) : ''}<small>${etatBadge(b)}</small></div></div>`)(M.badge(e, q.t))}<label class="vent"><input type="checkbox" id="vent"><span><strong>Vent favorable</strong><small>Double les km de chaque bonne réponse. ${nb(M.prixVent(1, n))} km en facile, ${nb(M.prixVent(4, n))} km en expert. Vous avez ${nb(M.solde(e))} km.</small></span></label><p class="msg" role="status" id="mv"></p><div class="niv">${[1, 2, 3, 4].map(i => `<button data-niv="${i}"><span class="jauge" aria-hidden="true">${[1, 2, 3, 4].map(k => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span><span><strong>${M.NIVEAUX[i]}</strong><small>${D[i - 1]}. ${M.GAINS.niveau[i]} km par bonne réponse.</small><small class="pv">Avec le vent : ${M.GAINS.niveau[i] * 2} km, pour ${nb(M.prixVent(i, n))} km au départ</small></span>${timbre(q.t, i, !e.w[q.t + i], 'mini')}</button>`).join('')}</div></div></div>`;
  $.focus({ preventScroll: true }); scrollTo(0, 0);
}
function vue() {
  const inv = location.hash.match(/^#rejoindre=(\w+)/);
  if (inv) { invitation = L.lireCode(inv[1]); ecrireLocal('quiz-invitation', invitation); history.replaceState(null, '', '#ligue'); }
  const sal = location.hash.match(/^#direct=(\w{6})\.([0-9a-f-]{36})$/i);
  if (sal) { garderSalle({ code: L.lireCode(sal[1]), id: sal[2].toLowerCase(), t: Date.now() }); if (!e.l?.l.includes(salleInvite.code)) { invitation = salleInvite.code; ecrireLocal('quiz-invitation', invitation); } history.replaceState(null, '', '#ligue'); }
  if (partie?.direct && !partie.fini) S.quitterDirect(partie.direct).catch(() => {});
  partie = null; essai = null; if (!surLigue()) { message = ''; ajout = false; } const h = location.hash.slice(1);
  ({ categories, reviser, sessions, chrono, devinettes, voyage, salle, boutique, bonus, progres, timbres, trophees, stats, compte, ligue: ouvrirLigue, duels: ouvrirLigue, palmares: ouvrirLigue, equipe: ouvrirLigue }[h] || accueil)(); entete();
  document.getElementById('nav').hidden = false;
  const o = { duels: 'ligue', palmares: 'ligue', equipe: 'ligue', bonus: 'voyage', salle: 'voyage', boutique: 'voyage', timbres: 'progres', trophees: 'progres', stats: 'progres', chrono: 'sessions', devinettes: 'sessions', reviser: 'sessions' }[h] || (['categories', 'sessions', 'ligue', 'voyage', 'progres', 'compte'].includes(h) ? h : 'aujourdhui');
  for (const a of document.querySelectorAll('nav a, #compte-lien')) a.hash.slice(1) === o ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
}

// ---- Une partie ----
const gagnes = () => M.trophees(e).filter(t => t[2] >= t[3]).map(t => t[0]);
function jouerDuJour(cle, n, vent) {
  const j = M.jour(), q = M.duJour(j).find(x => x.cle === cle), jr = e.d[j] ||= {}, z0 = jr[cle];
  if (!z0 && !n) return depart(q);
  const z = jr[cle] ||= { q: M.choisirJour(e, q, 'j' + j, n), a: [], n };
  partie = { suite: 0, troph: gagnes(), nom: q.lettre ? 'Tout en ' + q.lettre : M.THEMES[q.t], cle, t: q.t, lettre: q.lettre, j, g: 'j' + j, n: z.n || 2, z };
  if (vent) gonfler();
  z.a.length >= z.q.length ? bilan(!z.r) : poser();
}
const payer = n => { if (!M.depenser(e, partie.j, n)) return false; partie.z.dep = (partie.z.dep || 0) + n; entete(); sauver(); return true; };
const gonfler = () => { if (payer(M.prixVent(partie.n, partie.z.q.length))) partie.z.v = 1; };
function jouerLibre(nom, ids, n = 2, t, vent, lettre, plus) { if (!ids.length) return; partie = { suite: 0, troph: gagnes(), libre: 1, nom, t, n, lettre, j: M.jour(), g: 'l' + Date.now(), z: { q: ids, a: [] }, ...plus }; if (vent) gonfler(); poser(); }
const lancerRevision = tout => jouerLibre('Révision', (tout ? M.melange(M.enCours(e), 'r' + Date.now()) : M.aRevoir(e, M.jour())).slice(0, 20));
function entrainer(t, n, vent) {
  const g = 'e' + Date.now();
  if (t !== 'let') return jouerLibre(M.THEMES[t], M.choisir(e, t, 10, g, n), n, t, vent);
  const L = M.melange([...M.LETTRES], g)[0]; jouerLibre('Tout en ' + L, M.choisir(e, 'let', 20, g, n, L), n, t, vent, L);
}

const haut = () => {
  const { z, nom, suite: c } = partie, i = z.a.length, n = z.q.length;
  return `<div class="top"><button data-quit>← Quitter</button><span>${esc(nom)}${partie.t && partie.cle !== 'dev' && !partie.mode ? `, ${M.NIVEAUX[partie.n].toLowerCase()}` : ''}</span>${boutonSon()}${partie.vies !== undefined ? `<span class="vies" role="img" aria-label="${partie.vies} vies">${'♥'.repeat(partie.vies)}<i>${'♥'.repeat(3 - partie.vies)}</i></span>` : ''}<span class="${c > 2 ? 'feu' : ''}">${c > 2 ? `${c} d'affilée` : `${Math.min(i + 1, n)} / ${n}`}</span></div><div class="bar" aria-hidden="true">${z.q.map((_, k) => `<i class="${k < i ? z.a[k] ? 'y' : 'x' : ''}"></i>`).join('')}<span style="left:calc((100% - 26px) * ${i / n})">${ballon}</span></div>`;
};
// Lettres cachées d'un mot : la deuxième lettre est donnée, une sur trois en facile, plus celles achetées
const cachees = (m, facile) => [...m].map((c, i) => i < 2 || facile && i % 3 === 0 || /[^\p{L}\d]/u.test(c) ? -1 : i).filter(i => i > 0);
const motif = (m, facile, plus = 0) => { const h = cachees(m, facile).slice(plus); return `<p class="hint" aria-label="${m.length} caractères">${esc([...m].map((c, i) => h.includes(i) ? '_' : c).join(''))}</p>`; };
// ---- Bonus pendant une question ----
// z.h : bonus déjà payés pour la question en cours, gardés si la page est rechargée. x : réponses retirées, a : avis, c : seconde chance (1 prête, 2 utilisée), l : lettres
const aides = () => { const { z } = partie, i = z.a.length; return z.h?.i === i ? z.h : (z.h = { i, x: [] }); };
const lettresVues = h => h.l ? h.l - (partie.n === 4 ? 1 : 0) : 0; // en expert, le premier achat affiche la longueur et le début
const indice = h => partie.c.genre === 'devine' ? h.l ? motif(partie.c.mot, false, h.l - 1) : '' : partie.n < 3 || h.l || h.g ? motif(partie.c.mot, partie.n === 1, lettresVues(h)) : '';
function peutServir(k, h) {
  if (k === 'moitie') return !h.m && partie.c.o.filter((o, i) => !o.ok && !h.x.includes(i)).length > 1;
  if (k === 'equipage') return !h.a; if (k === 'chance') return !h.c;
  if (k === 'lettre' && partie.c.genre === 'devine') return cachees(partie.c.mot, false).length - (h.l || 1) > 0;
  if (k === 'lettre') return cachees(partie.c.mot, partie.n === 1).length - lettresVues(h) > (h.l || partie.n < 4 ? 1 : 0);
  return true;
}
function panneau(h) {
  const L = [...({ saisie: ['lettre'], devine: ['lettre'], choix: ['moitie', 'equipage'], intrus: ['moitie', 'equipage'] }[partie.c.genre] || []), ...(['vf', 'duel'].includes(partie.c.genre) ? [] : ['chance']), ...((partie.t || partie.mode) && partie.cle !== 'dev' ? ['autre'] : [])], k = M.solde(e);
  return `<p>Bonus<span>${nb(k)} km disponibles</span></p><div>${L.map(c => { const [p, nom, t] = M.BONUS[c], ok = peutServir(c, h); return `<button data-bo="${c}" ${ok && k >= p ? '' : 'disabled'} class="${c === 'chance' && h.c === 1 ? 'pret' : ''}"><span><strong>${nom}</strong><small>${c === 'chance' && h.c ? h.c === 1 ? 'Prête' : 'Utilisée' : t}</small></span><b>${p} km</b></button>`; }).join('')}</div>`;
}
function montrerAides(h) {
  const bo = document.getElementById('bo'); if (bo && partie.vite) bo.remove(); else if (bo) bo.innerHTML = panneau(h);
  if (partie.c.saisie) document.getElementById('ind').innerHTML = indice(h);
  else if (partie.c.o) document.querySelectorAll('.opts button').forEach((b, i) => { const x = h.x.includes(i); b.disabled = x; b.classList.toggle('hors', x); b.querySelector('.avis')?.remove(); if (h.a && !x) b.insertAdjacentHTML('beforeend', `<span class="avis"><i style="width:${h.a[i]}%"></i>${h.a[i]} %</span>`); });
}
function utiliser(k) {
  const { z, c: q } = partie, h = aides(), dire = t => { document.getElementById('fb').innerHTML = `<p class="note">${t}</p>`; };
  if (partie.rep || !peutServir(k, h)) return;
  let neuve;
  if (k === 'autre') { const vus = new Set([...z.q, ...(z.o || [])]); neuve = M.remplacer(e, q.id, 'b' + Date.now(), vus, partie.lettre); if (!neuve) return dire('Il n\'y a plus d\'autre question pour ce quiz. Rien n\'a été dépensé.'); }
  if (!payer(M.BONUS[k][0])) return;
  if (k === 'autre') { (z.o ||= []).push(q.id); z.q[z.a.length] = neuve; z.h = { i: z.a.length, x: [], c: h.c }; sauver(); return poser(); }
  if (k === 'moitie') { h.m = 1; const f = M.melange(q.o.map((o, i) => i).filter(i => !q.o[i].ok && !h.x.includes(i)), 'm' + Date.now()); h.x.push(...f.slice(0, Math.min(2, f.length - 1))); }
  if (k === 'equipage') { const r = q.o.map((_, i) => i).filter(i => !h.x.includes(i)), v = M.voter(r.map(i => !!q.o[i].ok), partie.n); h.a = q.o.map((_, i) => r.includes(i) ? v[r.indexOf(i)] : 0); }
  if (k === 'chance') h.c = 1;
  if (k === 'lettre') h.l = (h.l || 0) + 1;
  sauver(); montrerAides(h); (q.saisie ? document.getElementById('rep') : document.querySelector(`[data-bo="${k}"]:enabled`) || premier())?.focus({ preventScroll: true });
}
// ---- Les formats de question ----
// Chaque format dessine sa zone de réponse. partie.sel garde la réponse en cours de composition.
const valider = (dis = true) => `<div class="row"><button class="go" data-valider ${dis ? 'disabled' : ''}>Valider</button></div>`;
const choix = q => `<div class="opts ${q.o[0].img ? 'imgs' : q.genre === 'vf' || q.genre === 'duel' ? 'vf ' + q.genre : ''}">${q.o.map((o, i) => `<button data-o="${i}" ${o.img ? `aria-label="Drapeau ${i + 1}"` : ''}>${o.img ? img(o.k) : esc(o.s)}</button>`).join('')}</div>`;
const FORMATS = {
  choix, intrus: choix, duel: choix,
  multi: q => `<p class="note">${partie.n < 3 ? `Il y en a ${q.n}.` : 'À vous de trouver combien.'}</p><div class="opts multi">${q.cases.map((x, i) => `<button data-mu="${i}" aria-pressed="false"><i></i><span>${esc(x.s)}</span></button>`).join('')}</div>${valider()}`,
  lettres: q => `<div class="mots" id="mots" aria-live="polite"></div><div class="tuiles">${q.tuiles.map((s, i) => `<button data-tu="${i}">${s}</button>`).join('')}</div><div class="row"><button class="go" data-valider disabled>Valider</button><button class="alt" data-efface>Effacer</button><button class="alt" data-pass>Je ne sais pas</button></div>`,
  devine: (q, h) => `<div id="indices"></div><form id="f"><input id="rep" aria-label="Votre réponse" placeholder="Votre réponse" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button class="go">Valider</button></form><div id="ind">${indice(h)}</div><div class="row" id="aide"><button class="alt" data-devind>Un indice</button><button class="alt" data-pass>Je ne sais pas</button></div>`,
  vf: q => `<p class="propose">${esc(q.propose)}</p>${choix(q)}`,
  saisie: (q, h) => `<form id="f"><input id="rep" aria-label="Votre réponse" placeholder="${q.lettre}…" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="go"><button class="go">Valider</button></form><div id="ind">${indice(h)}</div><div class="row" id="aide">${partie.n === 3 ? '<button class="alt" data-ind>Indice</button>' : ''}<button class="alt" data-pass>Je ne sais pas</button></div>`,
  annee: q => `<output class="annee" id="an" for="cur">${Math.round((q.min + q.max) / 2)}</output><div class="curseur"><button class="alt" data-pas="-1" aria-label="Un an plus tôt">−</button><input type="range" id="cur" aria-label="Année" min="${q.min}" max="${q.max}" value="${Math.round((q.min + q.max) / 2)}"><button class="alt" data-pas="1" aria-label="Un an plus tard">+</button></div><p class="bornes"><span>${q.min}</span><span>${q.tol} ans d'écart acceptés</span><span>${q.max}</span></p>${valider(false)}`,
  ordre: q => `<p class="note">Touchez les réponses de la première à la dernière. Touchez à nouveau pour corriger.</p><div class="opts ordre">${q.el.map((x, i) => `<button data-or="${i}"><i></i><span>${esc(x.s)}</span></button>`).join('')}</div>${valider()}`,
  paires: q => `<p class="note">Touchez un élément à gauche, puis celui qui lui correspond à droite.</p><div class="paires"><div>${q.g.map((x, i) => `<button data-pg="${i}"><i></i>${x.img ? img(x.img, 'pt') : `<span>${esc(x)}</span>`}</button>`).join('')}</div><div>${q.d.map((x, i) => `<button data-pd="${i}"><i></i><span>${esc(x.s)}</span></button>`).join('')}</div></div>${valider()}`,
  carte: q => `<div class="monde pose-ici" id="carte" tabindex="0" role="application" aria-label="Carte du monde. Flèches pour déplacer le repère, Entrée pour valider."><svg viewBox="0 0 1000 392"><path d="${V.TERRES}" class="terres"/><g id="rp"></g></svg></div><p class="note">Touchez la carte pour poser le repère, à ${nb(q.tol)} km près. Faites-la glisser pour voir le reste du monde.</p><div class="row"><button class="go" data-valider disabled>Valider</button><button class="alt" data-loupe>Agrandir la carte</button></div>`
};
const zone = () => document.querySelector('.ordre, .paires');
const premier = () => document.querySelector('.opts button:enabled, .paires button:enabled, #cur, #carte');
const repere = (la, lo, c) => `<circle cx="${V.X(lo)}" cy="${V.Y(la)}" r="5" class="${c}"/>`;
function montrerIndices(q, h) { const n = (q.type === 'qui' ? 1 : 0) + (h.d || 0), L = q.type === 'qui' ? q.indices.slice(1, n) : q.indices.slice(0, n); document.getElementById('indices').innerHTML = L.map(x => `<p class="idx">${esc(x)}</p>`).join(''); const b = document.querySelector('[data-devind]'); if (b) b.disabled = n >= q.indices.length; }
function preparerFormat(q) {
  if (q.genre === 'devine') montrerIndices(q, aides());
  if (q.genre === 'lettres') { partie.sel = []; montrerSel(); return; }
  partie.sel = q.genre === 'annee' ? Math.round((q.min + q.max) / 2) : q.genre === 'carte' ? null : [];
  if (q.genre === 'carte') { const m = document.getElementById('carte'); m.scrollLeft = (m.scrollWidth - m.clientWidth) * .52; }
}
// Met à jour l'affichage de la réponse en cours
function montrerSel() {
  const { c: q, sel } = partie, v = document.querySelector('[data-valider]');
  if (q.genre === 'annee') { document.getElementById('an').textContent = sel; document.getElementById('cur').value = sel; return; }
  if (q.genre === 'carte') { document.getElementById('rp').innerHTML = sel ? repere(...sel, 'moi-ici') : ''; v.disabled = !sel; return; }
  if (q.genre === 'multi') { document.querySelectorAll('[data-mu]').forEach((b, i) => { const p = sel.includes(i); b.classList.toggle('pris', p); b.setAttribute('aria-pressed', p); b.querySelector('i').textContent = p ? '✓' : ''; }); v.disabled = !sel.length; return; }
  if (q.genre === 'lettres') { document.getElementById('mots').innerHTML = [...q.mot].map((_, i) => `<span>${sel[i] == null ? '' : q.tuiles[sel[i]]}</span>`).join(''); document.querySelectorAll('[data-tu]').forEach((b, i) => b.disabled = sel.includes(i) || sel.length >= q.mot.length); v.disabled = sel.length < q.mot.length; return; }
  if (q.genre === 'ordre') { document.querySelectorAll('[data-or]').forEach((b, i) => { const n = sel.indexOf(i); b.querySelector('i').textContent = n < 0 ? '' : n + 1; b.classList.toggle('pris', n >= 0); }); v.disabled = sel.length < q.el.length; return; }
  const n = partie.actif;
  document.querySelectorAll('[data-pg]').forEach((b, i) => { const ok = sel[i] != null; b.querySelector('i').textContent = ok ? i + 1 : ''; b.className = `${ok ? 'pris p' + i : ''} ${n?.[0] === 'g' && n[1] === i ? 'actif' : ''}`; });
  document.querySelectorAll('[data-pd]').forEach((b, i) => { const k = sel.indexOf(i); b.querySelector('i').textContent = k < 0 ? '' : k + 1; b.className = `${k < 0 ? '' : 'pris p' + k} ${n?.[0] === 'd' && n[1] === i ? 'actif' : ''}`; });
  v.disabled = q.g.some((_, i) => sel[i] == null);
}
function toucherOrdre(i) { const { sel } = partie, k = sel.indexOf(i); k < 0 ? sel.push(i) : sel.splice(k); montrerSel(); }
function toucherPaire(cote, i) {
  const { sel, actif } = partie, k = cote === 'g' ? (sel[i] != null ? i : -1) : sel.indexOf(i);
  if (k >= 0 && !(actif && actif[0] !== cote)) { sel[k] = null; partie.actif = null; } // défait la paire
  else if (actif && actif[0] !== cote) { const g = cote === 'g' ? i : actif[1], d = cote === 'g' ? actif[1] : i, a = sel.indexOf(d); if (a >= 0) sel[a] = null; sel[g] = d; partie.actif = null; }
  else partie.actif = actif?.[1] === i ? null : [cote, i];
  montrerSel();
}
function deplacer(la, lo) { partie.sel = [Math.max(-58, Math.min(82, la)), Math.max(-180, Math.min(180, lo))]; montrerSel(); }
const ans = n => `${nb(n)} an${n > 1 ? 's' : ''}`;
// Montre la bonne réponse à la place de la zone de réponse, et renvoie le titre du commentaire
function reveler(q, ok, i) {
  const { sel } = partie;
  if (q.o) document.querySelectorAll('.opts button').forEach((b, k) => { const o = q.o[k]; b.disabled = true; if (o.img) b.insertAdjacentHTML('beforeend', `<span>${esc(o.s)}</span>`); if (o.ok || k === i) { b.classList.add(o.ok ? 'y' : 'x'); b.insertAdjacentHTML('beforeend', `<em>${o.ok ? 'Bonne réponse' : 'Votre choix'}</em>`); } });
  else if (q.genre === 'multi') document.querySelectorAll('[data-mu]').forEach((b, k) => { const c = q.cases[k], p = sel.includes(k); b.disabled = true; b.classList.remove('pris'); if (c.ok || p) { b.classList.add(c.ok ? 'y' : 'x'); if (c.ok !== p && !!c.ok !== p) b.insertAdjacentHTML('beforeend', `<em>${c.ok ? 'Oublié' : 'En trop'}</em>`); } });
  else if (q.genre === 'lettres') { document.querySelector('.tuiles').remove(); document.getElementById('mots').innerHTML = [...q.mot].map(l => `<span class="${ok ? 'y' : 'x'}">${l}</span>`).join(''); }
  else if (q.saisie) { document.getElementById('rep').disabled = true; document.querySelector('#f button').remove(); document.getElementById('aide').remove(); document.getElementById('ind').innerHTML = ''; }
  if (!q.o && !q.saisie) document.querySelector('[data-valider]')?.closest('.row').remove();
  if (q.genre === 'duel') document.querySelectorAll('.opts button').forEach((b, k) => { if (q.o[k].v) b.insertAdjacentHTML('beforeend', `<small>${esc(q.o[k].v)}</small>`); });
  if (['ordre', 'paires', 'carte', 'multi'].includes(q.genre)) document.querySelector('.sheet > .note')?.remove();
  if (i === -2) return `Temps écoulé. La réponse : ${q.bon}`;
  if (q.genre === 'multi') return ok ? 'Exact, tout y est' : `Pas tout à fait : ${q.bon}`;
  if (q.genre === 'vf') return `${ok ? 'Exact' : 'Raté'}. La réponse est : ${q.bon}`;
  if (q.genre === 'annee') {
    const e = Math.abs(sel - q.val); document.querySelectorAll('.curseur button, .curseur input').forEach(b => b.disabled = true);
    document.getElementById('cur').value = q.val; document.getElementById('an').textContent = q.val;
    return !e ? `Pile la bonne année, ${q.val}` : ok ? `Bien vu : ${q.val}, à ${ans(e)} près` : `C'était en ${q.val}, vous aviez dit ${sel}`;
  }
  if (q.genre === 'ordre') { zone().innerHTML = [...q.el].sort((a, b) => a.rang - b.rang).map((x, r) => { const k = sel.findIndex(s => q.el[s] === x); return `<button disabled class="${k === r ? 'y' : 'x'}"><i>${r + 1}</i><span>${esc(x.s)}${x.v ? `<small>${esc(x.v)}</small>` : ''}</span>${k === r ? '' : `<em>Vous : ${k + 1}</em>`}</button>`; }).join(''); return ok ? 'Exact, tout est dans l\'ordre' : 'Voici le bon ordre'; }
  if (q.genre === 'paires') { const n = q.g.filter((_, k) => q.d[sel[k]]?.i === k).length; zone().outerHTML = `<div class="opts">${q.g.map((x, k) => { const bon = q.d[sel[k]]?.i === k; return `<button disabled class="${bon ? 'y' : 'x'}">${x.img ? img(x.img, 'pt') : ''}<span>${x.img ? '' : esc(x)}<small>${esc(q.d.find(d => d.i === k).s)}</small></span>${bon ? '' : `<em>Raté</em>`}</button>`; }).join('')}</div>`; return ok ? 'Exact, toutes les paires sont bonnes' : `${n} paire${n > 1 ? 's' : ''} sur ${q.g.length}, voici les bonnes`; }
  if (q.genre === 'carte') {
    const e = M.ecart(...sel, q.la, q.lo), X = V.X(q.lo), Y = V.Y(q.la), d = X > 800;
    document.getElementById('rp').innerHTML = `<circle cx="${X}" cy="${Y}" r="${Math.max(6, q.ra / 111 / 360 * 1000)}" class="cible"/><path d="M${V.X(sel[1])} ${V.Y(sel[0])}L${X} ${Y}" class="ecart"/>${repere(...sel, 'moi-ici')}${repere(q.la, q.lo, 'ici')}<text x="${X + (d ? -10 : 10)}" y="${Y - 10}" ${d ? 'text-anchor="end"' : ''}>${esc(q.titre)}</text>`;
    const m = document.getElementById('carte'); m.scrollTo({ left: X / 1000 * m.scrollWidth - m.clientWidth / 2, behavior: 'smooth' });
    return ok ? `Bien placé, à ${nb(e)} km du centre du pays` : `Vous étiez à ${nb(e)} km du centre du pays`;
  }
  return !ok ? 'La réponse : ' + q.bon : q.saisie ? 'Exact, ' + q.bon : 'Exact';
}
// Après une première erreur, la seconde chance donne une petite indication
const indication = q => q.genre === 'annee' ? ` C'était plus ${partie.sel > q.val ? 'tôt' : 'tard'}.` : q.genre === 'carte' ? ` Vous êtes à ${nb(M.ecart(...partie.sel, q.la, q.lo))} km du centre du pays.` : q.genre === 'paires' ? ` Paires justes : ${q.g.filter((_, k) => q.d[partie.sel[k]]?.i === k).length} sur ${q.g.length}.` : q.genre === 'ordre' ? ` Bien placées : ${partie.sel.filter((s, r) => q.el[s].rang === r).length} sur ${q.el.length}.` : '';
const format = i => M.planifier(partie.z.q, partie.g, partie.n, partie.vite)[i] || undefined;
function poser() {
  const { z, g } = partie, q = partie.c = M.question(z.q[z.a.length], g, partie.n, format(z.a.length));
  if (!q) { z.a.push(1); return z.a.length >= z.q.length ? bilan(true) : poser(); }
  partie.rep = null; partie.actif = null; const h = aides(); document.getElementById('nav').hidden = true;
  const k = q.k || (q.saisie ? q.lettre ? `La réponse commence par ${q.lettre}` : 'Écrivez la réponse' : q.s);
  const c = `${k ? `<p class="k">${esc(k)}</p>` : ''}<h1 class="${q.type === 'emoji' ? 'emo' : ''}">${esc(q.titre || q.q)}</h1>${q.flag && q.t === 'flag' ? img(q.flag, 'big') : ''}${q.k && q.saisie && q.lettre ? `<p class="k">Commence par ${q.lettre}</p>` : ''}${FORMATS[q.genre](q, h)}`;
  $.innerHTML = `<div class="quiz">${haut()}${partie.fin || partie.delai ? '<div class="temps" role="timer"><i id="tps"></i><b id="sec"></b></div>' : ''}<div class="sheet g${q.t ? groupeDe(q.t) : 0}">${c}<div id="fb" aria-live="polite"></div><div class="bo" id="bo"></div></div></div>`;
  montrerAides(h); preparerFormat(q); lancerTemps();
  if (q.saisie) document.getElementById('rep').focus({ preventScroll: true });
  scrollTo(0, 0);
}
// Kilomètres de voyage : ceux gagnés, plus le décalage donné aux joueurs partis sur l'ancien itinéraire, plus court
const parcours = () => M.km(e) + (e.b?.saut || 0);
function migrer(x) { if (x.b && x.b.saut === undefined && M.km(x)) { x.b.saut = V.decalage(M.km(x)); x.b.rang = V.rangAbsolu(M.km(x) + x.b.saut); } return x; }
const preparer = () => { M.initialiser(e, M.jour()); migrer(e); if (e.b.saut === undefined) e.b.saut = 0; e.b.rang ??= V.rangAbsolu(parcours()); e.b.grade ??= M.grade(e).n; };
// Kilomètres gagnés pour une bonne réponse
function crediter(extra = 0) {
  e.b.depart = 1; partie.suite++; const k = M.gainReponse(partie.n, partie.suite, partie.z.v) + extra;
  M.gagner(e, partie.j, k); partie.z.k = (partie.z.k || 0) + k; M.compter(e, partie.j, 'bonnes', 1); M.compter(e, partie.j, 'combo', partie.suite, 1); e.b.combo = Math.max(e.b.combo || 0, partie.suite); return k;
}
function repondre(ok, i) {
  const { c: q, z, j } = partie; if (partie.rep) return; if (partie.direct) return repondreDirect(ok, i);
  const h = aides();
  if (!ok && !(i < 0) && h.c === 1) { // seconde chance : cette erreur ne compte pas
    h.c = 2; if (q.o) h.x.push(i); const plus = indication(q); sauver(); montrerAides(h); document.getElementById('fb').innerHTML = '<p class="note"><strong>Ce n\'est pas ça.</strong>' + plus + ' Votre seconde chance a servi, il vous reste un essai.</p>';
    const r = document.getElementById('rep'); if (r) { r.value = ''; r.focus(); } else premier()?.focus({ preventScroll: true }); return;
  }
  const reste = partie.delai && partie.limite - Date.now(); clearInterval(tic);
  partie.rep = { avant: e.q[q.id] && [...e.q[q.id]], ok, suite: partie.suite }; z.a.push(ok ? 1 : 0); M.noter(e, q.id, ok, j);
  if (partie.match) { partie.temps += partie.delai - Math.max(0, reste); garderMatch(partie.match, { a: z.a, d: Math.round(partie.temps), jour: j }); }
  const extra = ok ? (reste > partie.delai / 2 ? M.GAINS.vite : 0) + (q.genre === 'devine' && !h.d && !h.l ? 10 : 0) : 0, km = ok ? crediter(extra) : (partie.suite = 0, 0); sauver();
  if (!ok && partie.vies) partie.vies--; son(ok ? 'oui' : 'non', partie.suite); if (navigator.vibrate) navigator.vibrate(ok ? 20 : [40, 40, 40]);
  const titre = reveler(q, ok, i);
  const fin = termine();
  document.getElementById('fb').innerHTML = `<div class="fb ${ok ? 'y' : ''}">${ok ? `<span class="gain">+${km} km</span>` : ''}${ok && partie.suite >= 5 && partie.suite % 5 === 0 ? `<p class="serie">${partie.suite} d'affilée !</p>` : ''}<strong>${esc(titre)}</strong>${q.x ? `<p>${esc(q.x)}</p>` : ''}${bulles(q)}</div><div class="next">${q.saisie && !ok && !(i < 0) ? '<button class="alt" data-bon>J\'avais bon</button>' : ''}<button class="go" data-suite>${fin ? 'Voir le résultat' : 'Question suivante'}</button></div><button class="lien" data-sig>Signaler une erreur dans cette question</button>`;
  document.querySelector('.bar').outerHTML = haut().slice(haut().indexOf('<div class="bar"')); // met la barre à jour
  document.querySelector('.top').outerHTML = haut().split('<div class="bar"')[0]; entete(); document.getElementById('bo')?.remove();
  if (ok && partie.suite >= 5 && partie.suite % 5 === 0) fete(16); if (partie.fin) { const p = partie; setTimeout(() => { if (partie === p && p.rep && p.c === q && !document.querySelector('.info')) suite(); }, ok ? 700 : 1600); }
  const n = document.querySelector('[data-suite]'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
}
function corriger() { const { c: q, z, j, rep } = partie; if (rep.avant) e.q[q.id] = rep.avant; else delete e.q[q.id]; M.noter(e, q.id, true, j); z.a[z.a.length - 1] = 1; partie.suite = rep.suite; crediter(); sauver(); suite(); }
const termine = () => { const { z, fin, vies } = partie; return z.a.length >= z.q.length || fin && Date.now() >= fin || vies === 0; };
const suite = () => termine() ? arreter() : poser();
function arreter() { clearInterval(tic); const { z } = partie; if (!z.a.length) return vue(); if (partie.mode) z.q.length = z.a.length; bilan(true); }
// ---- Le temps ----
let tic = 0;
function lancerTemps() {
  clearInterval(tic); const p = partie; if (!p.fin && !p.delai) return; if (p.delai) p.limite = Date.now() + p.delai;
  const total = p.delai || p.duree, voir = () => {
    if (partie !== p || !document.getElementById('tps')) return clearInterval(tic);
    const r = Math.max(0, (p.delai ? p.limite : p.fin) - Date.now()); document.getElementById('tps').style.transform = `scaleX(${r / total})`; document.getElementById('sec').textContent = Math.ceil(r / 1000);
    document.querySelector('.temps').classList.toggle('presse', r < 5000);
    if (!r) { clearInterval(tic); if (p.delai) { if (!p.rep) repondre(false, -2); } else if (!p.rep) arreter(); }
  };
  voir(); tic = setInterval(voir, 100);
}
// ---- Sons et animations ----
let audio = null, muet = !!lireLocal('quiz-muet');
const boutonSon = () => `<button class="sonb" data-son aria-label="Sons" aria-pressed="${!muet}">${svg(`<path d="M4 9v6h4l5 4V5L8 9z"/>${muet ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16 9c1.500 1.500 1.500 4.500 0 6M19 6c3 3 3 9 0 12"/>'}`)}</button>`;
function son(quoi, k = 1) {
  if (muet) return; try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.();
    const base = 520 * 2 ** (Math.min(k, 12) / 12), N = { oui: [[base, 0, .09], [base * 1.5, .08, .16]], non: [[210, 0, .12], [160, .1, .2]], fete: [[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .3]] }[quoi];
    for (const [f, t, d] of N) { const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t; o.type = quoi === 'non' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, a); g.gain.exponentialRampToValueAtTime(.001, a + d); o.connect(g).connect(audio.destination); o.start(a); o.stop(a + d); }
  } catch {}
}
function fete(n = 50) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'confettis'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${12 + Math.random() * 74}%;background:${['#ffc933', '#d8391f', '#1f7a54', '#1b6e9c', '#7b3a78'][i % 5]};animation-delay:${Math.random() * .5}s;--x:${Math.random() * 60 - 30}px"></i>`).join('');
  document.body.append(d); setTimeout(() => d.remove(), 3200);
}
// ---- Bulles d'information : le résumé de Wikipédia, demandé seulement quand on touche la bulle ----
function sujets(q) {
  const pays = ['flag', 'cap', 'map'].includes(q.t);
  if (q.genre === 'ordre') return [...q.el].sort((a, b) => a.rang - b.rang).map(x => x.s);
  if (q.genre === 'paires') return q.t === 'flag' ? q.d.map(x => x.s) : q.g;
  if (q.genre === 'multi') return pays ? [q.titre, ...q.cases.filter(c => c.ok).map(c => c.s)] : q.cases.filter(c => c.ok).map(c => c.s);
  if (q.genre === 'duel') return q.o.map(o => o.s);
  if (q.t === 'map') return [q.titre]; if (q.t === 'cap') return [q.bon]; if (q.genre === 'intrus') return q.o.map(o => o.s);
  return [q.bon];
}
const bulles = q => q.genre === 'devine' && ['enigme', 'charade'].includes(q.type) || q.t === 'eni' && /\d/.test(q.bon) ? '' : `<div class="bulles"><span>En savoir plus</span>${sujets(q).slice(0, 6).map(s => `<button data-info="${esc(s)}" aria-expanded="false"><i aria-hidden="true">i</i>${esc(s)}</button>`).join('')}</div>`;
async function informer(b) {
  const zone = b.closest('.bulles'), ouvert = b.getAttribute('aria-expanded') === 'true'; zone.querySelector('.info')?.remove(); zone.querySelectorAll('button').forEach(x => x.setAttribute('aria-expanded', 'false')); if (ouvert) return;
  b.setAttribute('aria-expanded', 'true'); const s = b.dataset.info, d = document.createElement('div'); d.className = 'info'; d.setAttribute('role', 'status'); d.textContent = 'Recherche…'; zone.append(d);
  const secours = t => `<p>${t}</p><a href="https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(s)}" target="_blank" rel="noopener">Chercher sur Wikipédia</a>`;
  try { const r = await Infos.chercher(s, b.closest('[data-q-texte]')?.dataset.qTexte || partie?.c?.q || ''); d.innerHTML = r ? `<strong>${esc(r.titre)}</strong><p>${esc(r.texte)}</p><a href="${esc(r.lien)}" target="_blank" rel="noopener">Lire la suite sur Wikipédia</a>` : secours('Aucun résumé trouvé sur ce sujet.'); }
  catch { d.innerHTML = secours('Le résumé n\'est pas disponible pour le moment.'); }
}
function bilan(neuf) {
  const { z, nom, g, cle, j } = partie, n = z.q.length, s = M.points(z), r = s / n, F = M.planifier(z.q, g, partie.n, partie.vite), err = z.q.map((id, i) => z.a[i] ? 0 : id).map((id, i) => id && M.question(id, g, partie.n, F[i])).filter(Boolean);
  let R = { gains: [], timbre: null }, arr = [], tro = [];
  if (neuf && !z.r) {
    z.r = 1; R = M.recompenser(e, j, partie); if (partie.prime) { M.gagner(e, j, partie.prime[1]); R.gains.push(partie.prime); }
    if (S.actif) file.push({ id: partie.direct || crypto.randomUUID(), jour: j, niveau: partie.n, vent: !!z.v, reponses: [...z.a] });
    const bru = e.a?.bru || 0, gagne = Math.round(((z.k || 0) + R.gains.reduce((a, x) => a + x[1], 0)) * .04 * bru); if (gagne) { M.gagner(e, j, gagne); R.gains.push([`Brûleur, niveau ${bru}`, gagne]); }
    const m = V.rangAbsolu(parcours()); for (let k = (e.b.rang || 0) + 1; k <= m; k++) arr.push(V.escale(k)); e.b.rang = Math.max(m, e.b.rang || 0); if (arr.length && e.a?.lon) { const n = arr.length * 40 * e.a.lon; M.gagner(e, j, n); R.gains.push([`Longue-vue, niveau ${e.a.lon}`, n]); }
    tro = M.trophees(e).filter(t => t[2] >= t[3] && !partie.troph.includes(t[0])); sauver(true);
  }
  const gr = M.grade(e), monte = e.b.grade && gr.n > e.b.grade; e.b.grade = Math.max(gr.n, e.b.grade || 0); if (monte) sauver(true); if (neuf) { son(r >= .5 ? 'fete' : 'non'); if (r >= .8 || monte || R.badges?.length) fete(); }
  partie.rep = null; entete(); document.getElementById('nav').hidden = false;
  const mieux = partie.t && !partie.mode && r >= .8 && partie.n < 4 ? partie.n + 1 : 0, suiv = cle && cle !== 'dev' && M.duJour(j).find(q => !M.fini(e.d[j]?.[q.cle])), p = V.position(parcours());
  const gagnesB = Object.values(Object.fromEntries((R.badges || []).map(b => [b.t, b]))), prochain = partie.t && M.badge(e, partie.t); // un seul par catégorie, le plus haut
  const L = [...(z.k ? [['Bonnes réponses', z.k]] : []), ...R.gains, ...(z.dep && neuf ? [['Bonus utilisés', -z.dep]] : [])], signe = k => `${k < 0 ? '−' : '+'}${nb(Math.abs(k))} km`, tot = L.reduce((a, x) => a + x[1], 0);
  $.innerHTML = `<div class="quiz">${arr.slice(-1).map(x => `<div class="arrivee"><p>${arr.length > 1 ? `Après ${arr.slice(0, -1).map(y => y.nom).join(', ')}, votre ballon se pose ici` : 'Votre ballon se pose ici'}</p><div class="vue">${lieu(x.dessin)}${ballon}</div><h1>${x.nom}</h1><p>${esc(x.fait)}</p><p class="souv">${objet(x)}<span>${arr.length > 1 ? `${arr.length} trophées pour votre salle, dont` : 'Un trophée pour votre salle'} :<b>${x.souvenir}</b></span></p><p><a class="lien" href="#salle">Voir ma salle des trophées</a></p></div>`).join('')}<div class="sheet res"><div class="haut"><div><p class="k">${esc(nom)}${partie.t ? `, niveau ${M.NIVEAUX[partie.n].toLowerCase()}` : ''}</p><div class="score">${s}/${n}</div></div>${R.timbre ? timbre(R.timbre.t, R.timbre.n, false, 'grand pose') : ''}</div><h1>${r === 1 ? 'Sans faute !' : r >= .8 ? 'Excellent' : r >= .5 ? 'Bien joué' : 'À retravailler, et c\'est le but'}</h1>
  ${monte ? `<p class="trophee">${COUPE}<span><strong>Nouveau grade : ${gr.nom}</strong> Grade ${gr.n} sur 12</span></p>` : ''}
  ${R.timbre ? `<p>Vous gagnez le timbre « ${nomDe(R.timbre.t)} », niveau ${M.NIVEAUX[R.timbre.n].toLowerCase()}.</p>` : partie.t && r < .8 && !e.w[partie.t + partie.n] && n >= 10 ? `<p>Il vous manquait ${Math.ceil(n * .8) - s} bonne${Math.ceil(n * .8) - s > 1 ? 's' : ''} réponse${Math.ceil(n * .8) - s > 1 ? 's' : ''} pour gagner le timbre.</p>` : ''}
  ${gagnesB.map(({ t, p }) => `<div class="debloque m${p}">${medaille(t, p, 'pose')}<div><p>Badge débloqué</p><strong>${M.BADGES[t]}</strong><p>${nomDe(t)}, ${M.PALIERS[p][2].toLowerCase()}</p></div></div>`).join('')}
  ${tro.map(t => `<p class="trophee">${COUPE}<span><strong>Exploit : ${t[0]}</strong> ${t[1]}</span></p>`).join('')}
  ${L.length ? `<dl class="kms">${L.map(([a, k]) => `<div><dt>${a}</dt><dd>${signe(k)}</dd></div>`).join('')}<div class="tot"><dt>Total</dt><dd>${signe(tot)}</dd></div></dl>${jaugeKm(p)}` : ''}
  ${partie.t && !gagnesB.length && prochain.p < 4 ? `<div class="vers">${medaille(partie.t, prochain.p)}<div><strong>Badge ${prochain.nom}</strong>${barre(prochain.n, prochain.but)}<small>${etatBadge(prochain)}</small></div></div>` : ''}
  ${partie.match ? '<div id="match"><p>Envoi du résultat…</p></div>' : ''}
  <div class="row">${suiv ? `<button class="go" data-q="${suiv.cle}">Quiz suivant : ${suiv.lettre ? 'tout en ' + suiv.lettre : M.THEMES[suiv.t].toLowerCase()}</button>` : ''}${partie.match || partie.direct ? '' : partie.mode ? '<button class="alt" data-encore>Rejouer</button>' : partie.t && cle !== 'dev' ? `<button class="alt" data-re="${mieux || partie.n}">${mieux ? 'Monter en ' + M.NIVEAUX[mieux].toLowerCase() : 'Rejouer cette catégorie'}</button>` : ''}<button class="${suiv || partie.match ? 'alt' : 'go'}" data-quit>Retour</button></div>
  ${err.length ? `<h2>À retenir</h2><p>Ces questions reviendront demain dans vos révisions.</p><ul class="err">${err.map(q => `<li>${q.t === 'flag' ? img(q.fk) : ''}<div>${q.t === 'flag' ? '' : esc(q.titre || q.q)}<b>${esc(q.bon)}</b><div data-q-texte="${esc(q.q || '')}">${bulles(q)}</div></div></li>`).join('')}</ul>` : ''}</div></div>`;
  if (partie.match) resultatMatch(partie);
  $.focus({ preventScroll: true }); scrollTo(0, 0);
}

// ---- Événements ----
$.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; if (clicDirect(b, d)) return;
  if (d.q) jouerDuJour(d.q); else if (d.cat) depart({ t: d.cat }); else if (d.re) entrainer(partie.t, +d.re);
  else if (d.niv) {
    const q = partie.choix, v = document.getElementById('vent').checked, p = M.prixVent(+d.niv, q.lettre || q.t === 'let' ? 20 : 10);
    if (v && M.solde(e) < p) { const m = document.getElementById('mv'); m.textContent = `${manque(p)} pour partir avec le vent à ce niveau.`; return m.scrollIntoView({ block: 'center' }); }
    q.cle ? jouerDuJour(q.cle, +d.niv, v) : entrainer(q.t, +d.niv, v);
  }
  else if (d.bo) utiliser(d.bo);
  else if ('serie' in d) { const j = M.jour(); if (M.sauvable(e, j) && M.depenser(e, j, M.BONUS.serie[0])) { e.r[j - 1] = 1; e.b.serie = Math.max(e.b.serie || 0, M.serie(e, j)); sauver(true); vue(); } }
  else if (d.session) lancerMode('session', d.session); else if (d.chrono) lancerMode(d.chrono); else if ('dev' in d) lancerMode('dev', d.dev); else if ('encore' in d) partie.rejouer();
  else if ('dvj' in d) jouerDevinette(); else if (d.info) informer(b);
  else if ('coffre' in d) { const n = M.ouvrirCoffre(e, M.jour()), plus = Math.round(n * .2 * (e.a?.sou || 0)); if (n) { if (plus) { M.gagner(e, M.jour(), plus); M.compter(e, M.jour(), 'coffre', plus); } sauver(true); vue(); son('fete'); fete(); } }
  else if ('son' in d) { muet = !muet; ecrireLocal('quiz-muet', muet || null); b.outerHTML = boutonSon(); son('oui'); }
  else if (d.mu) { const { sel } = partie, k = sel.indexOf(+d.mu); k < 0 ? sel.push(+d.mu) : sel.splice(k, 1); montrerSel(); }
  else if (d.tu) { partie.sel.push(+d.tu); montrerSel(); } else if ('efface' in d) { partie.sel.pop(); montrerSel(); }
  else if ('devind' in d) { const h = aides(); h.d = (h.d || 0) + 1; sauver(); montrerIndices(partie.c, h); }
  else if ('sig' in d) { (e.x ||= {})[partie.c.id] = 1; sauver(); b.outerHTML = '<p class="note">C\'est noté, cette question ne reviendra plus.</p>'; }
  else if (d.o) repondre(partie.c.o[d.o].ok, +d.o);
  else if (d.or) partie.rep || toucherOrdre(+d.or); else if (d.pg) toucherPaire('g', +d.pg); else if (d.pd) toucherPaire('d', +d.pd);
  else if (d.pas) { const q = partie.c; partie.sel = Math.max(q.min, Math.min(q.max, partie.sel + +d.pas)); montrerSel(); }
  else if ('valider' in d) repondre(M.verifier(partie.c, partie.sel));
  else if ('loupe' in d) { const m = document.getElementById('carte'), x = partie.sel ? V.X(partie.sel[1]) / 1000 : (m.scrollLeft + m.clientWidth / 2) / m.scrollWidth, g = m.classList.toggle('grand-plan'); b.textContent = g ? 'Réduire la carte' : 'Agrandir la carte'; m.scrollLeft = x * m.scrollWidth - m.clientWidth / 2; }
  else if ('rev' in d) lancerRevision(); else if ('revtout' in d) lancerRevision(true); 
  else if ('suite' in d) suite(); else if ('bon' in d) corriger();
  else if ('lv' in d) { ligueVue = d.lv || ligueVue; oublierInvitation(); ajout = false; message = ''; ouvrirLigue(); }
  else if ('lplus' in d) { ajout = true; message = ''; ligue(); scrollTo(0, 0); }
  else if ('lquit' in d) { if (!d.sur) { d.sur = 1; b.textContent = 'Confirmer le départ'; return; } b.disabled = true; S.quitterLigue(parLigue()).then(majLigue).then(() => { ligueVue = null; message = 'Vous avez quitté la ligue.'; ligue(); }, x => { message = S.expliquer(x); ligue(); }); }
  else if ('epreuve' in d) jouerEpreuve(); else if (d.defi) jouerDefi(d.defi); else if (d.ami) ouvrirFiche(d.ami); else if ('fermer' in d) b.closest('dialog').close(); else if (d.mot) envoyerMot(b);
  else if (d.revanche) { const x = page.defis.find(y => y.id === d.revanche); creerDefi(b, x.a === moi.id ? x.c : x.a, x.t, x.n); }
  else if (d.exclure) { if (!d.sur) { d.sur = 1; b.textContent = 'Confirmer : retirer de la ligue'; return; } b.disabled = true; agirLigue(() => S.exclure(parLigue(), d.exclure), 'Ce membre a été retiré de la ligue.'); }
  else if (d.lieu) { const x = V.ESCALES[d.lieu]; dialogue(`<div class="fami">${carteLieu(x)}</div>`); }
  else if (d.article) { const [k, i] = d.article.split('-'); if (possede(k, +i)) { porter(k, +i); son('oui'); } else essai = { k, i: +i }; garderPlace(boutique); document.querySelector(`[data-article="${d.article}"]`)?.focus({ preventScroll: true }); }
  else if ('achat' in d) { const { k, i } = essai, a = ARTICLES[k][1][i]; if (acheter(k + i, a[1])) { porter(k, i); entete(); garderPlace(boutique); document.querySelector('.msg').textContent = `${a[0]} : c'est à vous !`; son('fete'); fete(); } }
  else if ('rendre' in d) { essai = null; garderPlace(boutique); }
  else if (d.ameliorer) { const k = d.ameliorer, n = (e.a?.[k] || 0) + 1; if (Ballon.NIVEAUX[n] && acheter(k, Ballon.NIVEAUX[n], n)) { sauver(true); entete(); garderPlace(boutique); son('fete'); fete(20); } }
  else if ('lrel' in d) { message = ''; ouvrirLigue(); }
  else if ('sortir' in d) quitterCompte(b); else if ('suppr' in d) supprimerCompte(b);
  else if ('oubli' in d) { oublierAppareil().catch(() => {}).then(() => S.deconnecter()).catch(() => {}); sortir(); inscription = false; compte(); }
  else if ('bascule' in d) { inscription = !inscription; compte(); }
  else if ('inst' in d) { installer?.prompt(); installer = null; compte(); }
  else if ('copie' in d) {
    const i = document.querySelector('.inv input'), url = `${location.origin}/#rejoindre=${i.value}`, copier = () => (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => { b.textContent = 'Lien copié'; }, () => { i.select(); b.textContent = 'Code sélectionné'; });
    if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: 'Quiz du jour', text: 'Rejoins ma ligue sur Quiz du jour !', url }).catch(x => { if (x.name !== 'AbortError') copier(); }); else copier();
  }
  else if ('pass' in d) repondre(false, -1);
  else if ('quit' in d) { sauver(true); vue(); scrollTo(0, 0); }
  else if ('ind' in d) { const h = aides(); h.g = 1; sauver(); montrerAides(h); b.disabled = true; document.getElementById('rep').focus(); }
});
$.addEventListener('click', ev => {
  const s = ev.target.closest('#carte svg'); if (!s || partie?.rep) return;
  const r = s.getBoundingClientRect(), k = 1000 / r.width; deplacer(82 - (ev.clientY - r.top) * k * .36, (ev.clientX - r.left) * k * .36 - 180);
});
$.addEventListener('change', ev => { const { name, value, id } = ev.target; if (id === 'dq') nd.qui = value; if (id.startsWith('dt')) nd.t = value; if (name === 'dn') nd.n = +value; if (name === 'pn' || name === 'pq') { prefs[name === 'pn' ? 'n' : 'q'] = +value; ecrireLocal('quiz-prefs', prefs); if (location.hash === '#chrono') { chrono(); document.querySelector('[name=pn]:checked').focus(); } } });
$.addEventListener('input', ev => { if (ev.target.id === 'cur') { partie.sel = +ev.target.value; montrerSel(); } });
$.addEventListener('keydown', ev => {
  if (ev.target.id !== 'carte' || partie.rep) return; const f = { ArrowUp: [2, 0], ArrowDown: [-2, 0], ArrowLeft: [0, -2], ArrowRight: [0, 2] }[ev.key];
  if (f) { ev.preventDefault(); const [a, b] = partie.sel || [20, 10]; deplacer(a + f[0], b + f[1]); const m = ev.target; m.scrollLeft = V.X(partie.sel[1]) / 1000 * m.scrollWidth - m.clientWidth / 2; }
  else if (ev.key === 'Enter' && partie.sel) { ev.preventDefault(); repondre(M.verifier(partie.c, partie.sel)); }
});
$.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target.dataset.f; if (f) return f === 'compte' ? formCompte(ev.target) : formLigue(ev.target); const s = document.getElementById('rep').value; if (s.trim()) repondre(M.juste(partie.c, s), 0); });
addEventListener('keydown', ev => { if (partie?.c?.o && !partie.rep && /^[1-4]$/.test(ev.key) && !ev.ctrlKey && !ev.metaKey) { const b = document.querySelector(`[data-o="${ev.key - 1}"]`); b?.click(); } });
setInterval(() => { if (!document.hidden && pret && moi && !partie && ['#ligue', '#duels'].includes(location.hash)) ouvrirLigue(); }, 45000); // la ligue ouverte se tient à jour
addEventListener('hashchange', () => { if (pret) { vue(); scrollTo(0, 0); } });
document.addEventListener('click', ev => { const a = ev.target.closest('a[href^="#"]'); if (a && a.hash === location.hash && pret) vue(); });
let ouvert = M.jour();
document.addEventListener('visibilitychange', () => { if (document.hidden && minuteur) { clearTimeout(minuteur); minuteur = 0; synchro(); } if (document.hidden || !pret) return; if (!partie) { if (ouvert !== M.jour()) ouvert = M.jour(); if (moi) synchro(false).then(() => partie || document.activeElement?.matches('input') || vue()); else if (!document.activeElement?.matches('input')) vue(); } });

Promise.all(['pays', 'questions', 'lettres', 'categories'].map(f => fetch(f + '.json').then(r => { if (!r.ok) throw r.status; return r.json(); })))
  .then(a => { M.charger(...a); rang = Object.fromEntries(a[0].map((c, i) => [c.k, i])); for (let i = 0; i < 4; i++) new Image().src = `drapeaux-${i}.webp`; preparer(); peindre(); pret = true; vue(); relier().catch(() => {}); })
  .catch(() => { $.innerHTML = '<h1>Les questions ne se chargent pas</h1><p>Vérifiez votre connexion, puis rechargez la page.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(x => console.warn('Hors connexion indisponible', x));
