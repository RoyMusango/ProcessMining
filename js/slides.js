// Slides citées : chaque « slide 5 », « slides 2-3 », « synthèse 7-8 », « problème 3, slide 4 », « énoncé p. 2 »
// ou « corrigé p. 3 » devient un bouton qui affiche la page du PDF juste sous le paragraphe, sans quitter la fiche.
// Même fonctionnement que l'app d'Advanced Machine Learning (Learnable/app/js/slides.js).
// Images : slides/<deck>/<page du PDF>.webp, rendues par outils/extraire_slides.py.
// Les PDF « Slides_distribuees » sautent des slides : on cite le numéro IMPRIMÉ sur la slide (compteur « n / N »),
// et la table NUMS dit à quelle page du PDF il se trouve.
(function (global) {
  // deck -> [nom affiché, nombre de pages du PDF, numéros imprimés page par page (null : on cite la page), total imprimé]
  const DECKS = {
    p1: ['Problème 1 · slides', 9, [1, 2, 5, 6, 7, 8, 9, 10, 12], 12],
    p2: ['Problème 2 · slides', 8, [1, 2, 4, 5, 6, 8, 9, 10], 10],
    p3: ['Problème 3 · slides', 13, [1, 2, 4, 5, 6, 7, 9, 10, 12, 13, 14, 15, 16], 16],
    p4: ['Problème 4 · slides', 7, [1, 2, 3, 5, 6, 7, 8], 8],
    p5: ['Problème 5 · slides', 8, [1, 2, 4, 5, 6, 7, 8, 9], 9],
    p6: ['Problème 6 · slides', 7, [1, 2, 4, 5, 6, 7, 8], 8],
    t1: ['Problème 1 · synthèse', 11], t2: ['Problème 2 · synthèse', 11], t3: ['Problème 3 · synthèse', 19],
    t4: ['Problème 4 · synthèse', 8], t5: ['Problème 5 · synthèse', 11], t6: ['Problème 6 · synthèse', 11],
    e1: ['Énoncé séance 1', 2], e2: ['Énoncé séance 2', 2], e3: ['Énoncé séance 3', 2],
    s1: ['Corrigé séance 1', 3], s2: ['Corrigé séance 2', 3], s3: ['Corrigé séance 3', 3],
    guide: ['Guide de routage', 3],
    // Travaux pratiques du Pr Philippe Fortemps (rubrique « TP en vidéo ») ; slides SNA : deux slides par page du PDF
    sna: ['TP1 SNA · slides (Pr Fortemps)', 45], snac: ['TP1 SNA · aide-mémoire', 3], snal: ['TP1 SNA · énoncé du labo', 2],
    csp: ['TP2 CSP · slides (Pr Fortemps)', 81, [1, 2, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 46, 47, 48, 50, 51, 52, 53, 54, 56, 57, 58, 59, 61, 62, 63, 64, 66, 67, 68, 70, 71, 72, 74, 75, 76, 78, 79, 80, 81, 82, 83, 85, 86, 87, 89, 90, 91, 92, 94, 95, 96, 97], 97],
    cspc: ['TP2 CSP · aide-mémoire', 5], cspt: ['TP2 · énoncé du TP MiniZinc', 18],
  };
  const CHAPTERS = { pm1: 1, pm2: 2, pm3: 3, pm4: 4, pm5: 5, pm6: 6, pmx1: 'x1', pmx2: 'x2', pmx3: 'x3', pmr: 'r' };
  const isPage = d => !/^([pt]\d|csp)$/.test(d);        // énoncés, corrigés, guide, pages des TP : A4 (portrait)
  const pageOf = (d, n) => { const D = DECKS[d]; if (!D) return null; if (D[2]) { const i = D[2].indexOf(n); return i < 0 ? null : i + 1; } return n >= 1 && n <= D[1] ? n : null; };
  const numAt = (d, page) => (DECKS[d][2] ? DECKS[d][2][page - 1] : page);
  const ok = (d, n) => pageOf(d, n) != null;
  const src = (d, n) => `slides/${d}/${pageOf(d, n)}.webp`;
  const label = (d, n) => `${DECKS[d][0]} · ${isPage(d) ? 'page' : 'slide'} ${n} / ${DECKS[d][3] || DECKS[d][1]}`;

  let C = null;
  const chapterOf = sec => (C && C.sections[sec] ? C.sections[sec].ch : null);

  // Deck désigné par un mot (slide, synthèse, énoncé, corrigé, guide, p.) dans le chapitre de la notion
  function deckFor(word, sec, pb) {
    const k = CHAPTERS[chapterOf(sec)];
    const n = pb || (typeof k === 'number' ? k : null), x = typeof k === 'string' && k[0] === 'x' ? k[1] : null;
    if (/^slide/i.test(word)) return n ? 'p' + n : null;
    if (/^synth/.test(word)) return n ? 't' + n : null;
    if (/^énoncé/.test(word)) return x ? 'e' + x : null;
    if (/^corrigé/.test(word)) return x ? 's' + x : null;
    if (/^guide/.test(word)) return 'guide';
    if (word === 'p.') return k === 'r' ? 'guide' : x ? 'e' + x : null;
    return null;
  }

  // « 7 à 9 », « 2-3 », « 6, 9 », « 38 et 41 »
  function numsOf(str) {
    const out = [];
    for (const m of str.matchAll(/(\d{1,2})\s*(?:-|–|à)\s*(\d{1,2})|(\d{1,2})/g)) {
      if (m[3]) out.push(+m[3]);
      else { const a = +m[1], b = +m[2]; if (b >= a && b - a <= 20) for (let p = a; p <= b; p++) out.push(p); }
    }
    return out;
  }

  // Plage d'une notion (champ slides) : '4 · synthèse 7-8', 'synthèse 2-3', 'ex. 1.3 · énoncé p. 1 · corrigé p. 2', 'guide p. 1-2'
  // -> [{ d, nums, miss }] ; un nombre sans mot devant renvoie aux slides du problème (ou à la page par défaut)
  function spec(sec) {
    const s = C && C.sections[sec]; if (!s || !s.slides) return [];
    const groups = [];
    let d = deckFor('slide', sec) || deckFor('p.', sec);
    const text = s.slides.replace(/ex\.\s*\d\.\d/g, '');
    for (const m of text.matchAll(/(synthèse|énoncé|corrigé|guide|slides?)|(\d{1,2}\s*(?:-|–|à)\s*\d{1,2}|\d{1,2})/g)) {
      if (m[1]) { d = deckFor(m[1], sec); continue; }
      if (!d) continue;
      let g = groups.find(x => x.d === d); if (!g) groups.push(g = { d, nums: [], miss: [] });
      numsOf(m[2]).forEach(n => { if (ok(d, n)) { if (!g.nums.includes(n)) g.nums.push(n); } else g.miss.push(n); });
    }
    return groups;
  }

  // Citation dans le texte. 1 : « problème 3 » devant ; 2 : le mot ; 3 : les numéros (jamais « 1.3 », « 2,5 »)
  const NUM = String.raw`\d{1,2}`;
  const REF = new RegExp(String.raw`(?:\b[Pp]roblème\s+([1-6])\s*,?\s+)?\b(slides?|Slides?|synthèse(?:\s+théorique)?|énoncé\s+p\.|corrigé\s+p\.|guide\s+p\.|p\.)\s*(${NUM}(?:\s*(?:-|–|à)\s*${NUM}|\s*(?:et|,)\s+${NUM}(?:\s*(?:-|–|à)\s*${NUM})?)*)(?![\d.,]\d)`, 'g');

  // Toutes les citations d'un texte (utilisé aussi par la vérification en Node) ; miss : numéros absents du PDF
  function scan(text, sec) {
    const out = [];
    for (const m of text.matchAll(REF)) {
      const d = deckFor(m[2].replace(/\s+p\.$/, ''), sec, m[1] ? +m[1] : null); if (!d) continue;
      const all = numsOf(m[3]), nums = all.filter(n => ok(d, n));
      out.push({ start: m.index, end: m.index + m[0].length, text: m[0], d, nums, miss: all.filter(n => !ok(d, n)) });
    }
    return out;
  }

  // ---------------------------------------------------------------- DOM
  const enc = list => list.map(x => x.d + ':' + x.n).join(',');
  const dec = s => s.split(',').map(x => { const [d, n] = x.split(':'); return { d, n: +n }; }).filter(x => ok(x.d, x.n));
  const SKIP = 'script, style, code, pre, textarea, input, select, option, button, a, svg, .katex, .slide-ref, .slide-view, .no-slides, .petri, .cpn';
  const BLOCK = /^(P|LI|DD|DT|TD|TH|DIV|SUMMARY|BLOCKQUOTE|H[1-6]|SECTION|ARTICLE|DETAILS|FIGCAPTION)$/;
  const blockOf = n => { let e = n.nodeType === 1 ? n : n.parentElement; while (e && !BLOCK.test(e.tagName)) e = e.parentElement; return e; };

  function link(root, ctxOf) {
    if (!root || !/slide|synthèse|p\.\s*\d/i.test(root.textContent)) return;
    const nodes = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (/(slides?|synthèse(?:\s+théorique)?|p\.)\s*\d/i.test(n.nodeValue) && !n.parentElement.closest(SKIP)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) {
      const sec = ctxOf(n.parentElement); if (!sec) continue;
      const refs = scan(n.nodeValue, sec).filter(x => x.nums.length);
      if (!refs.length) continue;
      const frag = document.createDocumentFragment(); let at = 0;
      for (const x of refs) {
        frag.append(n.nodeValue.slice(at, x.start));
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'slide-ref'; b.dataset.sref = enc(x.nums.map(k => ({ d: x.d, n: k })));
        b.title = 'Voir ' + (x.nums.length > 1 ? `les ${x.nums.length} pages` : 'la page') + ' ici (' + label(x.d, x.nums[0]) + ')';
        b.textContent = x.text;
        frag.append(b); at = x.end;
      }
      frag.append(n.nodeValue.slice(at));
      n.replaceWith(frag);
    }
  }

  // En-tête d'une fiche : « slides 4 · synthèse 7-8 » devient un bouton qui feuillette toutes les pages de la notion
  const headText = s => (/^\d/.test(s) ? 'slides ' + s : s);
  function secButton(sec, esc) {
    const s = C.sections[sec]; if (!s || !s.slides) return '';
    const list = spec(sec).flatMap(g => g.nums.map(n => ({ d: g.d, n })));
    if (!list.length) return ` · ${esc(headText(s.slides))}`;
    return ` · <button type="button" class="slide-ref head" data-sref="${enc(list)}" title="Feuilleter les ${list.length} page${list.length > 1 ? 's' : ''} de la notion ici">${esc(headText(s.slides))}</button>`;
  }

  // Lettre devant le numéro d'une pastille quand la notion mélange plusieurs PDF : S synthèse, É énoncé, C corrigé
  const TAG = { t: 'S', e: 'É', s: 'C' };
  function viewerHtml(st) {
    const cur = st.list[st.i], many = st.list.length > 1, pg = pageOf(cur.d, cur.n);
    const prev = many ? st.i > 0 : pg > 1, next = many ? st.i < st.list.length - 1 : pg < DECKS[cur.d][1];
    const chips = many && st.list.length <= 14 ? `<span class="sv-chips">${st.list.map((x, k) => `<button type="button" class="sv-chip${k === st.i ? ' on' : ''}" data-sv="go" data-k="${k}" title="${label(x.d, x.n)}">${TAG[x.d[0]] || ''}${x.n}</button>`).join('')}</span>` : '';
    return `<div class="sv-bar"><span class="sv-title">${label(cur.d, cur.n)}${many && !chips ? ` <span class="sv-count">· ${st.i + 1} / ${st.list.length}</span>` : ''}</span>${chips}
      <span class="sv-tools"><button type="button" class="sv-btn" data-sv="prev" ${prev ? '' : 'disabled'} title="${many ? 'Page citée précédente' : 'Page précédente du PDF'}" aria-label="Précédente">‹</button><button type="button" class="sv-btn" data-sv="next" ${next ? '' : 'disabled'} title="${many ? 'Page citée suivante' : 'Page suivante du PDF'}" aria-label="Suivante">›</button><button type="button" class="sv-btn" data-sv="zoom" title="Agrandir" aria-label="Agrandir">⤢</button><button type="button" class="sv-btn" data-sv="close" title="Fermer" aria-label="Fermer">×</button></span></div>
      <img class="sv-img${isPage(cur.d) ? ' portrait' : ''}" src="${src(cur.d, cur.n)}" alt="${label(cur.d, cur.n)}" data-sv="zoom">
      <p class="sv-miss hidden">Image absente : lance <code>python outils/extraire_slides.py</code> puis recharge.</p>`;
  }
  function paint(view) {
    const st = view._sv;
    view.innerHTML = viewerHtml(st);
    const img = view.querySelector('.sv-img');
    img.addEventListener('error', () => { img.classList.add('hidden'); view.querySelector('.sv-miss').classList.remove('hidden'); });
    const cur = st.list[st.i], pg = pageOf(cur.d, cur.n);
    [pg - 1, pg + 1].forEach(p => { if (p >= 1 && p <= DECKS[cur.d][1]) new Image().src = `slides/${cur.d}/${p}.webp`; });
    if (st.list[st.i + 1]) new Image().src = src(st.list[st.i + 1].d, st.list[st.i + 1].n);
  }
  function step(st, dir) {
    if (st.list.length > 1) st.i = Math.max(0, Math.min(st.list.length - 1, st.i + dir));
    else { const c = st.list[0], p = pageOf(c.d, c.n) + dir; if (p >= 1 && p <= DECKS[c.d][1]) st.list = [{ d: c.d, n: numAt(c.d, p) }]; }
  }
  function open(btn) {
    const list = dec(btn.dataset.sref); if (!list.length) return;
    const block = (btn.classList.contains('head') && btn.closest('.page-head')) || blockOf(btn); if (!block) return;
    const inside = /^(LI|DD|TD|TH)$/.test(block.tagName);
    const sib = inside ? block.lastElementChild : block.nextElementSibling;
    let view = sib && sib.classList.contains('slide-view') ? sib : null;
    if (view && view._from === btn) { view.remove(); btn.classList.remove('open'); return; }
    if (!view) { view = document.createElement('div'); view.className = 'slide-view'; if (inside) block.append(view); else block.after(view); }
    if (block.tagName === 'SUMMARY') block.parentElement.open = true;
    if (view._from) view._from.classList.remove('open');
    view._from = btn; btn.classList.add('open');
    view._sv = { list, i: 0 };
    paint(view);
    if (view.getBoundingClientRect().bottom > innerHeight) view.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  let zoomEl = null;
  function zoom(st) {
    if (!zoomEl) {
      zoomEl = document.createElement('div'); zoomEl.className = 'slide-zoom hidden'; zoomEl.setAttribute('role', 'dialog');
      document.body.append(zoomEl);
      zoomEl.addEventListener('click', e => {
        const a = e.target.closest('[data-sv]');
        if (!a) { if (e.target === zoomEl) closeZoom(); return; }
        const k = a.dataset.sv;
        if (k === 'close' || k === 'zoom') return closeZoom();
        if (k === 'go') zoomEl._sv.i = +a.dataset.k; else step(zoomEl._sv, k === 'prev' ? -1 : 1);
        paint(zoomEl);
      });
      document.addEventListener('keydown', e => {
        if (!zoomEl || zoomEl.classList.contains('hidden')) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeZoom(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); step(zoomEl._sv, e.key === 'ArrowLeft' ? -1 : 1); paint(zoomEl); }
      }, true);
    }
    zoomEl._sv = st; zoomEl.classList.remove('hidden');
    paint(zoomEl);
  }
  function closeZoom() {
    zoomEl.classList.add('hidden');
    const inline = [...document.querySelectorAll('.slide-view')].find(v => v._sv === zoomEl._sv);
    if (inline) paint(inline);
  }

  if (typeof document !== 'undefined') document.addEventListener('click', e => {
    const ref = e.target.closest('.slide-ref');
    if (ref) { e.preventDefault(); e.stopPropagation(); open(ref); return; }
    const a = e.target.closest('.slide-view [data-sv]'); if (!a) return;
    const view = a.closest('.slide-view'), st = view._sv, k = a.dataset.sv;
    e.preventDefault();
    if (k === 'close') { if (view._from) view._from.classList.remove('open'); view.remove(); return; }
    if (k === 'zoom') return zoom(st);
    if (k === 'go') st.i = +a.dataset.k; else step(st, k === 'prev' ? -1 : 1);
    paint(view);
  });

  global.SLIDES = { DECKS, CHAPTERS, init(course) { C = course; }, scan, spec, link, secButton, src, pageOf, label, isPage };
  if (global.COURSE) C = global.COURSE;
  if (typeof module !== 'undefined' && module.exports) module.exports = global.SLIDES;
})(typeof window !== 'undefined' ? window : globalThis);
