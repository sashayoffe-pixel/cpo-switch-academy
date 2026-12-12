/* Shared engine for guided "Next, Next" courses (AI Factory course, CPO Switch course).
   Provides SVG helpers, an animated zoom stage for "level" steps, a page stepper with a sticky
   progress bar, and a reusable "journey" (one signal travelling along a path) widget.

   C.course.register({
     id, title, icon, order, storeKey,
     levels: [ { id, name, size, scene(g) → { hot:[{x,y,w,h,target|go,label,inside?,below?}], update(t,dt) },
                 title, sub, plain, body, facts:[[value,label,badge]], cpoTxt, more, links:[[hash,label]] } ],
     levelBoxTitle: '🔗 …', levelCh: 'Zoom in', levelHint: 'html',
     pages: [ { id, title, ch, build(el, ctx) } | '@levels' ],
     finish: { go: 'architecture', label: '…' }
   })
   ctx = { goId(id), next(), onFrame(fn(dt)), onCleanup(fn) }  — onFrame runs only while that page is shown. */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, S = C.s, B = C.badge;

  const K = {
    bg: '#05070a', panel: '#111720', panel2: '#18202c', line: '#243042', text: '#e6edf5', muted: '#8a99ad',
    acc: '#76b900', data: '#22d3ee', optic: '#ff6b3d', power: '#facc15', ctrl: '#a78bfa', therm: '#ff5a36',
    cool: '#3b82f6', copper: '#d08a4a', sense: '#f472b6', bad: '#ff4d5e', warn: '#f5b301'
  };
  const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------------------------------------------------------- SVG helpers
  function add(g, el) { g.appendChild(el); return el; }
  function R(g, x, y, w, hh, o) { return add(g, S('rect', Object.assign({ x, y, width: w, height: hh, rx: 4, fill: K.panel, stroke: K.line }, o || {}))); }
  function T(g, x, y, str, o) { return add(g, S('text', Object.assign({ x, y, fill: K.text, 'font-size': 14 }, o || {}), str)); }
  function L(g, x1, y1, x2, y2, o) { return add(g, S('line', Object.assign({ x1, y1, x2, y2, stroke: K.line, 'stroke-width': 1.5 }, o || {}))); }
  function P(g, d, o) { return add(g, S('path', Object.assign({ d, fill: 'none', stroke: K.line, 'stroke-width': 1.5 }, o || {}))); }
  function O(g, cx, cy, r, o) { return add(g, S('circle', Object.assign({ cx, cy, r, fill: K.data }, o || {}))); }
  function G(g, o) { return add(g, S('g', o || {})); }
  function cap(g, x, y, str, col) { return T(g, x, y, str, { fill: col || K.muted, 'font-size': 13, 'font-weight': 700, 'letter-spacing': 1.6 }); }
  function polyLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
  function along(pts, u) {
    const tot = polyLen(pts); let d = ((u % 1) + 1) % 1 * tot;
    for (let i = 1; i < pts.length; i++) {
      const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (d <= sl || i === pts.length - 1) { const k = sl ? Math.min(1, d / sl) : 0; return [C.lerp(pts[i - 1][0], pts[i][0], k), C.lerp(pts[i - 1][1], pts[i][1], k)]; }
      d -= sl;
    }
    return pts[pts.length - 1];
  }
  function ptsD(pts) { return 'M' + pts.map(p => p[0] + ' ' + p[1]).join(' L'); }
  function grid(g, x, y, w, hh, step, col) {
    for (let i = x; i <= x + w; i += step) L(g, i, y, i, y + hh, { stroke: col, 'stroke-width': 0.6 });
    for (let j = y; j <= y + hh; j += step) L(g, x, j, x + w, j, { stroke: col, 'stroke-width': 0.6 });
  }

  // ---------------------------------------------------------------- journey widget
  /* journey(svg, { pts:[[x,y,label,kind 'e'|'o'|'x']], steps:[{r:[a,b], t, d}], optical(i) → bool for segment i (pts[i-1]→pts[i]),
                    decorate(g) (background boxes), big(label) → bool }) */
  function journey(svg, o) {
    const g = S('g', {}); svg.appendChild(g);
    if (o.decorate) o.decorate(g);
    const JP = o.pts, JS = o.steps;
    const segs = [];
    for (let i = 1; i < JP.length; i++) {
      const a = JP[i - 1], b = JP[i], optical = o.optical(i);
      segs.push(L(g, a[0], a[1], b[0], b[1], { stroke: optical ? K.optic : K.data, 'stroke-width': 3, 'stroke-opacity': .3 }));
    }
    const nodes = JP.map(([x, y, lbl, k, lp]) => {
      const big = o.big ? o.big(lbl) : false;
      const c = O(g, x, y, big ? 16 : 11, { fill: big ? '#3a1a0d' : '#0b1a20', stroke: k === 'o' ? K.optic : K.data, 'stroke-width': 2 });
      const ly = lp === 'up' ? y - 24 : lp === 'down' ? y + 32 : (y < 100 ? y - 24 : y + 32);
      T(g, x, ly, lbl, { 'text-anchor': 'middle', 'font-size': 12, fill: K.text });
      return c;
    });
    const pulse = O(g, 0, 0, 7, { fill: '#fff', filter: 'drop-shadow(0 0 8px #fff)' });
    const st = { auto: true, step: 0, tStep: 0, u: 0, list: null, desc: null };
    function setStep(s) {
      st.step = s; st.tStep = 0; st.u = 0;
      const [a, b] = JS[s].r;
      segs.forEach((l, i) => { const on = i >= a && i < b; l.setAttribute('stroke-opacity', on ? 1 : (i < a ? 0.55 : 0.18)); l.setAttribute('stroke-width', on ? 5 : 3); });
      nodes.forEach((n, i) => n.setAttribute('filter', i >= a && i <= b ? 'drop-shadow(0 0 8px ' + (JP[i][3] === 'o' ? '#ff6b3d' : '#22d3ee') + ')' : ''));
      if (st.list) [...st.list.children].forEach((li, i) => li.classList.toggle('on', i === s));
      if (st.desc) { st.desc.innerHTML = '<b>Step ' + (s + 1) + ' · ' + JS[s].t + '.</b> ' + JS[s].d; C.linkify(st.desc); }
    }
    st.mount = (list, desc, onManual) => {
      st.list = list; st.desc = desc;
      JS.forEach((s, i) => list.appendChild(h('li', { onclick: () => { onManual(); setStep(i); } }, h('span', { class: 'n' }, String(i + 1)), h('span', { html: '<b>' + s.t + '</b>' }))));
      setStep(0);
    };
    st.update = (dt) => {
      if (REDUCED) dt = 0;
      st.tStep += dt;
      if (st.auto && st.tStep > (o.stepTime || 4.5)) setStep((st.step + 1) % JS.length);
      const [a, b] = JS[st.step].r;
      const pts = JP.slice(a, b + 1).map(p => [p[0], p[1]]);
      if (pts.length < 2) { pulse.setAttribute('cx', pts[0][0]); pulse.setAttribute('cy', pts[0][1]); pulse.setAttribute('r', 7 + 4 * Math.abs(Math.sin(st.tStep * 5))); return; }
      st.u = Math.min(1, st.u + dt / Math.max(1, (b - a)) * 0.6);
      const p = along(pts, st.u >= 1 ? 0.9999 : st.u);
      pulse.setAttribute('r', 7);
      pulse.setAttribute('cx', p[0]); pulse.setAttribute('cy', p[1]);
      if (st.u >= 1) st.u = 0;
    };
    return st;
  }
  // Full journey page block: svg + description + play/pause + step list. Returns update(dt).
  function journeyBlock(el, o) {
    const jsvg = S('svg', { viewBox: '0 0 1000 ' + (o.height || 340), class: 'af-jsvg' });
    const jlist = h('ol', { class: 'af-steps' });
    const jdesc = h('div', { class: 'callout' });
    const jplay = h('button', { class: 'btn' }, '⏸ Pause');
    el.appendChild(h('div', { class: 'af-journey' }, h('div', null, jsvg, jdesc, h('div', { class: 'af-nav' }, jplay)), h('div', { class: 'card' }, jlist)));
    const jr = journey(jsvg, o);
    jplay.addEventListener('click', () => { jr.auto = !jr.auto; jplay.textContent = jr.auto ? '⏸ Pause' : '▶ Play'; });
    jr.mount(jlist, jdesc, () => { jr.auto = false; jplay.textContent = '▶ Play'; });
    return dt => jr.update(dt);
  }

  // Appendix chapters → course pages
  function appendixPages(chapters) {
    return (chapters || []).map((ch, i) => ({
      id: ch.id, title: 'Appendix ' + String.fromCharCode(65 + i) + ': ' + ch.short, ch: 'Appendix',
      build(p, ctx) {
        p.appendChild(h('div', { class: 'af-apx-head' }, h('span', { class: 'af-apx-tag' }, 'Appendix ' + String.fromCharCode(65 + i)), h('h2', { class: 'af-ph' }, ch.title)));
        if (ch.lead) p.appendChild(h('p', { class: 'h-sub', html: ch.lead }));
        const body = h('div', { class: 'af-apx' }); p.appendChild(body);
        body.innerHTML = ch.html;
        if (ch.mount) { const c = ch.mount(body, ctx); if (typeof c === 'function') ctx.onCleanup(c); }
      }
    }));
  }

  // ---------------------------------------------------------------- standard welcome / finish pages
  /* startPage({ eyebrow, title (html), intro (html), analogy:[[icon,title,text]], route:[html], note (html) }) */
  function startPage(o) {
    return { id: 'start', title: 'Welcome', ch: 'Start', build(p, ctx) {
      p.appendChild(h('div', { class: 'af-hero' },
        h('div', { class: 'af-eyebrow' }, o.eyebrow || 'Guided course'),
        h('h1', { html: o.title }), h('p', { html: o.intro }),
        o.analogy ? h('div', { class: 'af-analogy', html: o.analogy.map(a => '<div><span>' + a[0] + '</span><b>' + a[1] + '</b>' + a[2] + '</div>').join('') }) : null,
        h('div', { class: 'af-cta' },
          h('button', { class: 'btn primary af-bignext', onclick: () => ctx.next() }, (o.startLabel || 'Start the course') + ' →'),
          ctx.resumeId && ctx.resumeId !== 'start' && ctx.resumeId !== 'done' ? h('button', { class: 'btn', onclick: () => ctx.goId(ctx.resumeId) }, 'Resume where you left off') : null)));
      if (o.route) p.appendChild(h('div', { class: 'card', html: '<h3 style="margin-top:0">The route</h3><ol class="af-route">' + o.route.map(r => '<li>' + r + '</li>').join('') + '</ol>' + (o.note ? '<p class="muted" style="margin:0">' + o.note + '</p>' : '') }));
    } };
  }
  /* donePage({ title (html), takeaways:[html], next:[[label, hash]], warn (html) }) */
  function donePage(o) {
    return { id: 'done', title: o.stepTitle || 'Course complete', ch: 'Finish', build(p, ctx) {
      p.appendChild(h('div', { class: 'af-hero' },
        h('div', { class: 'af-eyebrow' }, o.eyebrow || 'Course complete'),
        h('h1', { html: o.title }),
        h('ul', { class: 'af-takeaways', html: o.takeaways.map(x => '<li>' + x + '</li>').join('') }),
        h('div', { class: 'af-cta' }, (o.next || []).map(([l, hs], i) => h('button', { class: 'btn' + (i ? '' : ' primary'), onclick: () => C.go(hs) }, l)),
          h('button', { class: 'btn', onclick: () => ctx.goId('start') }, '↺ Restart'))));
      if (o.warn) p.appendChild(h('div', { class: 'callout warn', html: o.warn }));
    } };
  }
  // simple page from a builder: page(id, title, ch, heading, sub, fn(p, ctx))
  function page(id, title, ch, heading, sub, fn) {
    return { id, title, ch, build(p, ctx) { if (heading) p.appendChild(h('h2', { class: 'af-ph' }, heading)); if (sub) p.appendChild(h('p', { class: 'h-sub', html: sub })); if (fn) fn(p, ctx); } };
  }
  // slider panel: sliders(p, title, rows [[key,label,min,max,step,value,unit,badge]], onUpdate(values, rightEl), note)
  function sliders(p, title, rows, onUpd, note) {
    const inputs = {}; const card = h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, title));
    rows.forEach(([k, lbl, mn, mx, st, v, u, tag]) => { const inp = h('input', { type: 'range', min: mn, max: mx, step: st, value: v }), out = h('output'); inputs[k] = [inp, out, u]; card.appendChild(h('div', { class: 'slider-row' }, h('label', { html: lbl + (tag ? ' ' + B(tag) : '') }), inp, out)); inp.addEventListener('input', go); });
    if (note) card.appendChild(h('p', { class: 'muted', style: 'font-size:12.5px', html: note }));
    const right = h('div', { class: 'card' }); p.appendChild(h('div', { class: 'af-calc' }, card, right));
    function go() { const v = {}; for (const k in inputs) { v[k] = +inputs[k][0].value; inputs[k][1].textContent = v[k] + (inputs[k][2] ? ' ' + inputs[k][2] : ''); } onUpd(v, right); C.linkify(right); }
    go(); return inputs;
  }
  function analogyBox(courseId, stepId) {
    const a = ((window.CPO_ANALOGIES || {})[courseId] || {})[stepId];
    return a ? h('div', { class: 'af-simple', html: '<div class="af-simple-ic">' + a[0] + '</div><div><div class="af-simple-k">Simple analogy · ' + a[1] + '</div><div>' + a[2] + '</div></div>' }) : null;
  }
  function equationBox(courseId, stepId) {
    const eq = ((window.CPO_EQUATIONS || {})[courseId] || {})[stepId];
    return eq ? h('details', { class: 'af-eq', open: '', html: '<summary>📐 Key equations</summary><div class="af-eq-list">' + eq.map((e, i) => '<div class="af-eq-row"><code>' + e[0] + '</code><div class="af-eq-note">' + (C.equationPriorityHTML ? C.equationPriorityHTML(courseId, stepId, i) : '') + '<span>' + e[1] + '</span></div></div>').join('') + '</div>' + (C.equationKeyHTML ? C.equationKeyHTML(courseId, stepId) : '') }) : null;
  }
  function lessonTabs(prefix, pages) {
    const tabs = [], panels = [];
    const list = h('div', { class: 'learn-tabs', role: 'tablist', 'aria-label': 'Lesson views' });
    function select(index) {
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === index ? 0 : -1;
        tab.setAttribute('aria-selected', String(i === index));
        panels[i].hidden = i !== index;
      });
    }
    pages.forEach(([label, ...children], i) => {
      const id = prefix + '-' + i;
      const tab = h('button', { type: 'button', class: 'learn-tab', id: id + '-tab', role: 'tab', 'aria-controls': id, onclick: () => select(i) }, label);
      const panel = h('div', { class: 'learn-tabpanel', id, role: 'tabpanel', 'aria-labelledby': tab.id, tabindex: 0 }, children);
      list.appendChild(tab);
      tabs.push(tab);
      panels.push(panel);
      tab.addEventListener('keydown', e => {
        let next;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        else return;
        e.preventDefault();
        select(next);
        tabs[next].focus();
      });
    });
    select(0);
    const frag = document.createDocumentFragment();
    frag.append(list, ...panels);
    return frag;
  }
  function load(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ }
  }
  const fact = (v, l, tag) => '<div class="af-fact"><b>' + v + '</b><span>' + l + (tag === null ? '' : ' ' + B(tag || 'est')) + '</span></div>';

  // ---------------------------------------------------------------- the course runner
  function run(el, sub, def) {
    const LV = def.levels || [];
    const IDX = {}; LV.forEach((l, i) => { IDX[l.id] = i; });

    const STEPS = [];
    const completionKey = def.storeKey + '-understood';
    const railKey = 'cpo-course-rail';
    const completed = new Set();
    try {
      const stored = JSON.parse(load(completionKey));
      if (Array.isArray(stored)) stored.forEach(id => completed.add(id));
    } catch (e) { /* invalid stored progress */ }

    let cur = -1;
    const btnPrev = h('button', { class: 'btn af-prev', onclick: () => step(-1) }, '← Back');
    const btnNext = h('button', { class: 'btn primary af-next', onclick: () => step(1) }, 'Next →');
    const barTitle = h('div', { class: 'af-bar-title' });
    const progress = h('div', { class: 'learn-progress', role: 'status' });
    const completionBtn = h('button', { class: 'btn learn-complete', type: 'button', 'aria-pressed': 'false', onclick: toggleCompletion }, 'Mark understood');
    const rail = h('nav', { class: 'learn-rail', id: def.id + '-lesson-rail', 'aria-label': 'Course lessons' });
    const search = h('input', { class: 'learn-search', type: 'search', 'aria-label': 'Search lesson titles', placeholder: 'Find a lesson…' });
    const railChildren = h('div', { class: 'learn-chapters' });
    const empty = h('p', { class: 'learn-empty', role: 'status', hidden: true }, 'No matching lessons.');
    rail.append(search, railChildren, empty);
    const tocBtn = h('button', { class: 'btn af-tocbtn', 'aria-controls': rail.id, onclick: () => setRail(rail.hidden) }, 'Contents');
    const lec = C.lecture ? C.lecture.attach({ def, next: () => step(1), isLast: () => cur === STEPS.length - 1 }) : null;
    el.append(
      h('header', { class: 'learn-header' }, h('div', { class: 'learn-course-title' }, def.title), progress),
      h('div', { class: 'af-bar' }, btnPrev, h('div', { class: 'af-bar-mid' }, barTitle), lec ? lec.button() : null, tocBtn, completionBtn, btnNext)
    );

    const pagesEl = h('div', { class: 'af-pages' });
    const bottomPrev = h('button', { class: 'btn', onclick: () => step(-1) }, '← Back');
    const bottomNext = h('button', { class: 'btn primary af-bignext', onclick: () => step(1) });
    const layout = h('div', { class: 'learn-layout' }, rail,
      h('div', { class: 'learn-content' }, pagesEl, h('div', { class: 'af-bottom' },
        bottomPrev, h('span', { class: 'af-keys muted' }, 'Use ← → to move between lessons'), bottomNext)));
    el.appendChild(layout);
    const storedRail = load(railKey);
    setRail(storedRail === null ? !(window.matchMedia && matchMedia('(max-width: 800px)').matches) : storedRail === 'open', false);
    function setRail(open, persist = true) {
      if (!open && rail.contains(document.activeElement)) tocBtn.focus();
      rail.hidden = !open;
      layout.classList.toggle('rail-closed', !open);
      tocBtn.setAttribute('aria-expanded', String(open));
      if (persist) {
        save(railKey, open ? 'open' : 'closed');
        if (open) keepCurrentLessonVisible();
      }
    }

    const pages = {}, frameFns = {}, cleanups = [];
    function page(id) { const p = h('div', { class: 'af-page', 'data-id': id }); pagesEl.appendChild(p); pages[id] = p; return p; }

    // Shared level stage
    const stageId = def.id + '-lesson-diagram';
    const svg = S('svg', { id: stageId, viewBox: '0 0 1000 600', class: 'af-svg', role: 'group' });
    const cam = S('g', {}); svg.appendChild(cam);
    const scaleTag = h('div', { class: 'af-scale' });
    const panel = h('div', { class: 'card af-panel' });
    const stage = h('div', { class: 'af-stage' }, svg);
    const stageCol = h('div', { class: 'learn-stage-col' });
    const stageLayout = h('div', { class: 'af-main' }, stageCol, panel);
    let paused = REDUCED;
    const pause = h('button', { class: 'btn learn-stage-pause', 'aria-controls': stageId, onclick: () => setPaused(!paused) });
    const focus = h('button', { class: 'btn learn-stage-focus', 'aria-controls': stageId, 'aria-pressed': 'false', onclick: () => {
      const focused = stageLayout.classList.toggle('diagram-focus');
      focus.setAttribute('aria-pressed', String(focused));
    } }, 'Focus diagram');
    function setPaused(value) {
      paused = value;
      pause.textContent = paused ? 'Play animation' : 'Pause animation';
      pause.setAttribute('aria-pressed', String(paused));
      stageCol.classList.toggle('scene-paused', paused);
      if (paused && svg.pauseAnimations) svg.pauseAnimations();
      else if (!paused && svg.unpauseAnimations) svg.unpauseAnimations();
    }
    if (LV.length) {
      stageCol.append(stage, h('div', { class: 'af-nav learn-stage-tools' }, scaleTag, pause, focus),
        h('div', { class: 'af-zoomhint', html: def.levelHint || 'Select a highlighted region to zoom in.' }));
      page('__level').appendChild(stageLayout);
      setPaused(paused);
    }

    // steps
    let curBuildId = null;
    const ctx = {
      goId: id => goId(id), next: () => step(1), lecture: lec ? () => lec.start() : null,
      onFrame(fn) { (frameFns[curBuildId] = frameFns[curBuildId] || []).push(fn); },
      onCleanup(fn) { cleanups.push(fn); },
      resumeId: load(def.storeKey)
    };
    for (const pg of def.pages) {
      if (pg === '@levels') { LV.forEach((l, i) => STEPS.push({ id: l.id, page: '__level', lvl: i, title: l.title, ch: def.levelCh || 'Zoom in' })); continue; }
      const p = page(pg.id); curBuildId = pg.id;
      pg.build(p, ctx);
      const lessonExtras = [analogyBox(def.id, pg.id), equationBox(def.id, pg.id)].filter(Boolean);
      if (lessonExtras.length) {
        // Insert after the heading and subtitle, including the appendix heading wrapper.
        let after = null;
        for (const c of Array.from(p.children).slice(0, 3)) { if (c.matches('h2, .h-sub, .af-apx-head')) after = c; else break; }
        const before = after ? after.nextSibling : p.firstChild;
        lessonExtras.forEach(extra => p.insertBefore(extra, before));
      }
      STEPS.push({ id: pg.id, page: pg.id, title: pg.title, ch: pg.ch });
    }
    curBuildId = null;
    if (lec && pages.start) { // every welcome page gets a "watch as a lecture" button next to its start button
      const b = h('button', { class: 'btn af-lecstart', title: 'A presenter reads the course aloud and moves through the steps', onclick: () => lec.start() }, '🎓 Watch as a lecture');
      const cta = pages.start.querySelector('.af-cta, .af-hero .btn.primary');
      if (cta && cta.classList.contains('af-cta')) cta.appendChild(b);
      else if (cta) cta.after(b);
      else pages.start.insertBefore(h('div', { class: 'af-cta' }, b), pages.start.children[1] || null);
    }
    const SIDX = {}; STEPS.forEach((s2, i) => { SIDX[s2.id] = i; });

    const trackable = new Set(STEPS.map(st => st.id).filter(id => id !== 'start' && id !== 'done'));
    for (const id of completed) if (!trackable.has(id)) completed.delete(id);
    const chapters = new Map();
    const lessonLinks = STEPS.map((st, i) => {
      const chapter = st.ch || 'Lessons';
      if (!chapters.has(chapter)) {
        const lessons = h('ul', { class: 'learn-lessons' });
        const group = h('div', { class: 'learn-chapter' }, h('h3', { class: 'learn-chapter-title' }, chapter), lessons);
        railChildren.appendChild(group);
        chapters.set(chapter, { group, lessons });
      }
      const check = h('span', { class: 'learn-check', 'aria-hidden': 'true' });
      const link = h('a', { class: 'learn-lesson', href: '#' + def.id + '/' + st.id, onclick: e => {
        if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        goStep(i);
      } }, h('span', null, st.title), check);
      const item = h('li', null, link);
      chapters.get(chapter).lessons.appendChild(item);
      return { link, item, check };
    });
    search.addEventListener('input', filterLessons);
    search.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const match = lessonLinks.find(({ item }) => !item.hidden);
        if (match) match.link.click();
      } else if (e.key === 'Escape' && search.value) {
        search.value = '';
        filterLessons();
        e.preventDefault();
      }
    });
    function filterLessons() {
      const query = search.value.trim().toLowerCase();
      lessonLinks.forEach(({ item }, i) => { item.hidden = !STEPS[i].title.toLowerCase().includes(query); });
      for (const { group, lessons } of chapters.values()) group.hidden = Array.from(lessons.children).every(item => item.hidden);
      empty.hidden = lessonLinks.some(({ item }) => !item.hidden);
    }
    function keepCurrentLessonVisible() {
      const current = lessonLinks[cur];
      if (rail.hidden || !current || current.item.hidden || rail.clientHeight >= rail.scrollHeight) return;
      const row = current.link.getBoundingClientRect(), area = rail.getBoundingClientRect();
      if (row.top < area.top) rail.scrollTop += row.top - area.top;
      else if (row.bottom > area.bottom) rail.scrollTop += row.bottom - area.bottom;
    }
    function refreshProgress() {
      const st = STEPS[cur];
      const summary = completed.size + ' of ' + trackable.size + ' lessons understood';
      if (progress.textContent !== summary) progress.textContent = summary;
      completionBtn.hidden = !trackable.has(st.id);
      completionBtn.setAttribute('aria-pressed', String(completed.has(st.id)));
      lessonLinks.forEach(({ link, check }, i) => {
        const active = i === cur, done = completed.has(STEPS[i].id);
        if (active) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
        link.classList.toggle('on', active);
        link.classList.toggle('done', done);
        if (done) link.setAttribute('aria-label', STEPS[i].title + ', understood');
        else link.removeAttribute('aria-label');
        check.textContent = done ? '✓' : '';
      });
    }
    function toggleCompletion() {
      const id = STEPS[cur].id;
      if (!trackable.has(id)) return;
      if (completed.has(id)) completed.delete(id);
      else completed.add(id);
      save(completionKey, JSON.stringify([...completed]));
      refreshProgress();
    }

    // level scene engine
    let lvlCur = -1, scene = null, sceneG = null, anim = null, sceneTime = 0;
    function camT(rect, e) {
      if (!rect || e <= 0) return '';
      const s2 = Math.pow(Math.min(1000 / rect.w, 600 / rect.h), e);
      const cx = C.lerp(500, rect.x + rect.w / 2, e), cy = C.lerp(300, rect.y + rect.h / 2, e);
      return 'translate(500 300) scale(' + s2 + ') translate(' + (-cx) + ' ' + (-cy) + ')';
    }
    function build(i) {
      if (sceneG) sceneG.remove();
      sceneG = S('g', {});
      cam.appendChild(sceneG);
      sceneG.appendChild(S('rect', { x: 0, y: 0, width: 1000, height: 600, fill: K.bg }));
      const content = S('g', {}); sceneG.appendChild(content);
      scene = LV[i].scene(content) || {};
      sceneTime = 0;
      if (scene.update) scene.update(0, 0);
      (scene.hot || []).forEach(hs => {
        const hg = S('g', { class: 'af-hot' + (hs.go ? ' go' : ''), tabindex: 0, role: 'button', 'aria-label': hs.label });
        hg.appendChild(S('rect', { class: 'hz', x: hs.x, y: hs.y, width: hs.w, height: hs.h, rx: 6 }));
        const ty = hs.inside ? hs.y + 24 : hs.below || hs.y <= 40 ? hs.y + hs.h + 20 : hs.y - 8;
        const label = hs.go ? hs.label : 'Next: ' + (IDX[hs.target] != null ? LV[IDX[hs.target]].name : hs.label);
        const lw = label.length * 7.4 + 24;
        const lx = C.clamp(hs.x + hs.w / 2 - lw / 2, 4, 996 - lw);
        hg.appendChild(S('rect', { x: lx, y: ty - 15, width: lw, height: 21, rx: 10, fill: hs.go ? '#3a1a0d' : '#1b2a10', stroke: hs.go ? K.optic : K.acc }));
        hg.appendChild(S('text', { x: lx + lw / 2, y: ty, 'text-anchor': 'middle', 'font-size': 12.5, fill: '#fff', 'font-weight': 600 }, (hs.go ? '' : '🔍 ') + label));
        const act = () => hs.go ? C.go(hs.go) : zoomInto(hs);
        hg.addEventListener('click', act);
        hg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
        content.appendChild(hg);
      });
    }
    function fillPanel(i) {
      const l = LV[i];
      panel.innerHTML = '';
      panel.appendChild(h('div', { class: 'muted', style: 'font-size:12px;font-family:var(--mono)' }, 'Level ' + (i + 1) + ' of ' + LV.length + (l.size ? ' · ' + l.size : '')));
      panel.appendChild(h('h2', null, l.title));
      panel.appendChild(h('div', { class: 'af-sub' }, l.sub));
      const explanations = ['Understand',
        h('div', { class: 'af-plain', html: '<b>In plain words:</b> ' + l.plain }),
        analogyBox(def.id, l.id),
        h('div', { class: 'af-body', html: l.body })];
      const equations = equationBox(def.id, l.id);
      const system = ['System view',
        l.facts && l.facts.length ? h('div', { class: 'af-facts', html: l.facts.map(f => '<div class="af-fact"><b>' + f[0] + '</b><span>' + f[1] + ' ' + B(f[2]) + '</span></div>').join('') }) : null,
        h('div', { class: 'af-cpo', html: '<h4>' + (def.levelBoxTitle || '🔗 Connection to the CPO switch') + '</h4><p>' + l.cpoTxt + '</p>' }),
        l.more ? h('div', { class: 'af-more', html: '<h4>A little deeper</h4><div>' + l.more + '</div>' }) : null,
        l.links && l.links.length ? h('div', { class: 'af-links' },
          l.links.map(([href, lbl]) => h('a', { class: 'btn', href: '#' + href }, lbl + ' ↗'))) : null];
      const views = [explanations, ['Equations', equations || h('p', { class: 'muted' }, 'This lesson has no key equations.')], system];
      panel.appendChild(lessonTabs(def.id + '-lesson-view', views));
      C.linkify(panel);
      panel.scrollTop = 0;
    }
    function showLevel(i, how) {
      const prev = lvlCur; lvlCur = i;
      build(i); fillPanel(i);
      svg.setAttribute('aria-label', LV[i].title + ' diagram');
      scaleTag.innerHTML = LV[i].size ? 'scale ≈ <b>' + LV[i].size + '</b> across' : '';
      scaleTag.style.display = LV[i].size ? '' : 'none';
      const dur = REDUCED ? 0 : 0.6;
      if (how === 'out' && prev > i) {
        const back = (scene.hot || []).find(x => x.target === LV[prev].id);
        anim = back ? { from: 1, to: 0, rect: back, t: 0, dur } : { fadeIn: true, t: 0, dur: dur * 0.5 };
      } else anim = { fadeIn: true, t: 0, dur: how === 'in' ? dur * 0.8 : dur * 0.5 };
      applyAnim(0);
    }
    function applyAnim(dt) {
      if (!anim) { cam.setAttribute('transform', ''); sceneG && sceneG.setAttribute('opacity', 1); return; }
      anim.t += dt;
      const k = anim.dur ? C.clamp(anim.t / anim.dur, 0, 1) : 1, e = k * k * (3 - 2 * k);
      if (anim.fadeIn) { cam.setAttribute('transform', 'translate(500 300) scale(' + C.lerp(0.92, 1, e) + ') translate(-500 -300)'); sceneG.setAttribute('opacity', e); }
      else { cam.setAttribute('transform', camT(anim.rect, C.lerp(anim.from, anim.to, e))); sceneG.setAttribute('opacity', anim.to === 1 ? 1 - Math.max(0, e - 0.6) * 2.5 : 1); }
      if (k >= 1) { const done = anim.onDone; anim = null; if (done) done(); else applyAnim(0); }
    }
    function zoomInto(hs) {
      if (anim && !anim.fadeIn) return;
      const target = SIDX[hs.target];
      if (target == null) return;
      anim = { from: 0, to: 1, rect: hs, t: 0, dur: REDUCED ? 0 : 0.65, onDone: () => goStep(target, 'in') };
    }

    // stepping
    function goStep(k, how) {
      k = C.clamp(k, 0, STEPS.length - 1);
      if (k === cur) return;
      const prev = cur; cur = k;
      const st = STEPS[k];
      Object.values(pages).forEach(p => p.classList.toggle('on', p === pages[st.page]));
      if (st.page === '__level') showLevel(st.lvl, how || (prev > k ? 'out' : 'jump'));
      else anim = null;
      btnPrev.disabled = bottomPrev.disabled = k === 0;
      const nx = STEPS[k + 1];
      btnNext.textContent = nx ? 'Next →' : 'Finish ✓';
      bottomNext.textContent = nx ? 'Next: ' + nx.title + ' →' : ((def.finish && def.finish.label) || 'Finish ✓');
      barTitle.innerHTML = '<span class="af-ch">' + C.esc(st.ch) + '</span> · Step ' + (k + 1) + ' of ' + STEPS.length + ' · <b>' + C.esc(st.title) + '</b>';
      refreshProgress();
      keepCurrentLessonVisible();
      save(def.storeKey, st.id);
      const main = document.getElementById('main');
      if (main && prev !== -1) main.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      const hash = def.id + '/' + st.id;
      if (location.hash.replace(/^#\/?/, '') !== hash) C.go(hash);
      if (lec) lec.onStep(st, st.page === '__level' ? panel : pages[st.page], { index: k, last: k === STEPS.length - 1, level: st.page === '__level', courseTitle: def.title });
    }
    function goId(id) { if (SIDX[id] != null) goStep(SIDX[id]); }
    function step(d) {
      if (d > 0 && cur === STEPS.length - 1) { if (def.finish && def.finish.go) C.go(def.finish.go); return; }
      const st = STEPS[cur], nx = STEPS[cur + d];
      if (d > 0 && st.page === '__level' && nx && nx.page === '__level') {
        const hs = (scene.hot || []).find(x => x.target === nx.id);
        if (hs && !REDUCED) { zoomInto(hs); return; }
      }
      goStep(cur + d, d < 0 && st.page === '__level' ? 'out' : undefined);
    }
    function onSub(subId) { const i = SIDX[subId] != null ? SIDX[subId] : 0; if (i !== cur) goStep(i); }
    function onKey(e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const control = e.target.closest?.('input, select, textarea, [contenteditable], [role="tablist"], [role="tabpanel"], .af-eq, .learn-rail, table, .table-scroll, .eq-table-scroll, [role="slider"]');
      if (e.key === 'Escape' && !rail.hidden && (rail.contains(e.target) || e.target === tocBtn)) {
        e.preventDefault();
        setRail(false);
        return;
      }
      if (control) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft' && cur > 0) { e.preventDefault(); step(-1); }
    }
    document.addEventListener('keydown', onKey);

    goStep(SIDX[sub] != null ? SIDX[sub] : 0);

    const stop = C.loop(dt => {
      dt = Math.max(0, dt);
      if (anim) applyAnim(dt);
      const st = STEPS[cur];
      if (st.page === '__level' && scene && scene.update && !paused) {
        sceneTime += dt;
        scene.update(sceneTime, dt);
      }
      (frameFns[st.page] || []).forEach(f => f(dt));
    });

    return {
      onSub,
      cleanup() { stop(); if (lec) lec.detach(); document.removeEventListener('keydown', onKey); cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } }); }
    };
  }

  function register(def) {
    let live = null;
    C.registerSection({
      id: def.id, title: def.title, icon: def.icon, order: def.order,
      render(el, sub) { const r = run(el, sub, def); live = r; return () => { r.cleanup(); if (live === r) live = null; }; },
      onSubRoute(sub) { if (live) live.onSub(sub); }
    });
  }

  C.course = {
    K, REDUCED, register, journeyBlock, appendixPages, startPage, donePage, page, sliders, fact,
    svg: { add, R, T, L, P, O, G, cap, along, ptsD, grid, polyLen }
  };
})();
