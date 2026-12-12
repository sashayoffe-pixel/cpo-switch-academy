/* Home / Overview section */
(function () {
  'use strict';
  const h = CPO.h, s = CPO.s;

  CPO.addGlossary({
    'CPO': { full: 'Co-Packaged Optics', def: 'Optical engines placed on the same package substrate as the switch ASIC, replacing long electrical traces and pluggable modules.', cat: 'system' },
    'ELS': { full: 'External Laser Source', def: 'Front-panel-serviceable laser module that supplies continuous-wave light over fiber to the optical engines.', cat: 'optics' },
    'MRM': { full: 'Micro-Ring Modulator', def: 'Compact silicon ring resonator whose resonance is shifted electrically to modulate a CW laser.', cat: 'optics' },
    'COUPE': { full: 'Compact Universal Photonic Engine', def: 'TSMC silicon-photonics engine platform using SoIC 3D stacking of an electronic IC on a photonic IC.', cat: 'optics' },
    'DSP': { full: 'Digital Signal Processor', def: 'Retimer/equalizer chip inside pluggable modules that cleans up the electrical signal; a major power and latency contributor.', cat: 'electrical' },
    'SerDes': { full: 'Serializer/Deserializer', def: 'High-speed electrical I/O block of the switch ASIC (here 200 Gb/s-per-lane class).', cat: 'electrical' },
    'PAM4': { full: '4-level Pulse Amplitude Modulation', def: 'Modulation with 4 amplitude levels, 2 bits per symbol; 200G/lane runs about 106-113 GBd.', cat: 'electrical' },
    'WDM': { full: 'Wavelength Division Multiplexing', def: 'Several wavelengths carried on one fiber.', cat: 'optics' }
  });

  const PLAN = [
    { t: 'Week 1', n: 'Foundations', items: [
      'Read the Overview and why-CPO explainer', 'Explore Architecture from system down to the optical engine',
      'Learn lane math: 200G PAM4, baud rate, FEC overhead', 'Skim the Glossary and tag 20 unfamiliar terms'] },
    { t: 'Week 2', n: 'Photonics deep dive', items: [
      'Micro-ring physics: Q, FSR, thermal drift', 'Ring lock loop and heater control',
      'External laser source: power, wavelength, safety', 'Fiber plant: connectors, loss and return loss'] },
    { t: 'Week 3', n: 'System & KPIs', items: [
      'Study the KPI catalogue; learn why FEC performance also depends on error distribution', 'Run the Data-flow simulator with different impairments',
      'Use the Noise lab to see SNR vs BER', 'Review power and thermal delivery nodes'] },
    { t: 'Week 4', n: 'Budgets & ownership', items: [
      'Work the Budgets section: link, power and thermal', 'Trace a failure end-to-end (laser droop, ring unlock)',
      'Write your own KPI dashboard for a bring-up', 'Meet the team: list 5 open questions to ask'] }
  ];

  const PATH = [
    ['architecture', '🧩', 'Architecture', 'Zoom from the rack to the transistor. Every block: function, interfaces, KPIs, failure modes.'],
    ['kpis', '🎯', 'KPIs', 'The numbers that define a CPO switch: optical, electrical, power, thermal, reliability.'],
    ['dataflow', '🌊', 'Data flow', 'Watch packets become light and back; inspect each stage of the lane.'],
    ['noise', '📉', 'Noise lab', 'Interactive SNR, eye diagrams and BER: what noise sources dominate and why.'],
    ['budgets', '🧮', 'Budgets', 'Optical loss, power and thermal budgets with live sliders.'],
    ['glossary', '📖', 'Glossary', 'Every acronym with a definition. Hover any dotted term anywhere in the app.']
  ];

  function heroCanvas(canvas, host) {
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1;
    const FIB = 9;
    const parts = [];
    for (let i = 0; i < FIB; i++) for (let k = 0; k < 4; k++) parts.push({ f: i, p: Math.random(), v: 0.12 + Math.random() * 0.1 });
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = host.clientWidth; H = host.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);
    function bez(f, t) {
      const y0 = H * (0.12 + 0.76 * f / (FIB - 1));
      const cx = W * 0.78, cy = H * 0.5, ex = cx - W * 0.1;
      const ey = cy + (f - (FIB - 1) / 2) * H * 0.028;
      const x0 = -10, c1x = W * 0.35, c2x = W * 0.5;
      const u = 1 - t;
      return [u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex,
        u * u * u * y0 + 3 * u * u * t * y0 + 3 * u * t * t * ey + t * t * t * ey];
    }
    function frame(dt, t) {
      if (W !== host.clientWidth || H !== host.clientHeight) size();
      ctx.clearRect(0, 0, W, H);
      const cx = W * 0.78, cy = H * 0.5, pw = Math.min(W * 0.2, 190), ph = Math.min(H * 0.55, 190);
      // fibers
      for (let f = 0; f < FIB; f++) {
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const p = bez(f, i / 40); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
        ctx.strokeStyle = 'rgba(255,107,61,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // package glow
      const pulse = 0.6 + 0.4 * Math.sin(t * 2);
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, pw * 1.6);
      g.addColorStop(0, 'rgba(118,185,0,' + (0.35 * pulse) + ')'); g.addColorStop(1, 'rgba(118,185,0,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - pw * 2, cy - pw * 2, pw * 4, pw * 4);
      ctx.fillStyle = '#0c1410'; ctx.strokeStyle = 'rgba(118,185,0,0.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 8) : ctx.rect(cx - pw / 2, cy - ph / 2, pw, ph);
      ctx.fill(); ctx.stroke();
      // ASIC die
      ctx.fillStyle = 'rgba(118,185,0,' + (0.25 + 0.15 * pulse) + ')';
      ctx.fillRect(cx - pw * 0.22, cy - ph * 0.22, pw * 0.44, ph * 0.44);
      ctx.strokeStyle = 'rgba(118,185,0,0.9)'; ctx.strokeRect(cx - pw * 0.22, cy - ph * 0.22, pw * 0.44, ph * 0.44);
      // micro rings around die
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const rx = cx + Math.cos(a) * pw * 0.38, ry = cy + Math.sin(a) * ph * 0.38;
        const ph2 = 0.5 + 0.5 * Math.sin(t * 3 + i * 0.9);
        ctx.beginPath(); ctx.arc(rx, ry, 4 + ph2 * 2, 0, 6.283);
        ctx.strokeStyle = 'rgba(34,211,238,' + (0.4 + 0.5 * ph2) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 8 * ph2; ctx.stroke(); ctx.shadowBlur = 0;
      }
      // photons
      for (const q of parts) {
        q.p += q.v * dt; if (q.p > 1) q.p -= 1;
        const p = bez(q.f, q.p), tail = bez(q.f, Math.max(0, q.p - 0.03));
        const grad = ctx.createLinearGradient(tail[0], tail[1], p[0], p[1]);
        grad.addColorStop(0, 'rgba(255,107,61,0)'); grad.addColorStop(1, q.p > 0.9 ? 'rgba(34,211,238,1)' : 'rgba(255,140,90,1)');
        ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(tail[0], tail[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      }
    }
    if (reduce) { frame(0, 1); return function () { window.removeEventListener('resize', size); }; }
    const stop = CPO.loop(frame);
    return function () { stop(); window.removeEventListener('resize', size); };
  }

  function dot(path, dur, color, delay, r) {
    const c = s('circle', { r: r || 3.5, fill: color, style: 'filter:drop-shadow(0 0 4px ' + color + ')' });
    c.appendChild(s('animateMotion', { path, dur: dur + 's', begin: (delay || 0) + 's', repeatCount: 'indefinite' }));
    return c;
  }
  function box(x, y, w, hh, label, col, sub) {
    return s('g', {},
      s('rect', { x, y, width: w, height: hh, rx: 6, fill: 'var(--panel2)', stroke: col, 'stroke-width': 1.5 }),
      s('text', { x: x + w / 2, y: y + hh / 2 + (sub ? -2 : 4), 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 12, 'font-weight': 600 }, label),
      sub ? s('text', { x: x + w / 2, y: y + hh / 2 + 12, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 10 }, sub) : null);
  }

  function pluggableSvg() {
    const svg = s('svg', { viewBox: '0 0 500 230', role: 'img', 'aria-label': 'Pluggable optics path' });
    const tr = 'M120 100 C150 60,170 140,200 100 S250 60,280 100';
    svg.append(
      s('rect', { x: 0, y: 40, width: 500, height: 120, rx: 8, fill: 'rgba(255,255,255,.015)' }),
      box(20, 70, 100, 60, 'Switch ASIC', 'var(--data)', 'SerDes'),
      s('path', { d: tr, fill: 'none', stroke: 'var(--data)', 'stroke-width': 2.5, opacity: .8 }),
      s('path', { d: tr, fill: 'none', stroke: 'var(--data)', 'stroke-width': 7, opacity: .12 }),
      box(280, 70, 70, 60, 'DSP', 'var(--power)', 'retimer'),
      box(350, 70, 80, 60, 'Optics', 'var(--optic)', 'laser+TIA'),
      s('path', { d: 'M430 100 L495 100', stroke: 'var(--optic)', 'stroke-width': 2 }),
      s('text', { x: 200, y: 36, 'text-anchor': 'middle', fill: 'var(--data)', 'font-size': 11 }, 'long electrical trace + connector'),
      s('text', { x: 250, y: 180, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 11 }, 'cm of PCB loss at ~100 GHz class -> DSP needed [typical]'),
      s('text', { x: 250, y: 200, 'text-anchor': 'middle', fill: 'var(--power)', 'font-size': 11 }, '~15-20 pJ/bit [typical]'),
      dot(tr, 2.6, 'var(--data)', 0), dot(tr, 2.6, 'var(--data)', 0.9), dot(tr, 2.6, 'var(--data)', 1.8),
      dot('M430 100 L495 100', 0.9, 'var(--optic)', 0), dot('M430 100 L495 100', 0.9, 'var(--optic)', 0.45));
    return svg;
  }
  function cpoSvg() {
    const svg = s('svg', { viewBox: '0 0 500 230', role: 'img', 'aria-label': 'CPO path' });
    svg.append(
      s('rect', { x: 0, y: 40, width: 500, height: 120, rx: 8, fill: 'rgba(255,255,255,.015)' }),
      s('rect', { x: 20, y: 55, width: 260, height: 90, rx: 8, fill: 'none', stroke: 'var(--accent)', 'stroke-dasharray': '4 3' }),
      box(110, 70, 80, 60, 'ASIC', 'var(--data)'),
      box(40, 80, 45, 40, 'OE', 'var(--optic)'),
      box(215, 80, 45, 40, 'OE', 'var(--optic)'),
      s('path', { d: 'M85 100 L110 100', stroke: 'var(--data)', 'stroke-width': 3 }),
      s('path', { d: 'M190 100 L215 100', stroke: 'var(--data)', 'stroke-width': 3 }),
      s('path', { d: 'M260 100 L420 100', stroke: 'var(--optic)', 'stroke-width': 2 }),
      box(420, 70, 75, 60, 'ELS', 'var(--optic)', 'external laser'),
      s('path', { d: 'M20 120 L10 120 M20 90 L10 90', stroke: 'var(--optic)' }),
      s('text', { x: 150, y: 36, 'text-anchor': 'middle', fill: 'var(--accent)', 'font-size': 11 }, 'mm-scale electrical link on one package'),
      s('text', { x: 250, y: 180, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 11 }, 'short electrical reach; CW light supplied by external lasers'),
      s('text', { x: 250, y: 200, 'text-anchor': 'middle', fill: 'var(--accent)', 'font-size': 11 }, '~5 pJ/bit class target [typical]'),
      dot('M85 100 L110 100', 0.5, 'var(--data)', 0, 3), dot('M190 100 L215 100', 0.5, 'var(--data)', 0.25, 3),
      dot('M420 90 L260 90', 1.6, 'var(--optic)', 0), dot('M420 90 L260 90', 1.6, 'var(--optic)', 0.8),
      dot('M260 110 L130 110 L130 160', 1.9, 'var(--accent2)', 0.3, 3));
    return svg;
  }

  CPO.registerSection({
    id: 'overview', title: 'CPO context', icon: '🏠', order: 0,
    render(c) {
      // hero
      const canvas = h('canvas', { class: 'hm-canvas' });
      const hero = h('div', { class: 'hm-hero' }, canvas,
        h('div', { class: 'hm-hero-inner' },
          h('div', { class: 'hm-eyebrow' }, 'CPO Switch Academy'),
          h('h1', { html: 'Light-speed switching: <em>co-packaged optics</em> from rack to transistor' }),
          h('p', { html: 'An interactive deep dive for hardware engineers joining NVIDIA’s photonic networking effort. Zoom through the architecture, quantify the KPIs, break the link, and rebuild the budgets.' }),
          h('div', { class: 'hm-cta' },
            h('button', { class: 'btn primary', onclick: () => CPO.go('architecture') }, 'Start exploring the architecture'),
            h('button', { class: 'btn', onclick: () => CPO.go('kpis') }, 'Browse KPIs')),
          h('div', { class: 'hm-stats' },
            h('div', { class: 'hm-stat' }, h('b', {}, '115 Tb/s'), h('span', {}, 'Quantum-X Photonics')),
            h('div', { class: 'hm-stat' }, h('b', {}, '409.6 Tb/s'), h('span', {}, 'Spectrum-X Photonics (largest)')),
            h('div', { class: 'hm-stat' }, h('b', {}, '200G'), h('span', {}, 'per lane, PAM4')))));
      c.appendChild(hero);
      const stopHero = heroCanvas(canvas, hero);

      // explainer
      c.appendChild(h('h2', {}, 'What is CPO, and why does NVIDIA do it?'));
      c.appendChild(h('div', { class: 'grid2' },
        h('div', { class: 'card', html:
          '<p><b>The problem.</b> At 200 Gb/s per lane the electrical channel between the switch ASIC and a front-panel pluggable module is lossy: the signal needs a power-hungry ' + CPO.tip('DSP') + ' retimer in every module, and the ' + CPO.tip('SerDes') + ' must drive a long, high-loss trace. Tens of thousands of lasers and DSPs in an AI factory also mean more failures.</p>' +
          '<p><b>The idea.</b> Move the optical engine next to the ASIC, on the same package. The electrical link shrinks to millimetres, which can reduce electrical I/O power and remove a separate module retimer. SerDes, equalization, drivers and receiver electronics still consume power. The lasers move out to a serviceable ' + CPO.tip('ELS') + '; the optical engines contain electronic drivers, receivers, control circuitry, modulators (' + CPO.tip('MRM') + ') and photodiodes.</p>' +
          '<p class="muted">Public NVIDIA claims versus pluggable transceivers ' + CPO.badge('nv') + ':</p>' }),
        h('div', { class: 'card', html:
          '<div class="hm-claims" style="margin-top:0;grid-template-columns:repeat(2,minmax(0,1fr))">' +
          '<div class="hm-claim"><b>3.5×</b><span>power efficiency</span></div>' +
          '<div class="hm-claim"><b>63×</b><span>signal integrity</span></div>' +
          '<div class="hm-claim"><b>10×</b><span>network resiliency</span></div>' +
          '<div class="hm-claim"><b>4×</b><span>fewer lasers</span></div>' +
          '<div class="hm-claim"><b>1.3×</b><span>faster deployment</span></div>' +
          '<div class="hm-claim"><span>' + CPO.badge('nv') + '<br>GTC 2025 announcements</span></div></div>' })));

      c.appendChild(h('div', { class: 'hm-legend' },
        h('span', { html: '<i style="background:var(--data)"></i>electrical data' }),
        h('span', { html: '<i style="background:var(--optic)"></i>optical (laser light)' }),
        h('span', { html: '<i style="background:var(--power)"></i>DSP / power-hungry' }),
        h('span', { html: '<i style="background:var(--accent)"></i>co-packaged' })));
      c.appendChild(h('div', { class: 'grid2' },
        h('div', { class: 'card hm-diagram' }, h('h3', {}, 'Pluggable optics'), pluggableSvg(),
          h('p', { class: 'hm-cap' }, 'ASIC SerDes drives a long channel to a front-panel module whose DSP re-conditions the signal; every module carries its own laser.')),
        h('div', { class: 'card hm-diagram' }, h('h3', {}, 'Co-packaged optics'), cpoSvg(),
          h('p', { class: 'hm-cap' }, 'Optical engines sit millimetres from the ASIC; CW light arrives from a detachable external laser source over fiber.'))));

      // products
      c.appendChild(h('h2', {}, 'Product facts'));
      c.appendChild(h('div', { class: 'grid2' },
        h('div', { class: 'card hm-prod' },
          h('h3', {}, 'NVIDIA Quantum-X Photonics '), h('span', { class: 'pill' }, 'InfiniBand'),
          h('div', { class: 'hm-big' }, h('div', {}, h('b', {}, '144'), h('span', {}, 'ports')), h('div', {}, h('b', {}, '800G'), h('span', {}, 'per port')), h('div', {}, h('b', {}, '115 Tb/s'), h('span', {}, 'aggregate'))),
          h('ul', { html: '<li>144 × 800 Gb/s, liquid-cooled ' + CPO.badge('nv') + '</li><li>200 Gb/s-per-lane SerDes class ' + CPO.badge('nv') + '</li><li>Based on Quantum-X800 generation silicon ' + CPO.badge('nv') + '</li><li>Micro-ring modulators in silicon photonics, TSMC COUPE ' + CPO.badge('nv') + '</li>' })),
        h('div', { class: 'card hm-prod' },
          h('h3', {}, 'NVIDIA Spectrum-X Photonics '), h('span', { class: 'pill' }, 'Ethernet'),
          h('div', { class: 'hm-big' }, h('div', {}, h('b', {}, '102.4T'), h('span', {}, '128×800G or 512×200G')), h('div', {}, h('b', {}, '409.6T'), h('span', {}, '512×800G or 2,048×200G'))),
          h('ul', { html: '<li>Two announced tiers: 102.4 Tb/s and 409.6 Tb/s ' + CPO.badge('nv') + '</li><li>1.6 Tb/s-class optical engines co-packaged around the ASIC ' + CPO.badge('nv') + '</li><li>External laser sources, front-panel serviceable ' + CPO.badge('nv') + '</li><li>Ecosystem: TSMC, Coherent, Corning, Fabrinet, Foxconn, Lumentum, SENKO, SPIL, Sumitomo Electric, Browave, TFC ' + CPO.badge('nv') + '</li>' }))));

      // learning path
      c.appendChild(h('h2', {}, 'Learning path'));
      c.appendChild(h('div', { class: 'hm-path' }, PATH.map((p, i) =>
        h('div', { class: 'card hm-step', tabindex: 0, onclick: () => CPO.go(p[0]), onkeydown: e => { if (e.key === 'Enter') CPO.go(p[0]); } },
          h('div', { class: 'n' }, String(i + 1).padStart(2, '0')), h('div', { class: 'ic' }, p[1]),
          h('h3', {}, p[2]), h('p', {}, p[3]), h('div', { class: 'go' }, 'Open ->')))));

      // plan
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem('cpo-plan') || '{}') || {}; } catch (e) { saved = {}; }
      const total = PLAN.reduce((a, w) => a + w.items.length, 0);
      const bar = h('i', {}), cnt = h('span', { class: 'muted' });
      function upd() {
        const n = Object.keys(saved).filter(k => saved[k]).length;
        bar.style.width = (100 * n / total) + '%'; cnt.textContent = n + ' / ' + total + ' done';
      }
      c.appendChild(h('h2', {}, 'Suggested 4-week onboarding plan'));
      c.appendChild(h('div', { class: 'card' },
        h('div', { class: 'hm-plan-head' }, h('div', { class: 'hm-bar' }, bar), cnt,
          h('button', { class: 'btn', onclick: () => { saved = {}; try { localStorage.setItem('cpo-plan', '{}'); } catch (e) {} c.querySelectorAll('.hm-week input').forEach(i => { i.checked = false; i.parentNode.classList.remove('done'); }); upd(); } }, 'Reset')),
        h('div', { class: 'hm-weeks' }, PLAN.map((w, wi) =>
          h('div', { class: 'hm-week' }, h('div', { class: 't' }, w.t), h('h3', {}, w.n),
            w.items.map((it, ii) => {
              const key = 'w' + wi + 'i' + ii;
              const cb = h('input', { type: 'checkbox' });
              cb.checked = !!saved[key];
              const lab = h('label', { class: cb.checked ? 'done' : '' }, cb, h('span', {}, it));
              cb.addEventListener('change', () => {
                saved[key] = cb.checked; if (!cb.checked) delete saved[key];
                lab.classList.toggle('done', cb.checked);
                try { localStorage.setItem('cpo-plan', JSON.stringify(saved)); } catch (e) {}
                upd();
              });
              return lab;
            }))))));
      upd();

      return function cleanup() { stopHero(); };
    }
  });
})();

