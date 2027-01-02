// Scènes animées des TP du Pr Fortemps, branchées sur le lecteur de leçons (js/express.js) :
//   graph   : un réseau dessiné, des nœuds et arêtes surlignés, des mesures calculées affichées sous chaque nœud ;
//   table   : un tableau calculé dont les lignes apparaissent une à une ;
//   queens  : backtracking, forward checking ou MAC joués sur l'échiquier des n reines (journal du solveur) ;
//   domains : domaines filtrés contrainte par contrainte jusqu'au point fixe ;
//   code    : un extrait MiniZinc ou Python dont les lignes s'éclairent au fil des explications.
// Toutes les valeurs viennent de js/tp-outils.js (TPO).
(function (global) {
  const X = global.EXPRESS, O = global.TPO, g = O.GRAPHE, fmt = O.fmt;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAL = ['#0e7c86', '#c2570c', '#6d5bd0', '#1f7a4d', '#b8325a', '#8a6d00'];

  // ---------------------------------------------------------------- mesures d'un nœud ou d'un graphe
  const cache = new WeakMap();
  function M(G) {
    if (!cache.has(G)) { const b = g.brandes(G); cache.set(G, { btw: b.nodes, ebtw: b.edges, eig: g.eigen(G), pr: g.pagerank(G) }); }
    return cache.get(G);
  }
  const NODE = {
    deg: (G, u) => g.degree(G, u), in: (G, u) => g.inDeg(G, u), out: (G, u) => g.outDeg(G, u),
    clo: (G, u) => g.closeness(G, u), har: (G, u) => g.harmonic(G, u), btw: (G, u) => M(G).btw.get(u),
    eig: (G, u) => M(G).eig.get(u), pr: (G, u) => M(G).pr.get(u), ecc: (G, u) => g.ecc(G, u),
    clu: (G, u) => g.clustering(G, u), k: (G, u) => g.nb(G, u).length,
    e: (G, u) => g.clusterDetail(G, u).e, poss: (G, u) => g.clusterDetail(G, u).possible,
  };
  const list = a => a.join(', ');
  const GRAPH = {
    n: G => G.nodes.length, m: G => g.m(G), mmax: G => g.mmax(G), density: G => g.density(G), recip: G => g.reciprocity(G),
    diameter: G => g.diameter(G), radius: G => g.radius(G), avgdist: G => g.avgDist(G), center: G => list(g.center(G)), periphery: G => list(g.periphery(G)),
    triangles: G => g.triangles(G), triples: G => g.triples(G), transitivity: G => g.transitivity(G), avgclu: G => g.avgClustering(G), kmean: G => g.degreeMean(G),
    bridges: G => g.bridges(G).map(e => e.join('–')).join(', ') || 'aucun', artic: G => list(g.articulations(G)) || 'aucun', comps: G => g.components(G).length,
  };
  // Remplit une phrase : {deg:B}, {clo:D}, {g:diameter}, {dist:A,J}, {lp}, {gn:0}, {mod:gn}…
  function fill(G, txt, st = {}) {
    return String(txt || '').replace(/\{(\w+)(?::([^}]+))?\}/g, (all, k, a) => {
      if (k === 'g') return fmt(GRAPH[a](G));
      if (k === 'dist') { const [u, v] = a.split(','); return fmt(g.dist(G, u, v)); }
      if (k === 'link') { const [u, v, w] = a.split(','); return fmt(g.linkScores(G, u, v)[w]); }
      if (k === 'gnedge') { const e = gnLog(G)[+a]; return e.edge.join('–'); }
      if (k === 'gnval') return fmt(gnLog(G)[+a].value);
      if (k === 'mod') return fmt(g.modularity(G, a === 'lp' ? g.labelProp(G).parts : gnLog(G).slice(-1)[0].parts));
      if (k === 'parts') return (a === 'lp' ? g.labelProp(G).parts : gnLog(G).slice(-1)[0].parts).map(p => '« ' + p.join(', ') + ' »').join(' et ');
      if (NODE[k]) return fmt(NODE[k](G, a));
      return all;
    });
  }
  const gnCache = new WeakMap();
  const gnLog = G => { if (!gnCache.has(G)) gnCache.set(G, g.girvanNewman(G)); return gnCache.get(G); };

  // ---------------------------------------------------------------- dessin d'un réseau
  const key = (u, v, directed) => directed ? u + '>' + v : [u, v].sort().join('~');
  function svgGraph(G, st) {
    const P = G.pos, R = 17, xs = G.nodes.map(v => P[v][0]), ys = G.nodes.map(v => P[v][1]);
    const x0 = Math.min(...xs) - 30, y0 = Math.min(...ys) - 30, W = Math.max(...xs) - x0 + 30, H = Math.max(...ys) - y0 + (st.metric ? 50 : 30);
    const colorOf = v => st.fill && st.fill[v] != null ? st.fill[v] : st.parts ? PAL[st.parts.findIndex(p => p.includes(v)) % PAL.length] : null;
    let arcs = '';
    const seen = new Set();
    for (const [u, v, w] of G.edges) {
      const k = key(u, v, G.directed); if (st.removed && st.removed.has(key(u, v, false))) continue;
      const [x1, y1] = P[u], [x2, y2] = P[v];
      const hl = st.edges && (st.edges.has(key(u, v, false)));
      if (u === v) { arcs += `<path class="tg-e${hl ? ' hl' : ''}" d="M${x1 - 8} ${y1 - R + 2} C ${x1 - 30} ${y1 - 55}, ${x1 + 30} ${y1 - 55}, ${x1 + 8} ${y1 - R + 2}" fill="none"/>`; continue; }
      const both = G.directed && G.adj.get(v).has(u), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, off = both ? 5 : 0;
      const sx = x1 + dx / L * R + nx * off, sy = y1 + dy / L * R + ny * off, ex = x2 - dx / L * (R + (G.directed ? 4 : 0)) + nx * off, ey = y2 - dy / L * (R + (G.directed ? 4 : 0)) + ny * off;
      const sw = G.edges.some(e => e[2] > 1) ? Math.min(7, 1 + w / 2.2) : 2;
      arcs += `<line class="tg-e${hl ? ' hl' : ''}" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" style="stroke-width:${sw}"${G.directed ? ' marker-end="url(#tgah)"' : ''}/>`;
      if (st.weights && w > 1 && !seen.has(k)) arcs += `<text class="tg-w" x="${((sx + ex) / 2 + nx * 9).toFixed(1)}" y="${((sy + ey) / 2 + ny * 9 + 4).toFixed(1)}">${w}</text>`;
      seen.add(k);
    }
    const nodes = G.nodes.map(v => { const [x, y] = P[v], c = colorOf(v), hl = st.nodes && st.nodes.has(v);
      const val = st.metric ? NODE[st.metric](G, v) : null;
      return `<g class="tg-n${hl ? ' hl' : ''}${st.dim && !hl ? ' dim' : ''}"><circle cx="${x}" cy="${y}" r="${R}"${c ? ` style="fill:${c};stroke:${c}"` : ''}/><text x="${x}" y="${y + 5}"${c ? ' class="on"' : ''}>${esc(v)}</text>${val != null ? `<text class="tg-v" x="${x}" y="${y + R + 16}">${esc(fmt(val, 2))}</text>` : ''}</g>`; }).join('');
    return `<svg class="tg" viewBox="${x0} ${y0} ${W} ${H}" style="max-width:${Math.round(W * 1.45)}px" role="img" aria-label="${esc(G.title)}"><defs><marker id="tgah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 9 5 0 9z" class="tg-ah"/></marker></defs>${arcs}${nodes}</svg>`;
  }

  X.SCENES.graph = (s, api) => {
    const G = O.G[s.g], st = { nodes: null, edges: null, metric: null, removed: new Set(), parts: null, fill: null, weights: !!s.weights, dim: false };
    const draw = () => { const b = api.stage.querySelector('.xp-board'); if (b) b.innerHTML = svgGraph(G, st); const lg = api.stage.querySelector('.tg-leg'); if (lg) lg.textContent = st.legend || ''; };
    return {
      html: `<div class="xp-net">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="xp-board"></div><div class="xp-vec tg-leg"></div></div>`, init: draw,
      steps: s.steps.map(x => ({
        act: async t => {
          st.nodes = x.nodes ? new Set(x.nodes) : x.keep ? st.nodes : null;
          st.edges = x.edges ? new Set(x.edges.map(([u, v]) => key(u, v, false))) : x.keep ? st.edges : null;
          st.dim = !!x.dim; if ('metric' in x) st.metric = x.metric; if (x.legend != null) st.legend = x.legend;
          if (x.gn != null) { const e = gnLog(G)[x.gn]; st.edges = new Set([key(e.edge[0], e.edge[1], false)]); draw(); X.Sfx.play('pop'); if (!await api.wait(700, t)) return false; st.removed.add(key(e.edge[0], e.edge[1], false)); st.edges = null; if (x.gn === gnLog(G).length - 1) st.parts = e.parts; }
          if (x.parts === 'lp') st.parts = g.labelProp(G).parts; else if (x.parts === null) st.parts = null;
          if (x.color === 'aus') { const sol = O.CSP.australia(3).sols[0]; st.fill = Object.fromEntries(Object.entries(sol).map(([k, c]) => [k, ['#c2410c', '#15803d', '#1d4ed8'][c - 1]])); }
          draw(); return api.wait(250, t);
        },
        say: () => fill(G, x.say, st),
      })),
    };
  };
  X.fillGraph = fill;

  // ---------------------------------------------------------------- tableau calculé
  const TABLES = X.TABLES = {};
  X.SCENES.table = (s, api) => {
    const T = TABLES[s.table]();
    return {
      html: `<div class="xp-table">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="tg-scroll"><table><thead><tr>${T.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${T.rows.map((r, i) => `<tr data-step="r${i}"${T.hl && T.hl.includes(i) ? ' class="hl"' : ''}>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${T.note ? `<p class="xp-dead" data-step="note">${T.note}</p>` : ''}</div>`,
      steps: (s.say ? [{ say: s.say }] : []).concat(T.rows.map((r, i) => ({ show: 'r' + i, say: (T.says || [])[i] || '' })), T.note || s.sayEnd ? [{ show: 'note', say: s.sayEnd || '' }] : []),
    };
  };

  // ---------------------------------------------------------------- échiquier des reines
  X.SCENES.queens = (s, api) => {
    const n = s.n || 4, run = O.CSP.queens(n, s.algo), upto = s.upto || run.log.length;
    let nodes = 0, fails = 0;
    const board = (e, done) => {
      const asg = e ? e.asg : [], trial = e && e.k != null ? e : null;
      let h = '<table class="tg-board"><tbody>';
      for (let r = 1; r <= n; r++) { h += '<tr>'; for (let c = 0; c < n; c++) {
        const placed = asg[c] === r, tr = trial && trial.k === c && trial.v === r, out = e && e.D && e.D[c] && !e.D[c].includes(r) && c > (trial ? trial.k : -1);
        h += `<td class="${(r + c) % 2 ? 'dk' : ''}${tr ? (trial.ok ? ' try ok' : ' try ko') : ''}${out ? ' out' : ''}">${placed || tr ? '♛' : out ? '·' : ''}</td>`; }
        h += '</tr>'; }
      h += `</tbody><tfoot><tr>${Array.from({ length: n }, (_, c) => `<td>x${c + 1}</td>`).join('')}</tr></tfoot></table>`;
      return h;
    };
    const paint = (e) => { const b = api.stage.querySelector('.tg-qb'); if (b) b.innerHTML = board(e); const c = api.stage.querySelector('.tg-cnt'); if (c) c.innerHTML = `Nœuds : <b>${nodes}</b> · échecs : <b>${fails}</b>`; };
    const NAME = { bt: 'Backtracking simple', fc: 'Forward checking', mac: 'MAC (arc-cohérence maintenue)' };
    const steps = [{ say: s.say || '' }];
    run.log.slice(0, upto).forEach(e => steps.push({
      act: async t => { if (e.k != null) { nodes++; if (!e.ok) fails++; X.Sfx.play(e.ok ? 'pop' : 'bad'); } paint(e); return api.wait(e.k != null && !e.ok ? 650 : 450, t); },
      say: () => e.k != null && e.ok ? `x${e.k + 1} = ${e.v}` : e.back != null && s.sayBack ? `Retour sur x${e.back}` : '',
    }));
    steps.push({ say: () => String(s.sayEnd || '').replace(/\{nodes\}/g, run.nodes).replace(/\{fails\}/g, run.fails).replace(/\{sol\}/g, run.solution ? '(' + run.solution.join(', ') + ')' : 'aucune') });
    return { html: `<div class="xp-net">${s.h ? `<h3>${s.h}</h3>` : `<h3>${NAME[s.algo]} sur les ${n} reines</h3>`}<div class="tg-qb"></div><div class="xp-vec tg-cnt"></div></div>`, init: () => paint(null), steps };
  };

  // ---------------------------------------------------------------- domaines filtrés (slide 13)
  X.SCENES.domains = (s, api) => {
    const run = O.CSP[s.prob](), vars = Object.keys(run.D), vals = [1, 2, 3, 4, 5];
    let D = Object.fromEntries(vars.map(v => [v, vals.slice()]));
    const paint = hl => { const b = api.stage.querySelector('.tg-dom'); if (!b) return; b.innerHTML = `<table class="tg-domt"><tbody>${vars.map(v => `<tr><th>${v}</th>${vals.map(a => `<td class="${D[v].includes(a) ? '' : 'gone'}${hl && hl[v] && hl[v].includes(a) ? ' just' : ''}">${a}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
    const steps = [{ say: s.say || '' }].concat(run.log.map(e => ({
      act: async t => { D = e.D; paint(e.removed); X.Sfx.play('pop'); return api.wait(300, t); },
      say: () => `${e.c} : ${Object.entries(e.removed).map(([v, a]) => `on retire ${a.join(', ')} de ${v}`).join(' ; ')}.`,
    })), [{ say: () => String(s.sayEnd || '').replace('{D}', vars.map(v => `${v} = ${run.D[v].join(', ')}`).join(', ')) }]);
    return { html: `<div class="xp-net">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="tg-dom"></div></div>`, init: () => paint(null), steps };
  };

  // ---------------------------------------------------------------- code éclairé ligne par ligne
  X.SCENES.code = (s, api) => {
    const lines = s.code.replace(/^\n/, '').split('\n');
    const paint = (a, b) => { api.stage.querySelectorAll('.tg-code .ln').forEach((el, i) => el.classList.toggle('hl', a != null && i + 1 >= a && i + 1 <= b)); };
    return {
      html: `<div class="xp-code">${s.h ? `<h3>${s.h}</h3>` : ''}<pre class="tg-code"><code>${lines.map(l => `<span class="ln">${esc(l) || ' '}</span>`).join('\n')}</code></pre></div>`,
      steps: s.steps.map(x => ({ act: async t => { paint(...(x.lines || [null, null])); return true; }, say: x.say })),
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
