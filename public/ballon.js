// La montgolfière et son équipement : dessins et catalogue de la boutique.
// Un équipement est { t: toile, n: nacelle, d: décoration, c: compagnon }, chaque nombre étant une place dans le catalogue. 0 = modèle d'origine.
const Ballon = (() => {
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), ph = (d, f, plus = '') => `<path d="${d}" fill="${f}" ${plus}/>`, ro = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const ENV = 'M50 3C20 3 5 25 5 47c0 23 23 37 35 54h20c12-17 35-31 35-54C95 25 80 3 50 3z';
  const etoile = (x, y, r) => `<path class="b2" d="M${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * i / 5 - Math.PI / 2, k = i % 2 ? r * .45 : r; return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; }).join('L')}z"/>`;
  const grille = (dx, dy, f) => rep(9, l => rep(8, c => f(c * dx + (l % 2 ? dx / 2 : 0) - 2, l * dy + 6)));
  const TOILES = [
    ['Rayures', 0], ['Bandes', 600, rep(4, i => `<rect x="0" y="${14 + i * 24}" width="100" height="12" class="b2"/>`)],
    ['Pois', 900, grille(20, 13, (x, y) => `<circle cx="${x}" cy="${y}" r="4.500" class="b2"/>`)],
    ['Damier', 1200, rep(8, l => rep(4, c => `<rect x="${c * 28 + (l % 2) * 14 - 6}" y="${l * 14 + 1}" width="14" height="14" class="b2"/>`))],
    ['Chevrons', 1500, rep(5, i => `<path d="M-2 ${22 + i * 22}l13-13 13 13 13-13 13 13 13-13 13 13 13-13 13 13" class="b2s"/>`)],
    ['Losanges', 1800, grille(24, 16, (x, y) => `<path d="M${x} ${y - 13}l9 13-9 13-9-13z" class="b2"/>`)],
    ['Vagues', 2200, rep(5, i => `<path d="M-4 ${18 + i * 20}q9-12 18 0t18 0 18 0 18 0 18 0 18 0" class="b2s"/>`)],
    ['Soleil levant', 2800, rep(9, i => { const a = i * 40 * Math.PI / 180, b = a + .35, q = x => `${(50 + 90 * Math.cos(x)).toFixed(1)} ${(52 + 90 * Math.sin(x)).toFixed(1)}`; return `<path d="M50 52L${q(a)}L${q(b)}z" class="b2"/>`; }) + '<circle cx="50" cy="52" r="14" class="b2"/>'],
    ['Cœurs', 3200, grille(24, 18, (x, y) => `<path d="M${x} ${y + 6}l-7-7a4 4 0 0 1 7-4 4 4 0 0 1 7 4z" class="b2"/>`)],
    ['Étoiles', 4000, etoile(50, 40, 17) + etoile(20, 34, 8) + etoile(80, 34, 8) + etoile(32, 66, 7) + etoile(68, 66, 7) + etoile(50, 84, 6) + etoile(50, 12, 6)],
    ['Clair de lune', 5000, '<path d="M58 18a27 27 0 1 0 14 44 22 22 0 1 1-14-44z" class="b2"/>' + etoile(70, 32, 6) + etoile(82, 52, 5) + etoile(60, 46, 4) + etoile(18, 24, 4) + etoile(48, 84, 5)]
  ];
  const NACELLES = [
    ['Osier', 0, '<path d="M40 115h20l-2 14q-8 3-16 0z" class="b3"/>'],
    ['Osier fleuri', 700, '<path d="M40 115h20l-2 14q-8 3-16 0z" class="b3"/>' + [[40, '#ffb3c7'], [45, '#fffefa'], [50, '#ffc933'], [55, '#fffefa'], [60, '#ffb3c7']].map(([x, f]) => ro(x, 115.5, 2.8, f)).join('')],
    ['Tonneau', 1000, ph('M41 114h18q4 8 0 16H41q-4-8 0-16z', '#9a5a2b') + ph('M40 117.500h20v2H40zM40 125h20v2H40z', '#3d4a52')],
    ['Barque', 1600, ph('M31 115q19 6 38 0-3 13-10 15H41q-7-2-10-15z', '#1b6e9c') + ph('M31 115q19 6 38 0l-1 4q-18 5-36 0z', '#fffefa')],
    ['Citrouille', 2200, '<ellipse cx="50" cy="122" rx="13" ry="9" fill="#e8791c"/><ellipse cx="50" cy="122" rx="6" ry="9" fill="#f29a3f"/>' + ph('M49 110h3v5h-3z', '#1f7a54')],
    ['Nautile', 3000, ro(50, 122, 10, '#b4703a') + ro(50, 122, 6.5, '#e7b768') + ro(50, 122, 4.5, '#7fdbe0') + ph('M44 113.500h12v-3H44z', '#8a5128')],
    ['Carrosse', 4200, ph('M36 114h28q3 9-4 14H40q-7-5-4-14z', '#e0a81e') + ph('M42 117h6v6h-6zM52 117h6v6h-6z', '#fff3d3') + ro(41, 130, 3.6, '#8a5128') + ro(59, 130, 3.6, '#8a5128')],
    ['Fusée', 6000, ph('M42 113h16v12q-3 5-8 5t-8-5z', '#dfe7ea') + ph('M42 118l-6 11 7-2zM58 118l6 11-7-2z', '#d0331f') + ro(50, 119, 3.4, '#1b6e9c') + ph('M46 130h8l-4 9z', '#ffc933')]
  ];
  const DECOS = [
    ['Aucune', 0, ''],
    ['Fanions', 500, `<path d="M11 66q39 26 78 0" fill="none" stroke="#5a3216"/>` + rep(7, i => { const x = 16 + i * 11.3, y = 67.5 + 11 * Math.sin((x - 11) / 78 * Math.PI); return ph(`M${x - 4} ${y - 1}h8l-4 9z`, ['#fffefa', '#ffc933', '#1f7a54'][i % 3]); })],
    ['Rubans', 800, '<path d="M39 104q-9 8-5 15t-6 13M61 104q9 8 5 15t6 13" fill="none" stroke="#ff7c9c" stroke-width="3" stroke-linecap="round"/>'],
    ['Petit drapeau', 1000, ph('M49 4v-17h2V4z', '#5a3216') + ph('M51-13l15 4-15 5z', '#d0331f')],
    ['Lanternes', 1500, '<path d="M41 103L29 109M59 103l12 6" stroke="#5a3216" fill="none"/>' + [29, 71].map(x => `<rect x="${x - 4}" y="109" width="8" height="11" rx="3" fill="#ffc933" stroke="#b3240f" stroke-width="1.500"/>`).join('')],
    ['Guirlande lumineuse', 2200, '<path d="M8 58q42 34 84 0M14 32q36 20 72 0" fill="none" stroke="#3d2412" stroke-width=".8"/>' + rep(8, i => ro(12 + i * 10.8, 60 + 14.5 * Math.sin((i * 10.8 + 4) / 84 * Math.PI), 2.6, ['#fff3a8', '#ff9d8c', '#9fe7ff'][i % 3])) + rep(6, i => ro(20 + i * 12, 34 + 8 * Math.sin((i * 12 + 6) / 72 * Math.PI), 2.4, ['#9fe7ff', '#fff3a8', '#ff9d8c'][i % 3]))],
    ['Hélices', 3000, '<path d="M40 121H28M60 121h12" stroke="#3d4a52" stroke-width="2"/>' + [27, 73].map(x => `<ellipse cx="${x}" cy="114" rx="2.200" ry="7" fill="#8fa3ad"/><ellipse cx="${x}" cy="128" rx="2.200" ry="7" fill="#8fa3ad"/>${ro(x, 121, 2.6, '#3d4a52')}`).join('')],
    ['Couronne', 4500, ph('M36 9l-3-16 9 7 8-11 8 11 9-7-3 16q-14-7-28 0z', '#ffc933') + ro(50, -2, 2.2, '#d0331f')],
    ['Ailes', 6500, ph('M12 58q-18-4-26-22 2 30 16 40 14 8 26 2z', '#fffefa') + ph('M88 58q18-4 26-22-2 30-16 40-14 8-26 2z', '#fffefa') + '<path d="M-6 52q8 12 22 14M-1 64q8 7 18 7M106 52q-8 12-22 14M101 64q-8 7-18 7" fill="none" stroke="#9fb7bf" stroke-width="1.500"/>']
  ];
  const tete = (f, plus) => ro(50, 110, 5.6, f) + plus, yeux = '<circle cx="48" cy="109.500" r=".9" fill="#1c1410"/><circle cx="52" cy="109.500" r=".9" fill="#1c1410"/>';
  const COMPAGNONS = [
    ['Aucun', 0, ''],
    ['Chat', 1200, tete('#f0a04b', ph('M44.500 108l.5-7 4 3.500zM55.500 108l-.5-7-4 3.500z', '#f0a04b') + yeux + ph('M49 111.500h2l-1 1.200z', '#b3240f'))],
    ['Perroquet', 1800, tete('#1f9d5c', ph('M47 105q0-5 5-6-1 3 0 6z', '#d0331f') + yeux + ph('M53 110q6 0 4 5-3 0-4-2z', '#ffc933'))],
    ['Renard', 2400, ph('M42.500 101l6 3.500h3l6-3.500-1 9-6.500 6.500-6.500-6.500z', '#d9601e') + ph('M44 110.500l6 5.500 6-5.500-3.500 1-2.500 2-2.500-2z', '#fffefa') + yeux + ro(50, 115, 1, '#1c1410')],
    ['Pingouin', 2800, tete('#22313a', '<ellipse cx="50" cy="111.500" rx="3.800" ry="3.600" fill="#fffefa"/>' + yeux + ph('M48.500 111h3l-1.500 2.200z', '#f29a3f'))],
    ['Hibou', 3300, tete('#8a5a34', ph('M44.500 107l0-5 4 2.500zM55.500 107l0-5-4 2.500z', '#8a5a34') + ro(47.7, 109.5, 2.3, '#fff3d3') + ro(52.3, 109.5, 2.3, '#fff3d3') + yeux + ph('M49 111.500h2l-1 2z', '#ffc933'))],
    ['Panda', 4000, ro(45, 105.5, 2.3, '#22313a') + ro(55, 105.5, 2.3, '#22313a') + tete('#fffefa', '<ellipse cx="47.500" cy="109.700" rx="1.800" ry="2.200" fill="#22313a"/><ellipse cx="52.500" cy="109.700" rx="1.800" ry="2.200" fill="#22313a"/>' + ro(47.6, 109.5, .7, '#fff') + ro(52.4, 109.5, .7, '#fff') + ro(50, 112.5, .9, '#22313a'))],
    ['Dragon', 8000, ph('M45 106l-3-7 6 4zM55 106l3-7-6 4z', '#ffc933') + tete('#3f8f5f', ph('M48.500 104.500l1.500-4 1.500 4z', '#ffc933') + yeux + '<path d="M47.500 112.500q2.500 1.600 5 0" stroke="#17324a" stroke-width=".8" fill="none"/>') + ph('M56 112q5-1 8 2-4 0-5 2-2-1-3-4z', '#ff8a3c')]
  ];
  const RAYONS = { t: ['Toiles', TOILES], n: ['Nacelles', NACELLES], d: ['Décorations', DECOS], c: ['Compagnons', COMPAGNONS] };
  // Améliorations : cinq niveaux. Elles agissent sur le voyage, jamais sur la ligue.
  const NIVEAUX = [0, 1000, 2500, 5000, 9000, 15000];
  const AMELIORATIONS = {
    bru: ['Brûleur', n => `+${n * 4} % de kilomètres à la fin de chaque partie`], sou: ['Soute', n => `+${n * 20} % dans le coffre du jour`], lon: ['Longue-vue', n => `+${n * 40} km à chaque nouvelle étape`]
  };
  const choisi = (k, i) => RAYONS[k][1][i] || RAYONS[k][1][0];
  // Contenu du dessin, dans un cadre de 100 × 134. La découpe « env » est définie une fois pour toutes dans index.html.
  function dessin(o = {}) {
    const raye = '<path d="M50 3C36 3 27 25 27 47c0 23 12 37 17 54h12c5-17 17-31 17-54C73 25 64 3 50 3z" class="b2"/><path d="M50 3c-6 0-9 22-9 44 0 23 5 37 7 54h4c2-17 7-31 7-54 0-22-3-44-9-44z" class="b1"/>', t = choisi('t', o.t);
    return `<path d="${ENV}" class="b1"/>${t[2] ? `<g clip-path="url(#env)">${t[2]}</g>` : raye}<path d="M50 3c30 0 45 22 45 44 0 23-23 37-35 54h-7c14-22 27-32 27-56C80 28 70 10 50 3z" class="b4"/><path d="M41 101l2 15M59 101l-2 15" class="b5"/>${choisi('c', o.c)[2]}${choisi('n', o.n)[2]}${choisi('d', o.d)[2]}`;
  }
  // pres : seulement la nacelle, vue de près
  const svg = (o, pres) => `<svg class="ballon${pres ? ' pres' : ''}" viewBox="${pres ? '26 92 48 44' : '0 0 100 134'}" aria-hidden="true">${dessin(o)}</svg>`;
  return { ENV, RAYONS, AMELIORATIONS, NIVEAUX, dessin, svg };
})();
if (typeof module !== 'undefined') module.exports = Ballon;
