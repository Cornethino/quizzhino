// Matchs en direct : une salle d'attente, puis dix questions posées au même moment à tous les joueurs.
// Le serveur garde l'heure et les points ; la page lui demande l'état de la salle chaque seconde et avance seule entre deux réponses.
let salles = null, salleInvite = lireSalle(); // salles : { ouverts, finis }, ou null si la base ne connaît pas encore les matchs en direct
const LECTURE = 5000, QUESTION = 15000, GESTES = ['👏', '🔥', '😂', '😱', '🤯', '👋'];
function lireSalle() { try { const x = JSON.parse(localStorage.getItem('quiz-salle')); return x?.t > Date.now() - 36e5 ? x : null; } catch { return null; } }
function garderSalle(x) { salleInvite = x; ecrireLocal('quiz-salle', x); }

// ---- Les salles ouvertes, sur l'accueil et dans la ligue ----
async function majSalles() {
  if (!moi || !connecte || !e.l?.l.length) { salles = null; return; }
  const qui = moi.id; try { const x = await S.mesDirects(); if (moi?.id === qui) salles = x; } catch (x) { if (!ancienneBase(x)) throw x; salles = null; }
}
const aRejoindre = () => (salles?.ouverts || []).filter(x => !x.dedans).length;
const listeSalles = () => (salles?.ouverts || []).map(x => `<div class="encart salle"><span class="vif" aria-hidden="true"></span><div><strong>${x.dedans ? x.etape < 0 ? 'Votre salle est ouverte' : 'Votre match continue' : `${esc(x.p)} vous attend en direct`}</strong><small>${nomTheme(x.t)}, ${M.NIVEAUX[x.n].toLowerCase()}. ${x.joueurs} joueur${x.joueurs > 1 ? 's' : ''}.</small></div><button class="go" data-salle="${x.id}">${x.dedans ? 'Revenir' : 'Rejoindre'}</button></div>`).join('');
const blocSalles = () => `<div id="salles">${listeSalles()}</div>`;
const blocDirect = () => salles ? `<div class="encart dirc"><div><strong>Match en direct</strong><small>Les mêmes questions au même moment. Le plus rapide marque le plus de points.</small><button class="go" data-nouvellesalle>Ouvrir une salle</button></div></div>` : '';
function peindreSalles() { const z = document.getElementById('salles'), h = listeSalles(); if (z && z.dataset.h !== h) { z.dataset.h = h; z.innerHTML = h; } montrerAttente(); }
const classer = J => [...J].sort((a, b) => b.pts - a.pts || a.ms - b.ms);
const derniersDirects = c => { const F = (salles?.finis || []).filter(x => x.code === c).slice(0, 6); return F.length ? `<h2>Derniers matchs en direct</h2><ul class="dfs">${F.map(x => { const R = classer(x.r), g = R[0].j === moi.id; return `<li class="${g ? 'gagne' : ''}">${ballonDe(R[0].j)}<div><strong>${g ? 'Vous avez gagné' : `${pseudo(R[0].j)} a gagné`}</strong><small>${nomTheme(x.t)}, ${M.NIVEAUX[x.n].toLowerCase()}, ${ilya(x.quand)}</small><ol class="tab">${R.map((r, i) => `<li class="${r.j === moi.id ? 'moi' : ''}"><b>${i + 1}</b>${ballonDe(r.j)}<strong>${pseudo(r.j)}</strong><span>${nb(r.pts)} points</span></li>`).join('')}</ol></div></li>`; }).join('')}</ul>` : ''; };
function formSalle() {
  const T = Object.entries(M.THEMES).filter(([t]) => !['let', 'dev'].includes(t)).sort((a, b) => a[1].localeCompare(b[1]));
  dialogue(`<form class="defi" data-f="salle"><h2>Ouvrir une salle</h2><p>Vos amis de la ligue verront qu'elle est ouverte. Vous pourrez aussi leur envoyer un lien.</p><label for="dts">Thème</label><select id="dts"><option value="melange">Grand mélange</option>${T.map(([t, n]) => `<option value="${t}" ${nd.t === t ? 'selected' : ''}>${n}</option>`).join('')}</select>${segments('dn', 'Niveau', [1, 2, 3, 4].map(i => [i, M.NIVEAUX[i]]), nd.n)}<p class="msg" role="status"></p><button class="go">Ouvrir la salle</button></form>`);
}
async function creerSalle(b, t, n, code, avant) {
  b.disabled = true; const g = 'l' + Date.now().toString(36);
  try { const E = await S.creerDirect({ code, theme: t, niveau: n, graine: g, questions: M.melanger(e, t === 'melange' ? null : [t], 10, g, n, 1), avant: avant || null }); document.querySelector('dialog')?.close(); entrerSalle(E); }
  catch (x) { console.warn('Direct', x); b.disabled = false; const m = document.querySelector('.msg'); if (m) m.textContent = S.expliquer(x); }
}
async function rejoindreSalle(id, b) {
  if (b) b.disabled = true; garderSalle(null);
  try { const E = await S.rejoindreDirect(id); entrerSalle(E); }
  catch (x) { console.warn('Direct', x); message = S.expliquer(x); await majSalles().catch(() => {}); if (surLigue()) ligue(); else location.hash = '#duels'; }
}

