/* CPO Switch Academy — core runtime (router, registry, glossary tooltips, helpers). See CONTRACT.md */
(function () {
  'use strict';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const sections = [];
  const glossary = {};
  const bus = {};
  let current = null, cleanup = null;

  function build(ns, tag, attrs, children = []) {
    const el = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class' && !ns) el.className = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  function fmt(n, d) {
    d = d == null ? 3 : d;
    if (n == null || isNaN(n)) return '—';
    if (!isFinite(n)) return n > 0 ? '∞' : '-∞';
    const a = Math.abs(n);
    if (a !== 0 && (a < 1e-3 || a >= 1e9)) return n.toExponential(Math.max(0, d - 1));
    const units = [[1e6, 'M'], [1e3, 'k']];
    for (const [v, u] of units) if (a >= v) return +(n / v).toPrecision(d) + u;
    return String(+n.toPrecision(d));
  }

  let spare = null;
  function randn() {
    if (spare != null) { const s = spare; spare = null; return s; }
    let u = 0, v = 0; while (u === 0) u = Math.random(); v = Math.random();
    const r = Math.sqrt(-2 * Math.log(u)); spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  }

  function loop(fn) {
    let id, last = performance.now(), t0 = last, alive = true;
    function f(now) {
      if (!alive) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      try { fn(dt, (now - t0) / 1000); } catch (e) { console.error(e); alive = false; return; }
      id = requestAnimationFrame(f);
    }
    id = requestAnimationFrame(f);
    return function stop() { alive = false; cancelAnimationFrame(id); };
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  // ---------- glossary tooltips ----------
  let linkRe = null;
  function rebuildRe() {
    const keys = Object.keys(glossary).filter(k => k.length >= 2 && /[A-Z]/.test(k)).sort((a, b) => b.length - a.length);
    linkRe = keys.length ? new RegExp('(?<![\\w-])(' + keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\w-])', 'g') : null;
  }
  function linkify(root) {
    if (!root) return;
    if (!linkRe) rebuildRe();
    if (!linkRe) return;
    const skip = { SCRIPT: 1, STYLE: 1, ABBR: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, BUTTON: 1, H1: 1 };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        let p = n.parentNode;
        while (p && p !== root) {
          if (skip[p.nodeName] || (p.namespaceURI === SVGNS) || (p.classList && p.classList.contains('no-tip'))) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = []; let n;
    while ((n = walker.nextNode())) { linkRe.lastIndex = 0; if (linkRe.test(n.nodeValue)) nodes.push(n); }
    for (const t of nodes) {
      const frag = document.createDocumentFragment(); const s = t.nodeValue; let last = 0;
      linkRe.lastIndex = 0; let m;
      while ((m = linkRe.exec(s))) {
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        const a = document.createElement('abbr'); a.className = 'g'; a.dataset.term = m[1]; a.textContent = m[1];
        frag.appendChild(a); last = m.index + m[1].length;
      }
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      t.parentNode.replaceChild(frag, t);
    }
  }
  function setupTooltip() {
    const tip = document.getElementById('gtip');
    document.addEventListener('mouseover', e => {
      const a = e.target.closest && e.target.closest('[data-term]');
      if (!a) { tip.classList.remove('show'); return; }
      const g = glossary[a.dataset.term];
      if (!g) return;
      tip.innerHTML = '<b>' + esc(a.dataset.term) + '</b> — <span class="full">' + esc(g.full || '') + '</span>' + (g.def ? '<p>' + esc(g.def) + '</p>' : '');
      const r = a.getBoundingClientRect();
      tip.classList.add('show');
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left));
      let y = r.bottom + 8; if (y + th > window.innerHeight - 8) y = r.top - th - 8;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('abbr[data-term]');
      if (a && e.altKey) CPO.go('glossary/' + encodeURIComponent(a.dataset.term));
    });
  }

  // ---------- router ----------
  function parseHash() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const i = h.indexOf('/');
    return i < 0 ? { id: h, sub: '' } : { id: h.slice(0, i), sub: h.slice(i + 1) };
  }
  // ---------- navigation: a short sidebar + a "start menu" panel per group ----------
  const NAV = [
    { id: 'home' },
    { key: 'start', title: 'Get started', icon: '🧭', tracks: [['', ['guide', 'plan90']]] },
    { key: 'courses', title: 'Courses', icon: '📚', tracks: [
      ['Foundations', ['factory', 'comp-course', 'gpu-course']],
      ['CPO switch & photonics', ['cpo-course', 'sipho-course', 'thermal-course', 'optics-mfg', 'elec-course']],
      ['Networks & software', ['net-course', 'cc-course', 'firmware']],
      ['Engineering practice', ['reliability', 'requirements', 'cases', 'landscape', 'interview']]] },
    { id: 'architecture' }, { id: 'kpis' }, { id: 'dataflow' }, { id: 'noise' }, { id: 'budgets' },
    { id: 'glossary' }
  ];
  const DESC = {
    guide: 'what each section does and how to use the app', plan90: 'self-assessment and checklists for days 1–90',
    factory: 'building → network → rack → GPU → transistor', 'comp-course': 'CPU, memory, caches, operating systems',
    'gpu-course': 'how a GPU turns a prompt into tokens', 'cpo-course': 'the switch from the network down to the ring modulator',
    'sipho-course': 'light on a chip, fiber, link budgets', 'thermal-course': 'heat paths, cooling and ring drift',
    'optics-mfg': 'from wafer to tested optical engine', 'elec-course': 'power delivery, signal integrity, PCB',
    'net-course': 'Ethernet, IP, RDMA, InfiniBand, NVLink, standards', 'cc-course': 'incast, PFC, ECN, DCQCN, load balancing',
    firmware: 'boot, control loops, telemetry, updates', reliability: 'FIT, Weibull, acceleration, fleet impact',
    requirements: 'requirements, interfaces, V&V, FMEA', cases: 'debug cases and a 20 % improvement plan',
    landscape: 'companies, technologies, roadmaps', interview: 'questions, STAR stories, practice',
    architecture: 'zoom through the switch, block by block', kpis: 'the numbers that define a good switch',
    dataflow: 'packets, queues and flow control, live', noise: 'eyes, jitter, BER and FEC', budgets: 'power, link and thermal budgets'
  };
  const SHORT = { architecture: 'Architecture', dataflow: 'Data flow', noise: 'Noise lab', budgets: 'Budgets', kpis: 'KPIs' };
  let navOpen = null;
  const byId = id => sections.find(x => x.id === id);
  function navGroups() {
    const used = new Set(); NAV.forEach(n => n.id ? used.add(n.id) : n.tracks.forEach(t => t[1].forEach(i => used.add(i))));
    const extra = sections.filter(x => !used.has(x.id)).map(x => x.id);
    const out = NAV.slice(); out.splice(out.length - 1, 0, ...extra.map(id => ({ id }))); return out;  // unlisted sections stay visible as plain links
  }
  function groupOf(id) { const g = navGroups().find(n => n.tracks && n.tracks.some(t => t[1].includes(id))); return g ? g.key : null; }
  function renderNav() {
    const nav = document.getElementById('navlinks'); nav.innerHTML = '';
    sections.sort((a, b) => (a.order || 0) - (b.order || 0));
    const link = (s, cls) => build(null, 'a', { href: '#' + s.id, 'data-id': s.id, class: cls || null, title: s.title },
      [build(null, 'span', { class: 'ico' }, [s.icon || '•']), build(null, 'span', { class: 'lbl' }, [SHORT[s.id] || s.title])]);
    for (const n of navGroups()) {
      if (n.id) { const s = byId(n.id); if (s) nav.appendChild(link(s)); continue; }
      const items = n.tracks.reduce((a, t) => a.concat(t[1].filter(byId)), []); if (!items.length) continue;
      const btn = build(null, 'button', { class: 'nav-grp', 'data-grp': n.key, 'aria-haspopup': 'true', 'aria-expanded': 'false', title: n.title, onclick: () => (navOpen === n.key ? closeFly() : openFly(n)) },
        [build(null, 'span', { class: 'ico' }, [n.icon]), build(null, 'span', { class: 'lbl' }, [n.title]), build(null, 'span', { class: 'cnt' }, [String(items.length)]), build(null, 'span', { class: 'chev' }, ['›'])]);
      nav.appendChild(btn);
      nav.appendChild(build(null, 'div', { class: 'nav-cur', 'data-grp': n.key }, []));
    }
    if (!document.getElementById('navfly')) {
      const fly = build(null, 'div', { id: 'navfly', hidden: true }, [build(null, 'div', { class: 'nf-back', onclick: closeFly }, []), build(null, 'div', { class: 'nf-panel', role: 'menu' }, [])]);
      document.body.appendChild(fly);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && navOpen) closeFly(); });
      window.addEventListener('resize', () => { if (navOpen) placeFly(); });
    }
  }
  function placeFly() {
    const r = document.getElementById('nav').getBoundingClientRect(), fly = document.getElementById('navfly');
    fly.querySelector('.nf-back').style.left = r.right + 'px';
    const pn = fly.querySelector('.nf-panel'); pn.style.left = r.right + 'px'; pn.style.width = Math.min(n2w(), window.innerWidth - r.right) + 'px';
  }
  function n2w() { return navOpen === 'courses' ? 640 : 380; }
  function openFly(n) {
    navOpen = n.key; const fly = document.getElementById('navfly'), pn = fly.querySelector('.nf-panel'); pn.innerHTML = '';
    const cur = current && current.id;
    const filter = build(null, 'input', { type: 'search', class: 'nf-filter', placeholder: 'Filter…', 'aria-label': 'Filter ' + n.title });
    pn.appendChild(build(null, 'div', { class: 'nf-head' }, [build(null, 'span', { class: 'nf-title' }, [n.icon + ' ' + n.title]), filter,
      build(null, 'button', { class: 'nf-x', 'aria-label': 'Close menu', onclick: closeFly }, ['✕'])]));
    const body = build(null, 'div', { class: 'nf-body' + (n.key === 'courses' ? ' wide' : '') }, []);
    for (const [th, ids] of n.tracks) {
      const tiles = ids.map(byId).filter(Boolean).map(s => build(null, 'a', { href: '#' + s.id, class: 'nf-item' + (s.id === cur ? ' active' : ''), 'data-id': s.id, role: 'menuitem', onclick: closeFly },
        [build(null, 'span', { class: 'ico' }, [s.icon || '•']), build(null, 'span', { class: 'nf-txt' }, [build(null, 'b', null, [s.title]), DESC[s.id] ? build(null, 'small', null, [DESC[s.id]]) : null])]));
      if (!tiles.length) continue;
      body.appendChild(build(null, 'div', { class: 'nf-track' }, [th ? build(null, 'div', { class: 'nf-th' }, [th]) : null, build(null, 'div', { class: 'nf-grid' }, tiles)]));
    }
    pn.appendChild(body);
    filter.addEventListener('input', () => { const q = filter.value.trim().toLowerCase();
      body.querySelectorAll('.nf-item').forEach(a => { a.style.display = !q || a.textContent.toLowerCase().includes(q) ? '' : 'none'; });
      body.querySelectorAll('.nf-track').forEach(t => { t.style.display = [...t.querySelectorAll('.nf-item')].some(a => a.style.display !== 'none') ? '' : 'none'; }); });
    filter.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = [...body.querySelectorAll('.nf-item')].find(x => x.style.display !== 'none'); if (a) { closeFly(); location.hash = a.getAttribute('href'); } } });
    fly.hidden = false; placeFly();
    document.querySelectorAll('.nav-grp').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.grp === n.key)));
    if (window.matchMedia && matchMedia('(pointer:fine)').matches && n.key === 'courses') filter.focus();
    else { const a = body.querySelector('.nf-item.active') || body.querySelector('.nf-item'); a && a.focus({ preventScroll: true }); }
  }
  function closeFly() {
    navOpen = null; const fly = document.getElementById('navfly'); if (fly) fly.hidden = true;
    document.querySelectorAll('.nav-grp').forEach(b => b.setAttribute('aria-expanded', 'false'));
  }
  function updateNav(s) {
    document.querySelectorAll('#navlinks > a').forEach(a => a.classList.toggle('active', a.dataset.id === s.id));
    const g = groupOf(s.id);
    document.querySelectorAll('.nav-grp').forEach(b => b.classList.toggle('has-active', b.dataset.grp === g));
    document.querySelectorAll('.nav-cur').forEach(d => { d.innerHTML = '';
      if (d.dataset.grp === g) d.appendChild(build(null, 'a', { href: '#' + s.id, 'data-id': s.id, class: 'active', title: s.title }, [build(null, 'span', { class: 'ico' }, [s.icon || '•']), build(null, 'span', { class: 'lbl' }, [s.title])])); });
  }
  function route() {
    const r = parseHash();
    CPO.route = r;
    let s = sections.find(x => x.id === r.id) || sections[0];
    if (!s) return;
    if (current === s && s.onSubRoute) { s.onSubRoute(r.sub); CPO.emit('subroute', r); return; }
    if (current === s && !s.onSubRoute && current._sub === r.sub) return;
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    current = s; s._sub = r.sub;
    updateNav(s); closeFly();
    const main = document.getElementById('main'); main.innerHTML = ''; main.scrollTop = 0;
    const c = build(null, 'div', { class: 'section', id: 'sec-' + s.id }, []);
    main.appendChild(c);
    try { const r2 = s.render(c, r.sub); if (typeof r2 === 'function') cleanup = r2; }
    catch (e) { console.error(e); c.innerHTML = '<div class="callout warn">Section failed to render: ' + esc(e.message) + '</div>'; }
    linkify(c);
    CPO.emit('section', s.id);
  }

  window.CPO = {
    route: { id: '', sub: '' },
    registerSection(def) { if (!def || !def.id) return; const i = sections.findIndex(s => s.id === def.id); if (i >= 0) sections[i] = def; else sections.push(def); },
    sections,
    glossary,
    addGlossary(obj) { for (const k in obj) if (!glossary[k]) glossary[k] = obj[k]; linkRe = null; },
    tip(term, label) { return '<abbr class="g" data-term="' + esc(term) + '">' + esc(label || term) + '</abbr>'; },
    linkify,
    badge(kind) { const t = { nv: 'NVIDIA public', typ: 'typical', est: 'estimate' }[kind] || kind; return '<span class="badge ' + esc(kind) + '">' + t + '</span>'; },
    h(tag, attrs, ...ch) { return build(null, tag, attrs, ch); },
    s(tag, attrs, ...ch) { return build(SVGNS, tag, attrs, ch); },
    SVGNS, esc, loop, fmt, randn,
    clamp: (x, a, b) => Math.max(a, Math.min(b, x)),
    lerp: (a, b, t) => a + (b - a) * t,
    on(e, f) { (bus[e] = bus[e] || []).push(f); return () => { bus[e] = bus[e].filter(x => x !== f); }; },
    emit(e, d) { (bus[e] || []).slice().forEach(f => { try { f(d); } catch (err) { console.error(err); } }); },
    go(hash) { location.hash = '#' + hash; },
    domainColor(d) { return 'var(--' + ({ data: 'data', optics: 'optic', power: 'power', control: 'ctrl', thermal: 'therm', sensing: 'sense', mechanical: 'mech' }[d] || 'accent') + ')'; },
    arch: {
      nodes: {},
      addNodes(arr) { for (const n of arr) { if (!n || !n.id) continue; if (CPO.arch.nodes[n.id]) console.warn('arch: duplicate node id', n.id); CPO.arch.nodes[n.id] = n; } },
      children(id) { return Object.values(CPO.arch.nodes).filter(n => n.parent === id); }
    },
    start() {
      renderNav(); setupTooltip();
      window.addEventListener('hashchange', route);
      if (!location.hash) location.hash = '#home'; else route();
      if (!sections.length) document.getElementById('main').innerHTML = '<div class="section"><h1>No sections loaded</h1></div>';
    }
  };
})();
