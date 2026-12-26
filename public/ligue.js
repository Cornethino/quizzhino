// Ligue entre amis : règles du jeu et accès aux données. Aucun accès à la page, donc réutilisable tel quel dans l'app mobile.
//
// Fiche d'un joueur, telle que la renvoie la fonction mes_ligues de supabase/schema.sql :
//   { id, p: pseudo, b: ballon, l: [codes des ligues communes], c: { code: nom }, s: { semaine: km }, n: badges }
// Le plafond quotidien et le calcul des km sont appliqués par le serveur.
const Ligue = (() => {
  const PLAFOND = 3000; // km retenus par jour : la régularité l'emporte sur les longues séances
  const BALLONS = [['#d8391f', '#ffc933', 'Rouge et jaune'], ['#1b6e9c', '#fffefa', 'Bleu et blanc'], ['#1f7a54', '#ffd48a', 'Vert et sable'], ['#7b3a78', '#ffb3c7', 'Prune et rose'], ['#17323e', '#7fdbe0', 'Nuit et turquoise'], ['#e8791c', '#fff3d3', 'Orange et crème']];
  const semaine = j => Math.floor((j - 4) / 7), lundi = s => s * 7 + 4; // le jour 4 (5 janvier 1970) était un lundi
  const lireCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const texte = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  // Une fiche vient d'un autre joueur : on ne garde que ce qui a la forme attendue.
  function verifier(f) {
    const s = {}, c = {}; for (const k in f.s || {}) if (Number.isFinite(f.s[k])) s[k] = Math.max(0, Math.min(PLAFOND * 7, f.s[k]));
    for (const k in f.c || {}) if (lireCode(k) === k) c[k] = texte(f.c[k], 30);
    return { id: String(f.id), p: texte(f.p, 20) || 'Sans nom', b: BALLONS[f.b] ? +f.b : 0, l: Array.isArray(f.l) ? f.l.map(lireCode) : [], c, s, n: Number.isFinite(f.n) ? f.n : 0 };
  }
  const nomDe = (F, c) => F.find(f => f.c[c])?.c[c];
  // Classement d'une ligue pour une semaine ; à égalité, même rang.
  function classement(F, c, s) {
    const a = F.filter(f => f.l.includes(c)).map(f => ({ ...f, km: f.s[s] || 0 })).sort((x, y) => y.km - x.km || x.p.localeCompare(y.p));
    a.forEach((x, i) => { x.rang = i && a[i - 1].km === x.km ? a[i - 1].rang : i + 1; }); return a;
  }
  return { PLAFOND, BALLONS, semaine, lundi, lireCode, texte, verifier, nomDe, classement };
})();
if (typeof module !== 'undefined') module.exports = Ligue;
