/* AI Networking Congestion Control course: why AI traffic congests, queues and buffers, lossy vs lossless,
   PFC, ECN, DCQCN, delay/telemetry-based control, load balancing, plus simulators (incast, DCQCN fairness),
   PFC-headroom and ECMP-collision calculators, InfiniBand / Spectrum-X / Ultra Ethernet, the CPO link and a
   debug playbook. Simulations are simplified illustrative models (badged "estimate"). Uses js/course-engine.js. */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, B = C.badge, CE = C.course;
  const K = CE.K;
  const { R, T, L, P, O, cap, along } = CE.svg;
  const fx = CE.fact;

  C.addGlossary({
    'Incast': { full: 'Incast', def: 'Many senders transmit to one receiver at the same time, so their combined rate exceeds the receiver\'s link and a queue builds at the last switch port.', cat: 'network' },
    'CNP': { full: 'Congestion Notification Packet', def: 'In RoCEv2, a packet the receiver NIC sends back to the sender when it sees ECN-marked (CE) packets; it triggers a rate cut (DCQCN).', cat: 'network' },
    'Head-of-line blocking': { full: 'Head-of-line (HOL) blocking', def: 'Packets that could go somewhere free are stuck behind packets waiting for a congested destination, e.g. when PFC pauses a whole priority.', cat: 'network' },
    'Congestion spreading': { full: 'Congestion spreading (tree saturation)', def: 'Back-pressure (PFC pauses or exhausted credits) propagates from a hot spot upstream through the fabric and slows unrelated "victim" flows.', cat: 'network' },
    'PFC headroom': { full: 'PFC headroom', def: 'Buffer reserved per lossless port/priority to absorb the data still arriving after a PAUSE is sent (cable round trip, frames in flight, reaction time).', cat: 'network' },
    'PFC deadlock': { full: 'PFC deadlock', def: 'A cycle of switches each pausing the next, so no queue can ever drain; avoided by loop-free routing and PFC watchdogs.', cat: 'network' },
    'PFC watchdog': { full: 'PFC watchdog', def: 'A switch feature that detects a queue paused for too long (a "pause storm") and temporarily drops or ignores pauses to break the stall.', cat: 'network' },
    'BDP': { full: 'Bandwidth-delay product', def: 'Link rate × round-trip time: the amount of data "in flight" needed to keep a link full, and a reference size for buffers and windows.', cat: 'network' },
    'WRED': { full: 'Weighted Random Early Detection', def: 'Queue-management scheme that marks (ECN) or drops packets with a probability that rises between a low threshold (Kmin) and a high threshold (Kmax).', cat: 'network' },
    'HPCC': { full: 'High Precision Congestion Control', def: 'Congestion control that uses in-band network telemetry (queue length, link load at each hop) to set sender rates precisely.', cat: 'network' },
    'INT': { full: 'In-band Network Telemetry', def: 'Switches write measurements (queue depth, timestamps, link utilization) into packets as they pass, so endpoints or collectors see the path state.', cat: 'network' },
    'Swift': { full: 'Swift congestion control', def: 'Delay-based data-center congestion control: senders adjust their window to keep measured delay near a target.', cat: 'network' },
    'Packet spraying': { full: 'Packet spraying', def: 'Sending the packets of one flow over many paths to balance load perfectly; the receiver (NIC) must handle out-of-order arrival.', cat: 'network' },
    'Flowlet': { full: 'Flowlet switching', def: 'Re-choosing a flow\'s path only at gaps in its traffic long enough that packets cannot be reordered.', cat: 'network' },
    'Adaptive routing': { full: 'Adaptive routing', def: 'The switch picks the output port per packet (or flowlet) based on current queue load instead of a fixed hash.', cat: 'network' },
    'Credit-based flow control': { full: 'Credit-based flow control', def: 'The receiver tells the sender how much buffer space it has (credits); the sender transmits only with credit, so buffers never overflow. Used by InfiniBand.', cat: 'network' },
    'FECN / BECN': { full: 'Forward / Backward Explicit Congestion Notification', def: 'InfiniBand congestion signals: the switch marks FECN on congested packets, the receiver returns BECN, and the sender throttles.', cat: 'network' },
    'Packet trimming': { full: 'Packet trimming', def: 'Instead of dropping a packet at a full queue, the switch cuts off its payload and forwards only the header, so the receiver learns about the loss immediately (Ultra Ethernet).', cat: 'network' },
    'Victim flow': { full: 'Victim flow', def: 'A flow that is not causing congestion but is slowed by it, e.g. paused by PFC because it shares a port with a congested flow.', cat: 'network' },
    'Tail latency': { full: 'Tail latency', def: 'The slowest few percent of completion times (e.g. the 99th percentile); in synchronized AI jobs the slowest flow sets the pace.', cat: 'network' },
    'Elephant flow': { full: 'Elephant flow', def: 'A long, high-bandwidth flow; AI training creates few, very large flows, which hash-based load balancing handles poorly.', cat: 'network' },
    'ECMP': { full: 'Equal-Cost Multi-Path', def: 'Spreading flows over several equally short paths by hashing packet header fields; each flow stays on one path.', cat: 'network' }
  });

  function dots(g, n, col, r) { const a = []; for (let k = 0; k < n; k++) a.push(O(g, -9, -9, r || 4, { fill: col })); return a; }
  function lines(g, x, y, arr, o, dy) { arr.forEach((s, i) => T(g, x, y + i * (dy || 20), s, Object.assign({ 'font-size': 12.6 }, o || {}))); }
  function foot(g, arr) { R(g, 30, 482, 940, 103, { fill: K.panel, stroke: K.line, rx: 10 }); lines(g, 50, 508, arr, { 'font-size': 12.4 }, 23); }
  function box(g, x, y, w, hh, c, a, b2) { const r = R(g, x, y, w, hh, { fill: K.panel, stroke: c, 'stroke-width': 2, rx: 9 }); T(g, x + w / 2, y + (b2 ? hh / 2 - 3 : hh / 2 + 5), a, { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: c }); if (b2) T(g, x + w / 2, y + hh / 2 + 15, b2, { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted }); return r; }
  const cards = arr => h('div', { class: 'af-nets', html: arr.map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') });
  const table = (hd, rows) => h('table', { class: 'table', html: '<tr>' + hd.map(x => '<th>' + x + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map((x, i) => '<td>' + (i ? x : '<b>' + x + '</b>') + '</td>').join('') + '</tr>').join('') });
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ================================================================ level scenes
  function sWhy(g) {
    cap(g, 30, 34, 'AI TRAFFIC: FEW GIANT FLOWS, ALL AT ONCE, AND THE SLOWEST ONE WINS', K.text);
    const sx = i => 66 + i * 56;
    for (let i = 0; i < 8; i++) box(g, sx(i) - 24, 60, 48, 40, K.acc, 'GPU', '');
    const sw = box(g, 210, 180, 200, 56, K.data, 'Leaf switch', 'one output port to GPU X');
    box(g, 270, 320, 80, 44, K.optic, 'GPU X', '');
    const qb = R(g, 445, 190, 26, 120, { fill: '#0d1218', stroke: K.line, rx: 4 }); const qf = R(g, 447, 308, 22, 0, { fill: K.warn, rx: 3 }); T(g, 458, 330, 'queue', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted }); void qb;
    const pk = []; for (let i = 0; i < 8; i++) pk.push(dots(g, 2, K.data, 4));
    const out = dots(g, 3, K.optic, 4);
    R(g, 520, 56, 450, 196, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 536, 82, 'CLOUD TRAFFIC VS AI TRAFFIC', K.text);
    [['many small, independent flows', 'few, huge flows (elephants)'], ['random timing: averages out', 'synchronized: everyone sends at once'], ['high entropy: hashing spreads it', 'low entropy: hashing collides'], ['one slow request is fine', 'the slowest flow stalls all GPUs']].forEach(([a, b2], i) => { T(g, 536, 112 + i * 34, a, { 'font-size': 12, fill: K.muted }); T(g, 760, 112 + i * 34, b2, { 'font-size': 12, fill: K.acc }); });
    R(g, 520, 266, 450, 200, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 536, 290, 'ONE TRAINING STEP (8 GPUs)', K.muted);
    const bars = []; for (let i = 0; i < 8; i++) { R(g, 600, 304 + i * 18, 150, 13, { fill: '#2b3a12', rx: 2 }); bars.push(R(g, 750, 304 + i * 18, 40, 13, { fill: K.data, rx: 2 })); T(g, 590, 315 + i * 18, 'GPU ' + i, { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted }); }
    T(g, 675, 456, 'compute', { 'text-anchor': 'middle', 'font-size': 11, fill: K.acc }); const commT = T(g, 800, 456, 'communication', { 'font-size': 11, fill: K.data });
    const wall = L(g, 900, 300, 900, 446, { stroke: K.bad, 'stroke-width': 2, 'stroke-dasharray': '4 3' }); const wallT = T(g, 905, 298, '', { 'font-size': 10.5, fill: K.bad });
    R(g, 40, 380, 460, 86, { fill: '#0d1218', stroke: K.line, rx: 10 });
    const incT = T(g, 56, 406, '', { 'font-size': 13, 'font-weight': 700 });
    lines(g, 56, 430, ['8 senders × 400 Gb/s into one 400 Gb/s port: 8× oversubscribed', 'for the length of the burst. The queue grows by 7 × 50 GB/s.'], { 'font-size': 11.8 }, 19);
    foot(g, ['Congestion happens when more data arrives at a port than it can send. In AI training and inference, GPUs exchange data in lock-step collectives', '(all-reduce, all-to-all), so many large flows start at the same moment and often target the same port: incast. Every GPU waits for the slowest', 'transfer, so the network is judged by its worst case (tail latency), not its average. Congestion control decides how fast each sender may go.']);
    return { hot: [{ x: 440, y: 184, w: 36, h: 130, target: 'cc-queue', label: 'Inside the queue', below: true }], update(t) {
      const ph = (t % 4) / 4; const burst = ph < 0.5;
      pk.forEach((d, i) => d.forEach((dd, k) => { if (!burst) { dd.setAttribute('cx', -9); return; } const p = along([[sx(i), 100], [310, 180]], ((t * 0.9) + k / 2 + i * 0.05) % 1); dd.setAttribute('cx', p[0]); dd.setAttribute('cy', p[1]); }));
      out.forEach((d, k) => { const p = along([[310, 236], [310, 320]], ((t * 0.9) + k / 3) % 1); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); });
      const q = burst ? ph / 0.5 : Math.max(0, 1 - (ph - 0.5) / 0.15); qf.setAttribute('height', 116 * q); qf.setAttribute('y', 308 - 116 * q); qf.setAttribute('fill', q > 0.8 ? K.bad : K.warn); sw.setAttribute('fill', q > 0.8 ? '#2a1416' : K.panel);
      incT.textContent = burst ? 'Incast burst: queue growing' : q > 0 ? 'Burst over: queue draining' : 'Idle: next collective soon'; incT.setAttribute('fill', burst ? K.warn : K.acc);
      const slow = Math.floor(t / 4) % 8; let mx = 0; bars.forEach((b2, i) => { const w = 40 + (i === slow ? 70 : (i * 13) % 20); b2.setAttribute('width', w); b2.setAttribute('fill', i === slow ? K.bad : K.data); mx = Math.max(mx, 750 + w); });
      wall.setAttribute('x1', mx); wall.setAttribute('x2', mx); wallT.setAttribute('x', mx - 60); wallT.textContent = 'everyone waits'; void commT;
    } };
  }

  function sQueue(g) {
    cap(g, 30, 34, 'A QUEUE IS A BUCKET: IT FILLS WHEN IN > OUT, AND EVERY BYTE IN IT IS DELAY', K.text);
    R(g, 40, 60, 300, 300, { fill: '#05080b', stroke: K.line, rx: 10 });
    T(g, 60, 84, 'arrivals', { 'font-size': 12, fill: K.data }); const inT = T(g, 60, 104, '', { 'font-size': 13, 'font-weight': 700, fill: K.data });
    P(g, 'M120 140 L120 320 L260 320 L260 140', { stroke: K.muted, 'stroke-width': 3, fill: 'none' }); const lvl = R(g, 122, 318, 136, 0, { fill: K.warn, opacity: 0.8 });
    T(g, 280, 300, 'out: link rate C', { 'font-size': 11.5, fill: K.acc }); const qT = T(g, 60, 126, '', { 'font-size': 12.5, 'font-weight': 700 });
    R(g, 360, 60, 610, 300, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, 376, 84, 'queue depth over time (arrival rate swings above and below the link rate)', { 'font-size': 12, fill: K.text, 'font-weight': 700 });
    L(g, 400, 330, 950, 330, { stroke: K.muted }); L(g, 400, 100, 400, 330, { stroke: K.muted }); T(g, 392, 334, '0', { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted });
    const curve = P(g, '', { stroke: K.warn, 'stroke-width': 2.5 }), rate = P(g, '', { stroke: K.data, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }); T(g, 940, 116, 'queue', { 'text-anchor': 'end', 'font-size': 11, fill: K.warn }); T(g, 940, 132, 'arrival rate / C', { 'text-anchor': 'end', 'font-size': 11, fill: K.data });
    L(g, 400, 215, 950, 215, { stroke: K.acc, 'stroke-dasharray': '3 3' }); T(g, 404, 210, 'rate = C', { 'font-size': 10.5, fill: K.acc });
    R(g, 40, 374, 930, 96, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 56, 398, 'THREE NUMBERS TO REMEMBER', K.text);
    lines(g, 56, 424, ['Queue delay = queue ÷ link rate: 1 MB waiting at 400 Gb/s (50 GB/s) adds 20 µs, as much as several switch hops plus cables.', 'Bandwidth-delay product = rate × RTT: 400 Gb/s × 10 µs = 500 KB in flight to keep the link full; senders need at least this much window.', 'Switch buffers are small: tens to hundreds of MB shared by all ports, i.e. only a few µs to ~1 ms of traffic per port.'], { 'font-size': 12 }, 20);
    foot(g, ['A switch port is a bucket with a hole of fixed size (the link rate). If data arrives faster than the hole lets it out, the level rises: that is the', 'queue. A queue absorbs short bursts (good) but every byte in it adds delay for everything behind it (bad), and when the bucket is full, something', 'must give: drop packets, or tell the senders to stop. Congestion control is the art of keeping queues short but never empty.']);
    const N = 110; const hist = []; let simT = -11, qv = 0.3;
    return { hot: [{ x: 116, y: 136, w: 148, h: 188, target: 'cc-loss', label: 'When the bucket is full', below: true }], update(t) {
      while (simT < t) { simT += 0.1; const rr = 1 + 0.6 * Math.sin(simT * 1.3) + 0.25 * Math.sin(simT * 3.1); qv = Math.max(0, Math.min(1, qv + (rr - 1) * 0.08)); hist.push([rr, qv]); if (hist.length > N) hist.shift(); }
      if (!hist.length) return; const r = hist[hist.length - 1][0]; const qs = hist.map(x => x[1]); const ql = qs[qs.length - 1];
      lvl.setAttribute('height', 176 * ql); lvl.setAttribute('y', 318 - 176 * ql); lvl.setAttribute('fill', ql > 0.85 ? K.bad : K.warn);
      inT.textContent = (r * 400).toFixed(0) + ' Gb/s in vs 400 Gb/s out'; qT.textContent = 'queue ' + (ql * 4).toFixed(1) + ' MB → +' + (ql * 80).toFixed(0) + ' µs delay';
      curve.setAttribute('d', qs.map((x, i) => (i ? 'L' : 'M') + (400 + i * 5).toFixed(1) + ' ' + (330 - x * 220).toFixed(1)).join(' '));
      rate.setAttribute('d', hist.map((x, i) => (i ? 'L' : 'M') + (400 + i * 5).toFixed(1) + ' ' + (330 - Math.min(2, x[0]) / 2 * 230).toFixed(1)).join(' '));
    } };
  }

  function sLoss(g) {
    cap(g, 30, 34, 'WHEN THE BUFFER IS FULL: DROP (LOSSY) OR PAUSE (LOSSLESS)', K.text);
    [[56, 'Lossy Ethernet (classic TCP)', K.bad, 196], [262, 'Lossless class (RoCE with PFC) / InfiniBand credits', K.ctrl, 212]].forEach(([y, n, c, hh]) => { R(g, 40, y, 930, hh, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, 56, y + 26, n, { 'font-size': 14, 'font-weight': 700, fill: c }); });
    box(g, 60, 110, 120, 60, K.acc, 'Sender', ''); const sw1 = box(g, 420, 110, 160, 60, K.data, 'Switch', 'buffer full'); box(g, 820, 110, 120, 60, K.acc, 'Receiver', '');
    L(g, 180, 140, 420, 140, { stroke: K.muted }); L(g, 580, 140, 820, 140, { stroke: K.muted });
    const dA = dots(g, 4, K.data, 5); const x1 = T(g, 470, 205, '', { 'font-size': 22, fill: K.bad, 'font-weight': 700 });
    const lostT = T(g, 60, 240, '', { 'font-size': 12.5 });
    box(g, 60, 310, 120, 60, K.acc, 'Sender', ''); const sw2 = box(g, 420, 310, 160, 60, K.data, 'Switch', 'buffer nearly full'); box(g, 820, 310, 120, 60, K.acc, 'Receiver', '');
    L(g, 180, 340, 420, 340, { stroke: K.muted }); L(g, 580, 340, 820, 340, { stroke: K.muted });
    const dB = dots(g, 4, K.data, 5); const pz = T(g, 300, 328, '', { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: K.ctrl }); const pzA = P(g, 'M410 332 L190 332', { stroke: K.ctrl, 'stroke-width': 3, 'marker-end': '' });
    const lsT = T(g, 60, 440, '', { 'font-size': 12.5 });
    foot(g, ['Classic Ethernet drops packets at a full buffer; TCP notices the gap and resends, at the cost of a timeout (≈ms in many stacks). RDMA (RoCE) was', 'designed for InfiniBand\'s lossless links: a single drop can trigger "go-back-N", resending a whole window. So AI Ethernet makes one traffic class', 'lossless with PFC: a nearly-full switch tells its neighbour to pause. No loss, but pauses have side effects (next step).']);
    return { hot: [{ x: 416, y: 306, w: 168, h: 68, target: 'cc-pfc', label: 'How PFC pause works', below: true }], update(t) {
      const ph = (t % 3) / 3;
      dA.forEach((d, k) => { const u = (ph + k / 4) % 1; const p = along([[180, 140], [420, 140], [580, 140], [820, 140]], u); const drop = u > 0.33 && u < 0.36 && k % 2 === 0; if (k % 2 === 0 && u > 0.33) { d.setAttribute('cx', 500); d.setAttribute('cy', 190 + (u - 0.33) * 60); d.setAttribute('fill', K.bad); d.setAttribute('opacity', Math.max(0, 1 - (u - 0.33) * 3)); } else { d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); d.setAttribute('fill', K.data); d.setAttribute('opacity', 1); } void drop; });
      x1.textContent = '✕ drop'; lostT.textContent = 'Half the packets are lost → sender times out → resends (TCP) or resends the whole window (RoCE go-back-N). Big tail latency.';
      const paused = ph > 0.4 && ph < 0.8; pz.textContent = paused ? '⏸ PAUSE (priority 3)' : ''; pzA.setAttribute('opacity', paused ? 1 : 0); sw1.setAttribute('fill', '#2a1416'); sw2.setAttribute('fill', paused ? '#1f1830' : K.panel);
      dB.forEach((d, k) => { const u = paused ? Math.min((ph * 0.9 + k / 4) % 1, 0.3) : (ph + k / 4) % 1; const p = along([[180, 340], [420, 340], [580, 340], [820, 340]], u); d.setAttribute('cx', paused && u < 0.33 ? 180 + k * 40 : p[0]); d.setAttribute('cy', p[1]); });
      lsT.textContent = paused ? 'Sender stops this traffic class for a moment: no packet is lost, the queue drains, then traffic resumes.' : 'Traffic flows; the switch watches its queue against the pause (Xoff) threshold.';
    } };
  }

  function sPfc(g) {
    cap(g, 30, 34, 'PFC: PAUSES PROPAGATE UPSTREAM AND STALL INNOCENT "VICTIM" FLOWS', K.text);
    const nodes = [[90, 140, 'Sender A', K.acc], [90, 300, 'Sender V', K.acc], [330, 220, 'Leaf 1', K.data], [560, 220, 'Spine', K.data], [790, 140, 'Leaf 2', K.data], [790, 330, 'Leaf 3', K.data]];
    const bx = nodes.map(([x, y, n, c]) => box(g, x - 60, y - 28, 120, 56, c, n, ''));
    box(g, 900, 108, 70, 40, K.optic, 'GPU X', ''); box(g, 900, 300, 70, 40, K.acc, 'GPU Y', '');
    [[150, 140, 270, 210], [150, 300, 270, 232], [390, 220, 500, 220], [620, 212, 730, 150], [620, 230, 730, 320], [850, 140, 900, 128], [850, 330, 900, 320]].forEach(([a, b2, c, d]) => L(g, a, b2, c, d, { stroke: K.muted, 'stroke-width': 2 }));
    T(g, 935, 166, 'incast here', { 'text-anchor': 'middle', 'font-size': 11, fill: K.bad });
    const fA = dots(g, 3, K.optic, 5), fV = dots(g, 3, K.acc, 5);
    const pauses = [[730, 140, 620, 214], [500, 220, 390, 220], [270, 212, 150, 142], [270, 228, 150, 298]].map(([a, b2, c, d]) => P(g, 'M' + a + ' ' + (b2 - 14) + ' L' + c + ' ' + (d - 14), { stroke: K.ctrl, 'stroke-width': 3, opacity: 0 }));
    const st = T(g, 40, 400, '', { 'font-size': 13.5, 'font-weight': 700 }); const st2 = T(g, 40, 424, '', { 'font-size': 12.2 });
    lines(g, 40, 450, ['PFC pauses a whole priority on a link, not one flow. Victim V goes to an idle GPU Y, but shares the paused links, so it stops too.'], { 'font-size': 12, fill: K.muted });
    foot(g, ['PFC (IEEE 802.1Qbb) is a per-priority "stop" signal between neighbours. When Leaf 2\'s queue for GPU X passes the Xoff threshold it pauses the', 'spine; the spine fills and pauses Leaf 1; Leaf 1 pauses both senders. That is congestion spreading and head-of-line blocking. In rare cyclic cases', 'pauses form a loop that never clears (deadlock). Hence the rule: PFC is a safety net, and ECN-based congestion control must act first.']);
    return { hot: [{ x: 726, y: 108, w: 128, h: 64, target: 'cc-ecn', label: 'Early warning: ECN', below: false }], update(t) {
      const ph = (t % 8) / 8; const lvl = Math.min(4, Math.floor(ph * 8)); const k = Math.max(0, lvl - 1);
      pauses.forEach((p, i) => p.setAttribute('opacity', i < k || (i === 3 && k >= 3) ? 1 : 0));
      const stalledA = k >= 3, stalledV = k >= 3;
      fA.forEach((d, j) => { const u = stalledA ? 0.05 * j : ((t * 0.5 + j / 3) % 1); const p = along([[150, 140], [270, 210], [390, 220], [500, 220], [620, 212], [730, 150], [850, 140], [900, 128]], u); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); });
      fV.forEach((d, j) => { const u = stalledV ? 0.05 * j : ((t * 0.5 + j / 3 + 0.15) % 1); const p = along([[150, 300], [270, 232], [390, 220], [500, 220], [620, 230], [730, 320], [850, 330], [900, 320]], u); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); });
      bx.forEach((b2, i) => b2.setAttribute('fill', (i === 4 && lvl >= 1) || (i === 3 && k >= 1) || (i === 2 && k >= 2) || (i < 2 && k >= 3) ? '#1f1830' : K.panel));
      st.textContent = ['1. Incast at Leaf 2 → GPU X: queue rising', '2. Leaf 2 pauses the spine', '3. Spine fills, pauses Leaf 1', '4. Leaf 1 pauses BOTH senders: victim V stalls', '4. Leaf 1 pauses BOTH senders: victim V stalls'][lvl]; st.setAttribute('fill', k >= 3 ? K.bad : K.ctrl);
      st2.textContent = k >= 3 ? 'GPU Y sits idle although its own path is free: head-of-line blocking.' : 'Back-pressure travels one hop upstream at a time.';
    } };
  }

  function sEcn(g) {
    cap(g, 30, 34, 'ECN: MARK PACKETS EARLY, WITH A PROBABILITY THAT GROWS WITH THE QUEUE', K.text);
    R(g, 40, 60, 440, 300, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 84, 'SWITCH QUEUE', K.muted);
    R(g, 80, 110, 360, 60, { fill: '#0d1218', stroke: K.muted, rx: 6 }); const qf = R(g, 82, 112, 0, 56, { fill: K.warn, rx: 4 });
    const kx = [[0.2, 'Kmin'], [0.6, 'Kmax'], [0.85, 'Xoff (PFC)']]; kx.forEach(([f, n], i) => { L(g, 82 + f * 356, 100, 82 + f * 356, 180, { stroke: [K.warn, K.bad, K.ctrl][i], 'stroke-dasharray': '4 3', 'stroke-width': 2 }); T(g, 82 + f * 356, 196, n, { 'text-anchor': 'middle', 'font-size': 11, fill: [K.warn, K.bad, K.ctrl][i] }); });
    const pk = []; for (let i = 0; i < 10; i++) pk.push(R(g, -20, 240, 26, 16, { rx: 3, fill: K.data }));
    T(g, 60, 232, 'packets leaving: orange = CE-marked', { 'font-size': 11.5, fill: K.muted }); const pT = T(g, 60, 290, '', { 'font-size': 13, 'font-weight': 700 });
    lines(g, 60, 318, ['The switch only sets 2 bits in the IP header (CE).', 'The receiver NIC echoes it back as a CNP.'], { 'font-size': 12 }, 19);
    R(g, 500, 60, 470, 300, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 516, 84, 'MARKING PROBABILITY (WRED / RED-STYLE)', K.muted);
    const X = f => 560 + f * 380, Y = pp => 320 - pp * 200; L(g, 560, 320, 940, 320, { stroke: K.muted }); L(g, 560, 120, 560, 320, { stroke: K.muted });
    P(g, 'M' + X(0) + ' ' + Y(0) + ' L' + X(0.2) + ' ' + Y(0) + ' L' + X(0.6) + ' ' + Y(0.2) + ' L' + X(0.6) + ' ' + Y(1) + ' L' + X(1) + ' ' + Y(1), { stroke: K.warn, 'stroke-width': 3 });
    T(g, X(0.2), 338, 'Kmin', { 'text-anchor': 'middle', 'font-size': 11, fill: K.warn }); T(g, X(0.6), 338, 'Kmax', { 'text-anchor': 'middle', 'font-size': 11, fill: K.bad }); T(g, 750, 352, 'queue depth →', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted });
    T(g, 552, Y(0.2) + 4, 'Pmax', { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted }); T(g, 552, Y(1) + 4, '1', { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted });
    const mk = O(g, 0, 0, 7, { fill: '#fff' });
    R(g, 40, 374, 930, 96, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 56, 398, 'TUNING THE THRESHOLDS', K.text);
    lines(g, 56, 424, ['Kmin too high → queues (and latency) grow before anyone slows down. Kmin too low → senders back off on harmless bursts and links go idle.', 'Kmax/Pmax set how hard the switch pushes back. All ECN thresholds must sit well below the PFC Xoff point, so ECN acts first and PFC rarely fires.', 'Marking can be done when a packet enters the queue or when it leaves it (dequeue marking gives faster feedback).'], { 'font-size': 12 }, 20);
    foot(g, ['ECN (RFC 3168) is an early warning. Instead of dropping or pausing, the switch marks some packets "congestion experienced" while they keep flowing.', 'Below Kmin nothing is marked; between Kmin and Kmax the probability rises to Pmax; above Kmax every packet is marked. The marks travel to the', 'receiver, which tells the sender (a CNP in RoCE), and the sender slows down. The feedback loop is one round trip long: microseconds.']);
    let pos = 0;
    return { hot: [{ x: 496, y: 56, w: 478, h: 308, target: 'cc-dcqcn', label: 'What the sender does: DCQCN', below: true }], update(t, dt) {
      const f = 0.45 + 0.35 * Math.sin(t * 0.9); qf.setAttribute('width', 356 * f); qf.setAttribute('fill', f > 0.6 ? K.bad : f > 0.2 ? K.warn : K.acc);
      const p = f < 0.2 ? 0 : f < 0.6 ? 0.2 * (f - 0.2) / 0.4 : 1; mk.setAttribute('cx', X(f)); mk.setAttribute('cy', Y(p));
      pT.textContent = 'queue ' + (f * 100).toFixed(0) + ' % → mark probability ' + (p * 100).toFixed(0) + ' %'; pT.setAttribute('fill', p > 0.5 ? K.bad : p > 0 ? K.warn : K.acc);
      pos += (dt || 0.016) * 160; pk.forEach((r, i) => { const x = ((pos + i * 46) % 470) - 20; r.setAttribute('x', 60 + x); const hsh = (Math.sin((Math.floor((pos + i * 46) / 470) * 7 + i) * 99) + 1) / 2; r.setAttribute('fill', hsh < p ? K.optic : K.data); });
    } };
  }

  function dcqcnCurve() { // illustrative single-flow DCQCN rate trace, normalised
    const pts = []; let Rc = 1, Rt = 1, a = 1, st = 0; const g = 1 / 4;
    for (let t = 0; t <= 100; t++) {
      if (t === 12 || t === 16 || t === 55 || t === 59) { Rt = Rc; Rc = Rc * (1 - a / 2); a = (1 - g) * a + g; st = 0; }
      else if (t > 12 && t % 3 === 0) { a = (1 - g) * a; if (st < 5) Rc = (Rt + Rc) / 2; else { Rt = Math.min(1, Rt + 0.04); Rc = (Rt + Rc) / 2; } st++; }
      pts.push(Rc);
    }
    return pts;
  }
  function sDcqcn(g) {
    cap(g, 30, 34, 'DCQCN: THE RoCE CONGESTION-CONTROL LOOP', K.text);
    const rp = box(g, 50, 70, 180, 70, K.acc, 'Sender NIC', 'reaction point: sets rate'); const cp = box(g, 410, 70, 180, 70, K.data, 'Switch', 'congestion point: ECN mark'); const np = box(g, 770, 70, 180, 70, K.optic, 'Receiver NIC', 'notification point: CNP');
    L(g, 230, 100, 410, 100, { stroke: K.data, 'stroke-width': 2 }); L(g, 590, 100, 770, 100, { stroke: K.data, 'stroke-width': 2 }); P(g, 'M860 140 C 860 200, 140 200, 140 140', { stroke: K.optic, 'stroke-width': 2, 'stroke-dasharray': '6 4' }); T(g, 500, 196, 'CNP back to the sender (at most ~1 per 50 µs per flow)', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.optic });
    const d1 = dots(g, 3, K.data, 5); const cnp = O(g, -9, -9, 6, { fill: K.optic }); const mkd = O(g, -9, -9, 6, { fill: K.optic });
    R(g, 40, 220, 600, 250, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 244, 'SENDER RATE OVER TIME (ILLUSTRATIVE)', K.muted);
    const cv = dcqcnCurve(); const X = i => 80 + i * 5.4, Y = r => 440 - r * 170; L(g, 80, 440, 620, 440, { stroke: K.muted }); L(g, 80, 260, 80, 440, { stroke: K.muted }); T(g, 72, Y(1) + 4, 'line', { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted }); T(g, 72, Y(0.5) + 4, '50 %', { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted });
    P(g, cv.map((r, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r).toFixed(1)).join(' '), { stroke: K.acc, 'stroke-width': 2.5 });
    [12, 16, 55, 59].forEach(i => { L(g, X(i), 262, X(i), 440, { stroke: K.optic, 'stroke-dasharray': '2 3' }); }); T(g, X(14), 272, 'CNPs', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.optic });
    T(g, X(25), Y(0.62) - 10, 'fast recovery', { 'font-size': 10.5, fill: K.muted }); T(g, X(36), Y(0.86) - 14, 'additive increase', { 'font-size': 10.5, fill: K.muted });
    const cur = L(g, 80, 260, 80, 440, { stroke: '#fff', 'stroke-width': 1.5 });
    R(g, 660, 220, 310, 250, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 676, 246, 'THE RULES', K.text);
    lines(g, 676, 272, ['On a CNP:', '  target ← current rate', '  rate ← rate × (1 − α/2)', '  α ← (1 − g)·α + g', 'No CNP for a while:', '  α decays (less aggressive)', '  fast recovery: halfway back', '    to the target, 5 times', '  then additive / hyper increase'], { 'font-size': 12, 'font-family': 'var(--mono)' }, 21);
    foot(g, ['DCQCN (data center quantized congestion notification) is the standard rate control in RoCE NICs. The switch marks, the receiver sends a CNP, and', 'the sender cuts its rate in proportion to α, its running estimate of how congested the path is. Without CNPs it climbs back, first quickly toward', 'the old rate, then gradually beyond. Many senders doing this converge to a fair share with short queues. Its timers and gains are tuning knobs.']);
    return { hot: [{ x: 656, y: 216, w: 318, h: 258, target: 'cc-delay', label: 'More precise signals', below: false }], update(t) {
      const u = (t * 0.1) % 1; const i = Math.floor(u * 100); cur.setAttribute('x1', X(i)); cur.setAttribute('x2', X(i));
      d1.forEach((d, k) => { const p = along([[230, 100], [770, 100]], (t * 0.6 + k / 3) % 1); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); });
      const near = [12, 16, 55, 59].some(c => i >= c - 3 && i <= c); const v = near ? (i % 4) / 4 : -1;
      if (v >= 0) { const p = along([[860, 140], [860, 175], [500, 178], [140, 175], [140, 140]], v); cnp.setAttribute('cx', p[0]); cnp.setAttribute('cy', p[1]); mkd.setAttribute('cx', 500); mkd.setAttribute('cy', 100); } else { cnp.setAttribute('cx', -9); mkd.setAttribute('cx', -9); }
      rp.setAttribute('fill', near ? '#2a1d12' : K.panel); cp.setAttribute('fill', near ? '#2a2412' : K.panel); np.setAttribute('fill', near ? '#2a1d12' : K.panel);
    } };
  }

  function sDelay(g) {
    cap(g, 30, 34, 'BETTER SIGNALS: DELAY, IN-BAND TELEMETRY AND RECEIVER CREDITS', K.text);
    const hop = [[80, 'Sender'], [300, 'Switch 1'], [520, 'Switch 2'], [740, 'Switch 3'], [920, 'Receiver']];
    hop.forEach(([x, n], i) => box(g, x - 55, 70, 110, 50, i === 0 || i === 4 ? K.acc : K.data, n, ''));
    for (let i = 0; i < 4; i++) L(g, hop[i][0] + 55, 95, hop[i + 1][0] - 55, 95, { stroke: K.muted, 'stroke-width': 2 });
    const pkt = R(g, 0, 140, 60, 22, { fill: K.data, rx: 4 }); const tags = [0, 1, 2].map(i => R(g, 0, 140, 18, 22, { fill: [K.warn, K.ctrl, K.optic][i], rx: 3, opacity: 0 }));
    T(g, 500, 188, 'each switch appends: queue length · timestamp · bytes sent · link speed (INT)', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted });
    const methods = [['ECN (DCQCN, DCTCP)', '1 bit per packet: "some queue somewhere is above Kmin"', 'simple, standard; coarse, needs tuning', K.warn], ['Delay / RTT (TIMELY, Swift)', 'NIC timestamps measure round-trip time; queueing = RTT − base RTT', 'no switch support needed; noisy at µs scale', K.data], ['In-band telemetry (HPCC, Spectrum-X)', 'switches report exact queue and load per hop', 'precise, fast convergence; needs switch + NIC support', K.acc], ['Receiver credits (UEC RCCC, InfiniBand)', 'receiver grants how much each sender may send', 'prevents incast at the last hop by design', K.ctrl]];
    methods.forEach(([a, b2, c, col], i) => { const y = 214 + i * 64; R(g, 40, y, 930, 56, { fill: K.panel, stroke: col, rx: 8 }); T(g, 56, y + 22, a, { 'font-size': 13.5, 'font-weight': 700, fill: col }); T(g, 380, y + 22, b2, { 'font-size': 12 }); T(g, 380, y + 42, c, { 'font-size': 11.5, fill: K.muted }); });
    foot(g, ['ECN gives one bit of information per packet, so senders must probe and guess. Newer schemes use richer signals: measured delay (the queueing', 'delay itself), exact per-hop queue and load from in-band telemetry, or permission (credits) granted by the receiver. Richer signals let senders jump', 'straight to the right rate, keeping queues near zero while links stay full. Spectrum-X and Ultra Ethernet both move in this direction.']);
    return { hot: [], update(t) {
      const u = (t * 0.25) % 1; const x = 80 + u * 840; pkt.setAttribute('x', x - 30); tags.forEach((r, i) => { const passed = x > hop[i + 1][0]; r.setAttribute('opacity', passed ? 1 : 0); r.setAttribute('x', x - 30 - (i + 1) * 20); });
    } };
  }

  function sLb(g) {
    cap(g, 30, 34, 'LOAD BALANCING: THE BEST CONGESTION CONTROL IS NOT TO CREATE A HOT SPOT', K.text);
    const sp = [0, 1, 2, 3].map(i => box(g, 220 + i * 160, 70, 120, 44, K.data, 'Spine ' + (i + 1), ''));
    box(g, 120, 300, 160, 50, K.acc, 'Leaf A (4 flows)', ''); box(g, 720, 300, 160, 50, K.acc, 'Leaf B', '');
    const up = [0, 1, 2, 3].map(i => L(g, 200, 300, 280 + i * 160, 114, { stroke: K.muted, 'stroke-width': 3 })); [0, 1, 2, 3].forEach(i => L(g, 280 + i * 160, 114, 800, 300, { stroke: '#2b3442', 'stroke-width': 2 }));
    const bars = [0, 1, 2, 3].map(i => R(g, 230 + i * 160, 130, 0, 10, { fill: K.acc, rx: 3 })); const bl = [0, 1, 2, 3].map(i => T(g, 280 + i * 160, 156, '', { 'text-anchor': 'middle', 'font-size': 11 }));
    const fl = [K.optic, K.warn, K.ctrl, K.sense].map(c => dots(g, 3, c, 5));
    const mode = T(g, 40, 390, '', { 'font-size': 14, 'font-weight': 700 }); const md = T(g, 40, 414, '', { 'font-size': 12.4 }); const md2 = T(g, 40, 436, '', { 'font-size': 12.4, fill: K.muted });
    const M = [['ECMP (hash per flow)', 'Each flow is hashed to one spine. With few big flows, two often collide: one link at 200 %, one idle.', 'Simple and in-order, but the colliding flows run at half speed: the whole collective waits for them.', [0, 0, 2, 3]],
      ['Flowlet / adaptive per flow', 'The switch re-picks a path when a flow pauses, or by current load: collisions get fixed over time.', 'Keeps packets in order; reacts only at gaps in the traffic.', [0, 1, 2, 2]],
      ['Packet spraying / per-packet adaptive routing', 'Every packet takes the least-loaded spine: all four links evenly loaded.', 'Needs the receiver NIC to reorder or place out-of-order packets directly (Spectrum-X SuperNIC, UEC).', null]];
    foot(g, ['Most congestion inside a well-built fabric is self-inflicted: hashing sends two elephant flows down the same link while others sit idle. Better', 'load balancing (flowlets, adaptive routing, packet spraying) removes those hot spots before any congestion control is needed. What remains is', 'true incast at the last hop, which only rate control (or receiver credits) can fix. A full-bisection CPO fabric gives the paths; balancing uses them.']);
    return { hot: [], update(t) {
      const k = Math.floor(t / 5) % 3; const m = M[k]; mode.textContent = (k + 1) + '. ' + m[0]; mode.setAttribute('fill', [K.bad, K.warn, K.acc][k]); md.textContent = m[1]; md2.textContent = m[2];
      const load = [0, 0, 0, 0]; const asg = m[3] || [0, 1, 2, 3]; asg.forEach(a => load[a]++);
      fl.forEach((ds, f) => ds.forEach((d, j) => { const path = m[3] ? asg[f] : (f + j + Math.floor(t * 3)) % 4; const p = along([[200, 300], [280 + path * 160, 114], [800, 300]], (t * 0.35 + j / 3 + f * 0.08) % 1); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); }));
      load.forEach((l, i) => { bars[i].setAttribute('width', Math.min(100, l * 50)); bars[i].setAttribute('fill', l > 1 ? K.bad : l === 1 ? K.acc : K.muted); bl[i].textContent = (l * 100) + ' %'; bl[i].setAttribute('fill', l > 1 ? K.bad : K.text); up[i].setAttribute('stroke', l > 1 ? K.bad : l ? K.acc : '#2b3442'); sp[i].setAttribute('fill', l > 1 ? '#2a1416' : K.panel); });
    } };
  }

  const LV = [
    { id: 'cc-why', name: 'Why AI congests', scene: sWhy, title: 'Why AI networks congest', sub: 'Synchronized elephants, incast, and the tyranny of the slowest flow',
      plain: 'AI jobs move data in <b>collectives</b>: every GPU sends large chunks at the same moment, often to the same destinations. When the data arriving at a switch port exceeds its rate (<b>incast</b>), a queue builds. Because every GPU waits for the <b>slowest</b> transfer before computing again, one congested link slows the whole job.',
      body: '<p>Cloud traffic is many small, random flows that average out; AI traffic is a few huge, synchronized flows that collide. That is why AI networks are judged by <b>tail latency</b> and why congestion control and load balancing are core design topics.</p>',
      facts: [['8:1', 'example incast oversubscription', 'est'], ['µs', 'time scale of AI congestion events', 'typ'], ['slowest flow', 'sets the step time', 'typ'], ['all-to-all', 'MoE pattern, incast-heavy', 'typ']],
      cpoTxt: 'A CPO switch removes the optics bottleneck and allows high-radix, fewer-tier fabrics, but congestion is about traffic patterns: the fabric still needs congestion control, and switch telemetry from your product is how it is seen.',
      more: 'Think of a factory where every station must finish before the conveyor moves: the slowest station sets the line speed.', links: [['gpu-course/gp-net', 'GPU course: inference traffic on the fabric']] },
    { id: 'cc-queue', name: 'Queues & buffers', scene: sQueue, title: 'Queues, buffers and delay', sub: 'Queue = Σ(in − out); delay = queue ÷ rate',
      plain: 'A switch port is a bucket with a fixed-size hole: the link rate. If data arrives faster, the level (the <b>queue</b>) rises; every byte in it adds delay for everything behind. 1 MB queued at 400 Gb/s adds <b>20 µs</b>. Buffers are shared and small, so a port can hold only a few µs to ~1 ms of traffic.',
      body: '<p>The <b>bandwidth-delay product</b> (rate × round-trip time) is the data needed in flight to keep a link busy: 400 Gb/s × 10 µs = 500 KB. Good congestion control keeps queues near zero but never lets the link go idle.</p>',
      facts: [['20 µs', '1 MB at 400 Gb/s', 'est'], ['500 KB', 'BDP at 400 Gb/s, 10 µs RTT', 'est'], ['~5 ns/m', 'fiber propagation', 'typ'], ['shared', 'switch buffer across ports', 'typ']],
      cpoTxt: 'Switch buffer size and its sharing policy are part of the switch architecture. CPO doesn\'t change the buffer, but its lower latency per hop and fewer hops reduce RTT, and with it the data in flight that buffers must absorb.',
      more: 'Little\'s law: average queue = arrival rate × average waiting time. It applies to switch queues, GPU memory requests and factory lines alike.', links: [] },
    { id: 'cc-loss', name: 'Lossy vs lossless', scene: sLoss, title: 'When the buffer is full: drop or pause', sub: 'Why RDMA wants a lossless network',
      plain: 'Classic Ethernet <b>drops</b> packets at a full buffer and TCP resends them after noticing, which can take milliseconds. RDMA over Ethernet (RoCE) reacts badly to loss, often resending a whole window. So AI Ethernet usually makes the RDMA traffic class <b>lossless</b>: a nearly full switch tells its neighbour to <b>pause</b>. InfiniBand is lossless by design using credits.',
      body: '<p>Lossless avoids retransmissions but trades them for back-pressure that can spread. Newer transports (Ultra Ethernet, Spectrum-X) are designed to recover from occasional loss quickly, so the network can rely less on pausing.</p>',
      facts: [['~ms', 'typical TCP retransmission timeout', 'est'], ['go-back-N', 'classic RoCE loss recovery', 'typ'], ['credits', 'InfiniBand: never overflow', 'typ'], ['8', 'PFC priorities per link', 'typ']],
      cpoTxt: 'Bit errors on a link also cause packet loss (uncorrectable FEC codewords → bad CRC → drop). On a lossless network those look like congestion-free retransmits: one reason the optical link quality of the CPO switch matters for AI job time.',
      more: 'Lossless does not mean infinitely patient: if a pause lasts too long, a watchdog drops traffic to break the stall.', links: [['net-course/nw-lossless', 'Networking course: lossless Ethernet']] },
    { id: 'cc-pfc', name: 'PFC & its side effects', scene: sPfc, title: 'PFC: the safety net and its side effects', sub: 'Pause frames, headroom, HOL blocking, spreading, deadlock',
      plain: '<b>PFC</b> (Priority Flow Control) lets a switch tell its upstream neighbour "stop sending priority 3" when a queue passes the <b>Xoff</b> threshold, and "resume" below <b>Xon</b>. It pauses a whole priority, not one flow, so innocent <b>victim flows</b> stop too, and pauses can travel upstream through the fabric (<b>congestion spreading</b>). In rare loops, they can deadlock.',
      body: '<p>Each lossless port needs <b>headroom</b> buffer for the data still arriving after the pause is sent. Operators protect against pause storms with <b>PFC watchdogs</b> and avoid deadlocks with loop-free routing. The design goal: ECN-based control acts first, PFC almost never fires.</p>',
      facts: [['802.1Qbb', 'PFC standard (now in 802.1Q)', 'typ'], ['512 bit-times', 'one pause quantum', 'typ'], ['Xoff / Xon', 'pause / resume thresholds', 'typ'], ['watchdog', 'breaks pause storms', 'typ']],
      cpoTxt: 'PFC pause counters per port and priority are key switch telemetry. A port that sends many pauses is congested; a port that receives many is a victim. Your product\'s counters must make that distinction visible.',
      more: 'Credit-based InfiniBand has the same spreading behaviour ("tree saturation"): any lossless network moves the problem upstream instead of dropping.', links: [['dataflow', 'Data-Flow Simulator: PFC vs credits vs lossy']] },
    { id: 'cc-ecn', name: 'ECN marking', scene: sEcn, title: 'ECN: the early warning', sub: 'Kmin, Kmax, Pmax and why ECN must act before PFC',
      plain: 'With <b>ECN</b> the switch doesn\'t drop or pause: it sets a "congestion experienced" mark in some packets\' IP headers. Below <b>Kmin</b> nothing is marked; between Kmin and <b>Kmax</b> the probability rises to <b>Pmax</b>; above Kmax every packet is marked. The receiver reports the marks to the sender, which slows down. All of this happens long before the PFC threshold.',
      body: '<p>Threshold tuning is a trade-off between latency (low queues) and throughput (no idle links). Marking at dequeue gives faster feedback than marking at enqueue.</p>',
      facts: [['RFC 3168', 'ECN standard', 'typ'], ['2 bits', 'ECN field in the IP header', 'typ'], ['Kmin < Kmax < Xoff', 'threshold order', 'typ'], ['1 RTT', 'feedback delay', 'typ']],
      cpoTxt: 'ECN marks per queue are a standard telemetry counter. Healthy fabrics show some marks (the control loop is working) but no pauses and no drops.',
      more: 'DCTCP uses ECN with TCP: the fraction of marked packets tells the sender how much to slow down, keeping queues very short.', links: [] },
    { id: 'cc-dcqcn', name: 'DCQCN', scene: sDcqcn, title: 'DCQCN: RoCE rate control', sub: 'Reaction point, congestion point, notification point',
      plain: '<b>DCQCN</b> is the classic congestion control in RoCE NICs. The <b>switch</b> marks packets (ECN); the <b>receiver NIC</b> sends a <b>CNP</b> back; the <b>sender NIC</b> cuts its rate by a factor that depends on α, its estimate of how congested the path is. When CNPs stop, the sender recovers quickly towards its old rate and then probes higher.',
      body: '<p>Many senders following these rules converge to a fair share with short queues. Its gains (g), timers and increase steps are tuning knobs: aggressive settings react fast but oscillate; gentle ones are stable but slow. Try it in the DCQCN simulator later in the course.</p>',
      facts: [['~50 µs', 'typical min CNP interval per flow', 'est'], ['g = 1/16–1/256', 'α gain range', 'est'], ['5 stages', 'fast recovery', 'typ'], ['2015', 'DCQCN published', 'typ']],
      cpoTxt: 'DCQCN runs in the NICs, but the switch sets the marks. Switch-side ECN configuration and telemetry are part of the switch system\'s defaults, and your validation must show the loop is stable at full load.',
      more: 'Rate-based (DCQCN) vs window-based (TCP, Swift): a rate says "bytes per second", a window says "bytes in flight". Windows limit damage automatically when RTT grows.', links: [] },
    { id: 'cc-delay', name: 'Telemetry-based CC', scene: sDelay, title: 'Better signals: delay, telemetry and credits', sub: 'TIMELY, Swift, HPCC, receiver credits',
      plain: 'ECN gives one bit per packet, so senders must guess. Newer schemes use richer signals: measured <b>delay</b> (Swift, TIMELY), exact per-hop queue and load written into packets by switches (<b>in-band telemetry</b>, used by HPCC and NVIDIA Spectrum-X), or <b>credits</b> granted by the receiver so incast can\'t form at the last hop (InfiniBand, Ultra Ethernet).',
      body: '<p>Better information lets senders go straight to the right rate: short queues and full links at the same time, and faster reaction to sudden bursts. The cost is switch and NIC features working together, which is why these are designed as platforms.</p>',
      facts: [['1 bit', 'ECN signal per packet', 'typ'], ['ns timestamps', 'NIC delay measurement', 'typ'], ['per hop', 'INT queue + load data', 'typ'], ['2019 / 2020', 'HPCC / Swift published', 'typ']],
      cpoTxt: 'Telemetry-based congestion control turns switch telemetry from a monitoring feature into part of the data path. Its accuracy and latency become functional requirements of the switch.',
      more: 'Receiver-driven designs flip the logic: instead of senders pushing and backing off, receivers pull at exactly the rate they can absorb.', links: [] },
    { id: 'cc-lb', name: 'Load balancing', scene: sLb, title: 'Load balancing: ECMP, flowlets, spraying', sub: 'Avoid creating hot spots in the first place',
      plain: '<b>ECMP</b> hashes each flow onto one of several equal paths. With few huge flows, two often land on the same link (one at 200 %, another idle), so those flows run at half speed and the job waits. <b>Flowlet</b> switching and <b>adaptive routing</b> move flows to lighter paths; <b>packet spraying</b> sends every packet on the least-loaded path for near-perfect balance, but the receiver NIC must handle out-of-order packets.',
      body: '<p>With good load balancing, the only congestion left is true incast at the last hop, which rate control or credits handle. Spectrum-X (adaptive routing + SuperNIC reordering), InfiniBand adaptive routing and Ultra Ethernet packet spraying all target this.</p>',
      facts: [['~63 %', 'ECMP links used, N flows on N paths', 'est'], ['per packet', 'spraying granularity', 'typ'], ['reordering', 'handled in the NIC', 'typ'], ['fewer tiers', 'fewer collision points', 'typ']],
      cpoTxt: 'High-radix CPO switches enable flatter fabrics with more parallel paths per tier. Load balancing is what turns that path diversity into usable bandwidth.',
      more: 'Hash polarization: if every switch uses the same hash, flows that collide at one tier collide again at the next. Switches vary hash seeds per tier.', links: [] }
  ];

  // ================================================================ simulator core
  function simulate(c) {
    const dt = c.dt || 0.25, Cb = c.C; // bytes per µs
    const Kmin = c.Kmin, Kmax = c.Kmax, pmax = c.pmax || 0.2, g = c.g || 1 / 16, rai = (c.rai || 0.01) * Cb, cnpI = c.cnpI || 50, tmr = c.tmr || 55, rto = c.rto || 500;
    const xoff = c.xoff, xon = c.xon, B_ = c.B, mode = c.mode, rnd = rng(c.seed || 7);
    const F = c.flows.map(f => ({ start: f.start, rem: f.size, R: Cb, Rt: Cb, a: 1, lastChk: f.start, lastEvt: f.start, lastA: f.start, st: 0, retx: 0, retxAt: 0, done: -1 }));
    const qh = [], dly = Math.max(1, Math.round((c.rtt / 2) / dt));
    let Q = 0, t = 0, paused = false, pausedT = 0, drops = 0, Qmax = 0, delivered = 0, sentTot = 0; const series = []; const every = c.every || 1;
    const Tmax = c.Tmax || 200000; let step = 0;
    while (t < Tmax) {
      const Qd = qh.length >= dly ? qh[qh.length - dly] : 0;
      let act = 0; F.forEach(f => { if (t >= f.start && f.rem > 0) act++; });
      let inb = 0; const sent = new Array(F.length).fill(0);
      F.forEach((f, i) => {
        if (f.retx > 0 && t >= f.retxAt) { f.rem += f.retx; f.retx = 0; }
        if (t < f.start || f.rem <= 0) return;
        let r = mode === 'ideal' ? Cb / Math.max(1, act) : f.R;
        if (paused) r = 0;
        const s = Math.min(f.rem, r * dt); f.rem -= s; sent[i] = s; inb += s;
        if (mode === 'dcqcn') {
          if (t - f.lastChk >= cnpI) {
            f.lastChk = t;
            if (Qd > Kmin) { const p = Qd >= Kmax ? 1 : pmax * (Qd - Kmin) / (Kmax - Kmin); const pk = Math.max(1, f.R * cnpI / 4096); const pm = 1 - Math.pow(1 - p, pk);
              if (rnd() < pm) { f.Rt = f.R; f.R = Math.max(Cb * 0.001, f.R * (1 - f.a / 2)); f.a = (1 - g) * f.a + g; f.st = 0; f.lastEvt = t; f.lastA = t; } }
          }
          if (t - f.lastA >= tmr) { f.a = (1 - g) * f.a; f.lastA = t; }
          if (t - f.lastEvt >= tmr) { if (f.st >= 5) f.Rt = Math.min(Cb, f.Rt + rai); f.R = Math.min(Cb, (f.Rt + f.R) / 2); f.st++; f.lastEvt = t; }
        }
      });
      sentTot += inb; Q += inb; const out = Math.min(Q, Cb * dt); Q -= out; delivered += out;
      if (mode === 'lossy' && Q > B_) { const d = Q - B_; Q = B_; drops += d; if (inb > 0) F.forEach((f, i) => { if (sent[i] > 0) { f.retx += d * sent[i] / inb; f.retxAt = t + rto; } }); }
      if (mode === 'pfc' || mode === 'dcqcn') { if (!paused && Q > xoff) paused = true; else if (paused && Q < xon) paused = false; if (paused) pausedT += dt; }
      Qmax = Math.max(Qmax, Q); qh.push(Q); if (qh.length > dly + 2) qh.shift();
      F.forEach(f => { if (f.done < 0 && t >= f.start && f.rem <= 0 && f.retx <= 0) f.done = t + Q / Cb; });
      if (step % every === 0) series.push([t, Q, paused, F.map(f => (t >= f.start && f.rem > 0) ? (mode === 'ideal' ? Cb / Math.max(1, act) : f.R) : 0)]);
      t += dt; step++;
      if (!c.infinite && F.every(f => f.rem <= 0 && f.retx <= 0) && Q <= 0) break;
    }
    return { t, Qmax, drops, pausedT, series, F, delivered };
  }
  function chart(series, o) {
    const W = 640, H = o.H || 220, tmax = o.tmax || series[series.length - 1][0] || 1, ymax = o.ymax;
    const X = t => 50 + t / tmax * (W - 70), Y = v => H - 28 - Math.min(1, v / ymax) * (H - 50);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;background:#05070a;border:1px solid var(--line);border-radius:10px">';
    s += '<line x1="50" x2="' + (W - 20) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#3b4656"/><line x1="50" x2="50" y1="20" y2="' + Y(0) + '" stroke="#3b4656"/>';
    s += '<text x="46" y="' + (Y(ymax) + 4) + '" text-anchor="end" fill="#8a99ad" font-size="10">' + o.yl + '</text><text x="46" y="' + (Y(0) + 4) + '" text-anchor="end" fill="#8a99ad" font-size="10">0</text>';
    s += '<text x="' + (W - 20) + '" y="' + (H - 8) + '" text-anchor="end" fill="#8a99ad" font-size="10">' + tmax.toFixed(0) + ' µs</text><text x="50" y="' + (H - 8) + '" fill="#8a99ad" font-size="10">0</text>';
    (o.hl || []).forEach(([v, lbl, c]) => { if (v <= ymax) s += '<line x1="50" x2="' + (W - 20) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + c + '" stroke-dasharray="4 3"/><text x="' + (W - 22) + '" y="' + (Y(v) - 4) + '" text-anchor="end" fill="' + c + '" font-size="10">' + lbl + '</text>'; });
    if (o.pause) { let x0 = null; series.forEach(([t, , pz], i) => { if (pz && x0 === null) x0 = t; if ((!pz || i === series.length - 1) && x0 !== null) { s += '<rect x="' + X(x0) + '" y="20" width="' + Math.max(1, X(t) - X(x0)) + '" height="' + (Y(0) - 20) + '" fill="#a78bfa" opacity=".18"/>'; x0 = null; } }); }
    o.lines.forEach(([fn, c, w]) => { s += '<path d="' + series.map((r, i) => (i ? 'L' : 'M') + X(r[0]).toFixed(1) + ' ' + Y(fn(r)).toFixed(1)).join(' ') + '" stroke="' + c + '" stroke-width="' + (w || 2) + '" fill="none"/>'; });
    return s + '</svg>';
  }
  function modeBar(p, modes, init, onChange) {
    let cur = init; const bar = h('div', { class: 'seg', style: 'display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px' });
    modes.forEach(([k, l]) => { const b2 = h('button', { class: 'btn' + (k === cur ? ' primary' : ''), onclick: () => { cur = k; [...bar.children].forEach(x => x.classList.toggle('primary', x === b2)); onChange(); } }, l); bar.appendChild(b2); });
    p.appendChild(bar); return () => cur;
  }

  // ================================================================ pages
  function incastPage(p) {
    const MODES = [['lossy', 'No CC, lossy (drop + retransmit)'], ['pfc', 'PFC only (lossless)'], ['dcqcn', 'ECN + DCQCN (+ PFC backstop)'], ['ideal', 'Ideal: receiver credits']];
    let inputs; const mode = modeBar(p, MODES, 'dcqcn', () => inputs.n[0].dispatchEvent(new Event('input')));
    inputs = CE.sliders(p, 'Incast simulator: N senders → one port', [['n', 'Senders', 2, 64, 1, 16, ''], ['kb', 'Data per sender', 64, 4096, 64, 1024, 'KB'], ['gb', 'Link rate (all links)', 100, 800, 100, 400, 'Gb/s'], ['buf', 'Buffer for this port', 1, 32, 1, 8, 'MB'], ['rtt', 'Base round-trip time', 2, 20, 1, 8, 'µs']], (v, el) => {
      const Cb = v.gb * 125, Bb = v.buf * 1e6, m = mode();
      const r = simulate({ C: Cb, mode: m, B: Bb, xoff: 0.85 * Bb, xon: 0.7 * Bb, Kmin: 0.05 * Bb, Kmax: 0.25 * Bb, pmax: 0.2, g: 1 / 16, rai: 0.01, rtt: v.rtt, rto: 500, flows: Array.from({ length: v.n }, () => ({ start: 0, size: v.kb * 1024 })), every: 4 });
      const ideal = v.n * v.kb * 1024 / Cb; const slow = r.t / ideal;
      el.innerHTML = '<div class="af-out">' + fx(r.t.toFixed(0) + ' µs', 'all data delivered', 'est') + fx(slow.toFixed(2) + '×', 'vs ideal (' + ideal.toFixed(0) + ' µs)', 'est') + fx((r.Qmax / 1e6).toFixed(2) + ' MB', 'peak queue (' + (r.Qmax / Cb).toFixed(0) + ' µs delay)', 'est') + fx(m === 'lossy' ? (r.drops / 1e6).toFixed(2) + ' MB' : (r.pausedT / r.t * 100).toFixed(0) + ' %', m === 'lossy' ? 'dropped and resent' : 'time upstream paused (victims stall)', 'est') + '</div>' +
        chart(r.series, { ymax: Bb, yl: v.buf + ' MB', pause: m === 'pfc' || m === 'dcqcn', hl: m === 'dcqcn' ? [[0.05 * Bb, 'Kmin', '#f5b301'], [0.25 * Bb, 'Kmax', '#ff4d5e'], [0.85 * Bb, 'Xoff', '#a78bfa']] : m === 'pfc' ? [[0.85 * Bb, 'Xoff', '#a78bfa']] : m === 'lossy' ? [[Bb, 'buffer full', '#ff4d5e']] : [], lines: [[x => x[1], '#f5b301', 2.5]] }) +
        '<p class="muted" style="font-size:12px;margin:6px 0">Orange: queue depth. Purple bands: PFC pause active.</p>' +
        '<div class="callout' + (slow > 1.5 || r.pausedT / r.t > 0.2 ? ' warn' : '') + '">' + ({ lossy: r.drops > 0 ? 'The buffer overflowed: dropped data waits for a retransmission timeout (500 µs here), so completion stretches far beyond ideal. This is why RDMA avoids loss.' : 'The burst fit in the buffer: no drops this time. Increase senders or data to see overflow.', pfc: r.pausedT > 0 ? 'No loss, and the transfer finishes near ideal, but upstream links were paused ' + (r.pausedT / r.t * 100).toFixed(0) + ' % of the time: every other flow sharing those links (victims) stalled too, and the queue sat near Xoff, adding ' + (r.Qmax / Cb).toFixed(0) + ' µs of delay.' : 'The burst fit below Xoff: no pauses needed.', dcqcn: r.pausedT / r.t > 0.1 ? 'The burst is over before DCQCN can react: each sender needs several 50 µs CNP rounds to cut its rate from line rate to 1/' + v.n + ', so PFC still does most of the work (' + (r.pausedT / r.t * 100).toFixed(0) + ' % paused). Try more data per sender: the control loop then takes over and pausing drops. This is why faster signals (telemetry, credits) matter for incast.' : 'Senders slowed down after ECN feedback, so the queue settles near the marking thresholds and PFC rarely fires: the control loop, not the safety net, is doing the work.', ideal: 'With receiver-granted credits every sender gets exactly its share from the start: almost no queue and ideal completion. This is the goal of receiver-driven schemes (InfiniBand credits, UEC receiver credits).' })[m] + '</div>';
    }, 'Simplified fluid model with 0.25 µs steps: Kmin/Kmax at 5 %/25 % of the buffer, Xoff 85 %, DCQCN g = 1/16, 1 % additive increase, 50 µs CNP interval ' + B('est') + '.');
  }

  function fairPage(p) {
    CE.sliders(p, 'DCQCN tuning: flows joining one 400 Gb/s bottleneck', [['n', 'Flows (one joins every 300 µs)', 2, 6, 1, 4, ''], ['gk', 'α gain g = 1/2^k, k =', 1, 8, 1, 4, ''], ['rai', 'Additive increase step', 0.2, 10, 0.2, 2, '% of line'], ['kmin', 'Kmin', 20, 1000, 20, 200, 'KB'], ['kmax', 'Kmax', 100, 3000, 50, 1000, 'KB'], ['cnp', 'CNP interval', 5, 100, 5, 50, 'µs']], (v, el) => {
      const Cb = 400 * 125, T_ = 300 * v.n + 1500;
      const r = simulate({ C: Cb, mode: 'dcqcn', B: 16e6, xoff: 12e6, xon: 10e6, Kmin: v.kmin * 1024, Kmax: Math.max(v.kmax, v.kmin + 50) * 1024, pmax: 0.2, g: 1 / Math.pow(2, v.gk), rai: v.rai / 100, cnpI: v.cnp, rtt: 8, infinite: true, Tmax: T_, flows: Array.from({ length: v.n }, (_, i) => ({ start: i * 300, size: Infinity })), every: 8 });
      const tail = r.series.filter(x => x[0] > T_ - 1000); const avg = Array.from({ length: v.n }, (_, i) => tail.reduce((a, x) => a + x[3][i], 0) / tail.length);
      const sum = avg.reduce((a, b2) => a + b2, 0), jain = sum * sum / (v.n * avg.reduce((a, b2) => a + b2 * b2, 0)); const util = Math.min(1, tail.reduce((a, x) => a + x[3].reduce((s, y) => s + y, 0), 0) / tail.length / Cb); const qa = tail.reduce((a, x) => a + x[1], 0) / tail.length;
      const cols = ['#76b900', '#22d3ee', '#a78bfa', '#f5b301', '#ff6b3d', '#f472b6'];
      el.innerHTML = '<div class="af-out">' + fx(jain.toFixed(3), 'Jain fairness (1 = perfect)', 'est') + fx((util * 100).toFixed(0) + ' %', 'offered load vs link (last 1 ms)', 'est') + fx((qa / 1024).toFixed(0) + ' KB', 'average queue (' + (qa / Cb).toFixed(1) + ' µs)', 'est') + fx((r.pausedT / r.t * 100).toFixed(1) + ' %', 'time paused', 'est') + '</div>' +
        chart(r.series, { ymax: Cb, yl: '400G', tmax: T_, lines: cols.slice(0, v.n).map((c, i) => [x => x[3][i], c, 1.8]) }) +
        chart(r.series, { ymax: Math.max(v.kmax * 1024 * 1.5, 1), yl: (v.kmax * 1.5).toFixed(0) + ' KB', tmax: T_, H: 130, hl: [[v.kmin * 1024, 'Kmin', '#f5b301'], [v.kmax * 1024, 'Kmax', '#ff4d5e']], lines: [[x => x[1], '#f5b301', 2]] }) +
        '<div class="callout' + (jain < 0.9 || util < 0.85 ? ' warn' : '') + '">' + (util < 0.85 ? 'The link is under-used: rate cuts are too deep or recovery too slow. Try a larger additive step, a smaller g or a higher Kmin.' : jain < 0.9 ? 'Unfair: late joiners never catch up with early flows. A larger g (faster α adaptation) or more marking helps flows converge.' : qa / Cb > 20 ? 'Fair and full, but the queue is deep (high latency). Lower Kmin/Kmax to trade a little throughput for lower delay.' : 'Fair, full and short queues: a well-tuned loop.') + '</div>';
    }, 'Top: each flow\'s sending rate; bottom: bottleneck queue. Same simplified DCQCN model as the incast simulator ' + B('est') + '.');
  }

  function bufferPage(p) {
    CE.sliders(p, 'PFC headroom and buffer budget', [['gb', 'Port rate', 100, 800, 100, 800, 'Gb/s'], ['m', 'Cable length', 1, 1000, 1, 100, 'm'], ['mtu', 'MTU', 1500, 9216, 100, 4200, 'B'], ['resp', 'Pause response time (PHY + MAC + reaction)', 100, 3000, 100, 1000, 'ns'], ['prio', 'Lossless priorities', 1, 3, 1, 1, ''], ['ports', 'Ports on the switch', 32, 512, 32, 128, ''], ['buf', 'Shared packet buffer', 16, 512, 16, 160, 'MB']], (v, el) => {
      const bpn = v.gb / 8; const cab = v.m * 5; const hr = 2 * cab * bpn + 2 * v.mtu + v.resp * bpn + 64; const tot = hr * v.prio * v.ports; const frac = tot / (v.buf * 1e6);
      const bdp = bpn * 8000; // 8 µs RTT
      el.innerHTML = '<div class="af-out">' + fx((hr / 1024).toFixed(0) + ' KB', 'headroom per port per priority', 'est') + fx((tot / 1e6).toFixed(1) + ' MB', 'total reserved headroom', 'est') + fx((frac * 100).toFixed(0) + ' %', 'of the shared buffer', 'est') + fx((bdp / 1e6).toFixed(2) + ' MB', 'BDP per port at 8 µs RTT', 'est') + '</div>' +
        '<div style="display:flex;height:24px;border-radius:6px;overflow:hidden;margin:8px 0"><div style="width:' + Math.min(100, frac * 100) + '%;background:#a78bfa;color:#111;font-size:11px;padding:4px;white-space:nowrap">headroom</div><div style="flex:1;background:#22d3ee;color:#111;font-size:11px;padding:4px">shared for queues</div></div>' +
        '<div class="callout' + (frac > 0.5 ? ' warn' : '') + '">' + (frac > 1 ? 'Impossible: the headroom alone exceeds the buffer. Shorten cables, reduce lossless priorities, or don\'t make every port lossless.' : frac > 0.5 ? 'Headroom eats most of the buffer, leaving little to absorb bursts. Long cables and fast ports are expensive for PFC: this is a reason to rely less on PFC.' : 'Headroom fits comfortably; the rest of the buffer absorbs bursts. Headroom grows with port rate × cable length, so the next-generation speed doubles it.') + '</div>';
    }, 'Headroom ≈ 2 × cable delay × rate + 2 × MTU + response time × rate + pause frame. Fiber ≈ 5 ns/m ' + B('est') + '. Real switches size headroom dynamically and per port.');
    p.appendChild(h('div', { class: 'callout', html: '<b>Why it matters for long links:</b> a 100 m cable at 800 Gb/s holds ~50 KB in each direction. When a fabric spans buildings (hundreds of metres to km), headroom for lossless operation grows dramatically. That is one reason large AI fabrics move towards congestion control that tolerates occasional loss and away from deep reliance on PFC.' }));
  }

  function ecmpPage(p) {
    CE.sliders(p, 'Hash collisions: N equal flows over M paths', [['n', 'Elephant flows', 1, 64, 1, 8, ''], ['m', 'Equal-cost paths (spines)', 2, 64, 1, 8, '']], (v, el) => {
      const rnd = rng(11), trials = 3000; let sumMax = 0, noCol = 0, used = 0; const hist = {};
      for (let k = 0; k < trials; k++) { const load = new Array(v.m).fill(0); for (let i = 0; i < v.n; i++) load[Math.floor(rnd() * v.m)]++; const mx = Math.max(...load); sumMax += mx; if (mx <= Math.ceil(v.n / v.m)) noCol++; used += load.filter(x => x > 0).length; hist[mx] = (hist[mx] || 0) + 1; }
      const eMax = sumMax / trials, ideal = Math.max(1, v.n / v.m), eff = ideal / eMax;
      const keys = Object.keys(hist).map(Number).sort((a, b2) => a - b2); const hm = Math.max(...keys.map(k => hist[k]));
      let s = '<svg viewBox="0 0 600 170" style="width:100%;height:auto;background:#05070a;border:1px solid var(--line);border-radius:10px"><text x="10" y="18" fill="#e6edf5" font-size="12" font-weight="700">Busiest link load (flows on it) across ' + trials + ' random hashes</text>';
      keys.forEach((k, i) => { const w = Math.min(60, 520 / keys.length - 6), x = 40 + i * (w + 6), hh = hist[k] / hm * 110; s += '<rect x="' + x + '" y="' + (140 - hh) + '" width="' + w + '" height="' + hh + '" fill="' + (k <= Math.ceil(ideal) ? '#76b900' : '#ff4d5e') + '" rx="3"/><text x="' + (x + w / 2) + '" y="156" text-anchor="middle" fill="#8a99ad" font-size="11">' + k + '</text>'; });
      el.innerHTML = '<div class="af-out">' + fx(eMax.toFixed(2), 'expected flows on the busiest link', 'est') + fx((noCol / trials * 100).toFixed(0) + ' %', 'chance of a perfect spread', 'est') + fx((used / trials / v.m * 100).toFixed(0) + ' %', 'of paths carrying traffic', 'est') + fx((eff * 100).toFixed(0) + ' %', 'effective collective bandwidth vs spraying', 'est') + '</div>' + s + '</svg>' +
        '<div class="callout' + (eff < 0.7 ? ' warn' : '') + '">A synchronized collective finishes when its slowest flow finishes, and the flows on the busiest link get 1/' + eMax.toFixed(1) + ' of it. With ECMP the job runs at about <b>' + (eff * 100).toFixed(0) + ' %</b> of the speed that ideal packet spraying or adaptive routing would give.' + (v.n === v.m ? ' (N flows on N paths: on average only about 1 − 1/e ≈ 63 % of paths are used when N is large.)' : '') + '</div>';
    }, 'Monte Carlo of uniform hashing; real hashes and traffic are not perfectly random, so collisions can be better or worse ' + B('est') + '.');
  }

  function collectivePage(p) {
    p.appendChild(table(['Pattern', 'Used for', 'Traffic shape', 'Congestion risk'], [
      ['Ring all-reduce', 'data-parallel gradient sync', 'each GPU sends to one neighbour, steady streams', 'low incast; ECMP collisions on long rings'],
      ['Tree / hierarchical all-reduce', 'large clusters, in-network reduction (SHARP)', 'fan-in to parents, fan-out back', 'moderate fan-in; reduced by in-switch reduction'],
      ['All-to-all', 'expert parallelism (MoE), embedding exchange', 'every GPU sends to every other at once', 'high: incast at every receiver'],
      ['All-gather / reduce-scatter', 'sharded weights (FSDP / ZeRO), tensor parallel', 'many-to-many bursts per layer', 'bursty, latency-sensitive'],
      ['Point-to-point', 'pipeline parallel, KV-cache transfer (disaggregated inference)', 'few large transfers', 'collisions with other jobs; tail latency'],
      ['Checkpoint / storage', 'saving model state, loading data', 'many-to-few, long', 'incast at storage nodes; interference with training']
    ]));
    CE.sliders(p, 'How congestion stretches a training step', [['comp', 'Compute time per step', 10, 2000, 10, 400, 'ms'], ['gb', 'Data each GPU exchanges per step', 0.5, 100, 0.5, 10, 'GB'], ['bw', 'Network bandwidth per GPU', 100, 1600, 100, 800, 'Gb/s'], ['ov', 'Overlap of comm with compute', 0, 90, 5, 50, '%'], ['slow', 'Slowdown of the slowest flow (congestion)', 1, 4, 0.1, 1.5, '×']], (v, el) => {
      const comm = v.gb * 8 / v.bw * 1000; const exposed = comm * (1 - v.ov / 100); const commC = comm * v.slow; const exposedC = Math.max(0, commC - comm * v.ov / 100);
      const t0 = v.comp + exposed, t1 = v.comp + exposedC; const loss = 1 - t0 / t1;
      el.innerHTML = '<div class="af-out">' + fx(comm.toFixed(0) + ' ms', 'ideal communication time', 'est') + fx(t0.toFixed(0) + ' ms', 'step time, no congestion', 'est') + fx(t1.toFixed(0) + ' ms', 'step time with congestion', 'est') + fx((loss * 100).toFixed(1) + ' %', 'of the whole cluster wasted', 'est') + '</div>' +
        '<div class="callout' + (loss > 0.1 ? ' warn' : '') + '">The job waits for the slowest flow, so a ' + v.slow + '× slowdown on one path costs <b>' + (loss * 100).toFixed(1) + ' %</b> of every GPU in the job. On a 100 MW AI factory, every percent is about 1 MW of idle compute.</div>';
    }, 'Step = compute + communication not hidden behind compute; congestion multiplies the communication time ' + B('est') + '.');
  }

  function ibPage(p) {
    p.appendChild(cards([
      ['var(--ctrl)', 'Credit-based flow control', 'Lossless by construction', 'Each link\'s receiver advertises free buffer (credits) per virtual lane; the sender only transmits with credit, so buffers never overflow and nothing is dropped. Back-pressure still spreads when a destination is congested.'],
      ['var(--warn)', 'IB congestion control', 'FECN → BECN → throttle', 'A switch whose port is congested marks packets (FECN); the receiver returns a BECN; the sender\'s HCA lowers that flow\'s injection rate using a congestion control table, then recovers over time.'],
      ['var(--accent)', 'Adaptive routing', 'Per-packet path choice', 'NVIDIA Quantum switches can choose among equal paths per packet based on queue load, spreading elephants across the fabric ' + B('nv') + '.'],
      ['var(--data)', 'SHARP', 'Less traffic to congest', 'In-network reduction: switches add up the data of an all-reduce on the way, cutting the volume crossing the fabric and the fan-in at each node ' + B('nv') + '.'],
      ['var(--optic)', 'Subnet manager', 'Central control', 'A central manager computes routes and virtual-lane maps, which helps avoid deadlocks and lets the fabric react to link failures.'],
      ['var(--sense)', 'Virtual lanes', 'Separate queues', 'Multiple VLs per link separate traffic types, so management and different jobs do not block each other.']
    ]));
    p.appendChild(h('div', { class: 'callout', html: 'InfiniBand bakes congestion handling into the fabric design (credits + central routing + adaptive routing + in-network computing), which is why it became the default for large training clusters. Ethernet reaches similar behaviour by adding these functions on top of standard Ethernet (next step).' }));
  }

  function ethPage(p) {
    p.appendChild(cards([
      ['var(--accent)', 'NVIDIA Spectrum-X', 'Switch + SuperNIC as one system', 'Spectrum switches do per-packet adaptive routing; BlueField / ConnectX SuperNICs place out-of-order packets directly into memory, and use telemetry from the switches for congestion control and performance isolation between jobs ' + B('nv') + '.'],
      ['var(--data)', 'Ultra Ethernet (UEC 1.0)', 'A transport built for spraying', 'UET sprays packets across all paths by default, uses new congestion control (sender-based and receiver-credit-based options), and packet trimming so receivers learn about congestion loss immediately. Optional link-level retry and credit-based flow control ' + B('typ') + '.'],
      ['var(--ctrl)', 'Classic RoCE fabric', 'ECMP + ECN/DCQCN + PFC', 'The widely deployed baseline: hash-based ECMP, ECN marking with DCQCN in NICs, and PFC as the lossless backstop. Works well when tuned; sensitive to hash collisions and pause spreading at scale.'],
      ['var(--warn)', 'Packet trimming', 'Fast loss signal', 'At a full queue the switch forwards only the packet header (a few dozen bytes) instead of dropping silently, so the receiver can ask for a resend within one RTT rather than after a timeout.']
    ]));
    p.appendChild(table(['', 'Classic RoCE', 'Spectrum-X', 'InfiniBand', 'Ultra Ethernet'], [
      ['Load balancing', 'ECMP per flow', 'per-packet adaptive routing', 'adaptive routing', 'packet spraying'],
      ['Reordering', 'not allowed', 'handled by SuperNIC', 'handled by HCA (with AR)', 'built into transport'],
      ['Congestion signal', 'ECN (1 bit) → CNP', 'switch telemetry', 'FECN/BECN', 'ECN, delay, credits, trimming'],
      ['Loss handling', 'PFC lossless', 'lossless class + fast recovery', 'credits (lossless)', 'tolerates loss; lossless optional'],
      ['Who defines it', 'IBTA + IEEE + vendors', 'NVIDIA platform', 'IBTA / NVIDIA', 'UEC']
    ]));
  }

  function cpoPage(p) {
    p.appendChild(table(['Physical-layer event', 'What the network sees', 'How to tell it apart from congestion'], [
      ['Rising pre-FEC BER, FEC still correcting', 'nothing yet; slightly higher latency only if FEC mode changes', 'BER / FEC histogram trend per lane'],
      ['Uncorrectable FEC codewords', 'CRC errors → packet drops → RDMA retransmits or timeouts', 'drops on a lossless class without PFC pauses or ECN marks'],
      ['Link flap (laser fault, loose fiber)', 'link down → routes and ECMP hashes recomputed → traffic shifts and new hot spots', 'link up/down events correlated with the congestion spike'],
      ['Degraded lane / reduced width', 'that link\'s capacity drops; flows hashed onto it slow down', 'one port slower than its peers, port speed / lane status'],
      ['Laser source failure in CPO', 'several ports lose light at once', 'simultaneous link-down on ports sharing a laser module']
    ]));
    p.appendChild(cards([
      ['var(--optic)', 'Fewer tiers', 'Radix and reach', 'High-radix CPO switches (e.g. 144 × 800G) build large clusters with fewer switch tiers: fewer queues to congest, fewer hops of RTT, more parallel paths for load balancing.'],
      ['var(--accent)', 'Lower latency per hop', 'Shorter control loops', 'Removing pluggable DSP retimers shortens per-hop latency slightly; every µs of RTT saved shrinks the data in flight that congestion control and PFC headroom must handle.'],
      ['var(--data)', 'Link stability is a KPI', 'Flaps cause congestion', 'Every link flap re-hashes traffic. Link-interruption rate is therefore a network-performance requirement, not just a reliability one.'],
      ['var(--ctrl)', 'Telemetry is in the loop', 'From monitoring to control', 'With telemetry-based congestion control, the switch\'s queue and utilization reports feed the NICs\' rate decisions: their accuracy and timeliness become functional requirements.'],
      ['var(--warn)', 'Link-level retry', 'Fix bit errors locally', 'Link-level retry (LLR, part of UEC) resends a corrupted frame on the same link in ~a µs instead of an end-to-end retransmission. It trades a small buffer for much better tail latency on marginal links.']
    ]));
  }

  function debugPage(p) {
    p.appendChild(table(['Symptom', 'Look at', 'Likely cause', 'Typical action'], [
      ['NCCL bus bandwidth below expectation', 'per-link utilization, ECN marks, pause counters, path balance', 'hash collisions or one congested link', 'check ECMP / adaptive-routing config, hash seeds, link speeds'],
      ['Many PFC pauses sent by one port', 'that port\'s queue depth, ECN marks', 'incast at that destination; ECN thresholds too high or CC disabled', 'verify ECN marking and NIC congestion control; lower Kmin'],
      ['Many pauses received, low own load', 'upstream ports\' pause counters', 'victim of congestion spreading', 'find the root hot spot downstream; consider traffic-class separation'],
      ['ECN marks high but no pauses, good throughput', 'queue depth histogram', 'control loop working normally', 'nothing (healthy); maybe tune for lower latency'],
      ['Drops on the lossless class', 'CRC/FEC counters, headroom, PFC config', 'bit errors (layer 1) or headroom/PFC misconfiguration', 'check optics first (BER, FEC); then PFC priority mapping and headroom'],
      ['Periodic multi-ms stalls', 'PFC watchdog events, pause durations', 'pause storm (stuck NIC or loop)', 'locate the source port; check for deadlock-prone routing'],
      ['One spine hot, others idle', 'per-uplink utilization', 'hash polarization', 'vary hash seeds per tier; enable adaptive routing'],
      ['Out-of-order packets / NAKs', 'NIC counters', 'packet spraying without reorder support, or route changes', 'check NIC mode; check link flaps'],
      ['Tail latency spikes on one job when another starts', 'per-job / per-tenant counters', 'missing performance isolation', 'separate traffic classes; enable isolation features']
    ]));
    p.appendChild(h('div', { class: 'callout', html: '<b>Rule of thumb:</b> marks without pauses = healthy control; pauses without marks = CC not working; drops on a lossless class = layer 1 or misconfiguration. Always check the optical layer counters first: they decide whether the problem is yours (CPO link) or the network\'s (congestion).' }));
  }

  const APX = [
    { id: 'apx-knobs', short: 'Tuning knobs', title: 'Congestion-control tuning knobs', lead: 'The parameters you will see in switch and NIC configurations. Values depend on platform, speed and topology.',
      html: '<table class="table"><tr><th>Knob</th><th>Where</th><th>Effect of raising it</th></tr>' + [['Kmin / Kmax', 'switch ECN', 'later marking: higher throughput, deeper queues, more delay'], ['Pmax', 'switch ECN', 'stronger push-back between Kmin and Kmax'], ['Xoff / Xon', 'switch PFC', 'pauses later; needs enough headroom above Xoff'], ['Headroom', 'switch PFC', 'safer losslessness, less shared buffer'], ['Buffer dynamic threshold (α)', 'switch buffer', 'one port may take more of the shared buffer'], ['PFC watchdog timer', 'switch', 'tolerates longer pauses before intervening'], ['g (α gain)', 'NIC DCQCN', 'faster adaptation of cut depth; can oscillate'], ['Rate-increase timer / byte counter', 'NIC DCQCN', 'slower recovery, more stable'], ['R_AI / R_HAI', 'NIC DCQCN', 'faster climb back; overshoot risk'], ['CNP interval', 'NIC (receiver)', 'fewer notifications: slower reaction'], ['ECMP hash fields / seed', 'switch', 'better entropy; avoid polarization'], ['Adaptive-routing mode', 'switch + NIC', 'per-flow, flowlet or per-packet balancing']].map(r => '<tr>' + r.map((x, i) => '<td>' + (i ? x : '<b>' + x + '</b>') + '</td>').join('') + '</tr>').join('') + '</table>' },
    { id: 'apx-algos', short: 'Algorithm timeline', title: 'A short history of congestion control', lead: 'From the Internet to AI factories.',
      html: '<table class="table"><tr><th>Year</th><th>Scheme</th><th>Idea</th></tr>' + [['1988', 'TCP Tahoe / Reno (Jacobson)', 'slow start, back off on loss: saved the early Internet'], ['1993', 'RED', 'random early drop before the buffer is full'], ['2001', 'ECN (RFC 3168)', 'mark instead of drop'], ['2010', 'DCTCP', 'react to the fraction of ECN marks: very short queues'], ['2010', 'QCN (802.1Qau)', 'layer-2 congestion notification'], ['2011', 'RoCE / 2014 RoCEv2', 'RDMA over Ethernet, needs lossless or careful CC'], ['2015', 'DCQCN', 'ECN-based rate control for RoCE'], ['2015', 'TIMELY', 'RTT-gradient congestion control'], ['2019', 'HPCC', 'in-band telemetry for precise rates'], ['2020', 'Swift', 'delay-based, deployed at scale'], ['2023+', 'Spectrum-X', 'adaptive routing + telemetry-based CC for AI Ethernet ' + B('nv')], ['2025', 'Ultra Ethernet 1.0', 'packet spraying, new CC, trimming, LLR']].map(r => '<tr>' + r.map((x, i) => '<td>' + (i === 1 ? '<b>' + x + '</b>' : x) + '</td>').join('') + '</tr>').join('') + '</table>' },
    { id: 'apx-counters', short: 'Counters', title: 'Counters that tell the congestion story', lead: 'What to collect from switches and NICs, and what each one means.',
      html: '<table class="table"><tr><th>Counter</th><th>Where</th><th>Meaning</th></tr>' + [['Queue depth / watermark', 'switch, per queue', 'how big queues get (peak and histogram)'], ['ECN marked packets', 'switch, per queue', 'the control loop is signalling'], ['PFC pause frames TX', 'switch port, per priority', 'this port is congested and pushing back'], ['PFC pause frames RX / pause duration', 'switch / NIC port', 'this port is being held (victim or culprit downstream)'], ['Discards / drops per queue', 'switch', 'buffer overflow (lossy) or misconfiguration (lossless)'], ['CRC / FCS errors, FEC uncorrectable', 'switch / NIC port', 'layer-1 problem, not congestion'], ['CNPs sent / received', 'NIC', 'DCQCN activity'], ['Out-of-sequence, retransmits, timeouts', 'NIC RDMA counters', 'loss or reordering seen by the transport'], ['Link utilization per port', 'switch', 'balance across paths'], ['Adaptive-routing decisions / reroutes', 'switch', 'how often the fabric is balancing']].map(r => '<tr>' + r.map((x, i) => '<td>' + (i ? x : '<b>' + x + '</b>') + '</td>').join('') + '</tr>').join('') + '</table>' },
    { id: 'apx-ccstd', short: 'Standards & papers', title: 'Standards and key papers', lead: 'Where the mechanisms are defined.',
      html: '<table class="table">' + [['IEEE 802.1Qbb (in 802.1Q)', 'Priority-based Flow Control'], ['IEEE 802.1Qaz', 'ETS bandwidth shares and DCBX'], ['IEEE 802.1Qau', 'Congestion Notification (QCN)'], ['IEEE 802.1Qcz', 'Congestion Isolation'], ['IETF RFC 3168', 'Explicit Congestion Notification'], ['IETF RFC 8257', 'DCTCP'], ['IBTA InfiniBand spec + RoCEv2 annex', 'credits, IB congestion control, RoCE packet format'], ['UEC specification 1.0', 'Ultra Ethernet transport, congestion control, trimming, LLR'], ['DCQCN (Zhu et al., SIGCOMM 2015)', 'RoCE congestion control'], ['TIMELY (SIGCOMM 2015), HPCC (SIGCOMM 2019), Swift (SIGCOMM 2020)', 'delay- and telemetry-based CC']].map(([a, b2]) => '<tr><td><b>' + a + '</b></td><td>' + b2 + '</td></tr>').join('') + '</table>' }
  ];

  CE.register({
    id: 'cc-course', title: 'AI Congestion Control', icon: '🚦', order: 9.42, storeKey: 'cc-last-step',
    levels: LV, levelCh: 'How congestion works', levelBoxTitle: '🔗 Connection to the CPO switch',
    finish: { go: 'firmware', label: 'Continue: Firmware & Software →' },
    pages: [
      CE.startPage({ eyebrow: 'Guided course · about 60 minutes', title: '<em>Congestion control</em> in AI networks',
        intro: 'Why AI traffic congests, what happens in a switch queue, drop vs pause, PFC and its side effects, ECN, DCQCN, telemetry-based control and load balancing. Then try it: an <b>incast simulator</b>, a <b>DCQCN tuning lab</b>, PFC-headroom and ECMP-collision calculators, how collectives turn congestion into idle GPUs, InfiniBand vs Spectrum-X vs Ultra Ethernet, the link to the <b>CPO physical layer</b>, and a debug playbook. Just press <b>Next</b>.',
        analogy: [['🪣', 'Queue', 'a bucket with a fixed hole'], ['⏸️', 'PFC', 'a stop sign that backs up traffic'], ['📣', 'ECN', 'a polite "please slow down"'], ['🛣️', 'Load balancing', 'use every lane of the highway']],
        route: ['<b>How congestion works, 8 steps:</b> why AI congests → queues & buffers → drop vs pause → PFC → ECN → DCQCN → telemetry-based control → load balancing.', '<b>Try it, 5 steps:</b> incast simulator, DCQCN tuning lab, PFC headroom & buffer budget, ECMP collision calculator, collectives and step time.', '<b>Fabrics & the switch, 4 steps:</b> InfiniBand, Spectrum-X & Ultra Ethernet, the CPO physical layer, and a debug playbook.', '<b>Appendix, 4 chapters:</b> tuning knobs, algorithm timeline, counters, standards & papers.'] }),
      '@levels',
      CE.page('cc-incast', 'Incast simulator', 'Try it', 'Incast simulator: drop, pause, or control?', 'Many senders hit one port at once. Choose how the network reacts and watch the queue, the completion time and the side effects.', incastPage),
      CE.page('cc-fair', 'DCQCN tuning lab', 'Try it', 'DCQCN tuning lab: fairness, utilization and queue', 'Flows join a shared bottleneck one after another. Tune the knobs and see whether they converge to a fair share with a short queue.', fairPage),
      CE.page('cc-buffer', 'Calculator: PFC headroom', 'Try it', 'PFC headroom and the buffer budget', 'Lossless ports must reserve buffer for data still in flight after a pause. See how fast that grows with speed and cable length.', bufferPage),
      CE.page('cc-ecmp', 'Calculator: ECMP collisions', 'Try it', 'ECMP hash collisions: why elephants need better balancing', 'Hash N big flows onto M paths and see how often they collide, and what that costs a synchronized collective.', ecmpPage),
      CE.page('cc-collectives', 'Collectives & step time', 'Try it', 'Collectives: how congestion becomes idle GPUs', 'Each communication pattern stresses the network differently. Then estimate what a slow flow does to a training step.', collectivePage),
      CE.page('cc-ib', 'InfiniBand', 'Fabrics & the switch', 'InfiniBand: congestion handling built into the fabric', 'Credits, congestion control, adaptive routing and in-network reduction.', ibPage),
      CE.page('cc-eth', 'Spectrum-X & Ultra Ethernet', 'Fabrics & the switch', 'AI Ethernet: Spectrum-X, Ultra Ethernet and classic RoCE', 'How Ethernet adds adaptive routing, better signals and loss tolerance for AI.', ethPage),
      CE.page('cc-cpo', 'The CPO physical layer', 'Fabrics & the switch', 'Where the CPO switch meets congestion control', 'Physical-layer events that look like congestion, and how CPO changes the fabric.', cpoPage),
      CE.page('cc-debug', 'Debug playbook', 'Fabrics & the switch', 'Congestion debug playbook', 'From symptom to counter to cause.', debugPage)
    ].concat(CE.appendixPages(APX)).concat([
      CE.donePage({ title: 'You can now explain why an AI job <em>waits</em>, and what the network does about it', takeaways: [
        'AI traffic is <b>synchronized elephants</b>: incast and hash collisions create hot spots, and the slowest flow sets the job\'s pace.',
        'Queues absorb bursts but add delay (<b>queue ÷ rate</b>); when buffers fill, networks either <b>drop</b> or <b>pause</b>.',
        '<b>PFC</b> makes RDMA lossless but spreads congestion to victims; it is a safety net, not the control loop.',
        '<b>ECN + DCQCN</b> is the classic RoCE loop; <b>delay, telemetry and credits</b> give more precise, faster control.',
        '<b>Load balancing</b> (adaptive routing, packet spraying) removes most hot spots before congestion control is needed.',
        'Physical-layer events (BER, flaps, laser faults) <b>look like congestion</b>: CPO link quality and telemetry are part of AI network performance.'],
        next: [['Continue: Firmware & Software →', 'firmware'], ['Data-Flow Simulator', 'dataflow']] })
    ])
  });
})();
