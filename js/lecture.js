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
  // presenter styles: 'keynote' = energetic stage presenter, 'teacher' = calm classroom lecturer (both original characters)
  const STYLES = {
    keynote: { name: '🎤 Keynote', words: 260, rate: 1.06, pitch: 1.03,
      hello: c => 'Welcome, everyone! Today we\'re going deep into ' + c + '. This is going to be fun. Let\'s go!',
      openers: ['Okay. Here\'s the big idea.', 'Now, this is where it gets exciting.', 'Let me show you something.', 'Look at this.',
        'This next part matters. A lot.', 'Here\'s the thing.', 'Now, think about this.', 'Alright, let\'s keep going.'],
      topic: t => 'Let\'s talk about ' + t + '.',
      recap: 'So remember: ', seRecap: 'So, the system-engineering takeaway: ',
      seIntro: 'Now, here\'s why this matters to you as a system engineer.', seFlag: 'And as a system engineer, pay attention to this one. ',
      more: 'There\'s a lot more on this page. Dig in when you have time.',
      yourTurn: 'Now it\'s your turn. Go ahead, try it!', bye: 'And that\'s the lecture. Thank you, everyone!',
      zoom: n => 'Now, let\'s zoom into the ' + lc(n) + '.',
      apx: 'This appendix is your reference: tables and formulas to come back to whenever you need them. Let\'s keep moving.',
      upNext: t => 'And that\'s this lecture. Thank you! Up next: ' + t + '. Let\'s go!' },
    teacher: { name: '🎓 Teacher', words: 380, rate: 1, pitch: 1,
      hello: c => 'Hello, and welcome to ' + c + '. I\'ll walk you through it step by step. You can pause me, or jump ahead, at any time.',
      openers: null, topic: t => 'This step is about ' + t + '.',
      recap: null, seRecap: 'The point to keep, as a system engineer: ',
      seIntro: 'Here\'s why this matters for you as a system engineer.', seFlag: 'This is an important point for a system engineer. ',
      more: 'There\'s more detail on this page. Read it at your own pace.',
      yourTurn: 'Take a moment to try the controls on this page.', bye: 'That\'s the end of this lecture. Well done.',
      zoom: n => 'Next, we zoom into the ' + lc(n) + '.',
      apx: 'This appendix is reference material. Read it when you need the details; the lecture moves on.',
      upNext: t => 'That\'s the end of this lecture. Well done. Next up is ' + t + '.' }
  };
  const lc = n => n.replace(/^the /i, '').replace(/^([A-Z])([a-z])/, (m, a, b) => a.toLowerCase() + b); // "Package" → "package", keep "ASIC"
  const lc1 = t => /^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; // lower-case a leading word, never an acronym
  const sty = () => STYLES[cfg.style] || STYLES.keynote;
  const BIG = /\d[\d,.]*\s*(×|x\b|%|percent|[TGM]b\/s|GW|MW|kW|pJ|times|billion|million|thousand|trillion)|\b(\d+)×|\bten times\b/i;
  // what a system engineer should prick up their ears for
  const SE_RE = /\b(requirements?|budgets?|margins?|trade-?offs?|interfaces?|failures?|fail|reliab\w*|specs?|specifications?|verif\w*|validat\w*|KPIs?|telemetry|debug\w*|root cause|redundan\w*|serviceab\w*|field-replaceable|yield|qualif\w*|FIT|MTBF|derat\w*|worst[- ]case|tolerance|bring-up|integration|system[- ]level)\b/i;

  // ---------------------------------------------------------------- settings
  const cfg = Object.assign({ on: false, style: 'keynote', rate: 1, voice: '', auto: true, cc: true, mini: false }, (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } })());
  function save() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) { /* private mode */ } }
  let gestured = false; // speech may only start after the user pressed something in this visit

  // ---------------------------------------------------------------- text → speech-friendly text
  const SAY = [
    [/\bRoCEv2\b/g, 'rocky v 2'], [/\bRoCE\b/g, 'rocky'], [/\bSerDes\b/gi, 'sir-deez'], [/\bASICs\b/g, 'ay-sicks'], [/\bASIC\b/g, 'ay-sick'],
    [/\bNVLink\b/g, 'N V link'], [/\bCMIS\b/g, 'see-miss'], [/\bSRAM\b/g, 'ess-ram'], [/\bDRAM\b/g, 'dee-ram'], [/\bPAM4\b/g, 'pam four'],
    [/\bQSFP-DD\b/g, 'Q S F P double density'], [/\bFEC\b/g, 'feck'], [/\bTj\b/g, 'junction temperature'], [/\bGPUs\b/g, 'G P Us'],
    [/\bCPUs\b/g, 'C P Us'], [/\bNICs\b/g, 'nicks'], [/\bNIC\b/g, 'nick'], [/\bDCQCN\b/g, 'D C Q C N'], [/\bUALink\b/g, 'U A link'],
    [/\bInfiniBand\b/g, 'Infini-band'], [/-X\b/g, ' X'], [/\bIEEE\b/g, 'I triple E'], [/\bSoC\b/g, 'S O C'], [/\bLiDAR\b/g, 'lie-dar'],
    [/(\d)\s*[–-]\s*(\d)/g, '$1 to $2'], [/(\d)\s*Tb\/s/g, '$1 terabits per second'], [/(\d)\s*Gb\/s/g, '$1 gigabits per second'], [/(\d)\s*Mb\/s/g, '$1 megabits per second'],
    [/(\d)\s*GB\/s/g, '$1 gigabytes per second'], [/(\d)\s*TB\/s/g, '$1 terabytes per second'], [/(\d)\s*cm\b/g, '$1 centimetres'],
    [/(\d)\s*GBd\b/g, '$1 gigabaud'], [/(\d)\s*nm\b/g, '$1 nanometres'], [/(\d)\s*µm\b/g, '$1 microns'], [/(\d)\s*mm\b/g, '$1 millimetres'],
    [/(\d)\s*pJ\/bit\b/g, '$1 picojoules per bit'], [/(\d)\s*pJ\b/g, '$1 picojoules'], [/(\d)\s*ns\b/g, '$1 nanoseconds'], [/(\d)\s*µs\b/g, '$1 microseconds'],
    [/(\d)\s*ps\b/g, '$1 picoseconds'], [/(\d)\s*ms\b/g, '$1 milliseconds'], [/(\d)\s*mW\b/g, '$1 milliwatts'], [/(\d)\s*kW\b/g, '$1 kilowatts'],
    [/(\d)\s*MW\b/g, '$1 megawatts'], [/(\d)\s*GW\b/g, '$1 gigawatts'], [/(\d)\s*W\b/g, '$1 watts'], [/(\d)\s*GHz\b/g, '$1 gigahertz'], [/(\d)\s*MHz\b/g, '$1 megahertz'],
    [/(\d)\s*dBm\b/g, '$1 d B m'], [/(\d)\s*dB\b/g, '$1 d B'], [/(\d)\s*°C\b/g, '$1 degrees'], [/(\d)\s*K\b/g, '$1 kelvin'],
    [/(\d)\s*%/g, '$1 percent'], [/≈|~/g, ' about '], [/→|⇒/g, ' to '], [/←/g, ' from '], [/×/g, ' times '], [/≤/g, ' at most '], [/≥/g, ' at least '],
    [/±/g, ' plus or minus '], [/\be\.g\.,?/gi, 'for example,'], [/\bi\.e\.,?/gi, 'that is,'], [/\bvs\.?\b/g, 'versus'], [/\betc\./g, 'and so on.'],
    [/\bVπ·L\b/g, 'V pi L'], [/V·cm\b/g, 'volt-centimetres'], [/(^|\s)µs\b/g, '$1microsecond'], [/\bns\b/g, 'nanosecond'], [/\bλ\b/g, 'lambda'], [/\bΔ/g, 'delta '], [/\bσ\b/g, 'sigma'], [/\s\+\s/g, ' plus '], [/\s&\s/g, ' and '],
    [/(\w)\/(\w)/g, '$1 or $2'], [/\s*\(\s*/g, ', '], [/\s*\)\s*([,.;:!?])/g, '$1'], [/\s*\)\s*/g, ', '], // brackets → spoken asides
    [/["“”]/g, ''], [/[·•|]/g, ', '], [/;\s/g, '. '], [/,\s*,/g, ','], [/,\s*([:.;!?])/g, '$1'], [/,\s*'/g, '\'']
  ];
  const sayable = s => SAY.reduce((t, [re, r]) => t.replace(re, r), s).replace(/\s+/g, ' ').replace(/\s([,.!?])/g, '$1');
  const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu;
  const clean = s => s.replace(EMOJI, '').replace(/\s+/g, ' ').replace(/\s([,.;:!?])/g, '$1').trim();
  function sentences(text) {
    const out = [];
    text = text.replace(/\b(e\.g|i\.e|vs|etc|approx|incl|cf|Fig|No)\.(?=\s)/g, '$1\u2024'); // no sentence break after "e.g." etc.
    text.split(/(?<=[.!?])\s+(?=["'(]?[A-Z0-9])/).map(x => x.replace(/\u2024/g, '.')).forEach(s => {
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

  // ---------------------------------------------------------------- abbreviations: explain the first time they come up
  const COMMON = new Set(['GPU', 'GPUs', 'CPU', 'CPUs', 'AI', 'IT', 'PC', 'USB', 'OK', 'US', 'UK', 'EU', 'ID', 'TV', 'SM', 'KV', 'IP', 'API', 'OS', 'RAM', 'LED', 'NVIDIA', 'CEO', 'PDF', 'HTML',
    'GHz', 'MHz', 'kHz', 'THz', 'dB', 'dBm', 'nm', 'mW', 'kW', 'MW', 'GW', 'pJ', 'Gb', 'Tb', 'GB', 'TB', 'mA', 'mV', 'PCB']);
  const PHRASE = ['short for', 'that\'s', 'which stands for', 'meaning'];
  let explained = new Set(), explainedCourse = null, nPhrase = 0;
  function explainAbbr(it) {
    const g = C.glossary || {};
    let s = it.s, say = it.say || it.s, n = 0;
    const seen = new Set();
    s.replace(/\b[A-Za-z0-9]*[A-Z][A-Za-z0-9]*[A-Z0-9][A-Za-z0-9-]*\b/g, tok => {
      if (n >= 2 || seen.has(tok)) return tok; seen.add(tok);
      const base = g[tok] ? tok : (/s$/.test(tok) && g[tok.slice(0, -1)] ? tok.slice(0, -1) : null);
      if (!base || COMMON.has(base) || explained.has(base)) return tok;
      let full = (g[base].full || '').trim();
      if (!full || full.length > 60 || full.toLowerCase() === base.toLowerCase() || !/^[A-Za-z]/.test(full)) return tok;
      explained.add(base);
      if (base !== tok && !/s$/.test(full)) full += 's'; // "NICs" → "Network Interface Cards"
      if (new RegExp(full.split(/\W+/)[0], 'i').test(s.replace(tok, ''))) return tok; // the text already spells it out
      const re = new RegExp('\\b' + tok.replace(/[-]/g, '\\-') + '\\b');
      s = s.replace(re, tok + ' (' + full + ')');
      say = say.replace(re, tok + ', ' + PHRASE[nPhrase++ % PHRASE.length] + ' ' + full + ',');
      n++; return tok;
    });
    if (n) { it.s = s; it.say = say; }
  }

  // ---------------------------------------------------------------- what to read on a step, in a speaking voice
  const READ = 'h1, h2, h3, h4, .af-body, .h-sub, .af-sub, .af-plain, .af-simple, .af-analogy > div, p, .callout, li, .af-apx > div:not([class])';
  const SKIP = '.af-more, .af-cta, table, svg, button, select, label, output, .af-calc, .af-eq, .af-toc, .af-steps, .slider-row, .af-links, .af-facts, .af-bottom, .lec-skip, details:not([open]) > :not(summary), .muted[style*="mono"]';
  const ANALOGY = ['Here\'s a simple analogy:', 'Think of it like this:', 'A simple way to picture it:', 'Here\'s an everyday comparison:'];
  const LINK = ['Now, ', 'And ', 'So, ', 'Also, '];
  function textOf(el) { // visible words only: no source badges, buttons or drawings
    const c = el.cloneNode(true);
    c.querySelectorAll('.badge, button, svg, select, input, output, table, .lec-skip').forEach(x => x.remove());
    c.querySelectorAll('br, p, li, div').forEach(x => x.insertAdjacentText('beforebegin', ' '));
    return clean(c.textContent || '');
  }
  function blocks(container, S0, salt) {
    const all = [...container.querySelectorAll(READ)].filter(el => !el.closest(SKIP) && el.offsetParent !== null);
    const set = new Set(all);
    const top = all.filter(el => { for (let p = el.parentElement; p && p !== container; p = p.parentElement) if (set.has(p)) return false; return true; });
    let paras = 0;
    return top.map((el, bi) => {
      let t = textOf(el), se = !!el.closest('.af-cpo');
      if (!/[.!?:;]$/.test(t)) t += '.'; // a pause after headings, subtitles and list items
      const words = t.split(' ').length;
      if (/^H[23]$/.test(el.tagName) && bi === 0 && words <= 7 && !/[:?!]/.test(t) && !el.closest('.af-cpo')) t = S0.topic(lc(t.replace(/\.$/, '')));
      else if (el.matches('.h-sub, .af-sub') && (t.match(/,/g) || []).length >= 2 && !/[.!?].+[.!?]$/.test(t.slice(0, -1)) && words <= 22) t = 'We\'ll look at ' + lc1(t);
      else if (el.matches('.af-plain')) t = t.replace(/^In plain words:\s*/i, 'Put simply: ');
      else if (el.matches('.af-analogy > div')) { const b = el.querySelector('b'); if (b) t = textOf(b) + ': ' + clean(t.slice(textOf(b).length)) + '.'; }
      else if (el.matches('.af-simple')) {
        const k = el.querySelector('.af-simple-k'), body = k && k.nextElementSibling;
        if (k && body) t = ANALOGY[(salt + bi) % ANALOGY.length] + ' ' + textOf(k).replace(/^Simple analogy\s*·\s*/i, '').replace(/[.:]?$/, '.') + ' ' + textOf(body);
      } else if (el.matches('.af-cpo h4')) t = S0.seIntro;
      else if (el.matches('p, .af-body') && !se) { // a light spoken connector now and then
        if (paras++ > 0 && (salt + paras) % 3 === 0 && /^(The|This|These|Each|It|A|An|In|At|On|For|When|Every|Most)\b/.test(t)) t = LINK[(salt + paras) % LINK.length] + lc1(t);
      }
      return { el, t, se, head: /^H\d$/.test(el.tagName) };
    }).filter(b => b.t.split(' ').length >= 2 || b.head);
  }
  function buildScript(step, container, info) {
    const q = [];
    const S0 = sty();
    if (explainedCourse !== info.courseTitle) { explained = new Set(); explainedCourse = info.courseTitle; } // explain once per course
    const push = (el, text, o) => { const ss = sentences(text); ss.forEach((s, k) => q.push(Object.assign({ el, s, big: BIG.test(s), pause: k === ss.length - 1 ? 420 : 140 }, o || {}))); };
    if (info.index === 0) push(null, S0.hello(clean(info.courseTitle)));
    else if (S0.openers) push(null, S0.openers[(info.index * 5 + 3) % S0.openers.length]);
    let words = 0, cut = false, flagged = false, flaggedS = null, flaggedEl = null;
    const bl = blocks(container, S0, info.index || 0);
    const limit = info.appendix ? 70 : S0.words; // appendix pages are reference material: introduce them, don't read the tables
    for (const b of bl) {
      const n = b.t.split(' ').length;
      if (words + n > limit && words > (info.appendix ? 8 : 60)) { cut = true; break; }
      words += n;
      let t = b.t, se = b.se;
      if (!se && !flagged && !b.head && !info.appendix && n >= 8 && SE_RE.test(t)) { // call out the first system-engineering point of the step
        const ss = sentences(t), k = ss.findIndex(x => SE_RE.test(x) && x.split(' ').length >= 7);
        if (k >= 0) { flaggedS = ss[k].replace(/\btherefore\s/, ''); ss[k] = S0.seFlag + ss[k]; t = ss.join(' '); flagged = true; }
      }
      const start = q.length;
      push(b.el, t, Object.assign(se ? { se: true } : {}, b.head ? { head: true } : {}));
      if (flaggedS && !flaggedEl) { // mark the call-out and the sentence it introduces
        const k = q.findIndex((x, j) => j >= start && x.s === S0.seFlag.trim());
        if (k >= 0) { q[k].se = true; if (q[k + 1]) q[k + 1].se = true; flaggedEl = b.el; }
      }
    }
    if (info.appendix) push(null, S0.apx);
    else if (cut) push(null, S0.more);
    const interactive = !!container.querySelector('input[type=range], .af-calc, select, .btn-group, .cc-modes, [data-sim]');
    if (info.index > 0 && !info.last && !info.appendix) { // end each step on its one-line message, the system-engineering one first
      const rank = b => b.se ? 0 : b.el.matches('.af-plain') ? 1 : 2;
      const cand = bl.filter(b => b.se && b.el.matches('p') || b.el.matches('.af-plain, .h-sub, .af-sub')).sort((x, y) => rank(x) - rank(y))
        .map(b => [b, sentences(b.t.replace(/^(Put simply|In plain words):\s*/i, '').replace(/^We'll look at /, ''))[0] || '']);
      if (flaggedS && flaggedEl && !bl.some(b => b.se)) cand.unshift([{ el: flaggedEl, se: true }, flaggedS]);
      const pick = cand.find(([b, f]) => { const n = f.split(' ').length; return n >= 6 && n <= 26 && /[.!]$/.test(f) && (b.se || S0.recap); });
      if (pick) push(pick[0].el, (pick[0].se ? S0.seRecap : S0.recap) + lc1(pick[1]), { se: !!pick[0].se, recap: true });
    }
    if (info.zoomEl && info.zoomName) push(info.zoomEl, S0.zoom(info.zoomName));
    if (interactive && S0.yourTurn && !info.last) push(null, S0.yourTurn);
    if (info.last) push(null, info.nextCourse && cfg.auto ? S0.upNext(clean(info.nextCourse.title)) : S0.bye);
    q.forEach(it => { if (!it.recap && !it.head) explainAbbr(it); });
    return { q, interactive: interactive && !info.appendix, info };
  }

  // ---------------------------------------------------------------- the presenter (original SVG character)
  function presenter(style) {
    const key = style === 'keynote';
    const svg = S('svg', { viewBox: '0 0 160 170', class: 'lec-av', 'aria-hidden': 'true' });
    const skin = key ? '#c98d66' : '#e9b98f', hair = key ? '#17130f' : '#3a2a22', shirt = key ? '#2b313b' : '#1d2735', acc = '#76b900';
    const g = (o, kids) => { const e = S('g', o || {}); (kids || []).forEach(k => e.appendChild(k)); return e; };
    const defs = S('defs', {});
    defs.innerHTML = '<radialGradient id="lecGlow"><stop offset="0" stop-color="#76b900" stop-opacity=".22"/><stop offset="1" stop-color="#76b900" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="lecBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity=".42"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="lecFloor"><stop offset="0" stop-color="#76b900" stop-opacity=".45"/><stop offset="1" stop-color="#76b900" stop-opacity="0"/></radialGradient>';
    svg.appendChild(defs);
    let beam = null;
    if (key) { // stage: spotlight cone, floor glow, a few "audience" bokeh lights
      beam = S('path', { d: 'M62 -4 L98 -4 L150 170 L10 170 Z', fill: 'url(#lecBeam)' }); svg.appendChild(beam);
      svg.appendChild(S('ellipse', { cx: 80, cy: 166, rx: 70, ry: 12, fill: 'url(#lecFloor)' }));
      [[14, 30, 3, '#22d3ee'], [146, 22, 2.5, '#76b900'], [140, 90, 2, '#a78bfa'], [20, 100, 2, '#76b900']].forEach(([x, y, r, c]) => svg.appendChild(S('circle', { cx: x, cy: y, r, fill: c, opacity: .5 })));
    } else svg.appendChild(S('circle', { cx: 80, cy: 78, r: 74, fill: 'url(#lecGlow)' }));
    const body = g({}); svg.appendChild(body);
    const armR = g({}, [S('line', { x1: 0, y1: 0, x2: 0, y2: 44, stroke: shirt, 'stroke-width': 15, 'stroke-linecap': 'round' }), S('circle', { cx: 0, cy: 50, r: 7, fill: skin })]);
    body.appendChild(armR);
    const torso = key ? g({}, [
      S('path', { d: 'M28 172 C28 130 48 110 80 108 C112 110 132 130 132 172 Z', fill: shirt, stroke: '#3a4352', 'stroke-width': 1.5 }),
      S('path', { d: 'M66 109 L80 108 L94 109 L90 172 L70 172 Z', fill: '#5f9800' }),
      S('path', { d: 'M66 109 L80 118 L94 109', fill: 'none', stroke: '#4a7a00', 'stroke-width': 2 }),
      S('path', { d: 'M64 109 L72 140 L66 172 M96 109 L88 140 L94 172', fill: 'none', stroke: '#1c2129', 'stroke-width': 3 }),
      S('path', { d: 'M64 109 L57 125 L72 140 Z M96 109 L103 125 L88 140 Z', fill: '#363e4a' })]) : g({}, [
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
    if (key) { // short textured crop + trimmed beard
      head.appendChild(S('path', { d: 'M50 58 C48 34 62 24 80 24 C99 24 112 34 110 58 C108 46 104 40 98 38 C92 42 86 36 80 39 C73 35 67 42 61 38 C56 41 52 48 50 58 Z', fill: hair }));
      head.appendChild(S('path', { d: 'M51 66 C52 86 64 97 80 97 C96 97 108 86 109 66 C106 78 101 84 96 86 C90 80 70 80 64 86 C59 84 54 78 51 66 Z', fill: hair, opacity: .88 }));
    } else head.appendChild(S('path', { d: 'M49 64 C45 30 66 21 82 22 C102 22 116 34 111 64 C109 50 101 41 92 39 C84 46 63 45 55 50 C52 54 50 59 49 64 Z', fill: hair }));
    const eyes = g({}, [S('ellipse', { cx: 67.5, cy: 62.5, rx: 2.7, ry: 3.1, fill: '#1a1410' }), S('ellipse', { cx: 92.5, cy: 62.5, rx: 2.7, ry: 3.1, fill: '#1a1410' })]);
    head.appendChild(eyes);
    if (!key) {
      head.appendChild(g({ fill: 'rgba(160,220,255,.08)', stroke: '#1e1e1e', 'stroke-width': 2 }, [S('rect', { x: 57, y: 55, width: 21, height: 15, rx: 5 }), S('rect', { x: 82, y: 55, width: 21, height: 15, rx: 5 })]));
      head.appendChild(S('line', { x1: 78, y1: 60, x2: 82, y2: 60, stroke: '#1e1e1e', 'stroke-width': 2 }));
    }
    const brows = g({ stroke: hair, 'stroke-width': 2.6, 'stroke-linecap': 'round', fill: 'none' }, [S('path', { d: 'M59 50 Q67 46 75 49' }), S('path', { d: 'M85 49 Q93 46 101 50' })]);
    head.appendChild(brows);
    head.appendChild(S('path', { d: 'M80 66 Q77 75 81.5 76', fill: 'none', stroke: '#b98660', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    const mouthIn = S('ellipse', { cx: 80, cy: 85, rx: 7, ry: 1, fill: '#5b1d22' });
    const teeth = S('rect', { x: 75, y: 82, width: 10, height: 2.2, rx: 1, fill: '#f3efe9' });
    const lip = S('path', { d: 'M71 84 Q80 88 89 84', fill: 'none', stroke: '#9c4c42', 'stroke-width': 2, 'stroke-linecap': 'round' });
    head.appendChild(mouthIn); head.appendChild(teeth); head.appendChild(lip);
    if (key) { // headset microphone
      head.appendChild(S('path', { d: 'M109 64 C112 80 104 88 90 88', fill: 'none', stroke: '#d9dde3', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
      head.appendChild(S('rect', { x: 86, y: 85.5, width: 6, height: 5, rx: 2.5, fill: '#2a2f36', stroke: '#d9dde3', 'stroke-width': .8 }));
    }

    // animation state
    const st = { t: 0, talk: 0, open: 0, openT: 0, nextMouth: 0, blink: 2.5, blinkT: 0, pose: 'rest', armA: 12, gestT: 0, brow: 0, q: false };
    const POSE = key ? { rest: 16, explain: 70, open: 88, big: 150, point: 128, wave: 150 } : { rest: 12, explain: 52, open: 52, big: 70, point: 128, wave: 150 };
    let armRA = -12;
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
      if (speaking && st.pose !== 'point' && st.pose !== 'big' && st.gestT <= 0) {
        const r = Math.random();
        st.pose = key ? (r < 0.4 ? 'explain' : r < 0.75 ? 'open' : 'rest') : (r < 0.55 ? 'explain' : 'rest');
        st.gestT = (key ? 0.9 : 1.4) + Math.random() * (key ? 1.4 : 2.2);
      }
      if (!speaking && (st.pose === 'explain' || st.pose === 'open' || st.pose === 'big')) st.pose = 'rest';
      let target = POSE[st.pose];
      if (st.pose === 'explain' || st.pose === 'open') target += Math.sin(st.t * (key ? 5 : 4)) * (key ? 13 : 9);
      if (st.pose === 'wave') target += Math.sin(st.t * 9) * 14;
      st.armA += (target - st.armA) * Math.min(1, dt * 6);
      armL.setAttribute('transform', 'translate(44 ' + (128 + br).toFixed(2) + ') rotate(' + st.armA.toFixed(1) + ')');
      let rT = -12 - (speaking ? 6 + Math.sin(st.t * 2.2) * 6 : 0);
      if (key && (st.pose === 'open' || st.pose === 'big')) rT = -POSE[st.pose] - Math.sin(st.t * 5 + 1) * 12; // both hands: "open palms", "this is huge"
      armRA += (rT - armRA) * Math.min(1, dt * 6);
      armR.setAttribute('transform', 'translate(116 ' + (128 + br).toFixed(2) + ') rotate(' + armRA.toFixed(1) + ')');
      if (beam) beam.setAttribute('opacity', (0.85 + Math.sin(st.t * 0.7) * 0.15).toFixed(2));
    }
    update(0);
    return { svg, st, update, key };
  }

  // ---------------------------------------------------------------- the dock (one per page)
  let dock = null, ui = null, av = null, stopLoop = null;
  function ensureDock() {
    if (dock) return;
    av = presenter(cfg.style);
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
    const style = h('select', { class: 'lec-sel lec-style', title: 'Presenter style', 'aria-label': 'Presenter style' }, Object.keys(STYLES).map(k => h('option', { value: k }, STYLES[k].name)));
    style.value = STYLES[cfg.style] ? cfg.style : 'keynote';
    style.addEventListener('change', () => { cfg.style = style.value; save(); setStyle(); if (cur && cur.last) { gestured = true; cur.onStep.apply(null, cur.last); } });
    const nameEl = h('span', { class: 'lec-name' });
    const avBox = h('div', { class: 'lec-avbox', title: 'Play / pause', onclick: () => cfg.mini ? (cfg.mini = false, save(), dock.classList.remove('mini')) : toggle() }, av.svg);
    dock = h('div', { class: 'lec-dock', role: 'region', 'aria-label': 'Lecture presenter', hidden: true },
      h('div', { class: 'lec-top' }, avBox, h('div', { class: 'lec-right' },
        h('div', { class: 'lec-head' }, nameEl, prog, h('span', { style: 'flex:1' }), bMin, bClose),
        cap, note)),
      h('div', { class: 'lec-ctl' }, bPrev, bPlay, bNext, bStep, style, rate, voice,
        h('label', { class: 'lec-chk', title: 'Go to the next step when the narration ends' }, auto, 'auto-next'),
        h('label', { class: 'lec-chk', title: 'Show captions' }, cc, 'CC')));
    dock.classList.toggle('mini', cfg.mini); dock.classList.toggle('nocc', !cfg.cc);
    document.body.appendChild(dock);
    ui = { cap, prog, bPlay, voice, note, avBox, nameEl };
    setStyle(true);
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
  function setStyle(first) {
    if (!first) { const nv = presenter(cfg.style); ui.avBox.replaceChild(nv.svg, av.svg); av = nv; }
    dock.classList.toggle('keynote', !!av.key);
    ui.nameEl.textContent = (STYLES[cfg.style] || STYLES.keynote).name;
  }
  function voices() { return TTS ? speechSynthesis.getVoices() : []; }
  const ROBOTIC = /espeak|compact|fred|albert|zarvox|trinoids|bad news|bells|boing|bubbles|cellos|whisper|wobble|jester|organ|superstar|ralph|junior|kathy|grandpa|grandma|rocko|shelley|flo|eddy|reed|sandy/i;
  function pickVoice() {
    const vs = voices(); if (!vs.length) return null;
    const chosen = vs.find(v => v.voiceURI === cfg.voice); if (chosen) return chosen;
    const en = vs.filter(v => /^en/i.test(v.lang));
    // most human-sounding first: neural/online voices (Edge, Chrome), Apple enhanced/premium voices, then decent defaults
    const pref = [/natural|neural/i, /online/i, /premium|enhanced|siri/i, /google us english|google uk english/i,
      /ava|zoe|evan|nathan|samantha|aria|jenny|guy|daniel|serena|karen|moira|tessa/i, /en-us/i];
    const ok = en.filter(x => !ROBOTIC.test(x.name));
    for (const re of pref) { const v = ok.find(x => re.test(x.name) || re.test(x.lang)); if (v) return v; }
    return ok[0] || en[0] || vs[0];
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
    // nudge towards a human-sounding voice when only basic ones are installed
    const good = vs.some(v => /natural|neural|online|premium|enhanced|google/i.test(v.name));
    if (!good && !ui.note.textContent) ui.note.textContent = 'Tip: for a more natural voice use Edge ("Natural" voices), Chrome, or on a Mac/iPhone download an "Enhanced" voice (Settings → Accessibility → Spoken Content).';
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
    ui.prog.textContent = (script.info ? 'step ' + (script.info.index + 1) + '/' + script.info.steps + ' · ' : '') + (i + 1) + '/' + script.q.length;
    ui.cap.classList.toggle('se', !!it.se);
    if (wordAt == null) { ui.cap.textContent = it.s; return; }
    const words = it.s.split(' ');
    ui.cap.innerHTML = (it.se ? '<span class="lec-se">SE focus</span> ' : '') + words.map((w, k) => k === wordAt ? '<mark>' + C.esc(w) + '</mark>' : C.esc(w)).join(' ');
  }
  function speakFrom(i) {
    const my = ++token;
    clearTimeout(timer);
    if (TTS) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (!script) return;
    if (i >= script.q.length) return finished(my);
    idx = i;
    const it = script.q[i];
    focus(it.el); av.st.q = /\?$/.test(it.s) || (av.key && it.big);
    if (focusEl) focusEl.classList.toggle('lec-se-focus', !!it.se);
    if (it.se) { av.st.q = true; av.st.pose = av.key ? 'open' : 'explain'; av.st.gestT = 2; }
    if (av.key && it.big) { av.st.pose = 'big'; setTimeout(() => { if (av.st.pose === 'big') av.st.pose = 'open'; }, 1800); }
    showCaption(i, 0);
    setState('speaking');
    const words = it.s.split(' ');
    const est = Math.max(1.2, words.length / (2.6 * cfg.rate * sty().rate)) + 0.25;
    const gap = (it.pause || 180) + (av.key && (it.big || /!$/.test(it.s)) ? 250 : 0) + (it.se ? 150 : 0); // breathe between paragraphs, a beat after big lines
    if (silent) { // captions-only: move a word marker at reading speed
      const t0 = performance.now();
      const tick = () => {
        if (my !== token) return;
        const k = Math.floor((performance.now() - t0) / 1000 / est * words.length);
        if (k >= words.length) { timer = setTimeout(() => my === token && speakFrom(i + 1), gap + 70); return; }
        showCaption(i, k); timer = setTimeout(tick, 120);
      };
      tick(); return;
    }
    const spoken = sayable(it.say || it.s);
    const u = new SpeechSynthesisUtterance(spoken);
    const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    // small natural variation in pace and pitch from sentence to sentence; a touch slower and lower for key points, higher for questions
    const wob = Math.sin(i * 2.17) * 0.035;
    u.rate = Math.min(2, cfg.rate * sty().rate * (1 + wob) * (it.se || it.big ? 0.94 : 1) * (it.s.split(' ').length <= 5 ? 0.96 : 1));
    u.pitch = Math.max(0.5, Math.min(1.5, sty().pitch + wob * 1.2 + (/\?$/.test(it.s) ? 0.08 : 0) - (it.se ? 0.04 : 0)));
    let started = false, gotBoundary = false;
    const map = []; { let acc = 0; words.forEach(w => { map.push(acc); acc += w.length + 1; }); }
    u.onstart = () => { started = true; };
    u.onboundary = ev => {
      if (my !== token || ev.name === 'sentence') return; gotBoundary = true;
      const frac = ev.charIndex / Math.max(1, spoken.length);
      showCaption(i, Math.min(words.length - 1, Math.floor(frac * words.length)));
    };
    u.onend = () => { if (my === token) { clearTimeout(timer); timer = setTimeout(() => my === token && speakFrom(i + 1), gap); } };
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
    if (cur.isLast()) {
      const nc = script.info && script.info.goNextCourse;
      if (nc && cfg.auto) { ui.cap.innerHTML = '<b>Up next:</b> ' + C.esc(script.info.nextCourse.title) + '…'; timer = setTimeout(() => { if (my === token) nc(); }, 1600); return; }
      ui.cap.textContent = 'Lecture complete. Use the buttons below the course to continue.'; return;
    }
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
        const b = h('button', { class: 'btn af-lecbtn', title: 'Lecture mode: a presenter reads the course to you', onclick: () => { gestured = true; if (cfg.on) setOn(false); else { setOn(true); if (handle.last) handle.onStep.apply(null, handle.last); } } }, '🎤', h('span', { class: 'lbl' }, ' Lecture'));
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
