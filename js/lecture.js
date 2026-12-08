/* Lecture mode for guided courses: an animated presenter reads each step aloud (browser text-to-speech,
   works offline with the device's voices), highlights what is being explained, shows captions, and moves
   on to the next step when done — so a course plays like a video lecture.
   The script is built from the step's own content, so every course and step is covered automatically.

   C.lecture.attach({ def, next(), isLast() }) → { onStep(step, container, info), start(), stop(), detach() }  */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, S = C.s;
  const LS = 'cpo-lecture';
  const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const MAX_WORDS = 380;

  // ---------------------------------------------------------------- settings
  const cfg = Object.assign({ on: false, rate: 1, voice: '', auto: true, cc: true, mini: false }, (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } })());
  function save() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) { /* private mode */ } }
  let gestured = false; // speech may only start after the user pressed something in this visit

  // ---------------------------------------------------------------- text → speech-friendly text
  const SAY = [
    [/(\d)\s*Tb\/s/g, '$1 terabits per second'], [/(\d)\s*Gb\/s/g, '$1 gigabits per second'], [/(\d)\s*Mb\/s/g, '$1 megabits per second'],
    [/(\d)\s*GB\/s/g, '$1 gigabytes per second'], [/(\d)\s*TB\/s/g, '$1 terabytes per second'],
    [/(\d)\s*GBd\b/g, '$1 gigabaud'], [/(\d)\s*nm\b/g, '$1 nanometres'], [/(\d)\s*µm\b/g, '$1 microns'], [/(\d)\s*mm\b/g, '$1 millimetres'],
    [/(\d)\s*pJ\/bit\b/g, '$1 picojoules per bit'], [/(\d)\s*pJ\b/g, '$1 picojoules'], [/(\d)\s*ns\b/g, '$1 nanoseconds'], [/(\d)\s*µs\b/g, '$1 microseconds'],
    [/(\d)\s*ps\b/g, '$1 picoseconds'], [/(\d)\s*ms\b/g, '$1 milliseconds'], [/(\d)\s*mW\b/g, '$1 milliwatts'], [/(\d)\s*kW\b/g, '$1 kilowatts'],
    [/(\d)\s*MW\b/g, '$1 megawatts'], [/(\d)\s*W\b/g, '$1 watts'], [/(\d)\s*GHz\b/g, '$1 gigahertz'], [/(\d)\s*MHz\b/g, '$1 megahertz'],
    [/(\d)\s*dBm\b/g, '$1 d B m'], [/(\d)\s*dB\b/g, '$1 d B'], [/(\d)\s*°C\b/g, '$1 degrees C'], [/(\d)\s*K\b/g, '$1 kelvin'],
    [/(\d)\s*%/g, '$1 percent'], [/≈|~/g, ' about '], [/→|⇒/g, ' to '], [/←/g, ' from '], [/×/g, ' times '], [/≤/g, ' at most '], [/≥/g, ' at least '],
    [/±/g, ' plus or minus '], [/\be\.g\./gi, 'for example'], [/\bi\.e\./gi, 'that is'], [/\bvs\.?\b/g, 'versus'], [/\betc\./g, 'etcetera'],
    [/\bλ\b/g, 'lambda'], [/\bΔ/g, 'delta '], [/\bσ\b/g, 'sigma'], [/\//g, ' / '], [/[·•|]/g, ', ']
  ];
  const sayable = s => SAY.reduce((t, [re, r]) => t.replace(re, r), s).replace(/\s+/g, ' ');
  const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu;
  const clean = s => s.replace(EMOJI, '').replace(/\s+/g, ' ').replace(/\s([,.;:!?])/g, '$1').trim();
  function sentences(text) {
    const out = [];
    text.split(/(?<=[.!?])\s+(?=["'(]?[A-Z0-9])/).forEach(s => {
      let w = s.split(' ');
      while (w.length > 34) { // keep chunks short: long utterances get cut off on some browsers
        let cut = w.slice(0, 34).findLastIndex((x, i) => i > 12 && /[,;:]$/.test(x));
        if (cut < 0) cut = 25;
        out.push(w.slice(0, cut + 1).join(' ')); w = w.slice(cut + 1);
      }
      if (w.join('').length) out.push(w.join(' '));
    });
    return out;
  }

  // ---------------------------------------------------------------- what to read on a step
  const READ = 'h1, h2, h3, h4, .af-body, .h-sub, .af-sub, .af-plain, .af-simple, .af-analogy > div, p, .callout, li, .af-apx > div:not([class])';
  const SKIP = '.af-more, .af-cta, table, svg, button, select, label, output, .af-calc, .af-eq, .af-toc, .af-steps, .slider-row, .af-links, .af-facts, .af-bottom, .lec-skip, details:not([open]) > :not(summary), .muted[style*="mono"]';
  function textOf(el) { // visible words only: no source badges, buttons or drawings
    const c = el.cloneNode(true);
    c.querySelectorAll('.badge, button, svg, select, input, output, table, .lec-skip').forEach(x => x.remove());
    c.querySelectorAll('br, p, li, div').forEach(x => x.insertAdjacentText('beforebegin', ' '));
    return clean(c.textContent || '');
  }
  function blocks(container) {
    const all = [...container.querySelectorAll(READ)].filter(el => !el.closest(SKIP) && el.offsetParent !== null);
    const set = new Set(all);
    const top = all.filter(el => { for (let p = el.parentElement; p && p !== container; p = p.parentElement) if (set.has(p)) return false; return true; });
    return top.map(el => {
      let t = textOf(el);
      if (!/[.!?:;]$/.test(t)) t += '.'; // a pause after headings, subtitles and list items
      if (el.matches('.af-analogy > div')) { const b = el.querySelector('b'); if (b) t = textOf(b) + ': ' + clean(t.slice(textOf(b).length)) + '.'; }
      if (el.matches('.af-simple')) {
        const k = el.querySelector('.af-simple-k'), body = k && k.nextElementSibling;
        if (k && body) t = 'Here is a simple analogy: ' + textOf(k).replace(/^Simple analogy\s*·\s*/i, '').replace(/[.:]?$/, '.') + ' ' + textOf(body);
      }
      if (el.matches('.af-cpo h4')) t = 'How this connects to the CPO switch.';
      return { el, t };
    }).filter(b => b.t.split(' ').length >= 2 || /^H\d$/.test(b.el.tagName));
  }
  function buildScript(step, container, info) {
    const q = [];
    const push = (el, text) => sentences(text).forEach(s => q.push({ el, s }));
    if (info.index === 0) push(null, 'Hello, and welcome to ' + clean(info.courseTitle) + '. I will walk you through it step by step. You can pause me, or jump ahead, at any time.');
    let words = 0, cut = false;
    for (const b of blocks(container)) {
      const n = b.t.split(' ').length;
      if (words + n > MAX_WORDS && words > 60) { cut = true; break; }
      words += n; push(b.el, b.t);
    }
    if (cut) push(null, 'There is more detail on this page. Read it at your own pace.');
    const interactive = !!container.querySelector('input[type=range], .af-calc, select, .btn-group, .cc-modes, [data-sim]');
    if (info.last) push(null, 'That is the end of this lecture. Well done.');
    return { q, interactive };
  }

  // ---------------------------------------------------------------- the presenter (original SVG character)
  function presenter() {
    const svg = S('svg', { viewBox: '0 0 160 170', class: 'lec-av', 'aria-hidden': 'true' });
    const skin = '#e9b98f', hair = '#3a2a22', shirt = '#1d2735', acc = '#76b900';
    const g = (o, kids) => { const e = S('g', o || {}); (kids || []).forEach(k => e.appendChild(k)); return e; };
    svg.appendChild(S('circle', { cx: 80, cy: 78, r: 74, fill: 'url(#lecGlow)' }));
    const defs = S('defs', {}); defs.innerHTML = '<radialGradient id="lecGlow"><stop offset="0" stop-color="#76b900" stop-opacity=".22"/><stop offset="1" stop-color="#76b900" stop-opacity="0"/></radialGradient>';
    svg.appendChild(defs);
    const body = g({}); svg.appendChild(body);
    const armR = g({}, [S('line', { x1: 0, y1: 0, x2: 0, y2: 44, stroke: shirt, 'stroke-width': 15, 'stroke-linecap': 'round' }), S('circle', { cx: 0, cy: 50, r: 7, fill: skin })]);
    body.appendChild(armR);
    const torso = g({}, [
      S('path', { d: 'M28 172 C28 130 48 110 80 108 C112 110 132 130 132 172 Z', fill: shirt, stroke: '#2c3a4e', 'stroke-width': 1.5 }),
      S('path', { d: 'M67 108 L80 124 L93 108', fill: 'none', stroke: acc, 'stroke-width': 4, 'stroke-linejoin': 'round' }),
      S('rect', { x: 96, y: 132, width: 20, height: 11, rx: 2, fill: '#0b1220', stroke: acc, 'stroke-width': 1 })]);
    body.appendChild(torso);
    const armL = g({}, [S('line', { x1: 0, y1: 0, x2: 0, y2: 44, stroke: shirt, 'stroke-width': 15, 'stroke-linecap': 'round' }),
      S('circle', { cx: 0, cy: 50, r: 7, fill: skin }), S('rect', { x: -3, y: 50, width: 6, height: 13, rx: 2, fill: '#0b1220', stroke: acc, 'stroke-width': .8 })]);
    body.appendChild(armL);
    body.appendChild(S('rect', { x: 72, y: 92, width: 16, height: 18, rx: 4, fill: skin }));
    const head = g({}); body.appendChild(head);
    head.appendChild(S('ellipse', { cx: 50, cy: 66, rx: 5, ry: 7.5, fill: skin }));
    head.appendChild(S('ellipse', { cx: 110, cy: 66, rx: 5, ry: 7.5, fill: skin }));
    head.appendChild(S('ellipse', { cx: 80, cy: 62, rx: 30, ry: 34, fill: skin }));
    head.appendChild(S('path', { d: 'M49 64 C45 30 66 21 82 22 C102 22 116 34 111 64 C109 50 101 41 92 39 C84 46 63 45 55 50 C52 54 50 59 49 64 Z', fill: hair }));
    const eyes = g({}, [S('ellipse', { cx: 67.5, cy: 62.5, rx: 2.7, ry: 3.1, fill: '#1a1410' }), S('ellipse', { cx: 92.5, cy: 62.5, rx: 2.7, ry: 3.1, fill: '#1a1410' })]);
    head.appendChild(eyes);
    head.appendChild(g({ fill: 'rgba(160,220,255,.08)', stroke: '#1e1e1e', 'stroke-width': 2 }, [S('rect', { x: 57, y: 55, width: 21, height: 15, rx: 5 }), S('rect', { x: 82, y: 55, width: 21, height: 15, rx: 5 })]));
    head.appendChild(S('line', { x1: 78, y1: 60, x2: 82, y2: 60, stroke: '#1e1e1e', 'stroke-width': 2 }));
    const brows = g({ stroke: hair, 'stroke-width': 2.6, 'stroke-linecap': 'round', fill: 'none' }, [S('path', { d: 'M59 50 Q67 46 75 49' }), S('path', { d: 'M85 49 Q93 46 101 50' })]);
    head.appendChild(brows);
    head.appendChild(S('path', { d: 'M80 66 Q77 75 81.5 76', fill: 'none', stroke: '#b98660', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    const mouthIn = S('ellipse', { cx: 80, cy: 85, rx: 7, ry: 1, fill: '#5b1d22' });
    const teeth = S('rect', { x: 75, y: 82, width: 10, height: 2.2, rx: 1, fill: '#f3efe9' });
    const lip = S('path', { d: 'M71 84 Q80 88 89 84', fill: 'none', stroke: '#9c4c42', 'stroke-width': 2, 'stroke-linecap': 'round' });
    head.appendChild(mouthIn); head.appendChild(teeth); head.appendChild(lip);

    // animation state
    const st = { t: 0, talk: 0, open: 0, openT: 0, nextMouth: 0, blink: 2.5, blinkT: 0, pose: 'rest', armA: 12, gestT: 0, brow: 0, q: false };
    const POSE = { rest: 12, explain: 52, point: 128, wave: 150 };
    function update(dt) {
      st.t += dt;
      const speaking = st.talk > 0;
      // mouth: syllable-like open/close while speaking
      st.nextMouth -= dt;
      if (speaking && st.nextMouth <= 0) { st.openT = Math.random() < 0.18 ? 0.1 : 0.35 + Math.random() * 0.65; st.nextMouth = 0.07 + Math.random() * 0.09; }
      if (!speaking) st.openT = 0;
      st.open += (st.openT - st.open) * Math.min(1, dt * 22);
      const o = st.open;
      mouthIn.setAttribute('ry', (0.8 + o * 5.5).toFixed(2)); mouthIn.setAttribute('rx', (7 - o * 1.4).toFixed(2));
      teeth.setAttribute('opacity', o > 0.3 ? 1 : 0);
      lip.setAttribute('d', 'M71 84 Q80 ' + (88 + o * 4).toFixed(1) + ' 89 84');
      // blink
      st.blink -= dt;
      if (st.blink <= 0) { st.blinkT = 0.14; st.blink = 2.2 + Math.random() * 3.5; }
      st.blinkT = Math.max(0, st.blinkT - dt);
      const e = st.blinkT > 0 ? 0.1 : 1;
      eyes.setAttribute('transform', 'translate(0 ' + (62.5 * (1 - e)).toFixed(2) + ') scale(1 ' + e + ')');
      // brows: raised for questions / emphasis
      st.brow += ((st.q ? 1 : speaking ? 0.25 + 0.25 * Math.sin(st.t * 2.3) : 0) - st.brow) * Math.min(1, dt * 6);
      brows.setAttribute('transform', 'translate(0 ' + (-st.brow * 3).toFixed(2) + ')');
      // body: breathing, head nod/tilt while talking
      const br = Math.sin(st.t * 1.6) * 1.2;
      torso.setAttribute('transform', 'translate(0 ' + br.toFixed(2) + ')');
      const nod = speaking ? Math.sin(st.t * 3.1) * 2.2 + Math.sin(st.t * 1.3) * 1.5 : Math.sin(st.t * 0.9) * 1.2;
      head.setAttribute('transform', 'translate(0 ' + (br * 0.6).toFixed(2) + ') rotate(' + nod.toFixed(2) + ' 80 92)');
      // arms: gestures
      st.gestT -= dt;
      if (speaking && st.pose !== 'point' && st.gestT <= 0) { st.pose = Math.random() < 0.55 ? 'explain' : 'rest'; st.gestT = 1.4 + Math.random() * 2.2; }
      if (!speaking && st.pose === 'explain') st.pose = 'rest';
      let target = POSE[st.pose];
      if (st.pose === 'explain') target += Math.sin(st.t * 4) * 9;
      if (st.pose === 'wave') target += Math.sin(st.t * 9) * 14;
      st.armA += (target - st.armA) * Math.min(1, dt * 6);
      armL.setAttribute('transform', 'translate(44 ' + (128 + br).toFixed(2) + ') rotate(' + st.armA.toFixed(1) + ')');
      armR.setAttribute('transform', 'translate(116 ' + (128 + br).toFixed(2) + ') rotate(' + (-12 - (speaking ? 6 + Math.sin(st.t * 2.2) * 6 : 0)).toFixed(1) + ')');
    }
    update(0);
    return { svg, st, update };
  }

  // ---------------------------------------------------------------- the dock (one per page)
  let dock = null, ui = null, av = null, stopLoop = null;
  function ensureDock() {
    if (dock) return;
    av = presenter();
    const cap = h('div', { class: 'lec-cap', 'aria-live': 'polite' });
    const prog = h('div', { class: 'lec-prog' });
    const bPrev = h('button', { class: 'lec-b', title: 'Previous sentence', 'aria-label': 'Previous sentence', onclick: () => jump(-1) }, '⏮');
    const bPlay = h('button', { class: 'lec-b lec-play', title: 'Play / pause (space)', 'aria-label': 'Play or pause', onclick: () => toggle() }, '▶');
    const bNext = h('button', { class: 'lec-b', title: 'Next sentence', 'aria-label': 'Next sentence', onclick: () => jump(1) }, '⏭');
    const bStep = h('button', { class: 'lec-b', title: 'Skip to the next step', 'aria-label': 'Next step', onclick: () => { gestured = true; if (cur) cur.next(); } }, '⏩');
    const rate = h('select', { class: 'lec-sel', title: 'Speed', 'aria-label': 'Speed' }, [0.8, 0.9, 1, 1.15, 1.3, 1.5].map(r => h('option', { value: r }, r + '×')));
    rate.value = String(cfg.rate);
    rate.addEventListener('change', () => { cfg.rate = +rate.value; save(); restartSentence(); });
    const voice = h('select', { class: 'lec-sel lec-voice', title: 'Voice', 'aria-label': 'Voice' });
    voice.addEventListener('change', () => { cfg.voice = voice.value; save(); restartSentence(); });
    const auto = h('input', { type: 'checkbox' }); auto.checked = cfg.auto;
    auto.addEventListener('change', () => { cfg.auto = auto.checked; save(); });
    const cc = h('input', { type: 'checkbox' }); cc.checked = cfg.cc;
    cc.addEventListener('change', () => { cfg.cc = cc.checked; save(); dock.classList.toggle('nocc', !cfg.cc); });
    const bMin = h('button', { class: 'lec-x', title: 'Minimise', 'aria-label': 'Minimise presenter', onclick: () => { cfg.mini = !cfg.mini; save(); dock.classList.toggle('mini', cfg.mini); } }, '▾');
    const bClose = h('button', { class: 'lec-x', title: 'Turn lecture mode off', 'aria-label': 'Close lecture', onclick: () => setOn(false) }, '✕');
    const note = h('div', { class: 'lec-note' });
    const avBox = h('div', { class: 'lec-avbox', title: 'Play / pause', onclick: () => cfg.mini ? (cfg.mini = false, save(), dock.classList.remove('mini')) : toggle() }, av.svg);
    dock = h('div', { class: 'lec-dock', role: 'region', 'aria-label': 'Lecture presenter', hidden: true },
      h('div', { class: 'lec-top' }, avBox, h('div', { class: 'lec-right' },
        h('div', { class: 'lec-head' }, h('span', { class: 'lec-name' }, '🎓 Lecture'), prog, h('span', { style: 'flex:1' }), bMin, bClose),
        cap, note)),
      h('div', { class: 'lec-ctl' }, bPrev, bPlay, bNext, bStep, rate, voice,
        h('label', { class: 'lec-chk', title: 'Go to the next step when the narration ends' }, auto, 'auto-next'),
        h('label', { class: 'lec-chk', title: 'Show captions' }, cc, 'CC')));
    dock.classList.toggle('mini', cfg.mini); dock.classList.toggle('nocc', !cfg.cc);
    document.body.appendChild(dock);
    ui = { cap, prog, bPlay, voice, note };
    fillVoices();
    if (TTS) speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', fillVoices);
    if (!TTS) note.textContent = 'This browser has no speech voice — captions only.';
    document.addEventListener('keydown', e => {
      if (!cfg.on || !cur || dock.hidden) return;
      if (e.target && /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
      if (e.key === ' ' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); toggle(); }
    });
    stopLoop = C.loop(dt => { av.st.talk = state === 'speaking' ? 1 : 0; av.update(REDUCED ? dt * 0.4 : dt); });
  }
  function voices() { return TTS ? speechSynthesis.getVoices() : []; }
  function pickVoice() {
    const vs = voices(); if (!vs.length) return null;
    const chosen = vs.find(v => v.voiceURI === cfg.voice); if (chosen) return chosen;
    const en = vs.filter(v => /^en/i.test(v.lang));
    const pref = [/natural|neural|online/i, /google us english/i, /samantha|aria|jenny|guy|daniel|serena|karen/i, /en-us/i];
    for (const re of pref) { const v = en.find(x => re.test(x.name) || re.test(x.lang)); if (v) return v; }
    return en[0] || vs[0];
  }
  function fillVoices() {
    if (!ui) return;
    const vs = voices().filter(v => /^en/i.test(v.lang));
    ui.voice.innerHTML = '';
    if (!vs.length) { ui.voice.hidden = true; return; }
    ui.voice.hidden = false;
    const cur0 = pickVoice();
    vs.forEach(v => ui.voice.appendChild(h('option', { value: v.voiceURI }, v.name.replace(/^(Microsoft|Google)\s*/, '').slice(0, 28) + ' (' + v.lang + ')')));
    if (cur0) ui.voice.value = cur0.voiceURI;
  }

  // ---------------------------------------------------------------- playback
  let cur = null;          // attached course
  let script = null, idx = 0, state = 'idle', focusEl = null, timer = null, utt = null, token = 0, silent = !TTS;
  function setOn(v) {
    cfg.on = v; save();
    if (v) { ensureDock(); dock.hidden = false; document.body.classList.add('lec-on'); if (cur) cur.syncBtn(); }
    else { halt(); if (dock) dock.hidden = true; document.body.classList.remove('lec-on'); unfocus(); if (cur) cur.syncBtn(); }
  }
  function halt() {
    token++; clearTimeout(timer); timer = null;
    if (TTS) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    utt = null; setState(state === 'idle' ? 'idle' : 'paused');
  }
  function setState(s) {
    state = s;
    if (ui) { ui.bPlay.textContent = s === 'speaking' ? '❚❚' : '▶'; dock.classList.toggle('talking', s === 'speaking'); }
  }
  function unfocus() { if (focusEl) focusEl.classList.remove('lec-focus'); focusEl = null; if (av) av.st.pose = av.st.pose === 'point' ? 'rest' : av.st.pose; }
  function focus(el) {
    if (el === focusEl) return;
    unfocus();
    if (!el) return;
    focusEl = el; el.classList.add('lec-focus');
    av.st.pose = 'point'; av.st.gestT = 1.2;
    setTimeout(() => { if (av.st.pose === 'point') av.st.pose = 'explain'; }, 1500);
    const r = el.getBoundingClientRect(), dockTop = dock.getBoundingClientRect().top;
    if (r.top < 70 || r.bottom > Math.min(innerHeight, dockTop) - 10) el.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' });
  }
  function showCaption(i, wordAt) {
    const it = script.q[i];
    ui.prog.textContent = (i + 1) + ' / ' + script.q.length;
    if (wordAt == null) { ui.cap.textContent = it.s; return; }
    const words = it.s.split(' ');
    ui.cap.innerHTML = words.map((w, k) => k === wordAt ? '<mark>' + C.esc(w) + '</mark>' : C.esc(w)).join(' ');
  }
  function speakFrom(i) {
    const my = ++token;
    clearTimeout(timer);
    if (TTS) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (!script) return;
    if (i >= script.q.length) return finished(my);
    idx = i;
    const it = script.q[i];
    focus(it.el); av.st.q = /\?$/.test(it.s);
    showCaption(i, 0);
    setState('speaking');
    const words = it.s.split(' ');
    const est = Math.max(1.2, words.length / (2.6 * cfg.rate)) + 0.25;
    if (silent) { // captions-only: move a word marker at reading speed
      const t0 = performance.now();
      const tick = () => {
        if (my !== token) return;
        const k = Math.floor((performance.now() - t0) / 1000 / est * words.length);
        if (k >= words.length) { timer = setTimeout(() => my === token && speakFrom(i + 1), 250); return; }
        showCaption(i, k); timer = setTimeout(tick, 120);
      };
      tick(); return;
    }
    const u = new SpeechSynthesisUtterance(sayable(it.s));
    const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = cfg.rate; u.pitch = 1;
    let started = false, gotBoundary = false;
    const map = []; { let acc = 0; words.forEach(w => { map.push(acc); acc += w.length + 1; }); }
    const spoken = sayable(it.s);
    u.onstart = () => { started = true; };
    u.onboundary = ev => {
      if (my !== token || ev.name === 'sentence') return; gotBoundary = true;
      const frac = ev.charIndex / Math.max(1, spoken.length);
      showCaption(i, Math.min(words.length - 1, Math.floor(frac * words.length)));
    };
    u.onend = () => { if (my === token) { clearTimeout(timer); timer = setTimeout(() => my === token && speakFrom(i + 1), 180); } };
    u.onerror = ev => { if (my !== token || ev.error === 'interrupted' || ev.error === 'canceled') return; silent = true; ui.note.textContent = 'Speech is not available here — showing captions only.'; speakFrom(i); };
    utt = u;
    setTimeout(() => { if (my === token) speechSynthesis.speak(u); }, 60); // Chrome can drop a speak() issued right after cancel()
    // estimated word marker when the voice sends no word boundaries
    const t0 = performance.now();
    const est2 = () => {
      if (my !== token) return;
      if (!started && performance.now() - t0 > 4000) { silent = true; ui.note.textContent = 'No speech voice found — showing captions only.'; return speakFrom(i); }
      if (started && !gotBoundary) showCaption(i, Math.min(words.length - 1, Math.floor((performance.now() - t0) / 1000 / est * words.length)));
      timer = setTimeout(est2, 150);
    };
    timer = setTimeout(est2, 150);
  }
  function finished(my) {
    if (my !== token) return;
    unfocus(); setState('done');
    if (!cur) return;
    if (cur.isLast()) { ui.cap.textContent = 'Lecture complete. Use the buttons below the course to continue.'; return; }
    if (script.interactive) { ui.cap.innerHTML = '<b>Your turn:</b> try the controls on this page. Press ▶ or ⏩ when you are ready to continue.'; av.st.pose = 'wave'; setTimeout(() => { if (av.st.pose === 'wave') av.st.pose = 'rest'; }, 1600); return; }
    if (!cfg.auto) { ui.cap.textContent = 'Press ⏩ for the next step.'; return; }
    ui.cap.textContent = 'Next step…';
    timer = setTimeout(() => { if (my === token && cur) cur.next(); }, 1100);
  }
  function toggle() {
    gestured = true;
    if (!script) return;
    if (state === 'speaking') {
      token++; clearTimeout(timer);
      if (TTS) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      setState('paused'); return;
    }
    if (state === 'done') { if (script.interactive && cur && !cur.isLast()) return cur.next(); if (cur && !cur.isLast() && cfg.auto) return cur.next(); return speakFrom(0); }
    if (TTS && silent) { silent = false; ui.note.textContent = ''; } // retry the voice
    speakFrom(idx);
  }
  function jump(d) { gestured = true; if (!script) return; speakFrom(C.clamp(idx + d, 0, script.q.length - 1)); }
  function restartSentence() { if (state === 'speaking') speakFrom(idx); }

  // ---------------------------------------------------------------- course hook
  function attach(o) {
    const handle = {
      def: o.def, next: o.next, isLast: o.isLast, btn: null,
      syncBtn() { if (handle.btn) { handle.btn.classList.toggle('on', cfg.on); handle.btn.setAttribute('aria-pressed', String(cfg.on)); } },
      button() {
        const b = h('button', { class: 'btn af-lecbtn', title: 'Lecture mode: a presenter reads the course to you', onclick: () => { gestured = true; if (cfg.on) setOn(false); else { setOn(true); if (handle.last) handle.onStep.apply(null, handle.last); } } }, '🎓', h('span', { class: 'lbl' }, ' Lecture'));
        handle.btn = b; handle.syncBtn(); return b;
      },
      start() { gestured = true; setOn(true); if (handle.last) handle.onStep.apply(null, handle.last); },
      onStep(step, container, info) {
        handle.last = [step, container, info];
        if (!cfg.on) return;
        ensureDock(); dock.hidden = false; document.body.classList.add('lec-on');
        halt(); unfocus();
        const delay = info.level ? 750 : 350; // let the zoom / page change finish first
        const my = token;
        script = null; idx = 0; setState('idle');
        ui.cap.textContent = '…'; ui.prog.textContent = '';
        timer = setTimeout(() => {
          if (my !== token) return;
          script = buildScript(step, container, info); idx = 0;
          if (!script.q.length) { ui.cap.textContent = 'Nothing to read on this step.'; setState('done'); return; }
          if (gestured) speakFrom(0);
          else { showCaption(0); setState('paused'); ui.cap.innerHTML = '<b>Press ▶ to start the lecture.</b>'; }
        }, delay);
      },
      detach() { if (cur === handle) { halt(); unfocus(); cur = null; script = null; if (dock) dock.hidden = true; document.body.classList.remove('lec-on'); } }
    };
    cur = handle;
    if (cfg.on) { ensureDock(); dock.hidden = false; document.body.classList.add('lec-on'); }
    return handle;
  }

  C.lecture = { attach, isOn: () => cfg.on, _buildScript: buildScript, _sayable: sayable };
})();
