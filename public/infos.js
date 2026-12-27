// Bulles d'information : premières phrases de l'article de Wikipédia sur un sujet. Rien n'est envoyé tant que le joueur ne touche pas une bulle.
const Infos = (() => {
  const vus = new Map(), API = 'https://fr.wikipedia.org/w/api.php?', nu = s => s.replace(/^(près d[eu] |vers |environ |dans |à )/i, '').replace(/^(les?|la|une?|des?|du|en|aux?) |^l['’]/i, '').replace(/[«»]/g, '').trim();
  const VIDES = new Set('reliez chaque ordre plus ancien récent petit grand première quel quelle quels quelles dans avec pour cette est-il est-elle sont sur une des les qui que dont par aux son ses leur combien comment appelle-t-on été est-ce'.split(' '));
  async function demander(p) {
    const r = await fetch(API + new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, origin: '*', prop: 'extracts|info|pageprops', inprop: 'url', ppprop: 'disambiguation', exintro: 1, explaintext: 1, exlimit: 'max', redirects: 1, ...p }));
    if (!r.ok) throw r.status; return ((await r.json()).query?.pages || []).filter(x => x.extract && !x.missing && !x.pageprops).sort((a, b) => (a.index || 0) - (b.index || 0));
  }
  const court = t => { t = t.replace(/\s+/g, ' ').replace(/ \(\s*\)/g, ''); if (t.length < 420) return t; const c = t.slice(0, 420), i = c.lastIndexOf('. '); return i > 160 ? c.slice(0, i + 1) : c.slice(0, c.lastIndexOf(' ')) + '…'; };
  const mots = s => s.toLowerCase().replace(/[^\p{L}\d-]+/gu, ' ').split(' ').filter(m => m.length > 3 && !VIDES.has(m));
  // L'article qui porte ce nom s'il parle bien de la question, sinon le meilleur résultat de recherche
  async function chercher(sujet, question) {
    const cle = sujet + '|' + question; if (vus.has(cle)) return vus.get(cle);
    const s = nu(sujet), titre = s[0].toUpperCase() + s.slice(1), Q = mots(question), note = x => Q.filter(m => x.extract.toLowerCase().includes(m.slice(0, 6))).length;
    const chiffre = /^[\d\s.,]+/.test(s), exact = chiffre ? [] : await demander({ titles: titre });
    let x = exact[0]; if (!x || !note(x)) { const l = await demander({ generator: 'search', gsrsearch: (chiffre ? '' : s + ' ') + Q.slice(0, 6).join(' '), gsrlimit: 3 }); x = x && !(l[0] && note(l[0]) > 1 && l[0].title.toLowerCase().includes(s.toLowerCase())) ? x : l[0] || (chiffre ? null : (await demander({ generator: 'search', gsrsearch: s, gsrlimit: 1 }))[0]); }
    const r = x ? { titre: x.title, texte: court(x.extract), lien: x.fullurl } : null; vus.set(cle, r); return r;
  }
  return { chercher };
})();
