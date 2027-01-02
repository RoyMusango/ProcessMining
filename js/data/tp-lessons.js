// TP en vidéo : leçons animées sur les travaux pratiques du Pr Philippe Fortemps (UMONS, Health and Social Mining).
// TP1 : analyse de réseaux sociaux (SNA) ; TP2 : programmation par contraintes avec MiniZinc (CSP).
// Même lecteur que la révision express (js/express.js), avec les scènes de js/tp-scenes.js.
// Toute valeur affichée ou lue est calculée par js/tp-outils.js ; verif/test_tp.mjs la confronte aux documents du cours.
// Slides : decks sna, snac, snal (TP1) et csp, cspc, cspt (TP2) de js/slides.js. Pour sna, on cite la page du PDF
// (deux slides par page) ; pour csp, le numéro imprimé sur la slide.
(function () {
  const R = String.raw, X = window.EXPRESS, O = window.TPO, g = O.GRAPHE, C = O.CSP, f = O.fmt;
  const TB = X.TABLES, Q = X.QUIZ;
  const sh = a => a.map((x, i) => [x, i]).sort(() => Math.random() - 0.5);
  // Question calculée : bonne réponse en premier dans opts, mélangée par le lecteur
  const quiz = (q, good, bad, expl) => ({ q, opts: [good, ...bad.filter(b => b !== good)].slice(0, 4), a: 0, expl });

  // ================================================================ tableaux calculés
  TB['sna-centr'] = () => {
    const G = O.G.aj, b = g.brandes(G).nodes, e = g.eigen(G);
    const rows = G.nodes.map(v => [v, g.degree(G, v), f(g.closeness(G, v), 2), f(b.get(v), 1), f(e.get(v), 3), g.ecc(G, v)]);
    const best = k => rows.reduce((bi, r, i) => (parseFloat(String(r[k]).replace(',', '.')) > parseFloat(String(rows[bi][k]).replace(',', '.')) ? i : bi), 0);
    return { head: ['Nœud', 'Degré', 'Proximité', 'Intermédiarité', 'Vecteur propre', 'Excentricité'], rows, hl: [best(1), best(3)],
      note: `Degré max : ${rows[best(1)][0]} ; intermédiarité max : ${rows[best(3)][0]} ; centre (excentricité minimale) : ${g.center(G).join(', ')}.` };
  };
  TB['sna-link'] = () => {
    const G = O.G.aj, pairs = [['A', 'G'], ['C', 'B'], ['F', 'I'], ['H', 'J']];
    return { head: ['Paire', 'Voisins communs', 'Jaccard', 'Adamic-Adar', 'Attachement préf.'], rows: pairs.map(([u, v]) => { const s = g.linkScores(G, u, v); return [`${u}–${v}`, s.cn, f(s.jaccard, 2), f(s.aa, 2), s.pa]; }) };
  };
  const mat = (name, M) => () => ({ head: [name, 'fatigue', 'insomnie', 'anxiété'], rows: M().map((r, i) => [['fatigue', 'insomnie', 'anxiété'][i], ...r.map(x => f(x, 3))]) });
  const S = () => O.STATS.symptoms();
  TB['sna-A'] = () => ({ head: ['Patient', 'fatigue', 'insomnie', 'anxiété'], rows: S().A.map((r, i) => [i + 1, ...r]) });
  TB['sna-R'] = mat('R', () => S().R); TB['sna-Th'] = mat('Θ', () => S().Th); TB['sna-P'] = mat('P', () => S().P);
  TB['sna-er'] = () => {
    const rows = [[100, 0.05], [1000, 0.005], [1e6, 1e-5]].map(([n, p]) => { const k = (n - 1) * p; return [n.toLocaleString('fr-BE'), String(p).replace('.', ','), f(p * n * (n - 1) / 2, 1), f(k, 2), f(p, 5), f(Math.log(n) / Math.log(k), 2)]; });
    return { head: ['n', 'p', 'E[M] = p n(n−1)/2', 'E[k] = (n−1)p', 'E[C] ≈ p', 'ℓ ≈ ln n / ln k'], rows };
  };
  TB['sna-ws'] = () => ({ head: ['k voisins', 'C(0) = 3(k−2) / 4(k−1)', 'C(p = 0,01)', 'C(p = 0,1)'], rows: [4, 6, 10].map(k => { const c0 = 3 * (k - 2) / (4 * (k - 1)); return [k, f(c0, 3), f(c0 * 0.99 ** 3, 3), f(c0 * 0.9 ** 3, 3)]; }) });
  TB['sna-pass'] = () => {
    const G = O.G.passes, b = g.brandes(G).nodes, pr = g.pagerank(G);
    const s = v => [...G.adj.get(v).values()].reduce((a, w) => a + w, 0), r = v => [...G.inn.get(v).values()].reduce((a, w) => a + w, 0);
    return { head: ['Joueur', 'Passes données', 'Passes reçues', 'Degré sortant', 'Intermédiarité', 'PageRank'], rows: G.nodes.map(v => [v, s(v), r(v), g.outDeg(G, v), f(b.get(v), 1), f(pr.get(v), 3)]) };
  };
  TB['csp-nq'] = () => ({ head: ['n', 'essais naïfs n^n', 'solutions (calculées)'], rows: [4, 8, 12].map(n => [n, n ** n > 1e6 ? (n ** n).toExponential(1).replace('.', ',').replace('e+', ' · 10^') : n ** n, C.queensCount(n).toLocaleString('fr-BE')]), note: 'Pour n = 20, la slide annonce environ 3,9 · 10^10 solutions.' });
  TB['csp-cmp'] = () => ({ head: ['Algorithme', 'Nœuds', 'Échecs'], rows: [['Backtracking', 'bt'], ['Forward checking', 'fc'], ['MAC', 'mac']].map(([l, a]) => { const r = C.queens(4, a); return [l, r.nodes, r.fails]; }),
    says: ['Backtracking : {n0} nœuds, {f0} échecs.', 'Forward checking : {n1} nœuds, {f1} échecs.', 'MAC : {n2} nœuds, {f2} échec.'].map((t, i) => { const r = C.queens(4, ['bt', 'fc', 'mac'][i]); return t.replace(`{n${i}}`, r.nodes).replace(`{f${i}}`, r.fails); }) });
  TB['csp-tree'] = () => ({ head: ['Ordre', 'Nœuds de l’arbre'], rows: [['x (10 valeurs) puis y (2 valeurs)', C.treeSize([10, 2])], ['y (2 valeurs) puis x (10 valeurs)', C.treeSize([2, 10])]] });
  TB['csp-nurse'] = () => ({ head: ['Rotation', 'États parcourus', 'Verdict'], rows: ['DNNRD', 'DND', 'NNN', 'RNRNNR'].map(w => { const r = C.nurse(w); return [w, r.path.join(' → ') + (r.ok ? '' : ` → ✗ (${r.stop})`), r.ok ? 'acceptée' : 'rejetée']; }) });
  TB['csp-zebra'] = () => { const z = C.zebra(); return { head: ['Maison', 'Couleur', 'Nationalité', 'Boisson', 'Cigarettes', 'Animal'], rows: z.houses.map((h, i) => [i + 1, h.couleur, h.nationalité, h.boisson, h.cigarettes, h.animal]), note: `Le ${z.zebra} possède le zèbre ; le ${z.water} boit de l’eau.` }; };
  TB['csp-knap'] = () => { const w = [12, 2, 1, 1, 4], v = [4, 2, 1, 2, 10], k = C.knapsack(15, w, v); return { head: ['Objet', 'Poids', 'Valeur', 'Pris ?'], rows: w.map((x, i) => [i + 1, x, v[i], k.items.includes(i + 1) ? '✓' : '']), note: `Optimum : objets ${k.items.join(', ')}, poids ${k.weight}, valeur ${k.val}.` }; };

  // ================================================================ questions calculées
  Q['sna-dens'] = () => { const G = O.G.und9, d = g.density(G); return quiz('Graphe non orienté de la slide : 6 nœuds, 6 arêtes. Quelle est sa densité ?', f(d, 2), [f(6 / 30, 2), f(6 / 6, 2), f(6 / 36, 2)], `$\\gamma = m / m_{max}$ avec $m_{max} = n(n-1)/2 = ${g.mmax(G)}$ : ${g.m(G)} / ${g.mmax(G)} = ${f(d, 2)}.`); };
  Q['sna-diam'] = () => { const G = O.G.aj, D = g.diameter(G); return quiz('Quel est le diamètre du graphe A–J ?', String(D), [String(D - 1), String(D + 1), String(D + 2)], `La plus grande distance est ${D} : par exemple de ${g.periphery(G)[0]} à ${g.periphery(G).slice(-1)[0]}.`); };
  Q['sna-btw'] = () => { const G = O.G.aj, b = g.brandes(G).nodes, top = [...b].sort((x, y) => y[1] - x[1]); return quiz('Dans le graphe A–J, quel nœud a la plus forte intermédiarité ?', top[0][0], [top[3][0], top[5][0], 'J'], `${top[0][0]} se trouve sur le plus grand nombre de plus courts chemins (${f(top[0][1], 1)}) : tout ce qui va vers I et J passe par lui.`); };
  Q['sna-cluA'] = () => { const G = O.G.aj, d = g.clusterDetail(G, 'A'); return quiz('Slide 28 : que vaut $C_A$ ?', f(g.clustering(G, 'A'), 3), [f(1, 3), f(0.5, 3), f(0.333, 3)], `A a ${d.k} voisins, soit ${d.possible} paires possibles, dont ${d.e} reliées : $C_A = ${d.e}/${d.possible}$.`); };
  Q['csp-aus'] = () => { const n = C.australia(3).sols.length; return quiz('Combien des 3^7 = 2187 coloriages de l’Australie sont valides ?', String(n), [String(n * 2), String(n / 3), '216'], `Le solveur les énumère : ${n}. Tasmanie, sans voisin, multiplie par 3 les coloriages du continent.`); };
  Q['csp-fc'] = () => { const r = C.queens(4, 'fc'); return quiz('Avec le forward checking, combien de nœuds pour trouver la première solution des 4 reines ?', String(r.nodes), ['26', '5', '12'], `${r.nodes} nœuds et ${r.fails} échecs : le filtrage détecte tôt les impasses.`); };
  Q['csp-zebra'] = () => { const z = C.zebra(); return quiz('Énigme du zèbre : qui possède le zèbre ?', `Le ${z.zebra}`, ['Le Norvégien', 'L’Espagnol', 'L’Anglais', 'L’Ukrainien'].filter(x => x !== `Le ${z.zebra}`), `La solution est unique : le ${z.zebra} (maison ${z.houses.findIndex(h => h.animal === 'zèbre') + 1}) possède le zèbre, le ${z.water} boit de l’eau.`); };
  Q['csp-gac'] = () => { const d = C.gac({ x: [1, 2], y: [1, 2], z: [1, 2, 3, 4] }, t => t.x + t.y === t.z).z; return quiz('$x + y = z$ avec $x, y \\in \\{1,2\\}$, $z \\in \\{1,2,3,4\\}$. Après GAC, $D_z$ vaut :', `{${d.join(', ')}}`, ['{1, 2, 3, 4}', '{2, 3}', '{3, 4}'], 'z = 1 n’a aucun support (x + y ≥ 2) ; 2, 3 et 4 en ont un.'); };

  // ================================================================ TP1 : SNA
  const L = {};
  L.sna1 = { tp: 1, title: 'Réseaux : notations et représentations', scenes: [
    { t: 'title', h: 'Réseaux : notations et représentations', sub: 'TP1 · Social Network Analysis', say: 'Travaux pratiques du professeur Fortemps, premier TP : l’analyse de réseaux sociaux. On commence par les notations.' },
    { t: 'points', h: 'Qu’est-ce que la SNA ?', items: [
      ['Étudier des structures sociales avec les <b>réseaux</b> et la théorie des graphes', 'L’analyse de réseaux sociaux étudie des structures sociales avec les réseaux et la théorie des graphes.'],
      ['Tout ce qui s’interconnecte : co-auteurs, métro, finance, trains, symptômes', 'Tout ce qui s’interconnecte peut se voir comme un réseau : co-auteurs, métro, finance, trains à grande vitesse.'],
      ['En santé : comprendre les <b>relations entre symptômes</b>', 'En santé, on s’en sert par exemple pour comprendre les relations entre symptômes.']] },
    { t: 'formula', h: 'Notation', tex: R`$$G=(V,E),\qquad E\subseteq V\times V$$`, say: 'Un graphe G est un couple : l’ensemble V des nœuds et l’ensemble E des liens.', items: [
      [R`$V$ : $n$ nœuds (personnes, concepts) ; $E$ : $m$ liens (relations)`, 'V contient n nœuds, E contient m liens.'],
      ['Un lien est <b>orienté</b> (Instagram : abonnés) ou non (Facebook : amitié)', 'Un lien peut être orienté, comme un abonnement Instagram, ou non orienté, comme une amitié Facebook.'],
      ['« Non orienté » ne veut pas toujours dire « orienté dans les deux sens »', 'Attention : non orienté ne veut pas toujours dire orienté dans les deux sens.']] },
    { t: 'graph', g: 'dir9', h: 'Le graphe orienté de la slide', steps: [
      { say: 'Le graphe orienté de la slide : {g:n} nœuds et {g:m} arcs.' },
      { nodes: ['b'], metric: 'in', say: 'Sous chaque nœud, son degré entrant. b reçoit {in:b} arcs.' },
      { metric: 'out', say: 'Et son degré sortant : b en émet {out:b}. La réciprocité vaut {g:recip} : la part des arcs dont l’arc inverse existe aussi.' }] },
    { t: 'graph', g: 'und9', h: 'Le même graphe, non orienté', steps: [
      { say: 'Le même graphe sans orientation : {g:n} nœuds et {g:m} arêtes, car b–d et d–b ne font plus qu’une, comme b–f et f–b.' },
      { metric: 'deg', nodes: ['b'], say: 'Le degré de b vaut {deg:b} ; le degré moyen vaut {g:kmean}.' },
      { metric: null, say: 'Densité : m sur m max, soit {g:m} sur {g:mmax}, donc {g:density}.' }] },
    { t: 'points', h: 'Une diversité de graphes', items: [
      ['<b>Multigraphe</b> : plusieurs liens entre deux nœuds', 'Un multigraphe a plusieurs liens entre deux mêmes nœuds.'],
      ['<b>Pondéré</b> : un poids par lien ; <b>signé</b> : un poids positif ou négatif', 'Un graphe pondéré porte un poids sur chaque lien ; un graphe signé, un poids positif ou négatif.'],
      ['<b>Boucle</b> : un lien d’un nœud vers lui-même', 'Une boucle relie un nœud à lui-même.'],
      ['<b>Biparti</b> : liens seulement entre deux ensembles A et B ; <b>projection</b> : relier les nœuds de A qui ont un voisin commun dans B', 'Un graphe biparti n’a de liens qu’entre deux ensembles A et B. Sa projection sur A relie deux nœuds de A quand ils ont un voisin commun dans B.']] },
    { t: 'vs', say: 'Trois façons de stocker un graphe.', a: { h: 'Matrice d’adjacence', items: [[R`$a_{ij}\neq 0$ si $i$ et $j$ sont liés`, 'La matrice d’adjacence : a i j non nul quand i et j sont liés.'], [R`Mémoire $O(n^2)$, souvent creuse`, 'Elle coûte n au carré en mémoire et elle est souvent creuse.']] }, b: { h: 'Listes', items: [['Liste d’adjacence : $O(n+m)$', 'La liste d’adjacence : de l’ordre de n plus m.'], ['Liste d’arêtes : $O(2m)$', 'La liste d’arêtes : deux fois m.']] } },
    { t: 'slide', d: 'sna', n: 5, cap: 'TP1 · slides SNA, page 5 : graphes orienté et non orienté', say: 'Les deux graphes, tels qu’ils figurent dans les slides du professeur Fortemps.' },
    { t: 'quiz', make: 'sna-dens' },
    { t: 'recap', items: [
      [R`$G=(V,E)$ : $n$ nœuds, $m$ liens`, 'Un graphe : n nœuds, m liens.'],
      ['Orienté : degré entrant et sortant ; non orienté : degré', 'Orienté : degrés entrant et sortant. Non orienté : un seul degré.'],
      [R`Densité $\gamma=m/m_{max}$`, 'La densité compare m au maximum possible.'],
      ['Matrice d’adjacence, liste d’adjacence, liste d’arêtes', 'Trois représentations : matrice, liste d’adjacence, liste d’arêtes.']] },
  ] };

  L.sna2 = { tp: 1, title: 'Chemins, distances et composantes', scenes: [
    { t: 'title', h: 'Chemins, distances et composantes', sub: 'TP1 · Social Network Analysis', say: 'Deuxième leçon du TP un : les chemins et les distances.' },
    { t: 'points', h: 'Vocabulaire des chemins', items: [
      ['<b>Chemin</b> : une suite de nœuds reliés deux à deux', 'Un chemin est une suite de nœuds reliés deux à deux.'],
      ['<b>Longueur</b> topologique (nombre d’arêtes) ou géométrique (somme des longueurs)', 'Sa longueur topologique compte les arêtes ; sa longueur géométrique additionne leurs longueurs.'],
      [R`<b>Distance</b> $d(i,j)$ : longueur d’un plus court chemin`, 'La distance entre deux nœuds est la longueur d’un plus court chemin.'],
      [R`<b>Diamètre</b> $D=\max d(i,j)$ ; <b>distance moyenne</b> $\ell$`, 'Le diamètre est la plus grande distance ; la distance moyenne, la moyenne sur toutes les paires.']] },
    { t: 'graph', g: 'aj', h: 'Distances dans le graphe A–J', steps: [
      { say: 'Le graphe A–J des slides : {g:n} nœuds et {g:m} arêtes.' },
      { nodes: ['A', 'F', 'H', 'I', 'J'], edges: [['A', 'F'], ['F', 'H'], ['H', 'I'], ['I', 'J']], dim: true, say: 'De A à J, un plus court chemin passe par F, H et I : la distance vaut {dist:A,J}.' },
      { metric: 'ecc', say: 'Sous chaque nœud, son excentricité : sa distance au nœud le plus éloigné. Le diamètre vaut {g:diameter}, le rayon {g:radius}.' },
      { metric: null, say: 'La distance moyenne entre deux nœuds vaut {g:avgdist}.' }] },
    { t: 'points', h: 'Six degrés de séparation', items: [
      ['Milgram (1967) : des lettres relayées de proche en proche, longueur médiane 5', 'L’expérience de Milgram, en 1967 : des lettres relayées de proche en proche arrivent avec une longueur médiane de cinq.'],
      ['Facebook : 4,7 en 2011, 3,27 en 2016', 'Sur Facebook, la séparation moyenne était de 4,7 en 2011 et de 3,27 en 2016.'],
      ['Nombre d’Erdős, nombre de Bacon', 'Le nombre d’Erdős des mathématiciens et le nombre de Bacon des acteurs illustrent la même idée.']] },
    { t: 'graph', g: 'aj', h: 'Composantes, ponts, points d’articulation', steps: [
      { say: 'Le graphe est connexe : une seule composante.' },
      { edges: [['H', 'I'], ['I', 'J']], dim: true, nodes: ['H', 'I', 'J'], say: 'Un pont est un lien dont la suppression coupe le graphe. Ici : {g:bridges}.' },
      { nodes: ['H', 'I'], dim: true, say: 'Un point d’articulation est un nœud dont la suppression coupe le graphe : {g:artic}.' }] },
    { t: 'slide', d: 'sna', n: 14, cap: 'TP1 · slides SNA, page 14 : composantes connexes', say: 'Les définitions exactes sont sur la page quatorze des slides.' },
    { t: 'quiz', make: 'sna-diam' },
    { t: 'recap', items: [
      ['Distance = longueur d’un plus court chemin', 'La distance : la longueur d’un plus court chemin.'],
      ['Diamètre = plus grande distance ; excentricité = distance au plus éloigné', 'Diamètre : la plus grande distance. Excentricité : la distance au nœud le plus éloigné.'],
      ['Pont, point d’articulation : ce qui coupe le graphe', 'Pont et point d’articulation : ce dont la suppression coupe le graphe.'],
      ['Réseaux réels : des distances courtes', 'Dans les réseaux réels, les distances restent courtes.']] },
  ] };

  L.sna3 = { tp: 1, title: 'Les centralités', scenes: [
    { t: 'title', h: 'Quel nœud est le plus important ?', sub: 'TP1 · les centralités', say: 'Troisième leçon : les centralités. Chaque mesure encode une idée différente de l’importance.' },
    { t: 'graph', g: 'aj', h: 'Centralité de degré', steps: [
      { metric: 'deg', say: 'Le degré compte les liens directs : c’est une mesure locale. D a {deg:D} voisins.' },
      { nodes: ['D'], keep: false, say: 'Normalisée, elle vaut k sur n moins un. Elle repère les influenceurs, les hubs de transport, les grands collaborateurs.' }] },
    { t: 'formula', h: 'Centralité de proximité', tex: R`$$C_{c_i}=\frac{n-1}{\sum_{j\neq i} d(i,j)}$$`, say: 'La proximité est l’inverse normalisé de la distance totale vers tous les autres nœuds.', items: [
      ['Mesure globale : elle dépend de tout le réseau', 'C’est une mesure globale, qui dépend de tout le réseau.'],
      [R`Version <b>harmonique</b> : moyenne des $1/d(i,j)$, avec $1/\infty=0$`, 'Sa version harmonique fait la moyenne des inverses des distances ; elle fonctionne même si le graphe n’est pas connexe.']] },
    { t: 'graph', g: 'aj', h: 'Proximité', steps: [{ metric: 'clo', nodes: ['D', 'F', 'G'], say: 'Proximité de D : {clo:D} ; de G : {clo:G} ; de J, au bout de la chaîne : {clo:J}.' }] },
    { t: 'formula', h: 'Centralité d’intermédiarité', tex: R`$$C_{b_i}=\sum_{j\neq k}\frac{\sigma_i(j,k)}{\sigma(j,k)}$$`, say: 'L’intermédiarité compte la part des plus courts chemins qui passent par un nœud.', items: [
      [R`$\sigma(j,k)$ : nombre de plus courts chemins de $j$ à $k$ ; $\sigma_i$ : ceux qui passent par $i$`, 'Sigma j k compte les plus courts chemins de j à k ; sigma i, ceux qui passent par i.'],
      ['Elle repère les <b>courtiers</b>, les ponts entre groupes', 'Elle repère les courtiers, ceux qui contrôlent les flux entre groupes.']] },
    { t: 'graph', g: 'star', h: 'L’étoile à trois branches', steps: [
      { metric: 'btw', nodes: ['c'], say: 'Les trois plus courts chemins entre feuilles passent tous par le centre : son intermédiarité vaut {btw:c}, celle des feuilles {btw:a}, alors que les feuilles ont toutes le même degré.' }] },
    { t: 'graph', g: 'aj', h: 'Intermédiarité dans A–J', steps: [{ metric: 'btw', nodes: ['H'], say: 'H relie le cœur du graphe à la chaîne I, J : son intermédiarité vaut {btw:H}, plus que D, pourtant plus connecté ({btw:D}).' }] },
    { t: 'points', h: 'Vecteur propre et excentricité', items: [
      [R`<b>Vecteur propre</b> : $A\,C_e=\lambda_{max}\,C_e$ : important si relié à des nœuds importants`, 'La centralité de vecteur propre : un nœud est important s’il est relié à des nœuds importants. PageRank en est une variante.'],
      [R`<b>Excentricité</b> : $C_{x_i}=1/e(i)$ : un indicateur du pire cas`, 'La centralité d’excentricité vaut un sur l’excentricité : c’est un indicateur du pire cas.'],
      ['<b>Centre</b> : excentricité = rayon ; <b>périphérie</b> : excentricité = diamètre', 'Le centre rassemble les nœuds d’excentricité égale au rayon ; la périphérie, ceux d’excentricité égale au diamètre.']] },
    { t: 'table', table: 'sna-centr', h: 'Toutes les centralités de A–J', say: 'Voici toutes les centralités du graphe, calculées.', sayEnd: 'Chaque mesure désigne un nœud différent : il n’y a pas de centralité universelle.' },
    { t: 'slide', d: 'sna', n: 22, cap: 'TP1 · slides SNA, page 22 : intermédiarité', say: 'La définition de l’intermédiarité, page vingt-deux des slides.' },
    { t: 'quiz', make: 'sna-btw' },
    { t: 'recap', items: [
      ['Degré : local, les liens directs', 'Degré : local, les liens directs.'],
      ['Proximité : globale, la vitesse d’accès aux autres', 'Proximité : globale, la vitesse d’accès aux autres.'],
      ['Intermédiarité : le contrôle des flux', 'Intermédiarité : le contrôle des flux.'],
      ['Vecteur propre : relié à des nœuds importants ; excentricité : le pire cas', 'Vecteur propre : relié à des importants. Excentricité : le pire cas.']] },
  ] };

  L.sna4 = { tp: 1, title: 'Clustering, communautés et prédiction de liens', scenes: [
    { t: 'title', h: 'Clustering, communautés, prédiction de liens', sub: 'TP1 · Social Network Analysis', say: 'Quatrième leçon : la densité locale, les communautés et la prédiction de liens.' },
    { t: 'formula', h: 'Coefficient de clustering', tex: R`$$C_i=\frac{2e_i}{k_i(k_i-1)}\qquad (C_i=0 \text{ si } k_i<2)$$`, say: 'Le clustering d’un nœud est la densité entre ses voisins.', items: [
      [R`$e_i$ : liens entre les voisins de $i$ ; $k_i$ : son degré`, 'e i compte les liens entre les voisins de i ; k i est son degré.'],
      [R`Moyenne : $\bar C=\frac1n\sum_i C_i$`, 'Le clustering moyen fait la moyenne sur tous les nœuds.']] },
    { t: 'graph', g: 'aj', h: 'Le clustering de la slide 28', steps: [
      { nodes: ['C', 'A', 'D', 'F'], edges: [['A', 'D'], ['A', 'F'], ['D', 'F']], dim: true, say: 'C a {k:C} voisins : A, D et F, tous reliés entre eux. {e:C} liens sur {poss:C} possibles : C C vaut {clu:C}.' },
      { nodes: ['D', 'A', 'B', 'C', 'E', 'F', 'G'], dim: true, say: 'D a {k:D} voisins, donc {poss:D} paires possibles, dont {e:D} reliées : C D vaut {clu:D}.' },
      { nodes: ['I', 'H', 'J'], dim: true, say: 'I a deux voisins, H et J, qui ne sont pas reliés : C I vaut {clu:I}.' },
      { metric: 'clu', say: 'Le clustering de chaque nœud. La moyenne vaut {g:avgclu}.' }] },
    { t: 'formula', h: 'Transitivité et triangles', tex: R`$$T=\frac{3N_\triangle}{N_3}\qquad N_\triangle=\tfrac16\,\mathrm{tr}(A^3)$$`, say: 'La transitivité est la part des triplets connexes qui se referment en triangle.', items: [
      ['Un triangle compte pour 3 triplets connexes', 'Un triangle compte pour trois triplets connexes.'],
      [R`$\mathrm{tr}(A^3)$ compte chaque triangle 6 fois (3! ordres)`, 'La trace de A au cube compte chaque triangle six fois, d’où la division par six.']] },
    { t: 'graph', g: 'aj', h: 'Triangles de A–J', steps: [{ say: 'Calcul sur le graphe A–J : {g:triangles} triangles, {g:triples} triplets connexes, donc une transitivité de {g:transitivity}.' }] },
    { t: 'points', h: 'Communautés', items: [
      ['Des groupes <b>denses</b> à l’intérieur, peu reliés entre eux', 'Une communauté est un groupe dense à l’intérieur et peu relié au reste.'],
      ['<b>Girvan–Newman</b> (division) : retirer l’arête de plus forte intermédiarité', 'Girvan Newman procède par division : on retire l’arête de plus forte intermédiarité, et on recommence.'],
      ['<b>Propagation d’étiquettes</b> (fusion) : adopter l’étiquette majoritaire des voisins ; non déterministe', 'La propagation d’étiquettes procède par fusion : chaque nœud adopte l’étiquette majoritaire de ses voisins. Elle est rapide mais non déterministe.'],
      ['<b>Louvain</b> (optimisation) : maximiser la <b>modularité</b>', 'Louvain procède par optimisation : il maximise la modularité.']] },
    { t: 'graph', g: 'deux', h: 'Girvan–Newman, pas à pas', steps: [
      { metric: null, say: 'Deux groupes reliés par une seule arête.' },
      { gn: 0, say: 'L’arête de plus forte intermédiarité est {gnedge:0}, avec {gnval:0} : tous les chemins d’un groupe à l’autre l’empruntent. On la retire.' },
      { say: 'Deux communautés apparaissent : {parts:gn}. Leur modularité vaut {mod:gn}.' }] },
    { t: 'points', h: 'Prédire les liens manquants', items: [
      [R`<b>Voisins communs</b> $|\Gamma(u)\cap\Gamma(v)|$`, 'Le nombre de voisins communs.'],
      [R`<b>Jaccard</b> $\frac{|\Gamma(u)\cap\Gamma(v)|}{|\Gamma(u)\cup\Gamma(v)|}$`, 'Le coefficient de Jaccard : les voisins communs rapportés à tous les voisins.'],
      [R`<b>Adamic-Adar</b> $\sum_{w}\frac{1}{\log|\Gamma(w)|}$ : valorise les voisins rares`, 'Adamic Adar valorise les voisins communs peu connectés.'],
      [R`<b>Attachement préférentiel</b> $|\Gamma(u)|\cdot|\Gamma(v)|$`, 'L’attachement préférentiel multiplie les degrés.']] },
    { t: 'table', table: 'sna-link', h: 'Scores de quelques paires non reliées de A–J', say: 'Les scores, calculés pour quatre paires non reliées.' },
    { t: 'slide', d: 'sna', n: 28, cap: 'TP1 · slides SNA, page 28 : clustering et transitivité', say: 'La slide du clustering : le C A laissé en question, la leçon l’a calculé.' },
    { t: 'quiz', make: 'sna-cluA' },
    { t: 'recap', items: [
      ['Clustering : densité entre les voisins', 'Clustering : la densité entre les voisins.'],
      ['Transitivité : triplets refermés en triangles', 'Transitivité : les triplets refermés en triangles.'],
      ['Communautés : division, fusion, optimisation de la modularité', 'Communautés : par division, fusion ou optimisation.'],
      ['Prédiction de liens : des nœuds semblables se relient', 'Prédiction de liens : des nœuds semblables finissent par se relier.']] },
  ] };

  L.sna5 = { tp: 1, title: 'Graphes de référence', scenes: [
    { t: 'title', h: 'Graphes de référence', sub: 'TP1 · modèles nuls', say: 'Cinquième leçon : les graphes de référence, qui servent de point de comparaison.' },
    { t: 'points', h: 'Pourquoi un modèle de référence ?', items: [
      ['Quelles structures naissent de règles simples ?', 'Un graphe de référence dit quelles structures naissent de règles simples.'],
      ['Qu’attend-on <b>par hasard</b> ? Une propriété observée est-elle significative ?', 'Il dit ce qu’on attend par hasard, et donc si une propriété observée est remarquable.']] },
    { t: 'formula', h: 'Erdős–Rényi G(n, p)', tex: R`$$M\sim\mathcal B\!\left(\tbinom n2,p\right),\quad E[M]=p\,\tfrac{n(n-1)}{2},\quad E[\bar k]=(n-1)p$$`, say: 'Chaque paire de nœuds est reliée indépendamment avec une probabilité p.', items: [
      [R`Degré binomial $K_i\sim\mathcal B(n-1,p)$, proche d’une gaussienne`, 'Le degré suit une loi binomiale, proche d’une gaussienne : les queues s’effondrent vite.'],
      [R`Clustering $E[\bar C]\approx p\approx \bar k/n$ : tend vers 0`, 'Le clustering attendu vaut environ p : il tend vers zéro quand n grandit à degré constant.'],
      [R`Distance moyenne $\ell\approx \ln n/\ln\bar k$`, 'La distance moyenne croît comme le logarithme de n.']] },
    { t: 'table', table: 'sna-er', h: 'Ce que prédit G(n, p)', say: 'Quelques valeurs calculées. Avec un million de nœuds et dix voisins en moyenne, la distance moyenne n’est que d’environ six.' },
    { t: 'points', h: 'Petit monde (Watts–Strogatz)', items: [
      ['Un anneau régulier où chaque nœud est relié à ses k plus proches voisins', 'On part d’un anneau régulier où chaque nœud est relié à ses k plus proches voisins.'],
      ['On recâble chaque lien avec une probabilité p : des <b>raccourcis</b>', 'On recâble chaque lien avec une probabilité p : cela crée des raccourcis.'],
      ['Pour p petit : distances courtes <b>et</b> clustering élevé', 'Pour p petit, les distances chutent alors que le clustering reste élevé : c’est l’effet petit monde.']] },
    { t: 'table', table: 'sna-ws', h: 'Le clustering résiste au recâblage', say: 'C de p vaut environ C de zéro fois un moins p au cube. Calculé : presque rien ne change pour p égal un centième.' },
    { t: 'points', h: 'Sans échelle (Barabási–Albert) et ERGM', items: [
      [R`Loi de puissance $P(k)\propto k^{-\gamma}$, $\gamma\in\,]2,3[$ : des <b>hubs</b>`, 'Dans un réseau sans échelle, le degré suit une loi de puissance : la plupart des nœuds ont peu de liens, quelques hubs en ont énormément.'],
      ['Attachement préférentiel : les nouveaux venus se lient aux plus connectés', 'Le mécanisme : l’attachement préférentiel, les nouveaux nœuds se lient aux plus connectés.'],
      ['Se repère en log-log : une droite', 'On le repère en échelle log-log : la distribution y forme une droite.'],
      ['ERGM : tirer des graphes qui respectent des statistiques choisies', 'Les modèles ERGM tirent des graphes qui respectent des statistiques choisies, comme le nombre de triangles.']] },
    { t: 'points', h: 'Comparer à un modèle nul', items: [
      ['Observé : transitivité 0,45 ; réseaux aléatoires équivalents : 0,02', 'Exemple de la slide : une transitivité observée de 0,45 contre 0,02 dans des réseaux aléatoires équivalents.'],
      ['Donc le clustering observé est exceptionnellement élevé', 'Le clustering observé est donc exceptionnellement élevé.'],
      ['Le choix du modèle nul (densité, degrés…) change l’interprétation', 'Mais le choix du modèle nul change tout : conserver la densité ou la séquence des degrés ne donne pas la même référence.']] },
    { t: 'slide', d: 'sna', n: 41, cap: 'TP1 · slides SNA, page 41 : Watts–Strogatz', say: 'L’algorithme de Watts et Strogatz, page quarante et un.' },
    { t: 'quiz', q: 'Dans un réseau sans échelle, la distribution des degrés :', opts: ['forme une droite en échelle log-log', 'est une gaussienne centrée sur np', 'est uniforme', 'dépend seulement de la densité'], a: 0, expl: 'Une loi de puissance P(k) ∝ k^−γ devient une droite de pente −γ en log-log.' },
    { t: 'recap', items: [
      ['Erdős–Rényi : degrés binomiaux, clustering ≈ p, distances en ln n', 'Erdős Rényi : degrés binomiaux, clustering proche de p, distances logarithmiques.'],
      ['Watts–Strogatz : petit monde, clustering élevé et distances courtes', 'Watts Strogatz : petit monde.'],
      ['Barabási–Albert : loi de puissance et hubs', 'Barabási Albert : loi de puissance et hubs.'],
      ['Un modèle nul dit si une propriété est remarquable', 'Un modèle nul dit si une propriété est remarquable.']] },
  ] };

  L.sna6 = { tp: 1, title: 'Réseaux de symptômes : la corrélation partielle', scenes: [
    { t: 'title', h: 'Réseaux de symptômes', sub: 'TP1 · corrélation et corrélation partielle', say: 'Sixième leçon : construire un réseau de symptômes à partir de données de patients.' },
    { t: 'points', h: 'Le principe', items: [
      ['Une ligne par patient, une colonne par symptôme', 'Les données : une ligne par patient, une colonne par symptôme.'],
      ['Nœuds = symptômes ; liens = associations entre symptômes', 'Les nœuds sont les symptômes, les liens leurs associations.']] },
    { t: 'table', table: 'sna-A', h: 'Les données de la slide : 5 patients, 3 symptômes', say: 'Les données de la slide : cinq patients évalués sur trois symptômes. Les noms des symptômes sont ajoutés pour la lecture.' },
    { t: 'table', table: 'sna-R', h: 'Corrélation de Pearson R', say: 'La matrice de corrélation, calculée. Tout est fortement corrélé.', sayEnd: '' },
    { t: 'points', h: 'Le piège : les effets indirects', items: [
      ['A peut paraître corrélé à B seulement à cause de C', 'Une corrélation peut être une illusion : A paraît lié à B seulement parce que tous deux dépendent de C.'],
      [R`Corrélation partielle : $P_{ij}=-\frac{\Theta_{ij}}{\sqrt{\Theta_{ii}\Theta_{jj}}}$, $\Theta=\Sigma^{-1}$`, 'La corrélation partielle retire l’effet des autres variables. On l’obtient avec la matrice de précision, l’inverse de la matrice de covariance.']] },
    { t: 'table', table: 'sna-Th', h: 'Matrice de précision Θ', say: 'La matrice de précision, inverse de sigma. Sur la slide, sigma est la somme des produits des écarts, sans division : la corrélation partielle n’en dépend pas.' },
    { t: 'table', table: 'sna-P', h: 'Corrélation partielle P', say: 'La corrélation partielle. Surprise : entre fatigue et anxiété, elle devient négative.', sayEnd: '' },
    { t: 'points', h: 'Lecture', items: [
      ['La corrélation brute fatigue–anxiété (0,877) était un effet indirect', 'La corrélation brute entre fatigue et anxiété était portée par l’insomnie.'],
      ['Le réseau garde les liens directs : fatigue–insomnie, insomnie–anxiété', 'Le réseau de symptômes garde les liens directs : fatigue et insomnie, insomnie et anxiété.']] },
    { t: 'slide', d: 'sna', n: 7, cap: 'TP1 · slides SNA, page 7 : les matrices Σ, R, Θ et P', say: 'Les quatre matrices de la slide : les valeurs calculées ici sont les mêmes.' },
    { t: 'quiz', q: 'Pourquoi préfère-t-on la corrélation partielle pour relier deux symptômes ?', opts: ['Elle retire l’influence des autres symptômes', 'Elle est toujours positive', 'Elle ne demande pas d’inverser de matrice', 'Elle vaut 1 sur la diagonale'], a: 0, expl: 'Elle mesure l’association qui reste quand on tient compte des autres variables : elle écarte les effets indirects.' },
  ] };

  L.sna7 = { tp: 1, title: 'Le labo : scouting de football', scenes: [
    { t: 'title', h: 'Le labo : scouting de football', sub: 'TP1 · réseau de passes de l’Euro 2024', say: 'Dernière leçon du TP un : le laboratoire de scouting. On construit le réseau de passes d’une équipe.' },
    { t: 'points', h: 'La démarche', items: [
      ['Charger les événements du match (données ouvertes, <code>mplsoccer</code>)', 'On charge tous les événements d’un match de l’Euro 2024, par exemple la finale Espagne Angleterre.'],
      ['Garder le onze de départ et ses <b>passes</b>', 'On garde le onze de départ et ses passes.'],
      ['Position moyenne et nombre de passes de chaque joueur', 'Pour chaque joueur : sa position moyenne et son nombre de passes.'],
      ['Un <b>graphe orienté</b> : joueurs, passes pondérées', 'On construit un graphe orienté : les joueurs, et les passes comptées comme poids.']] },
    { t: 'code', h: 'Construire le graphe', code: `
parser = mpl.Sbopen()
events, related, freeze, tactics = parser.event(match_id)
passes = events[(events.type_name == "Pass") & (events.team_name == team)]
pairs = passes.groupby(["player_name", "pass_recipient_name"]).size()
G = nx.DiGraph()
for (a, b), k in pairs.items():
    G.add_edge(a, b, weight=k)`, steps: [
      { lines: [1, 2], say: 'On ouvre les données avec le parseur de mplsoccer et on récupère les événements du match.' },
      { lines: [3, 3], say: 'On garde les passes de l’équipe étudiée.' },
      { lines: [4, 4], say: 'On compte les passes de chaque passeur vers chaque receveur.' },
      { lines: [5, 7], say: 'Chaque paire devient un arc orienté, pondéré par le nombre de passes.' }] },
    { t: 'graph', g: 'passes', weights: true, h: 'Un réseau de passes (exemple jouet)', steps: [
      { say: 'Un petit exemple inventé, pour voir les mesures : six joueurs, l’épaisseur des flèches suit le nombre de passes.' },
      { metric: 'out', say: 'Le degré sortant : à combien de coéquipiers chacun passe le ballon.' },
      { metric: 'btw', nodes: ['MC'], say: 'L’intermédiarité : le milieu MC est sur la plupart des circuits, avec {btw:MC}. C’est le relais du jeu.' }] },
    { t: 'table', table: 'sna-pass', h: 'Les mesures du labo, sur l’exemple', say: 'Les mesures demandées par le labo, calculées sur l’exemple.' },
    { t: 'points', h: 'Les points délicats du labo', items: [
      ['Proximité : une <b>distance</b> utile, par exemple l’inverse du nombre de passes', 'Pour la proximité, il faut une distance : beaucoup de passes doit vouloir dire proche, par exemple un sur le nombre de passes.'],
      ['Clustering : passer en non orienté, en vérifiant le poids des arêtes fusionnées', 'Pour le clustering, on passe en non orienté, en vérifiant le poids donné aux arêtes fusionnées.'],
      ['Communautés : sur le graphe non orienté', 'Les communautés se cherchent aussi sur le graphe non orienté.'],
      ['Résilience : efficacité de l’équipe quand on retire chaque joueur', 'La résilience : de combien l’efficacité de l’équipe chute quand on retire chaque joueur.'],
      ['Zones : enveloppe convexe des positions des 5 joueurs clés', 'Enfin, l’enveloppe convexe des positions des cinq joueurs clés, dessinée sur le terrain.']] },
    { t: 'slide', d: 'snal', n: 2, cap: 'TP1 · énoncé du labo, page 2 : analyse et rapport', say: 'Les étapes d’analyse et le rapport sont sur la deuxième page de l’énoncé.' },
    { t: 'quiz', q: 'Pour la centralité de proximité dans un réseau de passes, quelle distance choisir ?', opts: ['Une distance qui diminue quand le nombre de passes augmente', 'Le nombre de passes lui-même', 'La distance en mètres entre les joueurs', 'Aucune : la proximité ne dépend pas des poids'], a: 0, expl: 'Beaucoup de passes doit signifier « proches » : l’inverse du nombre de passes est un choix naturel.' },
    { t: 'recap', items: [
      ['Passes → graphe orienté pondéré', 'Les passes donnent un graphe orienté pondéré.'],
      ['Degrés, intermédiarité, proximité, PageRank, clustering', 'Les mesures : degrés, intermédiarité, proximité, PageRank, clustering.'],
      ['Justifier chaque indicateur dans le rapport', 'Dans le rapport, chaque indicateur doit être justifié.']] },
  ] };

  // ================================================================ TP2 : CSP
  L.csp1 = { tp: 2, title: 'Pourquoi la programmation par contraintes ?', scenes: [
    { t: 'title', h: 'Pourquoi la programmation par contraintes ?', sub: 'TP2 · Constraint Satisfaction Programming', say: 'Deuxième TP du professeur Fortemps : la programmation par contraintes, avec MiniZinc.' },
    { t: 'graph', g: 'aus', h: 'Colorier la carte de l’Australie', steps: [
      { say: 'Sept régions, trois couleurs, et deux voisines jamais de la même couleur. Un sommet par région, une arête par frontière.' },
      { say: 'Trois puissance sept : 2187 coloriages possibles. Combien sont valides ?' },
      { color: 'aus', say: 'Le solveur en trouve un. Tasmanie, sans voisin, peut prendre n’importe quelle couleur.' }] },
    { t: 'quiz', make: 'csp-aus' },
    { t: 'vs', say: 'Deux façons de demander la solution à la machine.', a: { h: 'Impératif', items: [['On écrit <b>comment</b> chercher : ordre, test, retour arrière', 'En impératif, on écrit comment chercher : l’ordre de parcours, le test, le retour arrière.'], ['Un changement d’énoncé = réécrire l’algorithme', 'Un changement d’énoncé oblige à réécrire l’algorithme.']] }, b: { h: 'Déclaratif', items: [['On écrit <b>ce que</b> la solution vérifie : variables, domaines, contraintes', 'En déclaratif, on écrit ce que la solution doit vérifier.'], ['Un changement = ajouter ou retirer une contrainte', 'Un changement, c’est une contrainte de plus ou de moins.']] } },
    { t: 'code', h: 'Le modèle MiniZinc', code: `
int: nc = 3;                 % nombre de couleurs
var 1..nc: wa;  var 1..nc: nt;  var 1..nc: sa;
var 1..nc: q;   var 1..nc: nsw; var 1..nc: v;  var 1..nc: t;
constraint wa != nt /\\ wa != sa;
constraint nt != sa /\\ nt != q;
constraint sa != q /\\ sa != nsw /\\ sa != v;
constraint q != nsw /\\ nsw != v;
solve satisfy;`, steps: [
      { lines: [1, 3], say: 'Les variables et leurs domaines : une couleur par région.' },
      { lines: [4, 7], say: 'Les contraintes : une inégalité par frontière.' },
      { lines: [8, 8], say: 'Et aucune instruction de recherche : le solveur s’en charge.' }] },
    { t: 'points', h: 'Le Saint Graal ?', items: [
      ['« L’utilisateur énonce le problème, l’ordinateur le résout » (Freuder, 1997)', 'Freuder, en 1997 : l’utilisateur énonce le problème, l’ordinateur le résout.'],
      ['Problème réel → modèle (X, D, C) → solveur (propagation + recherche) → solutions', 'Du problème réel on passe à un modèle, variables, domaines, contraintes, puis le solveur propage et cherche.'],
      ['Déclaratif ne veut pas dire magique : un bon modèle peut être des milliers de fois plus rapide', 'Mais déclaratif ne veut pas dire magique : un bon modèle peut être des milliers de fois plus rapide qu’un modèle naïf.']] },
    { t: 'table', table: 'csp-nq', h: 'L’explosion combinatoire : les n reines', say: 'Les n reines : le nombre d’essais naïfs explose, les solutions sont rares. Les solutions sont comptées par le solveur.' },
    { t: 'slide', d: 'csp', n: 7, cap: 'TP2 · slides CSP, slide 7 : décrire le problème', say: 'Le modèle MiniZinc de l’Australie, slide sept.' },
    { t: 'recap', items: [
      ['On décrit le problème : variables, domaines, contraintes', 'On décrit le problème : variables, domaines, contraintes.'],
      ['Le solveur cherche : propagation et recherche', 'Le solveur cherche, par propagation et recherche.'],
      ['Un modèle se modifie en ajoutant des contraintes', 'Modifier un modèle, c’est ajouter ou retirer des contraintes.']] },
  ] };

  L.csp2 = { tp: 2, title: 'Définitions, propagation et recherche', scenes: [
    { t: 'title', h: 'Définitions, propagation et recherche', sub: 'TP2 · comment travaille un solveur', say: 'Deuxième leçon du TP deux : les définitions formelles, et les deux idées clés du solveur.' },
    { t: 'formula', h: 'Un CSP', tex: R`$$P=(X,D,C)$$`, say: 'Un problème de satisfaction de contraintes est un triplet : variables, domaines, contraintes.', items: [
      [R`$X=\{x_1,\dots,x_n\}$, chacune avec un domaine fini $D_i$`, 'Un ensemble fini de variables, chacune avec un domaine fini.'],
      [R`Contrainte $c=(\mathrm{scp}(c),\mathrm{rel}(c))$ : portée et tuples permis ; arité $k$`, 'Une contrainte, c’est une portée et une relation : les tuples permis. Son arité est le nombre de variables.'],
      ['Une contrainte est une <b>relation</b> : elle n’a pas de sens de lecture', 'Une contrainte est une relation : x plus y égale z sert aussi bien à déduire x que z.'],
      ['Solution : affectation totale qui satisfait toutes les contraintes', 'Une solution est une affectation totale qui satisfait toutes les contraintes.']] },
    { t: 'table', table: 'csp-p0', h: 'L’exemple courant P0', say: 'L’exemple des slides : x inférieur à y, y différent de z, x plus z égale quatre, sur un, deux, trois.', sayEnd: 'Le solveur trouve exactement deux solutions.' },
    { t: 'points', h: 'Le piège classique', items: [
      ['Une affectation partielle cohérente ne se prolonge pas toujours en solution', 'Une affectation partielle cohérente ne se prolonge pas toujours en solution.'],
      [R`$\{x\mapsto 3\}$ est cohérente… mais $x<y$ demande $y>3$`, 'x égale trois est cohérente, mais x inférieur à y demande alors un y supérieur à trois : impasse.'],
      ['Toute la difficulté : repérer tôt les affectations « sans avenir »', 'Toute la difficulté de la recherche : repérer au plus tôt les affectations sans avenir.']] },
    { t: 'domains', prob: 'xyz', h: 'Idée n° 1 : la propagation', say: 'X, Y et Z entre un et cinq ; Z au plus trois, X inférieur à Y, Y inférieur à Z. Chaque contrainte filtre les domaines.', sayEnd: 'Point fixe atteint : {D}. Solution trouvée sans aucune recherche.' },
    { t: 'points', h: 'Idée n° 2 : la recherche arborescente', items: [
      ['Choisir une variable non fixée', 'Quand la propagation ne suffit plus, on choisit une variable non fixée.'],
      ['Lui donner une valeur (branchement), puis propager', 'On lui donne une valeur, c’est le branchement, puis on propage.'],
      ['Domaine vide : on revient en arrière', 'Si un domaine devient vide, on revient en arrière.'],
      ['La recette : recherche + propagation + heuristiques', 'La recette d’un solveur : recherche, propagation et heuristiques.']] },
    { t: 'slide', d: 'csp', n: 13, cap: 'TP2 · slides CSP, slide 13 : la propagation', say: 'La propagation pas à pas, slide treize.' },
    { t: 'quiz', q: 'Une affectation partielle est cohérente. Peut-on en conclure qu’elle mène à une solution ?', opts: ['Non : elle peut n’avoir aucun prolongement', 'Oui, toujours', 'Oui, si elle fixe plus de la moitié des variables', 'Seulement pour des contraintes binaires'], a: 0, expl: 'Exemple P0 : x = 3 est cohérente, mais aucune valeur de y ne vérifie x < y.' },
  ] };
  TB['csp-p0'] = () => ({ head: ['x', 'y', 'z'], rows: C.p0().sols.map(s => [s.x, s.y, s.z]) });

  L.csp3 = { tp: 2, title: 'Bien modéliser', scenes: [
    { t: 'title', h: 'Bien modéliser', sub: 'TP2 · critères, vues et n reines', say: 'Troisième leçon : ce qui fait un bon modèle.' },
    { t: 'points', h: 'Les critères d’un bon modèle', items: [
      ['<b>Correct</b> : ses solutions sont exactement celles du problème', 'Correct : ses solutions sont exactement celles du problème.'],
      ['<b>Compact</b> : peu de variables, domaines serrés', 'Compact : peu de variables et des domaines serrés.'],
      ['<b>Propagation forte</b> : les déductions arrivent tôt', 'Une propagation forte : les déductions arrivent tôt.'],
      ['<b>Peu de symétries</b> ; <b>lisible</b> ; modèle séparé des données', 'Peu de symétries, lisible, et le modèle séparé des données : le fichier mzn décrit une famille, le fichier dzn une instance.']] },
    { t: 'points', h: 'Plusieurs points de vue', items: [
      ['Vue primale <code>pos[j]</code> : position du job j ; vue duale <code>job[p]</code> : job en position p', 'Ordonnancer des jobs : la vue primale donne la position de chaque job, la vue duale le job de chaque position.'],
      ['Chaque contrainte s’écrit mieux dans l’une des vues', 'Une précédence s’écrit facilement avec les positions, un coût de réglage entre jobs consécutifs avec la vue duale.'],
      [R`<b>Channeling</b> : $pos_j=p \iff job_p=j$ (<code>inverse</code>)`, 'Les contraintes de channeling relient les deux vues, par exemple inverse : les déductions passent d’une vue à l’autre.'],
      ['<b>Contrainte redondante</b> : ne change pas les solutions, aide à déduire plus tôt', 'Une contrainte redondante ne change pas les solutions, mais aide le solveur à déduire plus tôt. Seule l’expérience tranche.']] },
    { t: 'code', h: 'Les n reines en MiniZinc', code: `
int: n;
array[1..n] of var 1..n: q;   % q[i] = colonne de la reine de la ligne i
constraint forall(i in 1..n, j in i+1..n) (
    q[i] != q[j] /\\
    q[i] + i != q[j] + j /\\
    q[i] - i != q[j] - j
);
solve satisfy;`, steps: [
      { lines: [2, 2], say: 'Une reine par ligne : q de i est sa colonne. Deux reines ne peuvent plus partager une ligne : c’est réglé par le choix des variables.' },
      { lines: [4, 4], say: 'Pas la même colonne.' },
      { lines: [5, 6], say: 'Pas la même diagonale : valeur absolue de q i moins q j différente de j moins i, ce qui donne ces deux inégalités.' },
      { lines: [3, 3], say: 'Et seulement pour i inférieur à j : l’attaque est symétrique, tester les deux sens serait redondant.' }] },
    { t: 'slide', d: 'csp', n: 36, cap: 'TP2 · slides CSP, slide 36 : le code des n reines', say: 'Le code complet, slide trente-six.' },
    { t: 'points', h: 'Entiers ou booléens ?', items: [
      ['Entiers : peu de variables, idéal avec les contraintes globales', 'Les variables entières : peu de variables, idéales avec les contraintes globales.'],
      [R`Booléens : comptages faciles, mais $n^2$ variables`, 'Les booléens facilitent les comptages, mais demandent n au carré variables.'],
      ['Règle pratique : commencer en entiers, ajouter une vue booléenne si utile', 'Règle pratique : commencer en entiers, et n’ajouter une vue booléenne que si elle simplifie vraiment.']] },
    { t: 'quiz', q: 'Dans le modèle des n reines, pourquoi n’écrit-on aucune contrainte « pas sur la même ligne » ?', opts: ['Le choix q[i] = colonne de la ligne i l’impose déjà', 'Le solveur l’ajoute tout seul', 'Elle est couverte par les diagonales', 'Elle est inutile pour n pair'], a: 0, expl: 'Une variable par ligne : chaque ligne reçoit exactement une reine, par construction.' },
  ] };

  L.csp4 = { tp: 2, title: 'Contraintes globales, réification et symétries', scenes: [
    { t: 'title', h: 'Contraintes globales, réification, symétries', sub: 'TP2 · les outils du modélisateur', say: 'Quatrième leçon : les contraintes globales, la réification et les symétries.' },
    { t: 'points', h: 'Simple ou global ?', items: [
      [R`$x_1,x_2\in\{1,2\}$, $x_3\in\{1,2,3\}$, tous différents`, 'Exemple de la slide : x1 et x2 dans un, deux, x3 dans un, deux, trois, tous différents.'],
      ['Avec trois ≠ arc-cohérents : rien n’est retiré', 'Avec trois inégalités prises une à une, rien n’est retiré.'],
      [R`Avec <code>alldifferent</code> (GAC) : $x_1,x_2$ prennent 1 et 2, donc $x_3=3$`, 'Avec la contrainte globale alldifferent, on voit que x1 et x2 se partagent un et deux : x3 vaut trois.'],
      ['Global : plus expressif, filtrage plus fort, un seul propagateur', 'Une contrainte globale est plus expressive, filtre plus fort et coûte un seul propagateur.']] },
    { t: 'points', h: 'Le catalogue', items: [
      ['<code>alldifferent</code>, <code>global_cardinality</code>', 'alldifferent pour les affectations, global cardinality pour les quotas.'],
      ['<code>element</code> : un tableau indexé par une variable', 'element : un tableau indexé par une variable, par exemple le coût d’une tâche selon l’employé choisi.'],
      ['<code>table</code>, <code>regular</code> (automate), <code>circuit</code> (un seul cycle)', 'table pour les compatibilités, regular pour les séquences reconnues par un automate, circuit pour un tour unique.'],
      ['<code>cumulative</code>, <code>lex_lesseq</code> (casser les symétries)', 'cumulative pour l’ordonnancement sur ressource limitée, lex lesseq pour casser les symétries.']] },
    { t: 'table', table: 'csp-nurse', h: 'regular : les rotations d’une infirmière', say: 'Jamais plus de deux nuits d’affilée, et pas de jour après une nuit : un automate à trois états lit chaque rotation.' },
    { t: 'points', h: 'Réification et connecteurs logiques', items: [
      [R`Réifier $c$ : un booléen $b$ tel que $b\iff c$`, 'Réifier une contrainte, c’est lui associer un booléen qui dit si elle est satisfaite.'],
      ['Usages : compter, conditionner, pénaliser', 'Cela sert à compter, à conditionner, à pénaliser des préférences.'],
      [R`Disjonction $s_i+d_i\le s_j \lor s_j+d_j\le s_i$ : propagation faible`, 'Une disjonction ne déduit rien tant qu’un côté n’est pas faux : pour l’ordonnancement, on préfère disjunctive ou cumulative.']] },
    { t: 'points', h: 'Symétries', items: [
      ['Une symétrie envoie toute solution sur une solution', 'Une symétrie envoie toute solution sur une solution. Elles forment un groupe.'],
      ['Idéal : explorer une seule solution par <b>orbite</b>', 'L’idéal : n’explorer qu’une solution par orbite.'],
      ['4 reines : 2 solutions, une seule orbite', 'Aux quatre reines, les deux solutions sont l’image l’une de l’autre par réflexion : une seule orbite.']] },
    { t: 'table', table: 'csp-orb', h: 'Solutions et orbites, calculées', say: 'Calcul : pour huit reines, quatre-vingt-douze solutions, mais seulement douze orbites sous les huit symétries du carré.' },
    { t: 'slide', d: 'csp', n: 39, cap: 'TP2 · slides CSP, slide 39 : simple ou global', say: 'L’exemple de alldifferent, slide trente-neuf.' },
    { t: 'quiz', q: 'Pourquoi alldifferent(succ) ne suffit-il pas pour un tour de voyageur de commerce ?', opts: ['Il autorise plusieurs sous-cycles', 'Il interdit de revenir au départ', 'Il impose un ordre croissant', 'Il ne gère pas les distances'], a: 0, expl: 'Des successeurs tous différents peuvent former plusieurs boucles ; circuit impose un seul cycle.' },
  ] };
  TB['csp-orb'] = () => ({ head: ['n', 'solutions', 'orbites'], rows: [4, 5, 6, 8].map(n => { const o = C.orbits(n); return [n, o.solutions, o.orbits]; }) });

  L.csp5 = { tp: 2, title: 'Optimiser sous contraintes', scenes: [
    { t: 'title', h: 'Optimiser sous contraintes', sub: 'TP2 · du CSP au COP', say: 'Cinquième leçon : l’optimisation sous contraintes.' },
    { t: 'formula', h: 'Problème d’optimisation sous contraintes', tex: R`$$(P,f),\qquad f(s^*)=\min_{s\in sol(P)} f(s)$$`, say: 'Un COP, c’est un CSP plus une fonction objectif à minimiser ou maximiser.', items: [
      ['Branch &amp; Bound : trouver <i>s</i>, exiger mieux, recommencer', 'L’idée : trouver une solution, exiger strictement mieux, et recommencer jusqu’à l’impossibilité.'],
      ['Borne primale (meilleure solution) et borne duale ; optimum prouvé quand elles se rejoignent', 'La borne primale descend avec les solutions trouvées, la borne duale monte ; l’optimum est prouvé quand elles se rejoignent.'],
      ['Souvent, trouver est rapide et prouver est long', 'Souvent, l’optimum arrive tôt, et l’essentiel du temps sert à prouver qu’on ne peut pas faire mieux.']] },
    { t: 'points', h: 'Problèmes surcontraints', items: [
      ['Max-CSP : satisfaire le plus de contraintes', 'Max CSP : satisfaire le plus grand nombre de contraintes.'],
      ['CSP pondéré : minimiser la somme des poids violés', 'Le CSP pondéré minimise la somme des poids des contraintes violées.'],
      ['Contraintes dures / souples (pénalisées dans l’objectif)', 'Les contraintes dures doivent être satisfaites ; les souples sont pénalisées dans l’objectif.']] },
    { t: 'table', table: 'csp-knap', h: 'Le sac à dos du TP (exercice 7)', say: 'Capacité quinze, cinq objets : le solveur énumère les trente-deux sous-ensembles.' },
    { t: 'code', h: 'Le sac à dos en MiniZinc', code: `
int: n;  int: capacity;
array[1..n] of int: weight;
array[1..n] of int: value;
array[1..n] of var 0..1: take;
constraint sum(i in 1..n)(weight[i] * take[i]) <= capacity;
solve maximize sum(i in 1..n)(value[i] * take[i]);`, steps: [
      { lines: [1, 3], say: 'Les paramètres sont déclarés sans valeur : ils viennent du fichier de données.' },
      { lines: [4, 4], say: 'Une seule question par objet : le prend-on ? Une variable zéro ou un.' },
      { lines: [5, 5], say: 'La capacité.' },
      { lines: [6, 6], say: 'Et solve maximize remplace solve satisfy.' }] },
    { t: 'slide', d: 'csp', n: 59, cap: 'TP2 · slides CSP, slide 59 : trouver ou prouver', say: 'Les bornes primale et duale, slide cinquante-neuf.' },
    { t: 'quiz', q: 'En minimisation, quand l’optimum est-il prouvé ?', opts: ['Quand la borne inférieure rejoint la borne supérieure', 'Dès la première solution', 'Quand le gap dépasse 0', 'Quand toutes les variables sont fixées'], a: 0, expl: 'LB = UB : aucune solution ne peut faire mieux que celle trouvée.' },
  ] };

  L.csp6 = { tp: 2, title: 'Recherche et backtracking', scenes: [
    { t: 'title', h: 'Recherche et backtracking', sub: 'TP2 · l’arbre de recherche', say: 'Sixième leçon : l’arbre de recherche et le backtracking.' },
    { t: 'points', h: 'L’espace de recherche', items: [
      ['Nœud = affectation partielle ; racine = rien d’affecté ; feuilles = affectations totales', 'Chaque nœud est une affectation partielle ; la racine n’affecte rien, les feuilles affectent tout.'],
      [R`$\sum_{k=0}^{n} d^k=\frac{d^{n+1}-1}{d-1}=O(d^n)$ nœuds`, 'Le nombre de nœuds est en d puissance n : pour deux variables à trois valeurs, un plus trois plus neuf, treize nœuds.'],
      ['Parcours en profondeur : mémoire linéaire', 'On parcourt en profondeur : les solutions sont aux feuilles et la mémoire reste linéaire.']] },
    { t: 'table', table: 'csp-tree', h: 'L’ordre des variables change la taille de l’arbre', say: 'x a dix valeurs, y en a deux, sans contrainte : même nombre de feuilles, mais moins de nœuds en plaçant le petit domaine en haut.' },
    { t: 'points', h: 'Deux heuristiques complémentaires', items: [
      ['Variables : <b>fail-first</b> (d’abord la plus contrainte)', 'Pour les variables, fail first : essayer d’abord là où l’on risque le plus d’échouer, pour échouer haut dans l’arbre.'],
      ['Valeurs : <b>succeed-first</b> (d’abord la plus prometteuse)', 'Pour les valeurs, succeed first : d’abord celle qui a le plus de chances de mener à une solution.'],
      ['Pour tout énumérer ou prouver l’impossibilité, l’ordre des valeurs ne compte pas', 'Pour énumérer toutes les solutions ou prouver qu’il n’y en a pas, l’ordre des valeurs ne change rien.']] },
    { t: 'queens', algo: 'bt', n: 4, est: 30, say: 'Backtracking simple sur quatre reines : x i est la ligne de la reine de la colonne i. Vert : affectation cohérente ; rouge : échec.', sayEnd: 'Première solution {sol}, après {nodes} nœuds dont {fails} échecs.' },
    { t: 'slide', d: 'csp', n: 76, cap: 'TP2 · slides CSP, slide 76 : l’arbre complet', say: 'L’arbre complet des slides : vingt-six nœuds, dix-huit échecs, comme le calcul.' },
    { t: 'quiz', q: 'Pourquoi place-t-on en haut de l’arbre les variables à petit domaine ?', opts: ['Moins de nœuds internes pour le même nombre de feuilles', 'Plus de solutions', 'Moins de feuilles', 'Pour respecter l’ordre alphabétique'], a: 0, expl: 'x puis y : 31 nœuds ; y puis x : 23 nœuds ; 20 feuilles dans les deux cas.' },
  ] };

  L.csp7 = { tp: 2, title: 'Cohérences locales, FC et MAC', scenes: [
    { t: 'title', h: 'Cohérences locales, forward checking, MAC', sub: 'TP2 · filtrer pendant la recherche', say: 'Septième leçon : filtrer les domaines pendant la recherche.' },
    { t: 'points', h: 'Cohérences locales', items: [
      ['Filtrer : retirer des valeurs sans perdre de solution', 'Filtrer, c’est retirer des valeurs sans perdre aucune solution. Un domaine vide prouve l’impossibilité sans chercher.'],
      ['<b>Nœud-cohérence</b> : les contraintes unaires', 'La nœud-cohérence traite les contraintes unaires, en une passe.'],
      ['<b>Arc-cohérence</b> : chaque valeur a un <b>support</b> chez le voisin', 'L’arc-cohérence exige que chaque valeur ait un support chez la variable voisine.'],
      ['<b>GAC</b> : la même idée pour une contrainte d’arité quelconque', 'L’arc-cohérence généralisée étend l’idée aux contraintes de toute arité.'],
      ['<b>Cohérence de bornes</b> : seulement min et max ; plus faible, moins coûteuse', 'La cohérence de bornes ne vérifie que le minimum et le maximum : plus faible, mais bien moins coûteuse.']] },
    { t: 'quiz', make: 'csp-gac' },
    { t: 'queens', algo: 'fc', n: 4, est: 14, say: 'Forward checking : après chaque affectation, on retire des domaines futurs les valeurs incompatibles. Les points marquent les valeurs retirées.', sayEnd: '{nodes} nœuds, {fails} échecs : les impasses sont vues dès qu’un domaine se vide.' },
    { t: 'queens', algo: 'mac', n: 4, est: 10, say: 'MAC, pour maintenir l’arc-cohérence : les retraits se propagent entre variables futures, jusqu’au point fixe.', sayEnd: '{nodes} nœuds, {fails} échec : x1 égale un échoue sans autre choix, puis x1 égale deux ramène tout à des singletons.' },
    { t: 'table', table: 'csp-cmp', h: 'Comparaison sur les 4 reines', say: 'Jusqu’à la première solution, ordre statique, valeurs croissantes :', sayEnd: 'Mais un nœud de MAC coûte plus cher : sur les problèmes difficiles, MAC l’emporte, et c’est le comportement par défaut des solveurs.' },
    { t: 'points', h: 'Le moteur de propagation', items: [
      ['Chaque contrainte = un <b>propagateur</b> abonné à des événements', 'Dans un vrai solveur, chaque contrainte est un propagateur, abonné à des événements sur ses variables.'],
      ['Événements : fix, bound, domain', 'Les événements : variable fixée, borne modifiée, valeur retirée.'],
      ['File de propagateurs jusqu’au point fixe ; les moins chers d’abord', 'Le moteur vide une file de propagateurs jusqu’au point fixe, en passant d’abord les moins chers.']] },
    { t: 'slide', d: 'csp', n: 92, cap: 'TP2 · slides CSP, slide 92 : comparaison', say: 'La comparaison des slides, slide quatre-vingt-douze : les mêmes nombres.' },
    { t: 'quiz', make: 'csp-fc' },
  ] };

  L.csp8 = { tp: 2, title: 'Le TP MiniZinc : les exercices', scenes: [
    { t: 'title', h: 'Le TP MiniZinc', sub: 'TP2 · les exercices guidés', say: 'Dernière leçon : les exercices du TP MiniZinc, et les solutions calculées.' },
    { t: 'points', h: 'Premiers modèles', items: [
      ['Golf : 18 trous de longueur 3, 4 ou 5, total 72', 'Le golf : dix-huit trous de longueur trois, quatre ou cinq, pour un total de soixante-douze. Recherche first fail, valeur aléatoire, pour obtenir toutes les configurations possibles.'],
      ['Australie : avec 2 couleurs, aucune solution', 'L’Australie : avec deux couleurs, aucune solution, à cause du triangle formé par WA, NT et SA.'],
      ['SEND + MORE = MONEY : <code>alldifferent</code> plutôt que 28 inégalités', 'SEND plus MORE égale MONEY : alldifferent plutôt que vingt-huit inégalités.']] },
    { t: 'table', table: 'csp-send', h: 'SEND + MORE = MONEY, résolu', say: 'Le calcul donne la solution de l’énoncé.' },
    { t: 'table', table: 'csp-zebra', h: 'L’énigme du zèbre', say: 'Le zèbre : cinq maisons, cinq catégories, quatorze indices. Le bon point de vue : pour chaque valeur, le numéro de sa maison.', sayEnd: '' },
    { t: 'points', h: 'Sudoku, n reines, sac à dos', items: [
      ['Sudoku : modèle générique (.mzn), grille dans un fichier de données (.dzn)', 'Le sudoku sépare le modèle générique de la grille, placée dans un fichier de données.'],
      ['n reines : casser la symétrie miroir, par exemple q[1] &lt; q[n]', 'Les n reines : on casse la symétrie miroir, par exemple q de un inférieur à q de n.'],
      ['Sac à dos : <code>solve maximize</code>', 'Le sac à dos passe à solve maximize.']] },
    { t: 'table', table: 'csp-sudoku', h: 'Le sudoku de l’énoncé', say: 'La grille de l’énoncé, résolue par le calcul : la solution est unique.' },
    { t: 'points', h: 'Pour aller plus loin', items: [
      ['Secret Santa : un cadeau chacun, couples interdits ; une seule chaîne avec <code>circuit</code>', 'Secret Santa : chacun donne et reçoit un cadeau, certaines paires sont interdites ; une chaîne unique s’obtient avec circuit.'],
      ['Tour du cavalier : successeurs limités aux sauts, un seul tour avec <code>circuit</code>', 'Le tour du cavalier : les successeurs sont limités aux sauts, et circuit impose un seul tour.'],
      ['Affectation avec contraintes souples : objectif pondéré par priorité', 'L’affectation avec contraintes souples : un objectif pondéré qui respecte l’ordre des priorités.'],
      ['Meeting d’athlétisme, championnat aller-retour, workflow d’agents IA', 'Puis trois grands modèles : un meeting d’athlétisme, un championnat aller retour, et un workflow d’agents d’intelligence artificielle.']] },
    { t: 'quiz', make: 'csp-zebra' },
    { t: 'slide', d: 'cspt', n: 1, cap: 'TP2 · énoncé du TP MiniZinc, page 1 : sommaire', say: 'Le sommaire de l’énoncé : treize exercices.' },
    { t: 'recap', items: [
      ['Variables bien choisies = contraintes en moins', 'Des variables bien choisies, ce sont des contraintes en moins.'],
      ['Contraintes globales dès qu’un motif se reconnaît', 'Les contraintes globales dès qu’un motif se reconnaît.'],
      ['Valider sur de petites instances, puis mesurer', 'D’abord correct, sur de petites instances ; ensuite rapide.']] },
  ] };
  TB['csp-send'] = () => { const s = C.sendMore(); return { head: ['', 'nombre'], rows: [['SEND', s.send], ['+ MORE', s.more], ['= MONEY', s.money]], note: `Lettres : ${Object.entries(s.sol).map(([k, v]) => `${k} = ${v}`).join(', ')}.` }; };
  TB['csp-sudoku'] = () => { const s = C.sudoku(); return { head: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(String), rows: s.grid.map((r, i) => r.map((x, j) => C.SUDOKU[i][j] ? `<b>${x}</b>` : x)), note: `${s.givens} cases données (en gras) ; solution unique : ${s.unique ? 'oui' : 'non'}.` }; };

  const TPS = [
    { id: 1, title: 'TP1 · Analyse de réseaux sociaux (SNA)', prof: 'Pr Philippe Fortemps', lessons: ['sna1', 'sna2', 'sna3', 'sna4', 'sna5', 'sna6', 'sna7'] },
    { id: 2, title: 'TP2 · Programmation par contraintes (MiniZinc)', prof: 'Pr Philippe Fortemps', lessons: ['csp1', 'csp2', 'csp3', 'csp4', 'csp5', 'csp6', 'csp7', 'csp8'] },
  ];
  for (const [id, l] of Object.entries(L)) { l.kicker = `TP${l.tp} · Pr Fortemps`; l.id = id; }
  window.COURSE.tpLessons = L;
  window.COURSE.tpList = TPS;
})();
