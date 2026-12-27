// Ligue entre amis : règles du jeu et accès aux données. Aucun accès à la page, donc réutilisable tel quel dans l'app mobile.
//
// Fiche d'un joueur, telle que la renvoie la fonction mes_ligues de supabase/schema.sql :
//   { id, p: pseudo, b: ballon, a: équipement du ballon, grade (g) et série de jours (s), l: [codes des ligues communes], c: { code: nom }, s: { semaine: km }, n: badges }
// Le plafond quotidien et le calcul des km sont appliqués par le serveur.
const Ligue = (() => {
  const PLAFOND = 3000; // km retenus par jour : la régularité l'emporte sur les longues séances
  const BALLONS = [['#d8391f', '#ffc933', 'Rouge et jaune'], ['#1b6e9c', '#fffefa', 'Bleu et blanc'], ['#1f7a54', '#ffd48a', 'Vert et sable'], ['#7b3a78', '#ffb3c7', 'Prune et rose'], ['#17323e', '#7fdbe0', 'Nuit et turquoise'], ['#e8791c', '#fff3d3', 'Orange et crème'],
    // Les suivants s'achètent à la boutique : [couleur, couleur, nom, prix]
    ['#ff7c9c', '#fff3d3', 'Bonbon', 500], ['#5aa9d6', '#ffe9a8', 'Plein ciel', 500], ['#8bbf4d', '#2f5d34', 'Prairie', 700], ['#c9503c', '#7fdbe0', 'Corail et lagon', 900], ['#3d3a6b', '#ffc933', 'Nuit étoilée', 1200],
    ['#111820', '#fffefa', 'Noir et blanc', 1500], ['#7a1f2b', '#e7b768', 'Grenat et or', 2000], ['#2b8c84', '#ff9d6b', 'Menthe et abricot', 2000], ['#5b2d8c', '#59e0c5', 'Aurore boréale', 3000], ['#c99a2e', '#fff6d6', 'Tout en or', 6000]];
  const semaine = j => Math.floor((j - 4) / 7), lundi = s => s * 7 + 4; // le jour 4 (5 janvier 1970) était un lundi
  const lireCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const texte = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  // Une fiche vient d'un autre joueur : on ne garde que ce qui a la forme attendue.
  function verifier(f) {
    const s = {}, c = {}; for (const k in f.s || {}) if (Number.isFinite(f.s[k])) s[k] = Math.max(0, Math.min(PLAFOND * 7, f.s[k]));
    for (const k in f.c || {}) if (lireCode(k) === k) c[k] = texte(f.c[k], 30);
    const a = {}; for (const k of ['t', 'n', 'd', 'c', 'g', 's']) if (Number.isInteger(f.a?.[k])) a[k] = f.a[k];
    return { id: String(f.id), a, p: texte(f.p, 20) || 'Sans nom', b: BALLONS[f.b] ? +f.b : 0, l: Array.isArray(f.l) ? f.l.map(lireCode) : [], c, s, n: Number.isFinite(f.n) ? f.n : 0 };
  }
  const nomDe = (F, c) => F.find(f => f.c[c])?.c[c];
  // Classement d'une ligue pour une semaine ; à égalité, même rang.
  function classement(F, c, s) {
    const a = F.filter(f => f.l.includes(c)).map(f => ({ ...f, km: f.s[s] || 0 })).sort((x, y) => y.km - x.km || x.p.localeCompare(y.p));
    a.forEach((x, i) => { x.rang = i && a[i - 1].km === x.km ? a[i - 1].rang : i + 1; }); return a;
  }
  // Petits mots tout faits : seul leur numéro est envoyé. N'ajouter qu'à la fin.
  const MOTS = ['Bravo !', 'Bien joué !', 'Je te rattrape !', 'Revanche ?', 'Attention derrière toi !', 'Bon vent !', 'On ne lâche rien !', 'Chapeau bas !', 'Réveille-toi, la course continue !', 'Trop fort !', 'C\'était serré !', 'À demain !'];
  const PRIMES = { rang: [0, 500, 300, 150], objectif: 300, defi: 100, direct: 100, epreuve: 100 }; // en km de voyage
  const objectif = n => 4000 * n; // km à réunir ensemble dans la semaine, selon le nombre de membres
  // Compare deux résultats { b: bonnes réponses, d: durée } : le plus de bonnes réponses, puis le plus rapide
  const comparer = (x, y) => y.b - x.b || x.d - y.d;
  // Issue d'un duel pour un joueur : 1 gagné, 0 égalité, -1 perdu, null pas encore terminé
  function issue(d, moi) {
    const a = d.r.find(r => r.j === moi), b = d.r.find(r => r.j !== moi); if (!d.c || !a || !b || a.b === undefined || b.b === undefined) return null;
    return -Math.sign(comparer(a, b));
  }
  const fini = d => d.c ? d.r.length > 1 : !d.ouvert, finDe = d => Math.max(0, ...d.r.map(r => r.quand));
  const duree = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`; };
  return { MOTS, PRIMES, objectif, comparer, issue, fini, finDe, duree, PLAFOND, BALLONS, semaine, lundi, lireCode, texte, verifier, nomDe, classement };
})();
if (typeof module !== 'undefined') module.exports = Ligue;
