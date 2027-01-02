// Calculs des TP du Pr Philippe Fortemps (rubrique « TP en vidéo ») : chaque valeur affichée ou lue dans une leçon
// vient d'ici, jamais d'un texte écrit à la main. verif/test_tp.mjs confronte ces calculs aux slides et aux énoncés.
//   GRAPHE : analyse de réseaux sociaux (TP1, SNA) : degrés, distances, centralités, clustering, communautés, liens.
//   STATS  : covariance, corrélation, matrice de précision, corrélation partielle (réseaux de symptômes).
//   CSP    : programmation par contraintes (TP2) : backtracking, forward checking, MAC, filtrage, petits solveurs.
(function (global) {
  const round = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
  const fmt = (x, d = 3) => Number.isInteger(x) ? String(x) : String(round(x, d)).replace('.', ',');

  // =====================================================================
  // GRAPHE
  // =====================================================================
  function make(nodes, edges, { directed = false, pos = null, title = '' } = {}) {
    const adj = new Map(nodes.map(v => [v, new Map()])), inn = new Map(nodes.map(v => [v, new Map()]));
    const E = [];
    for (const [u, v, w = 1] of edges) {
      E.push([u, v, w]);
      adj.get(u).set(v, w); inn.get(v).set(u, w);
      if (!directed) { adj.get(v).set(u, w); inn.get(u).set(v, w); }
    }
    return { nodes: nodes.slice(), edges: E, directed, adj, inn, pos, title };
  }
  const without = (g, { node = null, edge = null } = {}) => make(g.nodes.filter(v => v !== node),
    g.edges.filter(([u, v]) => u !== node && v !== node && !(edge && ((u === edge[0] && v === edge[1]) || (!g.directed && u === edge[1] && v === edge[0])))),
    { directed: g.directed, pos: g.pos, title: g.title });
  const nb = (g, u) => [...g.adj.get(u).keys()].filter(v => v !== u);
  // Degré : une boucle compte deux fois (convention de NetworkX, reprise par l'aide-mémoire)
  const degree = (g, u) => g.directed ? g.adj.get(u).size + g.inn.get(u).size : nb(g, u).length + (g.adj.get(u).has(u) ? 2 : 0);
  const outDeg = (g, u) => g.adj.get(u).size, inDeg = (g, u) => g.inn.get(u).size;
  const m = g => g.edges.length;
  const mmax = g => { const n = g.nodes.length; return g.directed ? n * (n - 1) : n * (n - 1) / 2; };
  const density = g => g.edges.filter(([u, v]) => u !== v).length / mmax(g);
  const reciprocity = g => { if (!g.directed) return 1; const S = new Set(g.edges.map(([u, v]) => u + '>' + v)); return g.edges.filter(([u, v]) => S.has(v + '>' + u)).length / g.edges.length; };
  function bfs(g, s) { const d = new Map([[s, 0]]), q = [s]; while (q.length) { const u = q.shift(); for (const v of g.adj.get(u).keys()) if (!d.has(v)) { d.set(v, d.get(u) + 1); q.push(v); } } return d; }
  const dist = (g, u, v) => { const d = bfs(g, u).get(v); return d == null ? Infinity : d; };
  const ecc = (g, u) => { const d = bfs(g, u); return d.size < g.nodes.length ? Infinity : Math.max(...d.values()); };
  const diameter = g => Math.max(...g.nodes.map(u => ecc(g, u)));
  const radius = g => Math.min(...g.nodes.map(u => ecc(g, u)));
  const center = g => { const r = radius(g); return g.nodes.filter(u => ecc(g, u) === r); };
  const periphery = g => { const D = diameter(g); return g.nodes.filter(u => ecc(g, u) === D); };
  const avgDist = g => { let s = 0, n = g.nodes.length; for (const u of g.nodes) for (const [v, d] of bfs(g, u)) if (v !== u) s += d; return s / (n * (n - 1)); };
  // Proximité : (n−1) / somme des distances (graphe connexe) ; harmonique : moyenne des 1/d (1/∞ = 0)
  const closeness = (g, u) => { const d = bfs(g, u), n = g.nodes.length; const r = d.size - 1, tot = [...d.values()].reduce((a, b) => a + b, 0); return tot ? (r / tot) * (r / (n - 1)) : 0; };
  const harmonic = (g, u) => { const d = bfs(g, u); let s = 0; for (const [v, x] of d) if (v !== u) s += 1 / x; return s / (g.nodes.length - 1); };
  // Intermédiarité (Brandes), non normalisée ; graphe non orienté : chaque paire {j, k} comptée une fois
  function brandes(g) {
    const Cb = new Map(g.nodes.map(v => [v, 0])), Ce = new Map();
    for (const s of g.nodes) {
      const S = [], P = new Map(g.nodes.map(v => [v, []])), sig = new Map(g.nodes.map(v => [v, 0])), d = new Map(g.nodes.map(v => [v, -1]));
      sig.set(s, 1); d.set(s, 0); const q = [s];
      while (q.length) { const v = q.shift(); S.push(v); for (const w of g.adj.get(v).keys()) { if (w === v) continue; if (d.get(w) < 0) { q.push(w); d.set(w, d.get(v) + 1); } if (d.get(w) === d.get(v) + 1) { sig.set(w, sig.get(w) + sig.get(v)); P.get(w).push(v); } } }
      const dl = new Map(g.nodes.map(v => [v, 0]));
      while (S.length) { const w = S.pop(); for (const v of P.get(w)) { const c = sig.get(v) / sig.get(w) * (1 + dl.get(w)); dl.set(v, dl.get(v) + c); const k = g.directed ? v + '|' + w : [v, w].sort().join('|'); Ce.set(k, (Ce.get(k) || 0) + c); } if (w !== s) Cb.set(w, Cb.get(w) + dl.get(w)); }
    }
    if (!g.directed) { for (const k of Cb.keys()) Cb.set(k, Cb.get(k) / 2); for (const k of Ce.keys()) Ce.set(k, Ce.get(k) / 2); }
    return { nodes: Cb, edges: Ce };
  }
  const betweenness = (g, u) => brandes(g).nodes.get(u);
  // Vecteur propre : itération de la puissance sur A + I (même vecteur propre, convergence garantie), somme = 1
  function eigen(g) {
    let x = new Map(g.nodes.map(v => [v, 1]));
    for (let it = 0; it < 1000; it++) {
      const y = new Map(g.nodes.map(v => [v, x.get(v) + [...g.inn.get(v).keys()].reduce((a, w) => a + x.get(w), 0)]));
      const s = [...y.values()].reduce((a, b) => a + b, 0); for (const k of y.keys()) y.set(k, y.get(k) / s);
      const diff = g.nodes.reduce((a, v) => a + Math.abs(y.get(v) - x.get(v)), 0); x = y; if (diff < 1e-12) break;
    }
    return x;
  }
  function pagerank(g, a = 0.85) {
    const n = g.nodes.length; let p = new Map(g.nodes.map(v => [v, 1 / n]));
    const wout = v => [...g.adj.get(v).values()].reduce((s, w) => s + w, 0);
    for (let it = 0; it < 200; it++) {
      const q = new Map(g.nodes.map(v => [v, (1 - a) / n]));
      const sink = g.nodes.filter(v => !wout(v)).reduce((s, v) => s + p.get(v), 0);
      for (const v of g.nodes) { q.set(v, q.get(v) + a * sink / n); for (const [w, x] of g.adj.get(v)) q.set(w, q.get(w) + a * p.get(v) * x / wout(v)); }
      p = q;
    }
    return p;
  }
  // Clustering local : 2 e_i / (k_i (k_i − 1)) ; triangles : tr(A³)/6 ; transitivité : 3 × triangles / triplets connexes
  const linksAmong = (g, S) => { let e = 0; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (g.adj.get(S[i]).has(S[j])) e++; return e; };
  const clustering = (g, u) => { const N = nb(g, u), k = N.length; return k < 2 ? 0 : 2 * linksAmong(g, N) / (k * (k - 1)); };
  const clusterDetail = (g, u) => { const N = nb(g, u), k = N.length; return { k, e: linksAmong(g, N), possible: k * (k - 1) / 2 }; };
  const avgClustering = g => g.nodes.reduce((s, u) => s + clustering(g, u), 0) / g.nodes.length;
  function triangles(g) { const V = g.nodes, A = V.map(a => V.map(b => a !== b && g.adj.get(a).has(b) ? 1 : 0)); let tr = 0; for (let i = 0; i < V.length; i++) for (let j = 0; j < V.length; j++) if (A[i][j]) for (let k = 0; k < V.length; k++) tr += A[j][k] * A[k][i]; return tr / 6; }
  const triples = g => g.nodes.reduce((s, u) => { const k = nb(g, u).length; return s + k * (k - 1) / 2; }, 0);
  const transitivity = g => 3 * triangles(g) / triples(g);
  function components(g) { const seen = new Set(), out = []; for (const s of g.nodes) if (!seen.has(s)) { const d = bfs(g, s); const c = [...d.keys()]; c.forEach(v => seen.add(v)); out.push(c); } return out; }
  const bridges = g => g.edges.filter(([u, v]) => u !== v && components(without(g, { edge: [u, v] })).length > components(g).length).map(([u, v]) => [u, v]);
  const articulations = g => g.nodes.filter(u => components(without(g, { node: u })).length > components(g).length);
  // Modularité de Newman (γ = 1) : Σ_c [ m_c / m − (d_c / 2m)² ]
  function modularity(g, parts) { const M = g.edges.length; let q = 0; for (const c of parts) { const S = new Set(c); const mc = g.edges.filter(([u, v]) => S.has(u) && S.has(v)).length; const dc = c.reduce((s, u) => s + degree(g, u), 0); q += mc / M - (dc / (2 * M)) ** 2; } return q; }
  // Girvan–Newman : retirer l'arête de plus forte intermédiarité jusqu'à couper le graphe
  function girvanNewman(g) {
    const log = []; let h = g; const c0 = components(g).length;
    while (h.edges.length) {
      const Ce = brandes(h).edges; let best = null, bv = -1;
      for (const [k, v] of Ce) if (v > bv + 1e-9) { bv = v; best = k; }
      const [u, v] = best.split('|'); h = without(h, { edge: [u, v] });
      log.push({ edge: [u, v], value: bv, parts: components(h) });
      if (components(h).length > c0) break;
    }
    return log;
  }
  // Propagation d'étiquettes, avec un tirage reproductible (graine) : le résultat dépend de l'ordre, comme le dit la slide
  function labelProp(g, seed = 1) {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const lab = new Map(g.nodes.map(v => [v, v])); let changed = true, rounds = 0;
    while (changed && rounds < 50) {
      changed = false; rounds++;
      const order = g.nodes.slice().sort(() => rnd() - 0.5);
      for (const v of order) { const cnt = new Map(); for (const w of nb(g, v)) cnt.set(lab.get(w), (cnt.get(lab.get(w)) || 0) + 1); if (!cnt.size) continue; const mx = Math.max(...cnt.values()); const best = [...cnt].filter(([, c]) => c === mx).map(([l]) => l); if (!best.includes(lab.get(v))) { lab.set(v, best[Math.floor(rnd() * best.length)]); changed = true; } }
    }
    const groups = new Map(); for (const [v, l] of lab) { if (!groups.has(l)) groups.set(l, []); groups.get(l).push(v); }
    return { parts: [...groups.values()], rounds };
  }
  const common = (g, u, v) => nb(g, u).filter(w => nb(g, v).includes(w));
  const linkScores = (g, u, v) => { const C = common(g, u, v), U = new Set([...nb(g, u), ...nb(g, v)]); return { cn: C.length, jaccard: C.length / U.size, aa: C.reduce((s, w) => s + 1 / Math.log(nb(g, w).length), 0), pa: nb(g, u).length * nb(g, v).length }; };
  const degreeMean = g => g.nodes.reduce((s, u) => s + degree(g, u), 0) / g.nodes.length;

  const GRAPHE = { make, without, nb, degree, outDeg, inDeg, m, mmax, density, reciprocity, bfs, dist, ecc, diameter, radius, center, periphery, avgDist, closeness, harmonic, brandes, betweenness, eigen, pagerank, clustering, clusterDetail, avgClustering, triangles, triples, transitivity, components, bridges, articulations, modularity, girvanNewman, labelProp, common, linkScores, degreeMean };

  // Graphes des slides et de l'aide-mémoire (positions reprises des figures)
  const G = {};
  // Slide 9 (page 5 du PDF) : le même réseau orienté puis non orienté
  const p9 = { a: [60, 60], b: [170, 110], c: [290, 50], d: [290, 170], e: [60, 170], f: [170, 220] };
  G.dir9 = make(['a', 'b', 'c', 'd', 'e', 'f'], [['a', 'b'], ['b', 'c'], ['b', 'd'], ['b', 'f'], ['e', 'b'], ['d', 'b'], ['d', 'f'], ['f', 'b']], { directed: true, pos: p9, title: 'Graphe orienté de la slide' });
  G.und9 = make(['a', 'b', 'c', 'd', 'e', 'f'], [['a', 'b'], ['b', 'c'], ['b', 'd'], ['b', 'f'], ['e', 'b'], ['d', 'f']], { pos: p9, title: 'Graphe non orienté de la slide' });
  // Slides des centralités et du clustering (graphe A–J de la slide 28 ; vérifié : C_C = 1, C_D = 8/15, C_I = 0)
  G.aj = make('ABCDEFGHIJ'.split(''), ['AC', 'CD', 'CF', 'AF', 'AD', 'DF', 'AB', 'BD', 'DG', 'DE', 'BG', 'BE', 'EG', 'FG', 'FH', 'GH', 'HI', 'IJ'].map(e => e.split('')),
    { pos: { A: [40, 70], B: [40, 190], C: [120, 20], D: [120, 130], E: [120, 250], F: [200, 70], G: [200, 190], H: [260, 130], I: [340, 130], J: [420, 130] }, title: 'Le graphe A–J des slides' });
  // Étoile à trois branches (slide 23) : Cb(c) = 3
  G.star = make(['c', 'a', 'b', 'd'], [['c', 'a'], ['c', 'b'], ['c', 'd']], { pos: { c: [150, 110], a: [50, 40], b: [250, 40], d: [150, 220] }, title: 'Étoile à trois branches' });
  // Aide-mémoire : 6 nœuds, une boucle sur 5 ; les degrés et les proximités y sont imprimés
  G.cheat = make(['1', '2', '3', '4', '5', '6'], [['1', '2'], ['1', '6'], ['1', '5'], ['2', '4'], ['2', '3'], ['2', '5'], ['2', '6'], ['6', '5'], ['5', '5'], ['4', '3']],
    { pos: { 1: [60, 60], 2: [190, 120], 3: [320, 60], 4: [320, 190], 5: [60, 200], 6: [130, 250] }, title: 'Le graphe de l’aide-mémoire' });
  // Deux groupes reliés par une seule arête : exemple d'école pour les communautés
  G.deux = make(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], [['A', 'B'], ['A', 'C'], ['B', 'C'], ['C', 'D'], ['B', 'D'], ['D', 'E'], ['E', 'F'], ['E', 'G'], ['F', 'G'], ['F', 'H'], ['G', 'H']],
    { pos: { A: [30, 60], B: [110, 20], C: [110, 110], D: [190, 65], E: [280, 65], F: [360, 20], G: [360, 110], H: [440, 65] }, title: 'Deux groupes et un pont' });
  // Réseau de passes jouet (pour le labo) : 6 joueurs, poids = nombre de passes ; exemple inventé, pas un vrai match
  G.passes = make(['GK', 'DC', 'DD', 'MC', 'AG', 'BU'], [['GK', 'DC', 9], ['DC', 'GK', 4], ['DC', 'DD', 7], ['DD', 'DC', 6], ['DC', 'MC', 11], ['MC', 'DC', 5], ['DD', 'MC', 8], ['MC', 'DD', 3], ['MC', 'AG', 10], ['AG', 'MC', 6], ['MC', 'BU', 7], ['AG', 'BU', 5], ['BU', 'AG', 2], ['GK', 'DD', 3]],
    { directed: true, pos: { GK: [30, 130], DC: [130, 70], DD: [130, 200], MC: [250, 130], AG: [370, 50], BU: [380, 200] }, title: 'Réseau de passes (exemple jouet)' });
  // Australie (TP2) : graphe de contraintes de la carte
  G.aus = make(['WA', 'NT', 'SA', 'Q', 'NSW', 'V', 'T'], [['WA', 'NT'], ['WA', 'SA'], ['NT', 'SA'], ['NT', 'Q'], ['SA', 'Q'], ['SA', 'NSW'], ['SA', 'V'], ['Q', 'NSW'], ['NSW', 'V']],
    { pos: { WA: [40, 110], NT: [150, 40], SA: [170, 150], Q: [280, 60], NSW: [300, 160], V: [250, 240], T: [290, 300] }, title: 'Graphe de contraintes de l’Australie' });

  // =====================================================================
  // STATS : réseaux de symptômes (slides 5 à 7)
  // =====================================================================
  const T = A => A[0].map((_, j) => A.map(r => r[j]));
  const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
  // Σ de la slide : somme des produits des écarts (sans division) ; la corrélation ne dépend pas de ce facteur
  const scatter = A => { const C = T(A), mu = C.map(mean); return C.map((x, i) => C.map((y, j) => x.reduce((s, _, k) => s + (x[k] - mu[i]) * (y[k] - mu[j]), 0))); };
  const corr = S => S.map((r, i) => r.map((v, j) => v / Math.sqrt(S[i][i] * S[j][j])));
  function inverse(M) {
    const n = M.length, A = M.map((r, i) => [...r, ...M.map((_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; for (let k = 0; k < 2 * n; k++) A[c][k] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let k = 0; k < 2 * n; k++) A[r][k] -= f * A[c][k]; } }
    return A.map(r => r.slice(n));
  }
  const partial = Th => Th.map((r, i) => r.map((v, j) => (i === j ? 1 : -v / Math.sqrt(Th[i][i] * Th[j][j]))));
  const SYMPT = [[2, 1, 3], [3, 2, 3], [4, 3, 4], [4, 4, 5], [5, 5, 5]]; // 5 patients × 3 symptômes (slide 5)
  const STATS = { scatter, corr, inverse, partial, SYMPT, symptoms() { const S = scatter(SYMPT), R = corr(S), Th = inverse(S), P = partial(Th); return { A: SYMPT, S, R, Th, P }; } };

  // =====================================================================
  // CSP
  // =====================================================================
  // Reines : x_i = ligne de la reine de la colonne i (convention des slides 75-92)
  const qOk = (i, a, j, b) => a !== b && Math.abs(a - b) !== Math.abs(i - j);
  // Backtracking, forward checking, MAC : un nœud = une affectation tentée ; journal pas à pas pour l'animation
  function queens(n, algo = 'bt') {
    const log = []; let nodes = 0, fails = 0;
    const D0 = Array.from({ length: n }, () => Array.from({ length: n }, (_, k) => k + 1));
    const clone = D => D.map(d => d.slice());
    function revise(D, i, j) { const before = D[i].length; D[i] = D[i].filter(a => D[j].some(b => qOk(i, a, j, b))); return D[i].length !== before; }
    function ac(D, fixed) { const q = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && !fixed.has(i)) q.push([i, j]); while (q.length) { const [i, j] = q.shift(); if (revise(D, i, j)) { if (!D[i].length) return false; for (let k = 0; k < n; k++) if (k !== i && k !== j && !fixed.has(k)) q.push([k, i]); } } return true; }
    function go(k, asg, D) {
      if (k === n) return true;
      for (const v of D[k].slice()) {
        nodes++;
        if (algo === 'bt') {
          const ok = asg.every((a, i) => qOk(i, a, k, v));
          log.push({ k, v, asg: asg.slice(), ok, D: null });
          if (!ok) { fails++; continue; }
          asg.push(v); if (go(k + 1, asg, D)) return true; asg.pop();
          log.push({ back: k, asg: asg.slice() });
        } else {
          const E = clone(D); E[k] = [v]; let ok = true;
          for (let j = k + 1; j < n; j++) { E[j] = E[j].filter(b => qOk(k, v, j, b)); if (!E[j].length) ok = false; }
          if (ok && algo === 'mac') ok = ac(E, new Set(Array.from({ length: k + 1 }, (_, i) => i)));
          log.push({ k, v, asg: asg.slice(), ok, D: clone(E) });
          if (!ok) { fails++; continue; }
          asg.push(v); if (go(k + 1, asg, E)) return true; asg.pop();
          log.push({ back: k, asg: asg.slice() });
        }
      }
      return false;
    }
    const sol = []; const found = go(0, sol, D0);
    return { nodes, fails, log, solution: found ? sol.slice() : null };
  }
  // Nombre de solutions des n reines (masques de bits) et nombre d'orbites sous les 8 symétries du carré
  function queensCount(n) { let c = 0; const all = (1 << n) - 1; (function f(cols, d1, d2) { if (cols === all) { c++; return; } let av = all & ~(cols | d1 | d2); while (av) { const b = av & -av; av -= b; f(cols | b, ((d1 | b) << 1) & all, (d2 | b) >> 1); } })(0, 0, 0); return c; }
  function queensAll(n) { const out = [], q = []; (function f(i) { if (i === n) { out.push(q.slice()); return; } for (let v = 1; v <= n; v++) if (q.every((a, j) => qOk(j, a, i, v))) { q.push(v); f(i + 1); q.pop(); } })(0); return out; }
  function orbits(n) {
    const sols = queensAll(n), key = s => s.join(','), seen = new Set(); let orb = 0;
    const tr = s => { const pts = s.map((r, c) => [c, r - 1]); const maps = [([x, y]) => [x, y], ([x, y]) => [n - 1 - y, x], ([x, y]) => [n - 1 - x, n - 1 - y], ([x, y]) => [y, n - 1 - x], ([x, y]) => [n - 1 - x, y], ([x, y]) => [x, n - 1 - y], ([x, y]) => [y, x], ([x, y]) => [n - 1 - y, n - 1 - x]]; return maps.map(f => { const r = Array(n); pts.map(f).forEach(([x, y]) => { r[x] = y + 1; }); return key(r); }); };
    for (const s of sols) { if (seen.has(key(s))) continue; orb++; tr(s).forEach(k => seen.add(k)); }
    return { solutions: sols.length, orbits: orb };
  }
  // Petit solveur générique (énumération avec vérification au fil de l'eau) : vars, domaines, contraintes sur des sous-ensembles
  function solveAll(vars, doms, cons, { limit = Infinity } = {}) {
    const out = [], asg = {}; let nodes = 0;
    const ready = c => c.vars.every(v => v in asg);
    (function f(i) { if (out.length >= limit) return; if (i === vars.length) { out.push({ ...asg }); return; } const x = vars[i]; for (const a of doms[x]) { nodes++; asg[x] = a; if (cons.filter(c => c.vars.includes(x) && ready(c)).every(c => c.ok(asg))) f(i + 1); delete asg[x]; } })(0);
    return { sols: out, nodes };
  }
  const neq = (a, b) => ({ vars: [a, b], ok: s => s[a] !== s[b] });
  function australia(k = 3) { const g = G.aus, doms = Object.fromEntries(g.nodes.map(v => [v, Array.from({ length: k }, (_, i) => i + 1)])); return solveAll(g.nodes, doms, g.edges.map(([u, v]) => neq(u, v))); }
  // Exemple courant P0 (slide 22) : x < y, y ≠ z, x + z = 4 sur {1, 2, 3}
  function p0() { const d = [1, 2, 3]; return solveAll(['x', 'y', 'z'], { x: d, y: d, z: d }, [{ vars: ['x', 'y'], ok: s => s.x < s.y }, { vars: ['y', 'z'], ok: s => s.y !== s.z }, { vars: ['x', 'z'], ok: s => s.x + s.z === 4 }]); }
  // Propagation jusqu'au point fixe (slide 13) : X, Y, Z ∈ 1..5 ; Z ≤ 3, X < Y, Y < Z. Journal des retraits par contrainte
  function xyz() {
    const D = { X: [1, 2, 3, 4, 5], Y: [1, 2, 3, 4, 5], Z: [1, 2, 3, 4, 5] }, log = [];
    const C = [{ name: 'Z ≤ 3', run: () => ({ Z: D.Z.filter(z => z <= 3) }) },
      { name: 'X < Y', run: () => ({ X: D.X.filter(x => D.Y.some(y => x < y)), Y: D.Y.filter(y => D.X.some(x => x < y)) }) },
      { name: 'Y < Z', run: () => ({ Y: D.Y.filter(y => D.Z.some(z => y < z)), Z: D.Z.filter(z => D.Y.some(y => y < z)) }) }];
    let changed = true;
    while (changed) { changed = false; for (const c of C) { const r = c.run(), removed = {}; for (const [v, nd] of Object.entries(r)) { const rm = D[v].filter(a => !nd.includes(a)); if (rm.length) { removed[v] = rm; D[v] = nd; changed = true; } } if (Object.keys(removed).length) log.push({ c: c.name, removed, D: JSON.parse(JSON.stringify(D)) }); } }
    return { log, D };
  }
  // Filtrage GAC par énumération des supports (petits exemples des slides 39 et 82)
  function gac(doms, ok) { const vars = Object.keys(doms), out = {}; for (const v of vars) out[v] = doms[v].filter(a => { const rest = vars.filter(w => w !== v); return (function f(i, s) { if (i === rest.length) return ok(s); return doms[rest[i]].some(b => f(i + 1, { ...s, [rest[i]]: b })); })(0, { [v]: a }); }); return out; }
  function acPairs(doms, pairs) { const D = JSON.parse(JSON.stringify(doms)); let ch = true; while (ch) { ch = false; for (const [x, y, ok] of pairs) { for (const [a, b, f] of [[x, y, ok], [y, x, (u, v) => ok(v, u)]]) { const nd = D[a].filter(u => D[b].some(v => f(u, v))); if (nd.length < D[a].length) { D[a] = nd; ch = true; } } } } return D; }
  // Automate des rotations infirmières (slide 43) : q0 sans nuit la veille, q1 une nuit, q2 deux nuits
  const NURSE = { q0: { D: 'q0', R: 'q0', N: 'q1' }, q1: { N: 'q2', R: 'q0' }, q2: { R: 'q0' } };
  const nurse = w => { let q = 'q0'; const path = [q]; for (const c of w) { q = NURSE[q][c]; if (!q) return { ok: false, path, stop: c }; path.push(q); } return { ok: true, path }; };
  // Taille de l'arbre sans contrainte (slide 63) : ordre des variables
  const treeSize = ds => { let n = 1, p = 1; for (const d of ds) { p *= d; n += p; } return n; };
  // Sac à dos (TP, exercice 7) : énumération des 2^n sous-ensembles
  function knapsack(cap, w, v) { let best = { val: -1 }; for (let s = 0; s < 1 << w.length; s++) { let W = 0, V = 0; const items = []; for (let i = 0; i < w.length; i++) if (s >> i & 1) { W += w[i]; V += v[i]; items.push(i + 1); } if (W <= cap && V > best.val) best = { val: V, weight: W, items }; } return best; }
  // SEND + MORE = MONEY (TP, exercice 3)
  function sendMore() {
    const L = 'SENDMORY'.split(''), used = Array(10).fill(false), a = {}; let sol = null, nodes = 0;
    const num = w => w.split('').reduce((s, c) => s * 10 + a[c], 0);
    (function f(i) { if (sol) return; if (i === L.length) { if (num('SEND') + num('MORE') === num('MONEY')) sol = { ...a }; return; } for (let d = 0; d <= 9; d++) { if (used[d] || (d === 0 && (L[i] === 'S' || L[i] === 'M'))) continue; nodes++; used[d] = true; a[L[i]] = d; f(i + 1); used[d] = false; } })(0);
    const n = w => w.split('').reduce((s, c) => s * 10 + sol[c], 0);
    return { sol, send: n('SEND'), more: n('MORE'), money: n('MONEY'), nodes };
  }
  // Parcours de golf (TP, exercice 1) : nombre de suites de 18 longueurs dans {3, 4, 5} de somme 72
  function golf(n = 18, lo = 3, hi = 5, tot = 72) { let f = new Map([[0, 1n]]); for (let i = 0; i < n; i++) { const g = new Map(); for (const [s, c] of f) for (let x = lo; x <= hi; x++) g.set(s + x, (g.get(s + x) || 0n) + c); f = g; } return f.get(tot) || 0n; }
  // Sudoku (TP, exercice 6) : grille de l'énoncé
  const SUDOKU = [[5, 3, 0, 0, 7, 0, 0, 0, 0], [6, 0, 0, 1, 9, 5, 0, 0, 0], [0, 9, 8, 0, 0, 0, 0, 6, 0], [8, 0, 0, 0, 6, 0, 0, 0, 3], [4, 0, 0, 8, 0, 3, 0, 0, 1], [7, 0, 0, 0, 2, 0, 0, 0, 6], [0, 6, 0, 0, 0, 0, 2, 8, 0], [0, 0, 0, 4, 1, 9, 0, 0, 5], [0, 0, 0, 0, 8, 0, 0, 7, 9]];
  function sudoku(grid = SUDOKU) {
    const g = grid.map(r => r.slice()); let nodes = 0, sols = 0, first = null;
    const cand = (r, c) => { const u = new Set(); for (let k = 0; k < 9; k++) { u.add(g[r][k]); u.add(g[k][c]); } const br = r - r % 3, bc = c - c % 3; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) u.add(g[br + i][bc + j]); return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => !u.has(x)); };
    (function f() { if (sols > 1) return; let best = null; for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!g[r][c]) { const cs = cand(r, c); if (!best || cs.length < best.cs.length) best = { r, c, cs }; } if (!best) { sols++; if (!first) first = g.map(x => x.slice()); return; } for (const x of best.cs) { nodes++; g[best.r][best.c] = x; f(); g[best.r][best.c] = 0; } })();
    return { grid: first, unique: sols === 1, nodes, givens: grid.flat().filter(Boolean).length };
  }
  // Énigme du zèbre (TP, exercice 4) : une permutation par catégorie (maison de chaque valeur)
  function zebra() {
    const perms = (() => { const out = []; (function f(a, r) { if (!r.length) { out.push(a); return; } r.forEach((x, i) => f([...a, x], r.filter((_, j) => j !== i))); })([], [1, 2, 3, 4, 5]); return out; })();
    const nextTo = (a, b) => Math.abs(a - b) === 1;
    const COL = ['rouge', 'vert', 'ivoire', 'jaune', 'bleu'], NAT = ['Anglais', 'Espagnol', 'Ukrainien', 'Norvégien', 'Japonais'], DRK = ['café', 'thé', 'lait', 'jus d’orange', 'eau'], SMK = ['Old Gold', 'Kools', 'Chesterfield', 'Lucky Strike', 'Parliament'], PET = ['chien', 'escargots', 'renard', 'cheval', 'zèbre'];
    let sol = null, tries = 0;
    for (const c of perms) { tries++; const [red, green, ivory, yellow, blue] = c; if (green !== ivory + 1) continue;
      for (const n of perms) { tries++; const [eng, spa, ukr, nor, jap] = n; if (eng !== red || nor !== 1 || !nextTo(nor, blue)) continue;
        for (const d of perms) { tries++; const [coffee, tea, milk, oj, water] = d; if (coffee !== green || ukr !== tea || milk !== 3) continue;
          for (const s of perms) { tries++; const [og, kools, chest, lucky, parl] = s; if (kools !== yellow || lucky !== oj || jap !== parl) continue;
            for (const p of perms) { tries++; const [dog, snails, fox, horse, zeb] = p; if (spa !== dog || og !== snails || !nextTo(chest, fox) || !nextTo(kools, horse)) continue;
              const house = h => ({ couleur: COL[c.indexOf(h)], nationalité: NAT[n.indexOf(h)], boisson: DRK[d.indexOf(h)], cigarettes: SMK[s.indexOf(h)], animal: PET[p.indexOf(h)] });
              sol = { houses: [1, 2, 3, 4, 5].map(house), zebra: NAT[n.indexOf(zeb)], water: NAT[n.indexOf(water)] }; } } } } }
    return { ...sol, tries };
  }
  const CSP = { qOk, queens, queensCount, queensAll, orbits, solveAll, australia, p0, xyz, gac, acPairs, NURSE, nurse, treeSize, knapsack, sendMore, golf, SUDOKU, sudoku, zebra };

  const API = { GRAPHE, G, STATS, CSP, fmt, round };
  global.TPO = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