/* Systems studio: registered from the existing home bundle to preserve the buildless entry point. */
(function () {
  'use strict';
  const C = window.CPO, h = C.h, s = C.s, esc = C.esc;
  const KEY = 'cpo-systems-studio-v1';
  const reduced = () => !!(window.CPO_MOTION && window.CPO_MOTION.reduced);
  const colors = {data:'var(--data)',optic:'var(--optic)',power:'var(--power)',thermal:'var(--therm)',control:'var(--ctrl)'};
  let memory = {}, storageLimited = false;
  function read() { if(storageLimited)return memory;try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { storageLimited=true;return memory; } }
  function save(v) { memory=v;if(storageLimited)return false;try { localStorage.setItem(KEY, JSON.stringify(v));return true; } catch (_) { storageLimited=true;return false; } }
  function svgText(x,y,text,attrs) { return s('text',Object.assign({x,y,fill:'var(--text)','font-size':16},attrs),text); }
  function line(x1,y1,x2,y2,col,width) { return s('line',{x1,y1,x2,y2,stroke:col || 'var(--line)','stroke-width':width || 2}); }
  function path(d,col,width,extra) { return s('path',Object.assign({d,fill:'none',stroke:col,'stroke-width':width || 2,'stroke-linecap':'round','stroke-linejoin':'round'},extra)); }
  function icon(name) {
    const d = {journey:'M3 8h7l4 8h7M3 16h5l4-8h9',ring:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18',receiver:'M3 17l5-9 4 9 5-9 4 9M3 21h18',power:'M13 2 5 14h6l-1 8 9-13h-7z',thermal:'M9 4v10a4 4 0 1 0 6 0V4a3 3 0 0 0-6 0M12 8v10',debug:'M4 4h16v16H4zM8 8h8v8H8z',book:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z',chip:'M6 6h12v12H6zM9 1v5m6-5v5M9 18v5m6-5v5M1 9h5m-5 6h5m12-6h5m-5 6h5'}[name] || 'M4 12h16M12 4v16';
    return s('svg',{viewBox:'0 0 24 24',width:24,height:24,'aria-hidden':'true'},path(d,'currentColor',1.5));
  }
  const tracks = [
    {name:'The switch, end to end',tag:'SYSTEM ARCHITECTURE',text:'From packets and buffers to the package, optical engine and fiber.',links:[['CPO switch course','cpo-course'],['Explore the package','architecture/switch-package']]},
    {name:'Electrical foundations',tag:'ELECTRONICS',text:'SerDes, PAM4, signal integrity, PDN and the circuits behind the interface.',links:[['Electronics & boards','elec-course'],['Computer engineering','comp-course']]},
    {name:'Light on silicon',tag:'PHOTONICS',text:'Waveguides, resonators, lasers, receivers, WDM and fiber assembly.',links:[['Silicon photonics','sipho-course'],['Optics manufacturing','optics-mfg']]},
    {name:'Keep the system stable',tag:'POWER · THERMAL · CONTROL',text:'Heat paths, regulation, firmware state machines and coupled feedback loops.',links:[['Thermal engineering','thermal-course'],['Firmware & telemetry','firmware']]},
    {name:'The network around it',tag:'NETWORKS & AI',text:'Ethernet, InfiniBand, congestion control and the traffic from GPU workloads.',links:[['Networking','net-course'],['Congestion control','cc-course'],['GPU workloads','gpu-course']]},
    {name:'Think like the system owner',tag:'ENGINEERING PRACTICE',text:'Requirements, V&V, reliability and evidence-led fault isolation.',links:[['Requirements & V&V','requirements'],['Debug case studies','cases'],['Reliability','reliability']]}
  ];
  function packageArt() {
    const svg=s('svg',{viewBox:'0 0 650 410',role:'img','aria-label':'Illustrative CPO package: central switch ASIC, surrounding optical engines, external laser and fiber paths. Not a product layout.'});
    svg.append(s('ellipse',{cx:340,cy:300,rx:240,ry:65,fill:'var(--data)',opacity:.035}));
    for(let i=0;i<7;i++) svg.append(path(`M${110+i*39} 320 L${340+i*39} 190`,'var(--line)',1,{opacity:.25}));
    svg.append(s('polygon',{points:'90,228 325,95 585,242 350,376',fill:'var(--panel2)',stroke:'var(--line)','stroke-width':2}),s('polygon',{points:'90,228 350,376 350,390 90,242',fill:'var(--bg2)',stroke:'var(--line)'}),s('polygon',{points:'350,376 585,242 585,256 350,390',fill:'var(--panel)',stroke:'var(--line)'}));
    // Short electrical escape traces, surrounding engines and the central switch die.
    const sites=[[230,195],[295,158],[422,226],[488,263],[195,270],[263,309]];
    sites.forEach(([x,y],i)=>{
      svg.append(path(`M330 244 L${x+20} ${y+8}`,'var(--data)',2,{opacity:.6}));
      svg.append(s('polygon',{points:`${x-25},${y} ${x+10},${y-20} ${x+55},${y+6} ${x+20},${y+26}`,fill:'var(--bg2)',stroke:'var(--optic)','stroke-width':1.3}),s('polygon',{points:`${x-25},${y} ${x+20},${y+26} ${x+20},${y+33} ${x-25},${y+7}`,fill:'var(--panel)',stroke:'var(--line)'}));
      if(i<2) svg.append(path(`M${x-10} ${y-9} C${x-90} ${y-50},105 85,25 ${66+i*19}`,'var(--optic)',2));
      if(i>3) svg.append(path(`M${x} ${y+16} C${x-80} ${y+50},80 340,20 ${334+(i-4)*18}`,'var(--optic)',2));
    });
    svg.append(s('polygon',{points:'260,228 330,188 420,239 350,279',fill:'var(--bg)',stroke:'var(--data)','stroke-width':2}),s('polygon',{points:'260,228 350,279 350,291 260,240',fill:'var(--panel2)',stroke:'var(--data)','stroke-opacity':.35}),s('polygon',{points:'350,279 420,239 420,251 350,291',fill:'var(--panel)',stroke:'var(--data)','stroke-opacity':.35}));
    for(let j=0;j<5;j++)svg.append(path(`M${282+j*13} ${223-j*7} l65 37`,'var(--data)',2,{opacity:.15}));
    svg.append(svgText(340,242,'SWITCH ASIC',{'font-size':14,'text-anchor':'middle',fill:'var(--data)',transform:'rotate(29 340 242)'}));
    svg.append(path('M335 187 L335 93 L402 93','var(--data)',1),svgText(408,98,'Electrical I/O',{'font-size':15}),path('M488 263 L575 310 L620 310','var(--optic)',1),svgText(463,335,'Optical engines',{'font-size':15}),svgText(25,44,'FIBER + CW LIGHT',{'font-size':13,fill:'var(--optic)','letter-spacing':2}),svgText(336,400,'ILLUSTRATIVE PACKAGE · NOT TO SCALE',{'font-size':11,'text-anchor':'middle',fill:'var(--muted)','letter-spacing':1.4}));
    return svg;
  }
  C.registerSection({id:'home',title:'Learning studio',icon:'◈',order:0,render(c){
    c.classList.add('st-root');
    const data=C.systemsLab, progress=read(), done=progress.done || {}, count=data.lessons.filter(l=>done[l.id]).length;
    const next=data.lessons.find(l=>l.id===progress.last&&!done[l.id]) || data.lessons.find(l=>!done[l.id]) || data.lessons[0];
    c.append(h('div',{class:'st-topline'},h('span',{class:'st-eyebrow'},'CPO ACADEMY / SYSTEM ENGINEERING'),h('a',{href:'#overview'},'Public product context')));
    c.append(h('section',{class:'st-hero'},h('div',{class:'st-hero-copy'},h('div',{class:'st-kicker'},'A FIELD GUIDE FOR THE SYSTEM ENGINEER'),h('h1',{html:'Engineer the<br><em>whole link.</em>'}),h('p',{},'Trace a packet from switch silicon to light and back. Learn the interfaces, budgets and failure signals that connect the whole system.'),h('div',{class:'st-actions'},h('a',{href:'#cpo-course',class:'st-btn st-primary'},'Start here · CPO switch course'),h('a',{href:'#systems-lab/'+next.id,class:'st-btn'},count?'Continue the lab':'Try a systems lab')),h('div',{class:'st-hero-meta'},h('span',{},'COURSE · guided concepts and architecture'),h('span',{},'LAB · change conditions and inspect outcomes'))),h('div',{class:'st-hero-art'},packageArt())));
    const onboardingCards = [
      ['#cpo-course/cs-fabric','01','COURSE · TRACE THE SIGNAL','Start with the fabric','See where the CPO switch sits in the network, then follow the signal into the package.','Open the CPO switch course →'],
      ['#systems-lab/'+next.id,'02','LAB · CHANGE A CONDITION','Run an experiment','Adjust one operating condition and observe how the link responds.',count?'Continue your next experiment':'Open the first experiment'],
      ['#cases','03','COURSE · EXPLAIN THE FAILURE','Practice fault isolation','Connect symptoms to likely causes, measurements and recovery actions.','Explore engineering cases →']
    ].map(([href,n,tag,title,description,link])=>h('a',{href,class:'st-onboarding-card'},h('span',{class:'st-number'},n),h('span',{class:'st-tag'},tag),h('h3',{},title),h('p',{},description),h('span',{class:'st-card-link'},link)));
    c.append(h('section',{class:'st-onboarding'},h('div',{class:'st-heading'},h('div',{},h('span',{class:'st-kicker'},'A THREE-STEP START'),h('h2',{},'Learn it. Change it. Diagnose it.')),h('p',{},'Move from the system model to a controlled experiment, then practice explaining a failure.')),h('div',{class:'st-onboarding-grid'},onboardingCards)));
    c.append(h('section',{class:'st-mission'},h('div',{},h('span',{class:'st-kicker'},'LAB PROGRESS'),h('h2',{},count===6?'All six experiments complete':next.title),h('p',{},count===6?'Revisit an experiment to test a different operating point.':next.intuition)),h('div',{class:'st-progress'},h('b',{},count+' / 6'),h('span',{},'experiments completed'),h('progress',{max:6,value:count,'aria-label':'Completed lab checks'}),h('a',{href:'#systems-lab/'+next.id},count===6?'Revisit an experiment':'Start this experiment'))));
    c.append(h('div',{class:'st-heading'},h('div',{},h('span',{class:'st-kicker'},'HANDS-ON LEARNING · LABS'),h('h2',{},'Six experiments. One connected system.')),h('p',{},'Course pages build the model; labs let you vary a condition and test your reasoning.')));
    const grid=h('div',{class:'st-lab-cards','aria-label':'Systems lab experiments'});
    data.lessons.forEach((l,i)=>grid.append(h('a',{href:'#systems-lab/'+l.id,class:'st-lab-card',style:'--lab-color:var(--'+['data','optic','sense','power','therm','ctrl'][i]+')'},h('div',{class:'st-card-top'},icon(l.id),h('span',{class:'st-tag'},done[l.id]?'CHECK COMPLETE':l.kicker)),h('h3',{},l.title),h('p',{},l.intuition),h('span',{class:'st-card-link'},done[l.id]?'Revisit experiment':'Open experiment'))));
    c.append(grid);
    const library=h('section',{class:'st-library'}), search=h('input',{type:'search',placeholder:'Find a topic: SerDes, thermal, firmware…','aria-label':'Find a curriculum topic'}), trackGrid=h('div',{class:'st-track-grid'}), empty=h('p',{class:'st-empty',hidden:true},'No matching track. Try optics, power or networking.');
    library.append(h('div',{class:'st-heading'},h('div',{},h('span',{class:'st-kicker'},'COURSES · BUILD YOUR TECHNICAL DEPTH'),h('h2',{},'Browse the curriculum'),h('p',{},'Structured courses explain the concepts and system interfaces; use search to find a topic.')),search),trackGrid,empty);
    const cards=tracks.map(t=>{const card=h('article',{class:'st-track'},h('span',{class:'st-kicker'},t.tag),h('h3',{},t.name),h('p',{},t.text),h('div',{class:'st-track-links'},t.links.map(([label,id])=>h('a',{href:'#'+id},label))));trackGrid.append(card);return {card,text:JSON.stringify(t).toLowerCase()};});
    search.addEventListener('input',()=>{let visible=0;cards.forEach(({card,text})=>{card.hidden=!text.includes(search.value.toLowerCase().trim());if(!card.hidden)visible++;});empty.hidden=visible>0;}); c.append(library);
    c.append(h('div',{class:'st-bottom'},h('div',{},h('strong',{},'Designed for understanding, built on public information.'),h('p',{},'Experiments use explicit teaching assumptions. Your team’s specifications, validation data and design rules remain the reference for actual hardware.')),h('a',{class:'st-btn',href:'#plan90'},'Your first 90 days')));
  }});

  const stages=[
    {title:'Switch pipeline & FEC',form:'Packets → coded bits',detail:'The ASIC forwards packets and schedules egress traffic. The PHY builds coded blocks. FEC adds redundancy; it does not remove the need for an adequate physical link.',route:'architecture/pipeline-logic'},
    {title:'SerDes & driver',form:'Coded bits → voltage levels',detail:'A serializer turns parallel words into a high-speed stream. PAM4 maps two bits to four levels. The driver charges the modulator junction; equalization and clock quality determine usable electrical eye opening.',route:'architecture/serdes'},
    {title:'Ring modulator',form:'Voltage + CW light → modulated light',detail:'The external laser supplies continuous-wave light separately. The junction changes the ring’s effective index and resonance. A carefully biased transfer slope converts voltage into optical intensity modulation.',route:'architecture/mrm'},
    {title:'Fiber & connectors',form:'Modulated light → attenuated light',detail:'The optical path carries data and accumulates loss and reflections. In a WDM design, channels share a fiber at different wavelengths. Connector cleanliness and alignment are measurable system concerns.',route:'architecture/fiber-plant'},
    {title:'Photodiode & TIA',form:'Light → current → voltage',detail:'A photodiode generates current proportional to received optical power. The transimpedance amplifier converts the tiny current into voltage. Thermal, shot and laser noise compete with bandwidth and overload limits.',route:'architecture/tia'},
    {title:'CDR, decoding & FEC',form:'Sampled levels → recovered bits',detail:'Clock/data recovery aligns sampling. Decisions recover symbols and decoding reconstructs the data. Track corrected codewords and uncorrectables: average pre-FEC BER alone cannot predict burst-error resilience.',route:'architecture/serdes'}
  ];
  function systemScene(onStage) {
    const svg=s('svg',{viewBox:'0 0 960 420',role:'img','aria-label':'CPO link cross-section with a separate external continuous-wave laser feed and a transmit-to-receive data path'});
    svg.append(s('rect',{x:24,y:175,width:524,height:83,rx:8,fill:'var(--panel2)',stroke:'var(--line)'}),s('rect',{x:24,y:258,width:524,height:14,fill:'var(--bg2)',stroke:'var(--line)'}),s('rect',{x:675,y:175,width:255,height:83,rx:8,fill:'var(--panel2)',stroke:'var(--line)'}),svgText(40,300,'TX PACKAGE',{'font-size':13,fill:'var(--muted)','letter-spacing':2}),svgText(690,300,'RX PACKAGE',{'font-size':13,fill:'var(--muted)','letter-spacing':2}));
    for(let x=50;x<530;x+=24)svg.append(s('circle',{cx:x,cy:283,r:4,fill:'var(--mech)',opacity:.5}));
    for(let x=700;x<920;x+=24)svg.append(s('circle',{cx:x,cy:283,r:4,fill:'var(--mech)',opacity:.5}));
    svg.append(path('M40 225 H526','var(--power)',2,{opacity:.45}),svgText(45,245,'Package substrate / power distribution',{'font-size':13,fill:'var(--muted)'}));
    const flows=[{d:'M75 140 H265',c:'data'},{d:'M265 140 H338 V165 H396 V176',c:'data'},{d:'M481 195 H740 V178',c:'optic'},{d:'M740 140 H875',c:'data'},{d:'M425 67 H520 V164 H465 V176',c:'optic'}];
    flows.forEach(f=>svg.append(path(f.d,colors[f.c],3,{opacity:.55})));
    const items=[{x:48,y:101,w:132,h:77,t:'Switch ASIC',sub:'Pipeline / FEC',c:'data',i:0},{x:215,y:101,w:108,h:77,t:'SerDes',sub:'Driver',c:'data',i:1},{x:369,y:176,w:112,h:35,t:'MRM / PIC',c:'optic',i:2},{x:554,y:166,w:97,h:59,t:'Fiber',sub:'Connectors',c:'optic',i:3},{x:686,y:101,w:108,h:77,t:'PD + TIA',sub:'Receiver',c:'optic',i:4},{x:826,y:101,w:97,h:77,t:'CDR',sub:'Decode / FEC',c:'data',i:5}];
    const nodes=items.map(a=>{
      const g=s('g',{role:'button',tabindex:0,'aria-label':a.t+': inspect stage',class:'st-svg-button'}),rect=s('rect',{x:a.x,y:a.y,width:a.w,height:a.h,rx:5,fill:'var(--bg2)',stroke:colors[a.c],'stroke-width':1.6});
      g.append(rect,svgText(a.x+a.w/2,a.y+a.h/2+(a.sub?-5:5),a.t,{'text-anchor':'middle','font-size':16}));
      if(a.sub)g.append(svgText(a.x+a.w/2,a.y+a.h/2+17,a.sub,{'text-anchor':'middle','font-size':12,fill:'var(--muted)'}));
      const choose=()=>onStage(a.i);g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});svg.append(g);return {g,rect};
    });
    svg.append(s('rect',{x:348,y:20,width:155,height:47,rx:5,fill:'var(--panel)',stroke:'var(--optic)'}),svgText(425,49,'External laser',{'text-anchor':'middle','font-size':16}),svgText(529,100,'CW supply',{'font-size':13,fill:'var(--optic)'}));
    svg.append(s('rect',{x:361,y:126,width:128,height:32,rx:4,fill:'var(--panel2)',stroke:'var(--ctrl)'}),svgText(425,147,'Heater + control',{'text-anchor':'middle','font-size':13,fill:'var(--ctrl)'}),path('M425 158 V174','var(--ctrl)',2));
    svg.append(svgText(35,345,'Electrical data',{'font-size':14,fill:'var(--data)'}),svgText(220,345,'Optical data / CW',{'font-size':14,fill:'var(--optic)'}),svgText(445,345,'Control',{'font-size':14,fill:'var(--ctrl)'}),svgText(35,378,'Conceptual section · one direction · routes, stack and time scales are illustrative',{'font-size':13,fill:'var(--muted)'}));
    const particles=[];flows.forEach((f,i)=>{const p=path(f.d,'transparent',1);svg.append(p);for(let j=0;j<3;j++){const dot=s('circle',{r:3.4,fill:colors[f.c]});svg.append(dot);particles.push({dot,p,offset:j/3,rate:i===4?.13:.2});}});
    return {svg,update(stage,m){if(m)particles.forEach(p=>{p.dot.setAttribute('opacity',p.p.getAttribute('d').includes('481')?C.clamp((m.marginDb+18)/28,.12,1):1);});nodes.forEach(({g,rect},i)=>{rect.setAttribute('stroke-width',i===stage?3:1.2);g.setAttribute('aria-pressed',i===stage?'true':'false');});},frame(t){particles.forEach(p=>{const pt=p.p.getPointAtLength(((t*p.rate+p.offset)%1)*p.p.getTotalLength());p.dot.setAttribute('cx',pt.x);p.dot.setAttribute('cy',pt.y);});}};
  }
  function ringScene() {
    const svg=s('svg',{viewBox:'0 0 960 420',role:'img','aria-label':'Ring tuning: heater bias alignment and a plot of normalized modulation response against residual detuning'});
    svg.append(path('M40 130 H370','var(--optic)',5),s('circle',{cx:200,cy:205,r:65,fill:'none',stroke:'var(--optic)','stroke-width':4}),s('circle',{cx:200,cy:205,r:50,fill:'none',stroke:'var(--ctrl)','stroke-width':7,'stroke-dasharray':'180 140'}),svgText(45,105,'CW + electrical modulation',{'font-size':15,fill:'var(--optic)'}),svgText(200,202,'RING',{'text-anchor':'middle','font-size':16}),svgText(200,226,'+ heater',{'text-anchor':'middle','font-size':14,fill:'var(--ctrl)'}),svgText(45,320,'The heater can red-shift resonance.',{'font-size':16}),svgText(45,346,'It cannot provide negative heat.',{'font-size':16,fill:'var(--muted)'}));
    const chart={x:450,y:65,w:460,h:235};
    [0,.5,1].forEach(v=>{svg.append(line(chart.x,chart.y+chart.h*(1-v),chart.x+chart.w,chart.y+chart.h*(1-v),'var(--line)',1),svgText(chart.x-12,chart.y+chart.h*(1-v)+5,String(v),{'text-anchor':'end','font-size':13,fill:'var(--muted)'}));});
    svg.append(svgText(chart.x,35,'NORMALIZED MODULATION RESPONSE',{'font-size':13,fill:'var(--muted)','letter-spacing':1.2}));
    let d='';for(let i=0;i<=200;i++){const x=-2+i*.02,y=1/(1+(x/.12)**2);d+=(i?' L':'M')+(chart.x+i/200*chart.w)+' '+(chart.y+(1-y)*chart.h);}svg.append(path(d,'var(--optic)',2.8));
    [-2,-1,0,1,2].forEach(v=>svg.append(svgText(chart.x+(v+2)/4*chart.w,325,String(v),{'font-size':13,'text-anchor':'middle',fill:'var(--muted)'})));
    svg.append(svgText(680,355,'Residual detuning (nm)',{'text-anchor':'middle','font-size':14}),svgText(680,380,'Response proxy around a calibrated operating bias',{'text-anchor':'middle','font-size':12,fill:'var(--muted)'}));
    const offscale=svgText(680,405,'',{'text-anchor':'middle','font-size':12,fill:'var(--warn)'});svg.append(offscale);const marker=line(680,65,680,300,'var(--ctrl)',2),point=s('circle',{cx:680,cy:65,r:6,fill:'var(--ctrl)'}),dot=s('circle',{r:5,fill:'var(--optic)'});svg.append(marker,point,dot);
    return {svg,update(m){offscale.textContent=Math.abs(m.residualNm)>2?'Marker outside plot range; see exact residual below.':'';const x=chart.x+(C.clamp(m.residualNm,-2,2)+2)/4*chart.w;marker.setAttribute('x1',x);marker.setAttribute('x2',x);point.setAttribute('cx',x);point.setAttribute('cy',chart.y+(1-1/(1+(m.residualNm/.12)**2))*chart.h);},frame(t){dot.setAttribute('cx',200+65*Math.cos(t*2));dot.setAttribute('cy',205+65*Math.sin(t*2));}};
  }
  function receiverScene() {
    const svg=s('svg',{viewBox:'0 0 960 420',role:'img','aria-label':'Optical link budget bars: source power, received average power, effective sensitivity and remaining margin'});
    svg.append(svgText(40,40,'FOLLOW THE OPTICAL BUDGET',{'font-size':14,fill:'var(--muted)','letter-spacing':2}));
    const bars=[],labels=[],rows=[['Laser output','optic'],['Received average','optic'],['Required equivalent','sense']];
    rows.forEach(([title,col],i)=>{const y=95+i*82;svg.append(svgText(40,y+18,title,{'font-size':16}),s('rect',{x:260,y,width:490,height:30,rx:4,fill:'var(--panel2)'}));const bar=s('rect',{x:260,y,width:280,height:30,rx:4,fill:'var(--'+col+')',opacity:.75}),lab=svgText(780,y+22,'',{'font-size':17});bars.push(bar);labels.push(lab);svg.append(bar,lab);});
    [-30,-20,-10,0,10,20,30,40].forEach(n=>svg.append(svgText(260+(n+30)/70*490,335,n+'',{'font-size':13,'text-anchor':'middle',fill:'var(--muted)'})));
    svg.append(svgText(505,359,'dBm · bars measured from −30 dBm',{'text-anchor':'middle','font-size':13,fill:'var(--muted)'}),svgText(40,394,'Ring detuning raises required equivalent sensitivity; it does not lower the average-power meter here.',{'font-size':13,fill:'var(--muted)'}));
    return {svg,update(m){[m.laserDbm,m.rxDbm,m.effectiveSensitivityDbm].forEach((v,i)=>{bars[i].setAttribute('width',C.clamp((v+30)/70,0,1)*490);labels[i].textContent=v.toFixed(1)+' dBm';});},frame(){}};
  }
  function powerScene() {
    const svg=s('svg',{viewBox:'0 0 960 420',role:'img','aria-label':'Power breakdown with fixed optical power, variable optics power, and ASIC power; total electrical power flows to heat'});
    svg.append(svgText(40,40,'WHERE THE WATTS GO',{'font-size':14,fill:'var(--muted)','letter-spacing':2}));
    const items=[['Fixed optics','power'],['Variable optics','optic'],['ASIC (teaching model)','data']],bars=[],labs=[];
    items.forEach(([t,col],i)=>{const y=90+i*85;svg.append(svgText(40,y+19,t,{'font-size':16}),s('rect',{x:275,y,width:450,height:30,rx:4,fill:'var(--panel2)'}));const b=s('rect',{x:275,y,width:100,height:30,rx:4,fill:'var(--'+col+')'}),l=svgText(750,y+22,'',{'font-size':17});bars.push(b);labs.push(l);svg.append(b,l);});
    svg.append(svgText(40,360,'P = R × E/bit',{'font-size':25,fill:'var(--power)'}),svgText(40,389,'1 Tb/s × 1 pJ/bit = 1 W. Scope: modeled device load; conversion and plant cooling excluded.',{'font-size':13,fill:'var(--muted)'}));
    return {svg,update(m){[100,m.optDynamicW,m.asicW].forEach((v,i)=>{bars[i].setAttribute('width',v/800*450);labs[i].textContent=v.toFixed(1)+' W';});},frame(){}};
  }
  function thermalScene() {
    const svg=s('svg',{viewBox:'0 0 960 420',role:'img','aria-label':'Illustrative thermal cross-section: die, thermal interface and cold plate transfer heat to coolant; ring temperature and die junction temperature are distinct'});
    const stack=[{x:120,y:85,w:430,hh:65,t:'Coolant channels',col:'data'},{x:120,y:150,w:430,hh:42,t:'Cold plate',col:'mech'},{x:175,y:192,w:320,hh:16,t:'',col:'power'},{x:175,y:208,w:320,hh:65,t:'Switch die',col:'therm'},{x:120,y:273,w:430,hh:40,t:'Package substrate',col:'mech'}];
    stack.forEach(a=>svg.append(s('rect',{x:a.x,y:a.y,width:a.w,height:a.hh,rx:4,fill:'var(--panel2)',stroke:'var(--'+a.col+')','stroke-width':2}),svgText(a.x+a.w/2,a.y+a.hh/2+5,a.t,{'text-anchor':'middle','font-size':16})));
    svg.append(path('M40 112 H110 M560 112 H620','var(--data)',4),svgText(42,74,'IN',{'font-size':13,fill:'var(--data)'}),svgText(570,74,'OUT',{'font-size':13,fill:'var(--data)'}),path('M497 200 H625','var(--power)',1),svgText(635,205,'Thermal interface',{'font-size':15,fill:'var(--power)'}));
    const tj=svgText(635,255,'',{'font-size':23,fill:'var(--therm)'}),tr=svgText(635,295,'',{'font-size':19,fill:'var(--optic)'});svg.append(tj,tr,svgText(120,365,'Tjunction = Tcoolant + P × Rθ',{'font-size':23}),svgText(120,394,'Steady-state lumped model; optical-engine temperature is a separate assumed coupling.',{'font-size':13,fill:'var(--muted)'}));
    const dots=[250,335,420].map(x=>{const dot=s('circle',{cx:x,cy:240,r:4,fill:'var(--therm)'});svg.append(dot);return dot;});
    return {svg,update(m){tj.textContent=m.junctionC.toFixed(1)+' °C junction';tr.textContent=m.ringTempC.toFixed(1)+' °C ring';},frame(t){dots.forEach((d,i)=>d.setAttribute('cy',260-((t*.3+i/3)%1)*170));}};
  }

  C.registerSection({id:'systems-lab',title:'Systems lab',icon:'⌁',order:4,render(c,sub){
    const data=C.systemsLab, lesson=data.lessons.find(x=>x.id===sub)||data.lessons[0];
    const state=Object.assign({},data.defaults);let progress=read(); progress.last=lesson.id;save(progress);
    let model=data.calculate(state),stage=0,playing=!reduced(),speed=1,time=0,tried=false,passed=false,alive=true;
    c.classList.add('st-root','st-lab');
    c.append(h('div',{class:'st-topline'},h('a',{href:'#home',class:'st-back'},'Learning studio'),h('span',{class:'st-eyebrow'},'SYSTEMS LAB / '+lesson.kicker)));
    c.append(h('div',{class:'st-lab-heading'},h('div',{},h('h1',{},lesson.title),h('p',{},lesson.intuition)),h('span',{class:'st-assumption'},'Illustrative model')));
    const tabs=h('nav',{class:'st-lab-tabs','aria-label':'Systems lab experiments'});data.lessons.forEach(l=>tabs.append(h('a',{href:'#systems-lab/'+l.id,class:l.id===lesson.id?'active':'','aria-current':l.id===lesson.id?'page':null},icon(l.id),h('span',{},l.title))));c.append(tabs);
    const shell=h('div',{class:'st-workbench'}),visual=h('section',{class:'st-visual'}),aside=h('aside',{class:'st-explain'}),status=h('span',{class:'st-model-status','aria-live':'polite'});
    const stageInfo=h('div',{class:'st-stage-info'});
    function selectStage(i){stage=i;if(scene.update)scene.update(lesson.id==='journey'||lesson.id==='debug'?stage:model,model);visual.querySelectorAll('.st-stage-btn').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===stage)));stageInfo.replaceChildren(h('span',{class:'st-kicker'},'SIGNAL STAGE '+(i+1)+' / 6'),h('h3',{},stages[i].title),h('strong',{class:'st-form'},stages[i].form),h('p',{},stages[i].detail),h('a',{href:'#'+stages[i].route},'Inspect this component'));}
    let scene=lesson.id==='ring'?ringScene():lesson.id==='receiver'?receiverScene():lesson.id==='power'?powerScene():lesson.id==='thermal'?thermalScene():systemScene(selectStage);
    const animated=['journey','debug','ring','thermal'].includes(lesson.id);const pause=h('button',{class:'st-btn st-small','aria-pressed':!playing,onclick:()=>{playing=!playing;pause.textContent=playing?'Pause animation':'Play animation';pause.setAttribute('aria-pressed',String(!playing));}},playing?'Pause animation':'Play animation');
    const speedSelect=h('select',{'aria-label':'Animation speed'},[.5,1,2].map(n=>h('option',{value:n,selected:n===1},n+'× speed')));speedSelect.addEventListener('change',()=>{speed=Number(speedSelect.value);});
    visual.append(h('div',{class:'st-visual-header'},h('span',{class:'st-kicker'},lesson.id==='journey'||lesson.id==='debug'?'FOLLOW THE SIGNAL':'OBSERVE THE PHYSICS'),animated?h('div',{class:'st-playback'},pause,speedSelect):h('span',{class:'st-kicker'},'LIVE BUDGET')),scene.svg);
    if(lesson.id==='journey'||lesson.id==='debug'){
      const stageButtons=h('div',{class:'st-stage-buttons','aria-label':'Signal stages'});stages.forEach((st,i)=>stageButtons.append(h('button',{class:'st-stage-btn',onclick:()=>selectStage(i)},String(i+1),h('span',{},st.title.split(' & ')[0]))));visual.append(stageButtons,stageInfo);selectStage(0);
    }else visual.append(h('div',{class:'st-scene-note'},h('strong',{},'Watch the connection'),h('p',{},lesson.watch.join(' '))));
    const experiment=h('div',{class:'st-experiment'},h('span',{class:'st-kicker'},'TRY THIS EXPERIMENT'),h('p',{},lesson.experiment));
    const depth=h('div',{class:'st-depth'}),detail=h('div',{class:'st-detail'});const depthTabs=h('div',{class:'st-depth-tabs'});
    function showDetail(mode){depthTabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode));});if(mode==='Mechanism')detail.replaceChildren(h('p',{},lesson.mechanism));else if(mode==='Interfaces')detail.replaceChildren(h('ul',{},lesson.interfaces.map(t=>h('li',{},t))));else detail.replaceChildren(h('ul',{},lesson.watch.map(t=>h('li',{},t))));}
    ['Mechanism','Interfaces','What to measure'].forEach(t=>depthTabs.append(h('button',{class:'st-text-tab','data-mode':t,onclick:()=>showDetail(t)},t)));
    depth.append(depthTabs,detail);showDetail('Mechanism');
    aside.append(experiment,depth,h('a',{href:lesson.course.href,class:'st-deeper'},icon('book'),h('span',{},'Go deeper',h('strong',{},lesson.course.label))));
    shell.append(visual,aside);c.append(shell);
    const metrics=h('div',{class:'st-metrics'}),metricDefs=[['Link margin','marginDb','dB'],['Received average','rxDbm','dBm'],['Ring detuning','residualNm','nm'],['Device power','powerW','W']],metricNodes={};
    metricDefs.forEach(([name,key,unit])=>{const out=h('output',{});metricNodes[key]=out;metrics.append(h('div',{class:'st-metric'},h('span',{},name),h('div',{},out,h('small',{},unit))));});scene.svg.after(metrics);
    const controlPanel=h('section',{class:'st-controls'});controlPanel.append(h('div',{class:'st-heading'},h('div',{},h('span',{class:'st-kicker'},'CHANGE THE CONDITIONS'),h('h2',{},'Your operating point')),h('button',{class:'st-btn st-small',onclick:()=>{Object.assign(state,data.defaults);syncControls();update();}},'Reset conditions')));
    const controls=h('div',{class:'st-control-grid'}),inputs={},outputs={};
    const sliders=[['laserDbm','Laser output',0,16,.5,'dBm'],['lossDb','Optical path loss',2,20,.5,'dB'],['tempC','Base ring temperature',20,80,1,'°C'],['heaterMw','Manual heater',0,20,.5,'mW'],['loadPct','Activity factor',0,100,5,'%'],['coolantC','Coolant temperature',15,45,1,'°C']];
    sliders.forEach(([key,label,min,max,step,unit])=>{const inp=h('input',{type:'range',min,max,step,value:state[key],id:'st-'+key}),out=h('output',{'for':'st-'+key});inputs[key]=inp;outputs[key]=out;const lab=h('label',{'for':'st-'+key},h('span',{},label),out);controls.append(h('div',{class:'st-control'},lab,inp));inp.addEventListener('input',()=>{state[key]=Number(inp.value);tried=true;update();});});
    const lock=h('input',{type:'checkbox',checked:true}),fault=h('select',{'aria-label':'Inject a fault'},data.faults.map(f=>h('option',{value:f.id},f.label)));
    lock.addEventListener('change',()=>{if(!lock.checked)state.heaterMw=model.heaterMw;state.autoLock=lock.checked;tried=true;syncControls();update();});fault.addEventListener('change',()=>{state.fault=fault.value;tried=true;update();});
    controls.append(h('div',{class:'st-control st-lock'},h('label',{},lock,h('span',{},'Automatic ring lock')),h('small',{},'Heater range: 0–20 mW. Disable to tune manually.')),h('div',{class:'st-control'},h('label',{},'Inject a fault',fault)));
    controlPanel.append(controls,h('div',{class:'st-statusbar'},status,h('span',{},'Steady state · animation slowed')));aside.append(controlPanel);
    const evidence=h('div',{class:'st-evidence'}),theory=h('section',{class:'st-theory'});theory.append(depth,aside.querySelector('.st-deeper'));c.append(theory,evidence);
    const question=h('section',{class:'st-question'}),feedback=h('div',{class:'st-feedback',role:'status'}),options=h('div',{class:'st-options'}),complete=h('button',{class:'st-btn st-primary',disabled:true},'Complete this lab'),completionStatus=h('span',{class:'st-completion-status',role:'status'});
    lesson.question.options.forEach((option,i)=>{const b=h('button',{class:'st-option',onclick:()=>{passed=i===lesson.question.correct;options.querySelectorAll('button').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});b.classList.add('selected');b.setAttribute('aria-pressed','true');feedback.replaceChildren(h('strong',{},passed?'Correct reasoning.':'Revisit the mechanism.'),h('p',{},lesson.question.explanation));feedback.className='st-feedback '+(passed?'correct':'retry');updateCompletion();}},h('span',{class:'st-option-letter'},String.fromCharCode(65+i)),h('span',{},option));options.append(b);});
    question.append(h('div',{},h('span',{class:'st-kicker'},'CHECK YOUR UNDERSTANDING'),h('h2',{},lesson.question.prompt),h('p',{class:'st-muted'},'Change an operating condition and answer correctly to complete this lab.')),options,feedback,h('div',{class:'st-complete-row'},complete,completionStatus));
    complete.addEventListener('click',()=>{if(!passed||!tried)return;const p=read();p.done=p.done&&typeof p.done==='object'?p.done:{};p.done[lesson.id]=true;const persisted=save(p);complete.textContent='Lab completed';complete.disabled=true;completionStatus.textContent=persisted?'Saved on this device.':'Saved for this session only; browser storage is unavailable.';const next=data.lessons[data.lessons.indexOf(lesson)+1];if(next&&!question.querySelector('.st-next'))question.append(h('a',{href:'#systems-lab/'+next.id,class:'st-btn st-next'},'Next: '+next.title));});c.append(question);
    const notes=h('textarea',{rows:3,placeholder:'What did you predict? What surprised you? Which measurement would you take on real hardware?','aria-label':'Your engineering notebook'});notes.value=(progress.notes&&progress.notes[lesson.id])||'';const noteStatus=h('span',{class:'st-muted',role:'status'});notes.addEventListener('input',()=>{const p=read();p.notes=p.notes&&typeof p.notes==='object'?p.notes:{};p.notes[lesson.id]=notes.value;const persisted=save(p);noteStatus.textContent=persisted?'Saved on this device.':'Session only; browser storage is unavailable.';});
    c.append(h('section',{class:'st-notes'},h('div',{class:'st-heading'},h('h2',{},'Engineering notebook'),noteStatus),notes));
    const assumptions=h('details',{class:'st-assumptions'},h('summary',{},'Model equations, parameter keys & sources'),h('p',{},'All lab values are illustrative teaching assumptions, not NVIDIA product specifications. This is a steady-state sensitivity model, not a circuit solver, thermal transient solver or FEC decoder.'),h('div',{class:'st-eqs'},lesson.equations.map((eq,i)=>h('div',{},h('div',{class:'eq'},eq),h('div',{html:C.equationPriorityHTML('systems-lab',lesson.id,i)})))),h('div',{html:C.equationKeyHTML('systems-lab',lesson.id)}),h('ul',{},lesson.assumptions.map(t=>h('li',{},t))),h('h3',{},'Primary references'),h('ul',{},data.sourceRefs.filter(r=>lesson.sources.includes(r.id)).map(r=>h('li',{},h('a',{href:r.url,target:'_blank',rel:'noopener noreferrer'},r.label)))));c.append(assumptions);
    function updateCompletion(){complete.disabled=!(tried&&passed);complete.textContent=read().done&&read().done[lesson.id]?'Complete again':'Complete this lab';completionStatus.textContent=passed?(tried?'Ready to save your completion.':'Now change a condition to test the model.'):(tried?'Experiment recorded. Answer the question to continue.':'Experiment, then answer the question.');}
    function syncControls(){sliders.forEach(([key])=>inputs[key].value=state[key]);lock.checked=state.autoLock;fault.value=state.fault;inputs.heaterMw.disabled=state.autoLock;}
    function update(){model=data.calculate(state);if(state.autoLock)inputs.heaterMw.value=model.heaterMw;if(lesson.id==='journey'||lesson.id==='debug')scene.update(stage,model);else scene.update(model);metricDefs.forEach(([,key])=>metricNodes[key].textContent=model[key].toFixed(key==='residualNm'?3:1));metricNodes.marginDb.parentElement.parentElement.classList.toggle('st-negative',model.marginDb<0);sliders.forEach(([key,,min,max,step,unit])=>outputs[key].textContent=(key==='heaterMw'&&state.autoLock?model.heaterMw:state[key]).toFixed(step<1?1:0)+' '+unit);status.textContent=model.heaterLimited?'Ring target outside heater range':model.marginDb<0?'Negative modeled margin':'Positive modeled margin';status.classList.toggle('warn',model.heaterLimited||model.marginDb<0);
      evidence.replaceChildren(h('h3',{},'Read the evidence'),h('div',{class:'st-evidence-grid'},h('p',{},h('b',{},'Laser / path'),h('span',{},model.laserDbm.toFixed(1)+' dBm source − '+model.lossDb.toFixed(1)+' dB path = '+model.rxDbm.toFixed(1)+' dBm at the receiver; '+model.photocurrentMa.toFixed(3)+' mA mean photocurrent at 0.90 A/W.')),h('p',{},h('b',{},'Ring / control'),h('span',{},model.ringTempC.toFixed(1)+' °C; required heater '+model.requiredHeaterMw.toFixed(1)+' mW, applied '+model.heaterMw.toFixed(1)+' mW. '+(model.heaterLimited?'The actuator cannot reach the target.':'The target is within actuator range.'))),h('p',{},h('b',{},'Receiver / margin'),h('span',{},model.sensitivityDbm.toFixed(1)+' dBm assumed sensitivity + '+model.penaltyDb.toFixed(1)+' dB detuning penalty. Margin is '+model.marginDb.toFixed(1)+' dB.'))));updateCompletion();}
    syncControls();update();scene.frame(0);
    const stop=animated?C.loop(dt=>{if(!alive||!playing||document.hidden)return;time+=dt*speed;scene.frame(time);}):()=>{};
    return ()=>{alive=false;stop();};
  }});
})();
