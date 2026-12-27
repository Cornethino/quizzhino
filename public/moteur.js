// Moteur du quiz : choix des questions, correction, révision espacée. Aucun accès à la page, donc réutilisable tel quel dans une app mobile.
const Moteur = (() => {
  const THEMES = { flag: 'Drapeaux', cap: 'Capitales', let: 'Lettre du jour', map: 'Sur la carte' }; // complété par categories.json
  const NIVEAUX = ['', 'Facile', 'Intermédiaire', 'Difficile', 'Expert'];
  const JALON = 20813; // 26 décembre 2026, début des rotations ci-dessous
  const GRANDS = ['hist', 'lit', 'sci', 'hist', 'art', 'geo', 'hist', 'corps', 'mon', 'cul'];
  const AUTRES = ['gas', 'cin', 'ani', 'map', 'mus', 'esp', 'monde', 'myt', 'enq', 'lang', 'jap', 'nat', 'bd', 'pir', 'fr', 'boi', 'inf', 'mys', 'ser', 'eni', 'jeu', 'auto', 'civ', 'cul', 'mode'];
  const SPORTS = ['foot', 'spo', 'ten', 'spo', 'jo', 'spo'];
  const INSOLITES = ['eni', 'esp', 'mys', 'pir', 'jap', 'enq']; // complètent chaque jour le quiz Divers, trop court pour être joué seul tous les jours
  const LETTRES = 'MCAPSDRBVGTHLFNEOJI';
  const DELAIS = [0, 1, 3, 7, 21]; // jours avant de revoir une question ratée
  const JUMEAUX = [['TD', 'RO'], ['ID', 'MC'], ['NL', 'LU']]; // drapeaux trop proches pour être proposés ensemble
  const AUTRES_NOMS = { CD: ['RDC', 'RD Congo', 'Congo-Kinshasa'], CG: ['Congo', 'Congo-Brazzaville'], CF: ['Centrafrique'], GB: ['Grande-Bretagne'], US: ['USA'], AE: ['Émirats'], MM: ['Myanmar'], CZ: ['Tchéquie', 'République tchèque'], BY: ['Belarus'], SZ: ['Swaziland'], TL: ['Timor-Leste', 'Timor'], ST: ['Sao Tomé'], BA: ['Bosnie'], AG: ['Antigua'], TT: ['Trinité'], VC: ['Saint-Vincent'], KN: ['Saint-Christophe', 'Saint-Kitts-et-Nevis'] };
  let tailles = {}, connues = new Set(), pays = [], quiz = [], lettres = [], parId = {};

  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  const melange = (a, g) => a.map(x => [hash(g + '/' + (x.id || x.k || x)), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const jour = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const date = j => { const d = new Date(j * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12); };
  const norm = s => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/^\s*(les?|la|l|une?|des?|du|d|en|aux?)\s+/, '').replace(/[^a-z0-9]/g, '');

  function charger(p, q, l, cats) {
    for (const c of cats) THEMES[c.k] = c.n;
    pays = p; quiz = q;
    const vus = new Set(l.map(x => x.l + norm(x.a))), auto = [];
    for (const c of p) {
      const init = s => s.normalize('NFD')[0].toUpperCase();
      if (!c.c || norm(c.c).slice(0, 4) === norm(c.n).slice(0, 4) || /^Cité/.test(c.c)) continue;
      const add = (id, a, q) => { const L = init(a); if (LETTRES.includes(L) && !vus.has(L + norm(a)) && !/^(République|Îles|Le |La )/.test(a)) { vus.add(L + norm(a)); auto.push({ id, l: L, q, a, v: [], auto: 1 }); } };
      add('lp' + c.k, c.n, `Pays dont la capitale est ${c.c}`);
      add('lc' + c.k, c.c, `Capitale de ce pays : ${c.n}`);
    }
    lettres = [...l, ...auto];
    connues = new Set([...lettres.map(x => x.a), ...p.flatMap(c => c.c ? [c.n, c.c] : [c.n])].map(norm));
    parId = {};
    for (const c of p) { parId['f' + c.k] = { id: 'f' + c.k, t: 'flag', v: c.v, c }; if (c.c && c.c !== c.n && c.k !== 'VA') parId['c' + c.k] = { id: 'c' + c.k, t: 'cap', v: c.vc || c.v, c }; parId['g' + c.k] = { id: 'g' + c.k, t: 'map', v: c.v, c }; }
    for (const x of q) parId[x.id] = x;
    for (const x of lettres) parId[x.id] = { ...x, t: 'let' };
    tailles = {}; for (const id in parId) tailles[parId[id].t] = (tailles[parId[id].t] || 0) + 1;
  }
  const lettreDu = j => LETTRES[j % LETTRES.length];
  const tour = (a, j) => a[((j - JALON) % a.length + a.length) % a.length];
  const duTheme = t => Object.values(parId).filter(x => x.t === t);
  const vuLe = (e, id) => e.q[id]?.[2] || 0;

  // Les questions jamais vues d'abord, puis les plus anciennes.
  const MELANGE = [0, .7, .6, .4, 1]; // part des questions du niveau choisi ; les autres viennent du niveau au-dessus
  const candidates = (e, t, graine, lettre) => melange(duTheme(t).filter(x => !e.x?.[x.id] && (!lettre || x.l === lettre)), graine).sort((x, y) => vuLe(e, x.id) - vuLe(e, y.id));
  function choisir(e, t, n, graine, niv, lettre) {
    const a = candidates(e, t, graine, lettre);
    if (t === 'let') { const au = a.filter(x => x.auto).slice(0, [0, 2, 4, 6, 9][niv]), ma = a.filter(x => !x.auto); return melange([...ma.slice(0, n - au.length), ...au], graine + 'z').map(x => x.id); }
    // un « remettre dans l'ordre » et un « relier » par quiz, sans revoir les mêmes d'un jour à l'autre
    const j = jour(), r = ['ordre', 'paires'].flatMap(f => a.filter(x => x.f === f && Math.abs(x.v - niv - .3) < 1.5 && vuLe(e, x.id) < j - 3).slice(0, 1));
    const neuve = x => vuLe(e, x.id) < j - 14, m = a.filter(x => !x.f), reste = n - r.length, siens = Math.round(reste * MELANGE[niv]);
    r.push(...m.filter(x => x.v === niv && neuve(x)).slice(0, siens)); r.push(...m.filter(x => x.v === niv + 1 && neuve(x)).slice(0, n - r.length));
    const ecartNiv = x => Math.abs(x.v - niv - .1) + (neuve(x) ? 0 : 1.5);
    if (r.length < n) r.push(...m.filter(x => !r.includes(x)).sort((x, y) => ecartNiv(x) - ecartNiv(y)).slice(0, n - r.length));
    return melange(r, graine + 'z').sort((x, y) => x.v - y.v).map(x => x.id); // de la plus facile à la plus dure
  }
  // Une autre question pour remplacer celle-ci : même catégorie, niveau le plus proche
  function remplacer(e, id, graine, vus, lettre) { const x = parId[id]; return candidates(e, x.t, graine, lettre).filter(y => !y.f && !vus.has(y.id)).sort((y, z) => Math.abs(y.v - x.v) - Math.abs(z.v - x.v))[0]?.id; }
  const duJour = j => [
    { cle: 'flag', t: 'flag', n: 10 }, { cle: 'cap', t: 'cap', n: 10 },
    { cle: 'theme', t: tour(GRANDS, j), n: 10 }, { cle: 'theme2', t: tour(AUTRES, j), n: 10 },
    { cle: 'sport', t: tour(SPORTS, j), n: 10 }, { cle: 'divers', t: 'div', n: 10, avec: tour(INSOLITES, j) },
    { cle: 'let', t: 'let', n: 20, lettre: lettreDu(j) }];

  // ---- Formats de question ----
  // genre : choix, vf (vrai ou faux), saisie, annee, ordre, paires ou carte. Le format dépend de la question et de la partie, jamais du hasard : on le retrouve en rechargeant la page.
  const LISTE = /\b(ces|cette liste|parmi|intrus|suivant|suivante|suivants|suivantes|ci-dessous|proposition|propositions)\b|n'(est|a|ont|était|en|y)\b.*\bpas\b|\bne\b.*\bpas\b/i;
  const NOMMABLE = /^(qui (a |est l'auteur|fut |était |est le |est la |peint|réalise|écrit|chante|incarne)|(dans |de |à |en )?quel(le)?s? (est le (pays|nom|prénom|surnom)|est la (capitale|ville|monnaie)|pays|ville|capitale|fleuve|île|montagne|volcan|océan|mer|continent|peintre|écrivain|auteur|autrice|romancier|poète|philosophe|savant|inventeur|scientifique|physicien|roi|reine|empereur|pharaon|président|présidente|général|explorateur|navigateur|pirate|corsaire|réalisateur|cinéaste|chanteur|chanteuse|groupe|compositeur|acteur|actrice|sculpteur|architecte|planète|animal|oiseau|poisson|insecte|mammifère|fruit|légume|fromage|fleur|arbre|métal|organe|os|instrument|sport|dieu|déesse|héros|monstre|créature|joueur|joueuse|club|marque|langue|monnaie|alcool|boisson|cocktail|épice)\b)/i;
  const estAnnee = x => /^\d{3,4}$/.test(x.o[0]) && /ann[ée]e|quand|date/i.test(x.q) && +x.o[0] > 200 && +x.o[0] < 2031;
  const estNommable = x => { const b = x.o[0]; return NOMMABLE.test(x.q) && !LISTE.test(x.q) && !/\d|[(),:/&«"!?.]/.test(b) && b.length > 3 && b.length < 19 && b.split(' ').length < 3; };
  const sansArticle = s => s.replace(/^(les?|la|une?|des?|du|en|aux?) |^l['’]/i, '');
  const aEcrire = (r, bon, vars, niv, non = []) => ({ ...r, genre: 'saisie', saisie: 1, mot: sansArticle(bon), lettre: niv < 4 ? sansArticle(bon)[0].toUpperCase() : '', bon, var: vars, non });
  const FENETRE = [[1900, 130], [1500, 200], [0, 400]], TOLERANCE = [0, 15, 10, 5, 2]; // en années, trois fois plus avant 1500
  const PORTEE = [0, 1200, 900, 600, 450]; // en km, à quoi s'ajoute la taille du pays

  // Questions d'un quiz du jour
  function choisirJour(e, q, graine, niv) {
    if (!q.avec) return choisir(e, q.t, q.n, graine, niv, q.lettre);
    const k = q.n >> 1; return [...choisir(e, q.t, q.n - k, graine, niv), ...choisir(e, q.avec, k, graine, niv)].sort((a, b) => parId[a].v - parId[b].v);
  }
  // Transforme un identifiant en question prête à afficher.
  function question(id, graine, niv = 2) {
    const x = parId[id]; if (!x) return null;
    const g = id + graine, r = { id, t: x.t, s: x.s, genre: 'choix' }, tirage = hash(g + 'f') % 100;
    if (x.t === 'let') return { ...r, genre: 'saisie', saisie: 1, lettre: x.l, q: x.q, mot: x.a, bon: x.a, var: x.v };
    if (x.f) {
      const garde = melange(x.o.map((o, i) => ({ id: 'e' + i, i, o })), g).slice(0, niv === 1 ? 3 : 4), rang = [...garde].sort((a, b) => a.i - b.i), b = { ...r, genre: x.f, q: x.q, x: x.x };
      if (x.f === 'ordre') { const el = garde.map(z => { const [s, v] = z.o.split('='); return { s, v, rang: rang.indexOf(z) }; }); return { ...b, k: 'Remettez dans l\'ordre', el, bon: rang.map(z => z.o.split('=')[0]).join(', puis ') }; }
      return { ...b, k: 'Reliez les paires', g: rang.map(z => z.o[0]), d: melange(rang.map((z, i) => ({ id: 'd' + i, s: z.o[1], i })), g + 'd'), bon: rang.map(z => z.o.join(' : ')).join(' ; ') };
    }
    if (x.t === 'map') { const c = x.c; return { ...r, genre: 'carte', k: 'Placez ce pays sur la carte', titre: c.n, q: c.n, la: c.la, lo: c.lo, ra: c.ra, tol: PORTEE[niv] + c.ra, bon: c.s, x: [c.s + (c.c ? `. Capitale : ${c.c}.` : '.')].join('') }; }
    if (x.t !== 'flag' && x.t !== 'cap') {
      const b = { ...r, q: x.q, bon: x.o[0], x: x.x };
      if (estAnnee(x) && tirage < 60) {
        const val = +x.o[0], large = FENETRE.find(f => val >= f[0])[1], fin = Math.min(2030, val + Math.round(large * (.15 + hash(g + 'a') % 71 / 100)));
        return { ...b, genre: 'annee', k: 'Estimez l\'année', val, min: fin - large, max: fin, tol: TOLERANCE[niv] * (val < 1500 ? 3 : 1) };
      }
      if (estNommable(x) && tirage < [0, 25, 40, 60, 80][niv]) { const m = x.o[0].split(' '); return aEcrire(b, x.o[0], m.length === 2 && m[1].length > 3 && /^qui |peintre|écrivain|auteur|acteur|actrice|réalisateur|chanteu|composit|joueu|président|savant|inventeur|philosophe|physicien/i.test(x.q) ? [m[1]] : [], niv, x.o.slice(1)); }
      if (!LISTE.test(x.q) && tirage >= 100 - [0, 18, 17, 12, 6][niv]) { const vrai = hash(g + 'v') % 2, s = x.o[vrai ? 0 : 1 + hash(g + 'w') % 3]; return { ...b, genre: 'vf', k: 'Vrai ou faux ?', propose: s, o: [{ s: 'Vrai', ok: !!vrai }, { s: 'Faux', ok: !vrai }] }; }
      return { ...b, o: melange(x.o.map((s, i) => ({ id: 'o' + i, s, ok: !i })), g) };
    }
    const c = x.c, cap = x.t === 'cap', inv = hash(g) % 5 < 2;
    const interdit = JUMEAUX.filter(p => p.includes(c.k)).flat();
    const ok = p => p.k !== c.k && !interdit.includes(p.k) && (!cap || parId['c' + p.k]);
    const pres = melange(pays.filter(p => ok(p) && p.s === c.s), g), loin = melange(pays.filter(p => ok(p) && p.s !== c.s && p.r === c.r), g);
    const connus = melange(pays.filter(p => ok(p) && parId[(cap ? 'c' : 'f') + p.k].v <= Math.min(niv, 2)), g);
    const tri = [...(niv < 3 && x.v <= niv ? connus : niv === 4 ? pres : pres.slice(0, 2)), ...loin, ...pres, ...connus], faux = [];
    for (const p of tri) if (faux.length < 3 && !faux.includes(p) && !JUMEAUX.some(j => j.includes(p.k) && faux.some(f => j.includes(f.k)))) faux.push(p);
    const libre = tirage < [0, 10, 20, 35, 50][niv], vf = tirage >= 100 - [0, 20, 15, 10, 0][niv], vrai = hash(g + 'v') % 2, autre = vrai ? c : faux[0];
    const VF = { genre: 'vf', o: [{ s: 'Vrai', ok: !!vrai }, { s: 'Faux', ok: !vrai }] };
    const o = melange([c, ...faux], g + 'o').map(p => ({ k: p.k, ok: p === c, s: cap && !inv ? p.c : p.n, img: !cap && inv }));
    if (cap) {
      const b = { ...r, titre: c.n, k: 'Quelle est la capitale ?', flag: c.k, bon: c.c, x: [`${c.n} : ${c.c}. ${c.s}.`, c.cn].filter(Boolean).join(' ') };
      if (libre && c.c.length < 20) return aEcrire(b, c.c, [], niv);
      if (vf) return { ...b, ...VF, k: 'Vrai ou faux ? La capitale de ce pays est', propose: autre.c };
      return inv ? { ...b, o, titre: c.c, k: 'De quel pays est-ce la capitale ?', flag: 0, bon: c.n } : { ...b, o };
    }
    const b = { ...r, titre: 'Quel est ce pays ?', k: '', flag: c.k, fk: c.k, bon: c.n, x: [c.s + (c.c ? `. Capitale : ${c.c}.` : '.'), c.fn].filter(Boolean).join(' ') };
    if (libre && c.n.length < 25) return aEcrire(b, c.n, AUTRES_NOMS[c.k] || [], niv);
    if (vf) return { ...b, ...VF, titre: 'Ce drapeau est celui de ce pays', k: 'Vrai ou faux ?', propose: autre.n };
    return inv ? { ...b, o, titre: c.n, k: 'Quel est son drapeau ?', flag: 0 } : { ...b, o };
  }
  // Distance en km entre deux points du globe
  function ecart(la1, lo1, la2, lo2) { const R = Math.PI / 180, h = Math.sin((la2 - la1) * R / 2) ** 2 + Math.cos(la1 * R) * Math.cos(la2 * R) * Math.sin((lo2 - lo1) * R / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h))); }
  // Corrige les formats sans bouton de réponse. rep : texte, année, rangs dans l'ordre choisi, indices reliés à chaque gauche, ou [latitude, longitude]
  function verifier(q, rep) {
    if (q.genre === 'saisie') return juste(q, rep);
    if (q.genre === 'annee') return Math.abs(rep - q.val) <= q.tol;
    if (q.genre === 'ordre') return rep.length === q.el.length && rep.every((i, r) => q.el[i].rang === r);
    if (q.genre === 'paires') return q.g.every((_, i) => q.d[rep[i]]?.i === i);
    return ecart(rep[0], rep[1], q.la, q.lo) <= q.tol;
  }

  function distance(a, b) {
    let p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = n; }
    return p[b.length];
  }
  // Accents, majuscules et articles ignorés ; une faute de frappe tolérée, deux dans les mots longs.
  function juste(q, s) {
    const u = norm(s), b = [q.bon, ...q.var]; if (!u || q.non?.some(x => norm(x) === u)) return false;
    if (connues.has(u) && !b.some(x => norm(x) === u)) return false; // Franco n'est pas une faute de frappe pour France
    return b.some(x => { const n = norm(x), strict = /\d| [IVX]+(er)?$/.test(x); return distance(u, n) <= (strict || n.length < 5 ? 0 : n.length < 9 ? 1 : 2); });
  }

  // État d'une question : [bonnes, mauvaises, dernier jour vu, étape de révision, jour de révision]
  function noter(e, id, ok, j) {
    const [b = 0, m = 0, , et = 0, du = 0] = e.q[id] || [];
    let n = et, d = du;
    if (!ok) { n = 1; d = j + 1; } else if (et && j >= du) { n = et + 1; if (n >= DELAIS.length) n = d = 0; else d = j + DELAIS[n]; }
    e.q[id] = [b + (ok ? 1 : 0), m + (ok ? 0 : 1), j, n, d];
  }
  const aRevoir = (e, j) => Object.keys(e.q).filter(id => parId[id] && !e.x?.[id] && e.q[id][3] && e.q[id][4] <= j).sort((a, b) => e.q[a][4] - e.q[b][4]);
  const enCours = e => Object.keys(e.q).filter(id => parId[id] && !e.x?.[id] && e.q[id][3]);
  const fini = z => !!z && (z.t !== undefined || z.a.length >= z.q.length);
  const points = z => z.t !== undefined ? z.s : z.a.reduce((x, y) => x + y, 0);
  const faits = (e, j) => Object.values(e.d[j] || {}).filter(fini).length;
  // e.r : jours manqués rachetés. Ils relient la série sans la rallonger.
  function serie(e, j) { let n = 0, k = faits(e, j) ? j : j - 1; while (faits(e, k) || e.r?.[k]) { if (faits(e, k)) n++; k--; } return n; }
  // Série d'au moins deux jours interrompue hier seulement : renvoie sa longueur, sinon 0
  const sauvable = (e, j) => { const n = !faits(e, j - 1) && !e.r?.[j - 1] && faits(e, j - 2) ? serie(e, j - 2) : 0; return n > 1 ? n : 0; };

  // Fusionne deux états (téléphone et ordinateur) sans rien perdre.
  function fusion(a, b) {
    const r = { v: 1, q: { ...a.q }, d: { ...a.d }, x: { ...a.x, ...b.x } }, rang = z => z.t !== undefined ? 1e3 : z.a.length + (z.r ? .5 : 0);
    const max = (x = {}, y = {}) => { const o = { ...x }; for (const k in y) o[k] = Math.max(o[k] || 0, y[k]); return o; };
    r.k = max(a.k, b.k); r.p = max(a.p, b.p); r.r = { ...a.r, ...b.r }; if (a.g || b.g) r.g = max(a.g, b.g); r.l = !b.l || a.l?.maj >= b.l.maj ? a.l : b.l; if (!r.l) delete r.l; r.b = max(a.b, b.b); r.w = { ...b.w, ...a.w }; r.c = { ...a.c };
    for (const j in b.c) r.c[j] = max(a.c?.[j], b.c[j]);
    for (const [id, y] of Object.entries(b.q || {})) { const x = r.q[id]; if (!x || y[0] + y[1] > x[0] + x[1]) r.q[id] = y; }
    for (const [j, y] of Object.entries(b.d || {})) { const x = { ...r.d[j] }; for (const k in y) if (!x[k] || rang(y[k]) > rang(x[k])) x[k] = y[k]; r.d[j] = x; }
    return r;
  }
  // Au-delà d'une semaine, on ne garde que le score.
  function alleger(e, j) { for (const k in e.c) if (k < j - 7) delete e.c[k]; for (const k in e.d) if (k < j - 7) for (const c in e.d[k]) { const z = e.d[k][c]; if (z.t === undefined) { if (fini(z)) e.d[k][c] = { s: points(z), t: z.q.length, n: z.n, r: 1 }; else delete e.d[k][c]; } } }

  // ---- Le jeu ----
  // e.k : km gagnés par jour (voyage et ligue) ; e.p : km dépensés en bonus par jour ; e.w : timbres ('hist2' = histoire, intermédiaire) ; e.c : compteurs du jour ; e.b : records
  const GAINS = { niveau: [0, 10, 20, 30, 40], enchainement: 5, enchainementMax: 25, sansFaute: 100, timbre: 150, mission: 100, page: 300 };
  const MISSIONS = {
    bonnes: [30, 'Donner 30 bonnes réponses'], combo: [6, 'Enchaîner 6 bonnes réponses'], quiz: [3, 'Terminer 3 quiz'],
    timbre: [1, 'Gagner un nouveau timbre'], libre: [1, 'Jouer une catégorie au choix'], dur: [1, 'Terminer un quiz en difficile ou en expert'], let: [1, 'Terminer la lettre du jour']
  };
  const missionsDu = j => { const g = melange(['timbre', 'libre', 'dur', 'let'], 'm' + j); return ['bonnes', hash('n' + j) % 2 ? 'combo' : 'quiz', g[0]]; };
  function initialiser(e, j) { // première ouverture avec le jeu : on récompense ce qui a déjà été fait
    for (const k of ['k', 'w', 'c', 'b', 'x', 'p', 'r']) e[k] ||= {};
    if (!e.g) { e.g = {}; decrocher(e); }
    if (!e.b.depart && Object.keys(e.q).length) {
      e.k.avant = Math.max(e.k.avant || 0, Object.values(e.q).reduce((s, x) => s + x[0] * 15, 0)); e.b.depart = 1;
      for (const k in e.d) for (const q of duJour(+k)) { const z = e.d[k][q.cle]; if (fini(z)) { z.r = 1; if (points(z) / (z.t ?? z.q.length) >= .8) e.w[q.t + (z.n || 2)] = 1; } }
    }
  }
  // Badges de catégorie : un par catégorie, avec quatre paliers selon le nombre de questions acquises. e.g : palier obtenu ({ hist: 2 }), jamais repris.
  const PALIERS = [[0, 0, ''], [10, 100, 'Bronze'], [30, 200, 'Argent'], [60, 400, 'Or'], [100, 800, 'Diamant']]; // [questions, km, nom]
  const BADGES = { flag: 'Porte-drapeau', cap: 'Passeport diplomatique', let: 'Cruciverbiste', hist: 'Machine à remonter le temps', geo: 'Boussole', monde: 'Valise bouclée', fr: 'Tour de France', mon: 'Clé de voûte', sci: 'Eurêka', corps: 'Stéthoscope', ani: 'Arche de Noé', nat: 'Main verte', gas: 'Fine bouche', art: 'Coup de pinceau', lit: 'Rat de bibliothèque', lang: 'Langue bien pendue', cin: 'Grand écran', ser: 'Marathon canapé', mus: 'Oreille absolue', spo: 'Tour d\'honneur', bd: 'Neuvième art', jeu: 'Dernier niveau', inf: 'Code source', auto: 'Pied au plancher', myt: 'Mont Olympe', mode: 'Haute couture', cul: 'Puits de science', map: 'Rose des vents', foot: 'Ballon rond', ten: 'Balle de match', jo: 'Flamme olympique', civ: 'Pierre de Rosette', mys: 'Nuit de pleine lune', jap: 'Soleil levant', div: 'Cabinet de curiosités', eni: 'Casse-tête', boi: 'Fin palais', esp: 'Tête dans les étoiles', pir: 'Carte au trésor', enq: 'Fin limier' };
  const but = (t, p) => Math.ceil(PALIERS[p][0] * Math.min(1, tailles[t] * .8 / 100)); // paliers réduits dans les petites catégories
  function acquisPar(e) { const r = {}; for (const id in e.q) { const x = parId[id]; if (x && e.q[id][0] && !e.q[id][3]) r[x.t] = (r[x.t] || 0) + 1; } return r; }
  const badge = (e, t, n = acquisPar(e)[t] || 0) => { const p = e.g?.[t] || 0; return { t, nom: BADGES[t], p, n, but: p < 4 ? but(t, p + 1) : 0 }; };
  const nbBadges = e => Object.keys(e.g || {}).length, nbThemes = () => Object.keys(THEMES).length;
  function decrocher(e) { // passe les paliers atteints et renvoie les nouveaux
    const r = [], a = acquisPar(e); for (const t in a) for (let p = (e.g[t] || 0) + 1; p <= 4 && a[t] >= but(t, p); p++) { e.g[t] = p; r.push({ t, p }); } return r;
  }
  const km = e => Object.values(e.k || {}).reduce((a, b) => a + b, 0);
  const gagner = (e, j, n) => { e.k[j] = (e.k[j] || 0) + n; };
  // Bonus : [prix en km, nom, effet court, explication]. Dépenser ne fait reculer ni le voyage ni la ligue.
  const BONUS = {
    moitie: [40, '50/50', 'Retire deux erreurs', 'Deux mauvaises réponses disparaissent.'],
    equipage: [30, 'Équipage', 'Donne son avis', 'Votre équipage imaginaire vote. Il a souvent raison, mais se trompe plus souvent aux niveaux élevés.'],
    lettre: [15, 'Une lettre', 'Dévoile une lettre', 'Dans les quiz par lettre, une lettre du mot apparaît. Utilisable plusieurs fois.'],
    chance: [60, '2e chance', 'Un essai de plus', 'À prendre avant de répondre : une première erreur ne compte pas.'],
    autre: [50, 'Autre question', 'Même niveau', 'La question est remplacée par une autre du même niveau.'],
    vent: [6, 'Vent favorable', '', 'À choisir avant le quiz : les kilomètres de base de chaque bonne réponse sont doublés.'],
    serie: [200, 'Série sauvée', '', 'Si vous avez manqué la journée d\'hier, votre série de jours reprend. Proposé sur l\'accueil.']
  };
  const prixVent = (niv, n) => GAINS.niveau[niv] * n * .6; // rentable à partir de 7 bonnes réponses sur 10
  const solde = e => Math.max(0, km(e) - Object.values(e.p || {}).reduce((a, b) => a + b, 0));
  function depenser(e, j, n) { if (solde(e) < n) return false; e.p ||= {}; e.p[j] = (e.p[j] || 0) + n; return true; }
  // Vote de l'équipage sur les réponses encore en jeu, en pour cent
  function voter(bons, niv, alea = Math.random) {
    const juste = bons.indexOf(true), autres = bons.map((_, i) => i).filter(i => i !== juste), fav = !autres.length || alea() < [0, .95, .88, .78, .68][niv] ? juste : autres[Math.floor(alea() * autres.length)];
    const p = bons.map((_, i) => i === fav ? 0 : 1 + alea()), s = p.reduce((a, b) => a + b, 0), tete = bons.length === 1 ? 100 : 46 + Math.floor(alea() * 26) + (bons.length === 2 ? 8 : 0);
    const r = p.map(x => Math.floor(x / (s || 1) * (100 - tete))); r[fav] = 100 - r.reduce((a, b, i) => i === fav ? a : a + b, 0); return r;
  }
  const compter = (e, j, k, n, max) => { const c = e.c[j] ||= {}; c[k] = max ? Math.max(c[k] || 0, n) : (c[k] || 0) + n; };
  const gainReponse = (niv, suite, vent) => GAINS.niveau[niv] * (vent ? 2 : 1) + Math.min(GAINS.enchainementMax, Math.max(0, suite - 2) * GAINS.enchainement);
  // Fin de quiz : distribue les récompenses et renvoie la liste des lignes à afficher
  function recompenser(e, j, { t, n, z, cle, libre }) {
    const g = [], add = (nom, v) => { gagner(e, j, v); g.push([nom, v]); }, s = points(z), tot = z.q.length;
    compter(e, j, 'quiz', 1); if (libre && t) compter(e, j, 'libre', 1); if (t && n >= 3) compter(e, j, 'dur', 1); if (cle === 'let') compter(e, j, 'let', 1);
    let timbre = null;
    if (s === tot && tot >= 10) { add('Sans-faute', GAINS.sansFaute); e.b.sf = (e.b.sf || 0) + 1; }
    if (t && s / tot >= .8 && !e.w[t + n]) { e.w[t + n] = 1; timbre = { t, n }; compter(e, j, 'timbre', 1); add('Nouveau timbre', GAINS.timbre); }
    if (cle && duJour(j).every(q => fini(e.d[j]?.[q.cle])) && !e.c[j].page) { compter(e, j, 'page', 1); add('Les sept quiz du jour', GAINS.page); }
    const badges = decrocher(e); for (const { t, p } of badges) add(`Badge ${BADGES[t]}, ${PALIERS[p][2].toLowerCase()}`, PALIERS[p][1]);
    for (const m of missionsDu(j)) if ((e.c[j][m] || 0) >= MISSIONS[m][0] && !e.c[j]['ok_' + m]) { compter(e, j, 'ok_' + m, 1); add('Mission : ' + MISSIONS[m][1].toLowerCase(), GAINS.mission); }
    e.b.serie = Math.max(e.b.serie || 0, serie(e, j));
    return { gains: g, timbre, badges };
  }
  const bonnes = e => Object.values(e.q).reduce((s, x) => s + x[0], 0);
  // Trophées : [nom, description, valeur actuelle, but]
  const trophees = e => [
    ['Premier timbre', 'Gagner un timbre', Object.keys(e.w).length, 1], ['Philatéliste', 'Réunir 15 timbres', Object.keys(e.w).length, 15], ['Album complet', `Réunir les ${nbThemes() * 4} timbres`, Object.keys(e.w).length, nbThemes() * 4],
    ['Touche-à-tout', 'Obtenir 10 badges de catégorie', nbBadges(e), 10], ['Tableau complet', `Obtenir les ${nbThemes()} badges`, nbBadges(e), nbThemes()],
    ['Une semaine', '7 jours de suite', e.b.serie || 0, 7], ['Un mois', '30 jours de suite', e.b.serie || 0, 30], ['Imperturbable', '10 bonnes réponses à la suite', e.b.combo || 0, 10],
    ['Inarrêtable', '25 bonnes réponses à la suite', e.b.combo || 0, 25], ['Sans-faute', 'Réussir un quiz parfait', e.b.sf || 0, 1], ['Perfectionniste', '10 quiz parfaits', e.b.sf || 0, 10],
    ['Érudit', '500 bonnes réponses', bonnes(e), 500], ['Encyclopédie', '3 000 bonnes réponses', bonnes(e), 3000], ['Vexillologue', '100 drapeaux acquis', duTheme('flag').filter(x => e.q[x.id]?.[0] && !e.q[x.id][3]).length, 100]];


  return { BONUS, prixVent, solde, depenser, voter, sauvable, PALIERS, BADGES, badge, acquisPar, nbBadges, decrocher, GAINS, MISSIONS, missionsDu, initialiser, km, gagner, compter, gainReponse, recompenser, trophees, bonnes, THEMES, NIVEAUX, LETTRES, charger, jour, date, hash, melange, lettreDu, duTheme, duJour, choisir, choisirJour, remplacer, question, juste, verifier, ecart, nbThemes, noter, aRevoir, enCours, fini, points, faits, serie, fusion, alleger, norm };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
