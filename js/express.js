// Révision express : leçons animées, sur le modèle des « leçons animées » de Hablemos (js/media.js de l'app d'espagnol).
// Une leçon = une suite de scènes ; chaque scène fait apparaître ses éléments un par un, lus à voix haute (sous-titres affichés).
// Les réseaux s'animent avec le simulateur (PETRI, CPN) : chaque marquage, chaque heure et chaque compte affichés sont calculés,
// jamais écrits à la main. Dans une phrase lue, {m} = marquage courant, {clock} = horloge, {place:x} = contenu d'une place,
// {n} et {dead} = taille du graphe d'accessibilité et nombre de marquages sans suite.
// Types de scènes : title, points, formula, vs, net, reach, cpn, slide, quiz, recap (contenu : js/data/lessons.js).
(function (global) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Texte lu : sans balises ; une formule non accompagnée de sa phrase lue est refusée par verif/lint.mjs
  const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\$[^$]*\$/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const MATH = { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: 'ignore' };
  const hhmm = (base, m) => { const t = base + m, h = Math.floor(t / 60), mn = t % 60; return `${h} h ${String(mn).padStart(2, '0')}`; };
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  // Sons d'interface synthétisés (Web Audio), identiques à ceux de Hablemos : changement de scène, tir, réponse, fin
  const Sfx = (() => {
    let ctx = null;
    const ac = () => { const A = global.AudioContext || global.webkitAudioContext; if (!A) return null; if (!ctx) ctx = new A(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
    function tone(freq, start, dur, { type = 'sine', vol = 0.1, slide } = {}) {
      const c = ac(); if (!c) return;
      const t = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
    }
    const SOUNDS = {
      ok: () => { tone(880, 0, 0.16, { type: 'triangle', vol: 0.09 }); tone(1318.5, 0.08, 0.28, { type: 'triangle', vol: 0.09 }); },
      bad: () => tone(311, 0, 0.26, { vol: 0.09, slide: 233 }),
      pop: () => tone(620, 0, 0.1, { type: 'triangle', vol: 0.06, slide: 980 }),
      done: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.42, { type: 'triangle', vol: 0.08 })),
      scene: () => tone(1046.5, 0, 0.16, { vol: 0.025 }),
    };
    return { play: n => { if (!soundOn()) return; try { SOUNDS[n] && SOUNDS[n](); } catch (e) { } } };
  })();
  const SOUND_KEY = 'pm-express-sons';
  function soundOn() { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) { return true; } }
  const setSound = on => { try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) { } };
  const VOICE_KEY = 'pm-express-voix';
  const voiceOn = () => { try { return localStorage.getItem(VOICE_KEY) !== '0'; } catch (e) { return true; } };
  const setVoice = on => { try { localStorage.setItem(VOICE_KEY, on ? '1' : '0'); } catch (e) { } };

  // Questions : reprises telles quelles des QCM du cours (déjà contrôlés), désignées par notion et rang
  // … ou calculées à la volée par une fonction enregistrée (EXPRESS.QUIZ[nom]) : réponses issues d'un vrai calcul
  const quizOf = s => s.make ? (API.QUIZ[s.make] ? API.QUIZ[s.make]() : null) : s.q ? s : (global.COURSE.quiz.filter(q => q.sec === s.sec)[s.k || 0] || null);
  // Liaison d'un réseau coloré : la transition et les valeurs demandées (les autres variables sont libres)
  const sameV = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function bindingFor(net, S, st) {
    const all = CPN.bindings(net, S, st.fire).filter(bd => Object.entries(st.b || {}).every(([k, v]) => sameV(bd.b[k], v)));
    return all.sort((x, y) => x.act - y.act)[0] || null;
  }
  // Exécute les pas d'une scène de réseau coloré sans rien afficher (contrôles et rendu)
  function cpnRun(net, steps) {
    let S = CPN.init(net); const out = [];
    for (const st of steps) {
      if (st.fire) {
        const bd = bindingFor(net, S, st); if (!bd) throw new Error(`liaison introuvable : ${st.fire} ${JSON.stringify(st.b || {})}`);
        if (bd.act > S.clock) S = { ...S, clock: bd.act };
        const N = CPN.fire(net, S, bd); delete N.made; S = N;
      } else if (st.advance) { const n = CPN.next(net, S); if (n != null) S = { ...S, clock: n }; }
      out.push(S);
    }
    return out;
  }
  function petriRun(net, m0, steps) {
    let m = m0.slice(); const out = [];
    for (const st of steps) {
      if (st.fire) { if (!PETRI.isEnabled(net, m, st.fire)) throw new Error(`${st.fire} n'est pas jouable en ${PETRI.vec(m)}`); m = PETRI.fire(net, m, st.fire); }
      out.push(m);
    }
    return out;
  }

  function Player(root, lesson, opt = {}) {
    const icon = opt.icon || (() => '');
    const scenes = lesson.scenes;
    let idx = 0, playing = true, token = 0, timer = null, quizOk = 0, quizN = 0;
    root.innerHTML = `<div class="xp" tabindex="-1">
      <div class="xp-head"><span class="eyebrow">${esc(lesson.kicker || 'Révision express')}</span><span class="xp-toggles"><button type="button" class="xp-voice" data-x="sound"></button><button type="button" class="xp-voice" data-x="voice"></button></span></div>
      <div class="xp-stage"><div class="xp-scene"></div></div>
      <div class="xp-cap" aria-live="polite"></div>
      <div class="xp-bar">
        <button class="icon-btn" data-x="prev" title="Scène précédente" aria-label="Scène précédente">${icon('back')}</button>
        <button class="xp-play" data-x="play" aria-label="Pause"></button>
        <button class="icon-btn" data-x="next" title="Scène suivante" aria-label="Scène suivante">${icon('arrow')}</button>
        <div class="xp-segs">${scenes.map((_, i) => `<button data-seg="${i}" aria-label="Scène ${i + 1}"><i></i></button>`).join('')}</div>
      </div></div>`;
    const box = root.querySelector('.xp'), stage = root.querySelector('.xp-scene'), cap = root.querySelector('.xp-cap');
    const playBtn = root.querySelector('[data-x="play"]'), voiceBtn = root.querySelector('[data-x="voice"]'), soundBtn = root.querySelector('[data-x="sound"]');
    const paintPlay = () => {
      playBtn.innerHTML = playing ? '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5z"/></svg>';
      playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
      box.classList.toggle('paused', !playing);
    };
    const paintVoice = () => { const on = voiceOn(); voiceBtn.innerHTML = on ? '🔊 Voix' : '🔇 Sous-titres seuls'; voiceBtn.setAttribute('aria-pressed', String(on)); const so = soundOn(); soundBtn.innerHTML = so ? '♪ Sons' : '♪ Sons coupés'; soundBtn.setAttribute('aria-pressed', String(so)); };
    const paintSegs = () => root.querySelectorAll('[data-seg]').forEach((b, i) => { b.className = i < idx ? 'done' : i === idx ? 'cur' : ''; });

    // Attentes annulables : changer de scène invalide tout ce qui est en cours
    const alive = t => t === token && root.isConnected;
    const wait = (ms, t) => new Promise(ok => { timer = setTimeout(() => ok(alive(t)), ms); });
    const readTime = s => Math.min(9000, 1200 + String(s || '').length * 55);
    function say(text, t) {
      return new Promise(ok => {
        if (!alive(t) || !text) return ok(alive(t));
        cap.textContent = text; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
        if (!voiceOn() || !global.Speech) { timer = setTimeout(() => ok(alive(t)), readTime(text)); return; }
        let done = false; const end = () => { if (done) return; done = true; ok(alive(t)); };
        const rate = (global.Store && Store.settings.ttsRate) || 1;
        setTimeout(end, 2500 + text.length * 95 / rate); // filet si la voix ne signale pas sa fin
        Speech.speak(text, { onend: end });
      });
    }
    const math = el => { try { if (global.renderMathInElement) renderMathInElement(el, MATH); } catch (e) { } };
    const show = key => { const el = stage.querySelector(`[data-step="${key}"]`); if (el) el.classList.add('on'); };
    const items = (list, pre = '') => list.map((it, i) => `<li class="xp-it" data-step="${pre}${i}">${it[0]}</li>`).join('');
    const itemSteps = (list, pre = '') => list.map((it, i) => ({ show: pre + i, say: it[1] || plain(it[0]) }));

    // ----- Rendu : chaque scène donne son HTML et ses étapes (apparition, phrase lue, action sur le réseau) -----
    const R = {
      title: s => ({ html: `<div class="xp-title"><span class="eyebrow">${esc(s.kicker || lesson.kicker || '')}</span><h2>${esc(s.h)}</h2>${s.sub ? `<p>${esc(s.sub)}</p>` : ''}</div>`, steps: [{ say: s.say || s.h }] }),
      points: s => ({ html: `<div class="xp-points">${s.h ? `<h3>${s.h}</h3>` : ''}<ul>${items(s.items)}</ul></div>`, steps: (s.say ? [{ say: s.say }] : []).concat(itemSteps(s.items)) }),
      recap: s => ({ html: `<div class="xp-points xp-recap"><h3>${s.h || 'À retenir'}</h3><ul>${items(s.items)}</ul></div>`, steps: itemSteps(s.items) }),
      formula: s => ({ html: `<div class="xp-formula">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="xp-tex" data-step="tex">${s.tex}</div><ul>${items(s.items || [])}</ul></div>`, steps: [{ show: 'tex', say: s.say || '' }].concat(itemSteps(s.items || [])) }),
      vs: s => {
        const col = (c, k) => `<div class="xp-col ${k}"><h3>${c.h}</h3><ul>${items(c.items, k)}</ul></div>`, steps = [];
        for (let i = 0; i < Math.max(s.a.items.length, s.b.items.length); i++) ['a', 'b'].forEach(k => { const it = s[k].items[i]; if (it) steps.push({ show: k + i, say: it[1] || plain(it[0]) }); });
        return { html: `<div class="xp-vs">${col(s.a, 'a')}<span class="xp-or">ou</span>${col(s.b, 'b')}</div>`, steps: (s.say ? [{ say: s.say }] : []).concat(steps) };
      },
      slide: s => ({ html: `<figure class="xp-slide"><img alt="Slide du cours : ${esc(s.cap || '')}"src="${esc(SLIDES.src(s.d, s.n))}"><figcaption>${esc(s.cap || '')}</figcaption></figure>`, steps: [{ say: s.say }] }),
      net: s => {
        const net = PETRI.nets[s.net], m0 = s.m || PETRI.m0(net);
        let m = m0.slice();
        const draw = (flash, changed) => {
          const b = stage.querySelector('.xp-board'); if (!b) return;
          b.innerHTML = PETRI.svg(net, m, { live: true });
          if (changed) changed.forEach(p => { const g = b.querySelector(`.pn-p[data-p="${CSS.escape(p)}"]`); if (g) g.classList.add('xp-pulse'); });
          stage.querySelector('.xp-vec').innerHTML = `<b>m</b> = ${PETRI.vec(m)} <span class="muted">(${net.P.map(esc).join(', ')})</span>`;
        };
        return {
          html: `<div class="xp-net">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="xp-board"></div><div class="xp-vec"></div></div>`, init: () => draw(),
          steps: s.steps.map(st => ({
            act: async t => {
              if (!st.fire) return true;
              const g = stage.querySelector(`.pn-t[data-t="${CSS.escape(st.fire)}"]`); if (g) g.classList.add('xp-fire'); Sfx.play('pop');
              if (!await wait(650, t)) return false;
              const before = m; m = PETRI.fire(net, m, st.fire);
              draw(false, net.P.filter((p, i) => before[i] !== m[i]));
              return wait(350, t);
            },
            say: () => (st.say || '').replace(/\{m\}/g, PETRI.vec(m)),
          })),
        };
      },
      reach: s => {
        const net = PETRI.nets[s.net], r = PETRI.reach(net, { max: 5000 });
        const deadL = r.dead.map(i => PETRI.vec(r.markings[i]));
        const fill = x => (x || '').replace(/\{n\}/g, r.markings.length).replace(/\{dead\}/g, r.dead.length).replace(/\{deadList\}/g, deadL.join(' et '));
        return {
          html: `<div class="xp-reach">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="xp-board">${PETRI.svg(net, PETRI.m0(net))}</div>
            <div class="xp-stats" data-step="st"><div><b data-count="${r.markings.length}">${r.markings.length}</b><span>situations accessibles</span></div><div><b>${r.dead.length}</b><span>sans suite</span></div></div>
            <p class="xp-dead" data-step="dl">${r.dead.length ? `Sans suite : ${deadL.map(esc).join(' · ')}` : 'Aucune situation sans suite.'}</p></div>`,
          steps: [{ show: 'st', say: fill(s.say) }, { show: 'dl', say: fill(s.say2) }],
        };
      },
      cpn: s => {
        const net = CPN.nets[s.net], states = cpnRun(net, s.steps);
        let S = CPN.init(net), i = -1;
        const clk = c => s.base != null ? hhmm(s.base, c) : String(c);
        const draw = () => {
          const b = stage.querySelector('.xp-board'); if (!b) return;
          b.innerHTML = CPN.svg(net, S);
          const tb = stage.querySelector('.xp-tab'); if (tb) tb.innerHTML = CPN.table(net, S);
          stage.querySelector('.xp-vec').innerHTML = net.timed ? `Horloge globale : <b>${esc(clk(S.clock))}</b>` : '';
        };
        return {
          html: `<div class="xp-net">${s.h ? `<h3>${s.h}</h3>` : ''}<div class="xp-board"></div><div class="xp-vec"></div><div class="xp-tab"></div></div>`, init: () => draw(),
          steps: s.steps.map(st => ({
            act: async t => {
              i++; if (!st.fire && !st.advance) return true;
              const g = st.fire && stage.querySelector(`.pn-t[data-t="${CSS.escape(st.fire)}"]`); if (g) g.classList.add('xp-fire'); Sfx.play('pop');
              if (!await wait(650, t)) return false;
              S = states[i]; draw();
              return wait(350, t);
            },
            say: () => (st.say || '').replace(/\{clock\}/g, clk(S.clock)).replace(/\{place:([^}]+)\}/g, (_, p) => CPN.fmtPlace(net, S.M[p], false)),
          })),
        };
      },
      quiz: s => {
        const q = quizOf(s), order = shuffle(q.opts.map((o, i) => i));
        return {
          html: `<div class="xp-quiz"><span class="eyebrow accent">À toi</span><div class="q">${q.q}</div><div class="opts-col">${order.map(i => `<button class="opt" data-o="${i}">${q.opts[i]}</button>`).join('')}</div><div class="xp-res"></div></div>`,
          steps: [{ say: s.say || 'À toi : choisis la bonne réponse.' }], run: runQuiz, q, init() { armQuiz(this); },
        };
      },
    };

    // Les réponses sont cliquables dès l'affichage ; la scène attend ensuite la réponse avant de continuer
    function armQuiz(r) {
      const q = r.q, res = stage.querySelector('.xp-res');
      r.answer = new Promise(done => {
        stage.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
          if (stage.querySelector('.opt.good, .opt.bad')) return;
          const ok = +b.dataset.o === q.a; quizN++; if (ok) quizOk++;
          stage.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('good'); });
          if (!ok) b.classList.add('bad');
          Sfx.play(ok ? 'ok' : 'bad'); const qb = stage.querySelector('.xp-quiz'); if (qb) { qb.classList.remove('fx-good', 'fx-bad'); void qb.offsetWidth; qb.classList.add(ok ? 'fx-good' : 'fx-bad'); }
          res.innerHTML = `<p><b>${ok ? 'Bien vu.' : 'Pas tout à fait.'}</b> ${q.expl || ''}</p>`; math(res);
          opt.onQuiz && opt.onQuiz(q.sec, ok);
          done(ok);
        });
      });
    }
    async function runQuiz(s, t, r) {
      const ok = await r.answer; if (!alive(t)) return false;
      if (!await say(ok ? 'Bien vu.' : 'Pas tout à fait : la bonne réponse est en vert.', t)) return false;
      return wait(readTime(plain(r.q.expl || '')) + 800, t);
    }

    async function playScene(i) {
      clearTimeout(timer); if (global.Speech) Speech.stopSpeaking();
      const t = ++token;
      idx = Math.max(0, Math.min(scenes.length - 1, i));
      const s = scenes[idx], r = (R[s.t] || API.SCENES[s.t])(s, { stage, wait, math, show, esc, icon, say });
      stage.innerHTML = `<div class="xp-sc xp-sc-${s.t}">${r.html}</div>`; math(stage);
      if (r.init) r.init();
      cap.textContent = ''; paintSegs();
      if (idx > 0) Sfx.play('scene');
      if (!await wait(500, t)) return;
      for (const st of r.steps) {
        if (st.show !== undefined) show(st.show);
        if (!playing) { stage.querySelectorAll('[data-step]').forEach(e => e.classList.add('on')); if (st.act) continue; return; }
        if (st.act && !await st.act(t)) return;
        const txt = typeof st.say === 'function' ? st.say() : st.say;
        if (txt && !await say(txt, t)) return;
        if (!await wait(350, t)) return;
      }
      if (r.run && !await r.run(s, t, r)) return;
      if (!await wait(700, t) || !playing) return;
      if (idx < scenes.length - 1) playScene(idx + 1); else finish();
    }

    function finish() {
      token++; if (global.Speech) Speech.stopSpeaking();
      idx = scenes.length; paintSegs(); cap.textContent = ''; Sfx.play('done');
      stage.innerHTML = `<div class="xp-sc xp-end"><span class="eyebrow">Leçon terminée</span><h2>${esc(lesson.title || '')}</h2>
        ${quizN ? `<p>Questions : <b>${quizOk} / ${quizN}</b></p>` : ''}
        <div class="row">${opt.endButtons || ''}<button class="btn quiet" data-x="restart">Revoir la leçon</button></div></div>`;
      playing = false; paintPlay();
      opt.onDone && opt.onDone({ ok: quizOk, n: quizN });
    }

    box.addEventListener('click', e => {
      const b = e.target.closest('[data-x], [data-seg]'); if (!b) return;
      const a = b.dataset.x;
      if (b.dataset.seg !== undefined) { playing = true; paintPlay(); return playScene(+b.dataset.seg); }
      if (a === 'sound') { setSound(!soundOn()); paintVoice(); return; }
      if (a === 'voice') { setVoice(!voiceOn()); paintVoice(); if (!voiceOn() && global.Speech) Speech.stopSpeaking(); return; }
      if (a === 'play') {
        if (idx >= scenes.length) { quizOk = quizN = 0; playing = true; paintPlay(); return playScene(0); }
        playing = !playing; paintPlay();
        if (playing) playScene(idx); else { token++; clearTimeout(timer); if (global.Speech) Speech.stopSpeaking(); stage.querySelectorAll('[data-step]').forEach(x => x.classList.add('on')); }
      }
      if (a === 'prev') { playing = true; paintPlay(); playScene(Math.min(idx, scenes.length) - 1); }
      if (a === 'next') { playing = true; paintPlay(); idx >= scenes.length - 1 ? finish() : playScene(idx + 1); }
      if (a === 'restart') { quizOk = quizN = 0; playing = true; paintPlay(); playScene(0); }
    });
    box.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea')) return;
      if (e.key === ' ') { e.preventDefault(); playBtn.click(); }
      if (e.key === 'ArrowRight') root.querySelector('[data-x="next"]').click();
      if (e.key === 'ArrowLeft') root.querySelector('[data-x="prev"]').click();
    });
    paintPlay(); paintVoice(); playScene(0); box.focus({ preventScroll: true });
    return { stop() { token++; clearTimeout(timer); if (global.Speech) Speech.stopSpeaking(); } };
  }

  // Durée estimée d'une leçon (minutes), d'après la longueur du texte lu
  function minutes(lesson) {
    let chars = 0, quiz = 0;
    for (const s of lesson.scenes) {
      if (s.t === 'quiz') { quiz++; continue; }
      const txt = [s.say, s.say2, ...(s.items || []).map(i => i[1] || plain(i[0])), ...(s.steps || []).map(x => x.say), ...((s.a && s.a.items) || []).map(i => i[1] || ''), ...((s.b && s.b.items) || []).map(i => i[1] || '')].filter(Boolean).join(' ');
      chars += txt.length + 60 + (s.est || 0) * 14; // est : secondes d'animation sans voix (plateau des reines…)
    }
    return Math.max(1, Math.round((chars / 14 + quiz * 20) / 60));
  }

  // Types de scènes et questions ajoutés par d'autres fichiers (js/tp-scenes.js pour les TP)
  const API = { Sfx, Player, minutes, plain, cpnRun, petriRun, quizOf, SCENES: {}, QUIZ: {} };
  global.EXPRESS = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