// ---- La partie ----
function entrerSalle(E) {
  try { M.planifier(E.q, E.g, E.n, 1).forEach((f, i) => { if (!M.question(E.q[i], E.g, E.n, f)?.o) throw 0; }); } catch { S.quitterDirect(E.id).catch(() => {}); message = 'Ce match utilise des questions plus récentes que votre version du jeu. Rechargez la page.'; return ligue(); }
  if (partie?.direct && !partie.fini) S.quitterDirect(partie.direct).catch(() => {});
  const p = partie = { direct: E.id, code: E.code, mode: 'direct', libre: 1, nom: 'Match en direct', theme: E.t, n: E.n, g: E.g, vite: 1, suite: 0, troph: gagnes(), j: M.jour(), z: { q: E.q, a: [] }, vus: {}, E: null, ecart: 0, rtt: 1e9, ecran: '', rates: 0 };
  for (const k in E.mes) p.vus[k] = 1; // déjà comptées avant un rechargement de la page
  if (E.etape >= 0 && E.etape < 10 && E.clos) p.vus[E.etape] = 1;
  document.getElementById('nav').hidden = true; clearInterval(tic); recevoir(p, E, Date.now(), 1e6); scrollTo(0, 0);
  suivre(p); p.horloge = setInterval(() => partie === p && !p.fini ? cadence(p) : clearInterval(p.horloge), 100);
}
// L'heure du serveur, d'après l'échange le plus rapide
const heure = p => Date.now() + p.ecart;
function recevoir(p, E, parti, rtt = Date.now() - parti) {
  if (partie !== p) return; if (rtt <= p.rtt || rtt < 400) { p.rtt = rtt; p.ecart = E.now - (parti + (rtt === 1e6 ? 0 : rtt / 2)); }
  p.rates = 0; if (p.E && E.etape < p.E.etape) return; // réponse partie avant le passage à la question suivante
  p.E = E; cadence(p);
}
async function suivre(p) {
  clearTimeout(p.attente); if (partie !== p) return; const t = Date.now();
  try { recevoir(p, await S.suivreDirect(p.direct), t); }
  catch (x) {
    if (partie !== p) return; if (x?.message === 'salle_fermee') { if (p.fini) return; clearInterval(p.horloge); partie = null; message = S.expliquer(x); if (location.hash === '#duels') vue(); else location.hash = '#duels'; document.getElementById('nav').hidden = false; return; }
    p.rates++;
  }
  dire(p); if (p.fini && Date.now() - p.fini > 3e5) return;
  p.attente = setTimeout(() => suivre(p), p.fini ? 2500 : p.E?.etape < 0 ? 1500 : 1000);
}
const autres = p => p.E.joueurs.filter(j => j.id !== moi.id && j.la);
function dire(p) {
  const z = document.getElementById('dirmsg'); if (!z) return; const q = autres(p).filter(j => !j.fait).map(j => esc(j.p));
  z.textContent = ''; z.innerHTML = p.rates > 1 ? 'Connexion perdue. On réessaie…' : p.rep && p.ecran[0] === 'q' ? q.length ? `Réponse envoyée. On attend ${q.length > 2 ? `${q.length} joueurs` : q.join(' et ')}…` : 'Réponse envoyée.' : '';
}
// Choisit l'écran selon l'heure du serveur : salle, départ, question, réponse ou fin
function cadence(p) {
  const E = p.E; let t = heure(p);
  if (E.etape >= 0 && E.etape < 9 && E.clos && t >= E.clos + LECTURE) { E.etape++; E.debut = E.clos + LECTURE; E.clos = null; for (const j of E.joueurs) { j.fait = false; delete j.ok; delete j.gain; } }
  const ecran = E.etape < 0 ? 's' : E.etape > 9 ? 'f' : t < E.debut ? 'd' : (E.clos ? 'r' : 'q') + E.etape;
  if (ecran !== p.ecran) {
    const avant = p.ecran; p.ecran = ecran;
    if (ecran === 's') ecranSalle(p); else if (ecran === 'd') ecranDepart(p); else if (ecran === 'f') return finDirect(p);
    else { if (avant.slice(1) !== ecran.slice(1) || !/^[qr]/.test(avant)) poserDirect(p); if (ecran[0] === 'r') corrigerDirect(p); }
  }
  if (ecran === 's') { majSalle(p); }
  if (ecran === 'd') { const n = Math.max(1, Math.ceil((E.debut - t) / 1000)), z = document.getElementById('rebours'); if (z && z.textContent !== String(n)) { z.textContent = n; son('oui', 1); } }
  if (ecran[0] === 'q') {
    const r = Math.max(0, E.debut + QUESTION - t), b = document.querySelector('.temps'); document.getElementById('tps').style.transform = `scaleX(${r / QUESTION})`; document.getElementById('sec').textContent = Math.ceil(r / 1000); b.classList.toggle('presse', r < 5000 && !p.rep);
    if (!r && !p.rep) { p.rep = { i: -2 }; figer(-2); }
  }
  majCiel(p); dire(p);
}
// ---- Le ciel : chaque ballon monte avec ses points ----
const ciel = () => '<div class="ciel" id="ciel" role="list" aria-label="Scores"></div>';
const gestes = () => `<div class="gestes" role="group" aria-label="Envoyer une réaction">${GESTES.map((g, i) => `<button data-geste="${i}">${g}</button>`).join('')}</div>`;
function majCiel(p) {
  const z = document.getElementById('ciel'); if (!z) return; const J = p.E.joueurs, ids = J.map(j => j.id + j.la).join(), t = heure(p), max = Math.max(300, ...J.map(j => j.pts));
  if (z.dataset.ids !== ids) { z.dataset.ids = ids; z.innerHTML = J.map(j => `<div role="listitem" class="${j.id === moi.id ? 'moi' : ''} ${j.la ? '' : 'parti'}"><span class="vol"><i class="bulle"></i><span class="bal" style="${couleurs(j.b)}">${Ballon.svg(j.a || {})}</span></span><strong>${j.id === moi.id ? 'Vous' : esc(j.p)}</strong><small></small></div>`).join(''); }
  J.forEach((j, k) => {
    const d = z.children[k], b = d.querySelector('.bulle'), g = j.geste != null && t - j.gl < 4000 ? GESTES[j.geste] || '' : '', s = d.querySelector('small');
    d.style.setProperty('--h', p.E.etape < 0 ? .25 : j.pts / max); if (b.textContent !== g) b.textContent = g;
    const marque = p.E.etape < 0 ? j.la ? 'Prêt' : 'Absent' : p.E.etape > 9 ? `${nb(j.pts)}` : p.E.clos ? j.gain ? `+${j.gain}` : '✗' : j.fait || j.id === moi.id && p.rep?.i >= 0 ? '✓' : nb(j.pts);
    if (s.textContent !== marque) s.textContent = marque; s.className = p.E.clos && p.E.etape < 10 ? j.gain ? 'y' : 'x' : '';
  });
}
const enteteDirect = p => `<div class="top"><button data-quit>← Quitter</button><span>${p.E.etape < 0 ? 'Match en direct' : `Question ${Math.min(10, p.E.etape + 1)} sur 10`}</span>${boutonSon()}</div>`;
// ---- Salle d'attente ----
function ecranSalle(p) {
  $.innerHTML = `<div class="quiz dir">${enteteDirect(p)}<h1>Salle d'attente</h1><p>${nomTheme(p.theme)}, niveau ${M.NIVEAUX[p.n].toLowerCase()}. Dix questions, 15 secondes chacune. La dernière compte double.</p>${ciel()}<div id="lancement"></div>${gestes()}
  <div class="inv"><div><h2>Inviter un ami</h2><p>Le lien ouvre directement cette salle. Un nouvel ami rejoindra aussi la ligue.</p></div><button class="go" data-liensalle="${location.origin}/#direct=${p.code}.${p.direct}">Envoyer le lien</button></div><p id="dirmsg" class="note" role="status"></p></div>`;
}
function majSalle(p) {
  const z = document.getElementById('lancement'), E = p.E, la = E.joueurs.filter(j => j.la).length, hote = E.joueurs.find(j => j.id === E.hote), chef = E.hote === moi.id || !hote?.la;
  const h = la < 2 ? '<p class="att">On attend un deuxième joueur…</p>' : chef ? `<button class="go" data-lancer>Lancer le match à ${la}</button>` : `<p class="att">${esc(hote.p)} va lancer le match…</p>`;
  if (z.dataset.h !== h) { if (z.dataset.h && la > (p.la || 0)) son('oui', 3); z.dataset.h = h; z.innerHTML = h; } p.la = la;
}
function ecranDepart(p) { $.innerHTML = `<div class="quiz dir">${enteteDirect(p)}${ciel()}<div class="rebours" aria-live="assertive"><p>Préparez-vous</p><b id="rebours"></b></div><p id="dirmsg" class="note"></p></div>`; document.getElementById('nav').hidden = true; scrollTo(0, 0); }
// ---- Question et réponse ----
function poserDirect(p) {
  const k = p.E.etape; while (p.z.a.length < k) p.z.a.push(p.E.mes[p.z.a.length] ? 1 : 0);
  const q = p.c = M.question(p.z.q[k], p.g, p.n, format(k)); p.rep = p.E.mes[k] === undefined ? null : { i: -1 }; p.sel = [];
  $.innerHTML = `<div class="quiz dir">${enteteDirect(p)}${ciel()}<div class="temps" role="timer"><i id="tps"></i><b id="sec"></b></div><div class="sheet g${q.t ? groupeDe(q.t) : 0}">${k === 9 ? '<p class="double">Dernière question : points doublés</p>' : ''}${q.k || q.s ? `<p class="k">${esc(q.k || q.s)}</p>` : ''}<h1>${esc(q.titre || q.q)}</h1>${q.flag && q.t === 'flag' ? img(q.flag, 'big') : ''}${FORMATS[q.genre](q, { x: [] })}<div id="fb" aria-live="polite"></div><p id="dirmsg" class="note" role="status"></p></div>${gestes()}</div>`;
  if (p.rep) figer(-1); scrollTo(0, 0);
}
const figer = i => document.querySelectorAll('.opts button').forEach((b, k) => { b.disabled = true; b.classList.toggle('choisi', k === i); });
async function repondreDirect(ok, i) {
  const p = partie, k = p.E.etape; if (p.rep || p.ecran[0] !== 'q') return; p.rep = { i }; figer(i); if (navigator.vibrate) navigator.vibrate(15); majCiel(p); dire(p);
  for (let n = 0; n < 4 && partie === p && p.E.etape === k && !p.E.clos; n++) {
    const t = Date.now(); try { return recevoir(p, await S.repondreDirect(p.direct, k, !!ok), t); } catch (x) { console.warn('Direct', x); p.rates++; dire(p); await new Promise(r => setTimeout(r, 600)); }
  }
}
function corrigerDirect(p) {
  const k = p.E.etape, q = p.c, ok = !!p.E.mes[k], repondu = p.E.mes[k] !== undefined, i = p.rep?.i ?? -2, moiJ = p.E.joueurs.find(j => j.id === moi.id); p.z.a[k] = ok ? 1 : 0; p.rep ||= { i: -2 };
  document.querySelector('.temps').hidden = true; document.querySelectorAll('.choisi').forEach(b => b.classList.remove('choisi'));
  const titre = reveler(q, ok, repondu ? i : -2);
  if (!p.vus[k]) { p.vus[k] = 1; M.noter(e, q.id, ok, p.j); if (ok) crediter(); else p.suite = 0; sauver(); entete(); son(ok ? 'oui' : 'non', p.suite); }
  document.getElementById('fb').innerHTML = `<div class="fb ${ok ? 'y' : ''}">${moiJ?.gain ? `<span class="gain">+${moiJ.gain} points</span>` : ''}<strong>${esc(titre)}</strong>${q.x ? `<p>${esc(q.x)}</p>` : ''}</div>`;
}
// ---- Résultat ----
function finDirect(p) {
  p.fini = Date.now(); clearInterval(p.horloge); const R = classer(p.E.joueurs), g = R[0], rang = R.findIndex(j => j.id === moi.id) + 1, egal = R.length > 1 && R[0].pts === R[1].pts && R[0].ms === R[1].ms;
  p.z.a = p.z.q.map((_, k) => p.E.mes[k] ? 1 : 0); if (rang === 1 && !egal && g.pts && R.some(j => j.id !== moi.id && j.ms)) p.prime = ['Victoire en direct', L.PRIMES.direct];
  bilan(true); if (rang === 1) fete();
  const marche = r => { const j = R[r - 1]; return j ? `<div class="p${r}"><span class="bal" style="${couleurs(j.b)}">${Ballon.svg(j.a || {})}</span><strong>${j.id === moi.id ? 'Vous' : esc(j.p)}</strong><small>${nb(j.pts)} points</small><b>${ordinal(r)}</b></div>` : ''; };
  $.querySelector('.quiz').insertAdjacentHTML('afterbegin', `<div class="findir"><h1>${egal ? 'Égalité parfaite !' : rang === 1 ? 'Vous gagnez le match !' : `${esc(g.p)} gagne le match`}</h1><div class="podium n${Math.min(3, R.length)}">${[2, 1, 3].map(marche).join('')}</div>${R.length > 3 ? `<ol class="tab grand" start="4">${R.slice(3).map((j, i) => `<li class="${j.id === moi.id ? 'moi' : ''}"><b>${i + 4}</b><span class="bal" style="${couleurs(j.b)}">${Ballon.svg(j.a || {})}</span><strong>${j.id === moi.id ? 'Vous' : esc(j.p)}</strong><span>${nb(j.pts)} points</span></li>`).join('')}</ol>` : ''}<div class="row"><button class="go" data-revdirect>Revanche</button><a class="alt" href="#duels" data-versligue>Voir la ligue</a></div><p class="msg" role="status"></p></div>`);
  recevoirFin(p); scrollTo(0, 0);
}
function recevoirFin(p) { // un autre joueur a peut-être déjà ouvert la revanche
  const guet = setInterval(() => { if (partie !== p) return clearInterval(guet); const b = document.querySelector('[data-revdirect]'); if (b && p.E.suite && !b.dataset.id) { b.dataset.id = p.E.suite; b.textContent = 'Rejoindre la revanche'; b.classList.add('appel'); son('oui', 5); } }, 500);
}
const revancheDirecte = b => b.dataset.id ? S.rejoindreDirect(b.dataset.id).then(entrerSalle, () => { delete partie.E.suite; delete b.dataset.id; b.textContent = 'Revanche'; }) : creerSalle(b, partie.theme, partie.n, partie.code, partie.direct);
// Clics propres aux matchs en direct ; renvoie true si le bouton a été reconnu
function clicDirect(b, d) {
  if (d.salle) rejoindreSalle(d.salle, b); else if ('nouvellesalle' in d) formSalle();
  else if ('lancer' in d) { b.disabled = true; const p = partie, t = Date.now(); S.lancerDirect(p.direct).then(E => recevoir(p, E, t), x => { console.warn('Direct', x); b.disabled = false; }); }
  else if (d.geste) { const p = partie, m = p.E.joueurs.find(j => j.id === moi.id); if (m && !(heure(p) - m.gl < 700)) { m.geste = +d.geste; m.gl = heure(p); majCiel(p); S.reagirDirect(p.direct, +d.geste).catch(() => {}); } }
  else if ('revdirect' in d) revancheDirecte(b);
  else if (d.liensalle) { const copier = () => (navigator.clipboard?.writeText(d.liensalle) || Promise.reject()).then(() => { b.textContent = 'Lien copié'; }, () => { b.insertAdjacentHTML('afterend', `<input readonly class="lienbrut" value="${esc(d.liensalle)}" aria-label="Lien de la salle">`); }); if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: 'Quiz du jour', text: 'Je t\'attends pour un match en direct !', url: d.liensalle }).catch(x => { if (x.name !== 'AbortError') copier(); }); else copier(); }
  else return false; return true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && partie?.direct) suivre(partie); });
setInterval(() => { if (!document.hidden && pret && moi && connecte && !partie && ['', '#aujourdhui', '#ligue', '#duels'].includes(location.hash)) majSalles().then(() => partie || peindreSalles(), () => {}); }, 10000);
