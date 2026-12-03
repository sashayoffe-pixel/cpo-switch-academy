/* GPU Deep Dive course: how a GPU is built and works in detail, what latency and memory cost at every
   level of data movement, how a prompt becomes tokens and a response, and where that traffic meets the
   CPO switch fabric. Uses js/course-engine.js. Numbers: NVIDIA public specs where marked, otherwise
   typical values or estimates (microbenchmark-class), always badged. */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, B = C.badge, CE = C.course;
  const K = CE.K;
  const { R, T, L, P, O, cap, along, ptsD } = CE.svg;
  const fx = CE.fact;

  C.addGlossary({
    'Prefill': { full: 'Prefill phase', def: 'The first phase of answering a prompt: all prompt tokens are processed through the model at once to build the KV cache and produce the first output token. Compute-bound.', cat: 'system' },
    'Decode': { full: 'Decode phase', def: 'The second phase of answering a prompt: output tokens are generated one at a time, each step reading the model weights and the KV cache from memory. Memory-bandwidth-bound.', cat: 'system' },
    'TTFT': { full: 'Time To First Token', def: 'Delay from sending a prompt until the first word of the answer appears. Dominated by queueing and prefill.', cat: 'system' },
    'TPOT': { full: 'Time Per Output Token', def: 'Average time between output tokens during decode (also called inter-token latency). Sets how fast the answer streams.', cat: 'system' },
    'Roofline': { full: 'Roofline model', def: 'Performance = min(peak compute, memory bandwidth × arithmetic intensity). Shows whether a kernel is compute-bound or memory-bound.', cat: 'system' },
    'Arithmetic intensity': { full: 'Arithmetic intensity', def: 'Floating-point operations performed per byte moved from memory (FLOP/byte).', cat: 'system' },
    'CUDA': { full: 'Compute Unified Device Architecture', def: 'NVIDIA\'s programming model and platform for GPUs: kernels run as a grid of thread blocks, each made of warps of 32 threads.', cat: 'system' },
    'TMA': { full: 'Tensor Memory Accelerator', def: 'Hardware unit in recent NVIDIA SMs that copies whole tiles of data between global memory and shared memory asynchronously.', cat: 'system' },
    'Tensor parallelism': { full: 'Tensor parallelism (TP)', def: 'Splitting each layer\'s weight matrices across several GPUs; needs an all-reduce after most layers, so it is kept inside the fast NVLink domain.', cat: 'system' },
    'Expert parallelism': { full: 'Expert parallelism (EP)', def: 'Placing the experts of a mixture-of-experts model on different GPUs; tokens are sent to their experts and back with all-to-all communication.', cat: 'system' },
    'Disaggregated serving': { full: 'Disaggregated prefill / decode serving', def: 'Running prefill and decode on separate GPU pools and moving the KV cache between them over the network (e.g. NVIDIA Dynamo).', cat: 'system' },
    'Continuous batching': { full: 'Continuous (in-flight) batching', def: 'The server adds and removes requests from the running batch at every decode step instead of waiting for a whole batch to finish.', cat: 'system' },
    'NV-HBI': { full: 'NVIDIA High-Bandwidth Interface', def: 'The die-to-die link that joins the two Blackwell dies so they behave as one GPU (10 TB/s, NVIDIA public).', cat: 'system' },
    'NVLink-C2C': { full: 'NVLink chip-to-chip', def: 'Coherent link between the Grace CPU and the Blackwell GPUs in a superchip (900 GB/s, NVIDIA public).', cat: 'system' }
  });

  function dots(g, n, col, r) { const a = []; for (let k = 0; k < n; k++) a.push(O(g, -9, -9, r || 4, { fill: col })); return a; }
  function run(ds, pts, t, sp) { ds.forEach((d, k) => { const p = along(pts, (t * sp + k / ds.length) % 1); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); }); }
  function lines(g, x, y, arr, o, dy) { arr.forEach((s, i) => T(g, x, y + i * (dy || 20), s, Object.assign({ 'font-size': 12.6 }, o || {}))); }

  // ================================================================ level scenes
  function sServer(g) {
    cap(g, 30, 34, 'ONE GB200 SUPERCHIP IN AN NVL72 COMPUTE TRAY: WHERE YOUR REQUEST LANDS', K.text);
    R(g, 30, 52, 940, 410, { fill: 'rgba(118,185,0,.03)', stroke: K.line, 'stroke-dasharray': '5 5', rx: 12 });
    R(g, 60, 120, 190, 100, { fill: K.panel, stroke: K.ctrl, 'stroke-width': 2, rx: 10 }); T(g, 155, 160, 'Grace CPU', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: K.ctrl }); T(g, 155, 184, '72 Arm cores', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted }); T(g, 155, 202, 'tokenizer, scheduler', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted });
    R(g, 60, 240, 190, 60, { fill: K.panel, stroke: K.ctrl, rx: 8 }); T(g, 155, 266, 'LPDDR5X memory', { 'text-anchor': 'middle', 'font-size': 12.5 }); T(g, 155, 286, 'up to 480 GB, ~0.5 TB/s', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    const gpu = (y, n) => { R(g, 340, y, 230, 130, { fill: K.panel, stroke: K.acc, 'stroke-width': 2, rx: 10 }); T(g, 455, y + 34, 'Blackwell GPU ' + n, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: K.acc }); T(g, 455, y + 58, '2 dies + 8 HBM3e stacks', { 'text-anchor': 'middle', 'font-size': 12 }); T(g, 455, y + 78, '~186–192 GB at ~8 TB/s', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted }); T(g, 455, y + 100, 'all model math happens here', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted }); };
    gpu(80, 'A'); gpu(250, 'B');
    L(g, 250, 160, 340, 140, { stroke: K.ctrl, 'stroke-width': 3 }); L(g, 250, 180, 340, 310, { stroke: K.ctrl, 'stroke-width': 3 }); T(g, 295, 238, 'NVLink-C2C', { 'text-anchor': 'middle', 'font-size': 11, fill: K.ctrl }); T(g, 295, 252, '900 GB/s', { 'text-anchor': 'middle', 'font-size': 11, fill: K.ctrl });
    R(g, 650, 86, 150, 56, { fill: K.panel, stroke: K.data, rx: 8 }); T(g, 725, 110, 'ConnectX-8 NIC', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700 }); T(g, 725, 128, '800 Gb/s', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    R(g, 650, 296, 150, 56, { fill: K.panel, stroke: K.data, rx: 8 }); T(g, 725, 320, 'ConnectX-8 NIC', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700 }); T(g, 725, 338, '800 Gb/s', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    R(g, 650, 190, 150, 56, { fill: K.panel, stroke: K.warn, rx: 8 }); T(g, 725, 214, 'BlueField DPU', { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700 }); T(g, 725, 232, 'front-end: users, storage', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted });
    L(g, 570, 130, 650, 114, { stroke: K.data, 'stroke-width': 2.5 }); L(g, 570, 330, 650, 324, { stroke: K.data, 'stroke-width': 2.5 });
    P(g, 'M650 218 L620 218 L620 60 L120 60 L120 120', { stroke: K.warn, 'stroke-width': 2 });
    R(g, 860, 70, 100, 300, { fill: 'rgba(255,107,61,.08)', stroke: K.optic, 'stroke-width': 2, rx: 10 }); T(g, 910, 200, 'CPO', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: K.optic }); T(g, 910, 220, 'leaf', { 'text-anchor': 'middle', 'font-size': 13, fill: K.optic }); T(g, 910, 240, 'switch', { 'text-anchor': 'middle', 'font-size': 13, fill: K.optic });
    L(g, 800, 114, 860, 114, { stroke: K.optic, 'stroke-width': 3 }); L(g, 800, 324, 860, 324, { stroke: K.optic, 'stroke-width': 3 });
    R(g, 340, 400, 520, 46, { fill: 'rgba(118,185,0,.1)', stroke: K.acc, rx: 8 }); T(g, 600, 428, 'NVLink spine → 71 other GPUs in the rack · 1.8 TB/s per GPU', { 'text-anchor': 'middle', 'font-size': 12.5, fill: K.acc, 'font-weight': 700 });
    L(g, 455, 210, 455, 250, { stroke: K.acc, 'stroke-width': 3 }); L(g, 520, 380, 520, 400, { stroke: K.acc, 'stroke-width': 3 }); L(g, 390, 210, 390, 250, { stroke: K.acc, 'stroke-width': 1 });
    R(g, 30, 480, 940, 105, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 508, ['Three very different "roads" leave every GPU: NVLink (to GPUs in the same rack, ~1.8 TB/s), NVLink-C2C (to its CPU, 900 GB/s)', 'and the NIC (to everything else, 800 Gb/s = 100 GB/s, through the CPO switches). The farther the data goes, the slower and costlier', 'each byte becomes. Inference software is designed around this ladder. A tray holds 2 such superchips (4 GPUs, 2 CPUs).'], {}, 24);
    const req = dots(g, 3, K.warn, 4), out = dots(g, 3, K.optic, 4), nv = dots(g, 3, K.acc, 4);
    return { hot: [{ x: 336, y: 76, w: 238, h: 138, target: 'gp-package', label: 'Inside the GPU package' }], update(t) {
      run(req, [[725, 190], [620, 190], [620, 60], [120, 60], [120, 120], [250, 160], [340, 140]], t, 0.18);
      run(out, [[570, 130], [650, 114], [800, 114], [860, 114]], t, 0.35);
      run(nv, [[455, 210], [455, 250], [520, 380], [520, 400], [800, 423]], t, 0.25);
    } };
  }

  function sPackage(g) {
    cap(g, 30, 34, 'THE BLACKWELL GPU PACKAGE: 2 COMPUTE DIES + 8 HBM STACKS ON ONE BASE', K.text);
    R(g, 150, 60, 700, 400, { fill: '#0d1218', stroke: K.line, rx: 14 }); T(g, 500, 450, 'interposer / package substrate (thousands of short wires under the chips)', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    const d1 = R(g, 330, 110, 160, 290, { fill: '#122016', stroke: K.acc, 'stroke-width': 2, rx: 6 }), d2 = R(g, 510, 110, 160, 290, { fill: '#122016', stroke: K.acc, 'stroke-width': 2, rx: 6 });
    T(g, 410, 240, 'die 0', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: K.acc }); T(g, 410, 262, '~104 B', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted }); T(g, 410, 280, 'transistors', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted });
    T(g, 590, 240, 'die 1', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: K.acc }); T(g, 590, 262, '~104 B', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted }); T(g, 590, 280, 'transistors', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted });
    R(g, 490, 130, 20, 250, { fill: K.warn, stroke: 'none', opacity: 0.7 }); T(g, 500, 100, 'NV-HBI 10 TB/s', { 'text-anchor': 'middle', 'font-size': 12, fill: K.warn, 'font-weight': 700 });
    const stacks = [];
    for (let i = 0; i < 4; i++) { stacks.push(R(g, 200, 110 + i * 74, 100, 58, { fill: '#1b1530', stroke: K.ctrl, rx: 6 })); T(g, 250, 144 + i * 74, 'HBM3e', { 'text-anchor': 'middle', 'font-size': 12, fill: K.ctrl }); stacks.push(R(g, 700, 110 + i * 74, 100, 58, { fill: '#1b1530', stroke: K.ctrl, rx: 6 })); T(g, 750, 144 + i * 74, 'HBM3e', { 'text-anchor': 'middle', 'font-size': 12, fill: K.ctrl }); }
    const lanes = []; for (let i = 0; i < 4; i++) { lanes.push([[300, 139 + i * 74], [330, 139 + i * 74]]); lanes.push([[700, 139 + i * 74], [670, 139 + i * 74]]); }
    const ld = lanes.map(() => dots(g, 2, K.ctrl, 3));
    const hb = dots(g, 4, K.warn, 3.5);
    R(g, 870, 60, 100, 400, { fill: K.panel, stroke: K.line, rx: 10 });
    [['208 B', 'transistors'], ['2', 'reticle-size dies'], ['8', 'HBM stacks'], ['~8 TB/s', 'memory BW'], ['~190 GB', 'memory'], ['1.8 TB/s', 'NVLink out']].forEach(([a, b2], i) => { T(g, 920, 100 + i * 60, a, { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: K.acc }); T(g, 920, 120 + i * 60, b2, { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted }); });
    R(g, 30, 480, 940, 105, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 508, ['Each die is close to the largest chip a lithography tool can print (the "reticle limit"), so NVIDIA joins two and makes them', 'act as one GPU over NV-HBI. Memory sits millimetres away on the same base because every millimetre costs energy and', 'bandwidth. Feeding the dies with data, not doing the math, is the hardest part of AI inference.'], {}, 24);
    return { hot: [{ x: 196, y: 106, w: 108, h: 66, target: 'gp-hbm', label: 'Inside an HBM stack', below: true }], update(t) {
      lanes.forEach((ln, i) => run(ld[i], ln, t, 0.9 + (i % 3) * 0.1));
      hb.forEach((d, k) => { const u = (t * 0.7 + k / 4) % 1; d.setAttribute('cx', k % 2 ? 510 - u * 20 : 490 + u * 20); d.setAttribute('cy', 150 + k * 55); });
      const k = Math.floor(t * 3) % stacks.length; stacks.forEach((s, i) => s.setAttribute('fill', i === k ? '#2b2150' : '#1b1530'));
      d1.setAttribute('fill', Math.sin(t * 3) > 0 ? '#16281a' : '#122016'); d2.setAttribute('fill', Math.sin(t * 3 + 1) > 0 ? '#16281a' : '#122016');
    } };
  }

  function sHbm(g) {
    cap(g, 30, 34, 'HBM: A SKYSCRAPER OF DRAM CHIPS NEXT TO THE GPU', K.text);
    // stack cross-section
    R(g, 60, 430, 420, 26, { fill: '#2a2f38', stroke: K.line }); T(g, 270, 448, 'silicon interposer', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    R(g, 80, 392, 180, 34, { fill: '#1b2a14', stroke: K.acc }); T(g, 170, 414, 'base logic die', { 'text-anchor': 'middle', 'font-size': 11.5 });
    const layers = []; for (let i = 0; i < 8; i++) { layers.push(R(g, 80, 352 - i * 36, 180, 30, { fill: '#1b1530', stroke: K.ctrl })); T(g, 170, 372 - i * 36, 'DRAM die ' + (i + 1), { 'text-anchor': 'middle', 'font-size': 11, fill: K.ctrl }); }
    for (let x = 100; x <= 240; x += 20) L(g, x, 100, x, 392, { stroke: '#c0a060', 'stroke-width': 1, 'stroke-dasharray': '2 3' });
    T(g, 170, 86, 'TSVs: vertical wires through every die', { 'text-anchor': 'middle', 'font-size': 11.5, fill: '#c0a060' });
    R(g, 300, 330, 180, 96, { fill: '#122016', stroke: K.acc, 'stroke-width': 2 }); T(g, 390, 372, 'GPU die', { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: K.acc }); T(g, 390, 394, 'memory controllers', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    P(g, 'M260 420 L300 420', { stroke: K.ctrl, 'stroke-width': 4 }); T(g, 280, 470, '1024–2048 wires per stack, mm long', { 'text-anchor': 'middle', 'font-size': 11, fill: K.ctrl });
    const tsv = dots(g, 5, '#fff', 3);
    // inside one DRAM die: bank / row / column
    R(g, 520, 60, 450, 380, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 536, 86, 'ONE DRAM BANK: WHY THE FIRST BYTE IS SLOW', K.text);
    const cells = []; for (let r = 0; r < 10; r++) for (let c = 0; c < 16; c++) cells.push(R(g, 540 + c * 22, 104 + r * 18, 20, 16, { fill: '#1b1530', stroke: 'none', rx: 2 }));
    R(g, 540, 290, 352, 22, { fill: '#2a2140', stroke: K.ctrl, rx: 4 }); T(g, 716, 305, 'row buffer (sense amplifiers)', { 'text-anchor': 'middle', 'font-size': 11.5 });
    const ph = T(g, 540, 340, '', { 'font-size': 13.5, 'font-weight': 700, fill: K.warn });
    lines(g, 540, 368, ['1 ACTIVATE: copy a whole row into the row buffer (~15 ns)', '2 READ: send a burst of columns from the buffer (fast)', '3 PRECHARGE: close the row before the next one (~15 ns)'], { 'font-size': 12 }, 22);
    R(g, 30, 480, 940, 105, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 508, ['Bandwidth is huge (thousands of wires × several Gb/s each), but latency is not: from an SM\'s request to the data arriving', 'takes roughly 500–800 ns once the request crosses the chip and the DRAM opens a row. GPUs hide that wait by keeping', 'thousands of requests in flight. Rule: read big, contiguous blocks (whole rows) and never wait for one byte at a time.'], {}, 24);
    return { hot: [{ x: 296, y: 326, w: 188, h: 104, target: 'gp-die', label: 'Back into the GPU die', below: true }], update(t) {
      tsv.forEach((d, k) => { const u = (t * 0.6 + k / 5) % 1; d.setAttribute('cx', 110 + k * 30); d.setAttribute('cy', 110 + u * 280); });
      const st = Math.floor(t * 1.2) % 3, row = Math.floor(t * 0.4) % 10, col = Math.floor(t * 10) % 16;
      cells.forEach((c, i) => { const r = Math.floor(i / 16), cc = i % 16; c.setAttribute('fill', r === row ? (st === 1 && cc === col ? '#fff' : st === 2 ? '#3a2d5a' : '#6d4fc2') : '#1b1530'); });
      ph.textContent = ['ACTIVATE row ' + row, 'READ burst from the open row', 'PRECHARGE (close the row)'][st];
      layers.forEach((l, i) => l.setAttribute('fill', i === (Math.floor(t * 2) % 8) ? '#2b2150' : '#1b1530'));
    } };
  }

  function sDie(g) {
    cap(g, 30, 34, 'ONE GPU DIE: A GRID OF SMs AROUND A SHARED L2 CACHE (simplified floor plan)', K.text);
    R(g, 120, 60, 760, 400, { fill: '#0d1218', stroke: K.acc, 'stroke-width': 2, rx: 10 });
    for (let i = 0; i < 6; i++) { R(g, 140 + i * 122, 66, 110, 22, { fill: '#1b1530', stroke: K.ctrl, rx: 4 }); T(g, 195 + i * 122, 82, 'HBM ctrl', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.ctrl }); R(g, 140 + i * 122, 432, 110, 22, { fill: '#1b1530', stroke: K.ctrl, rx: 4 }); T(g, 195 + i * 122, 448, 'HBM ctrl', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.ctrl }); }
    const sms = []; const smPos = [];
    for (let gpc = 0; gpc < 4; gpc++) for (let r = 0; r < 2; r++) for (let c = 0; c < 10; c++) {
      const x = 150 + gpc * 180 + (c % 5) * 32, y = (r === 0 ? 100 : 330) + Math.floor(c / 5) * 46;
      sms.push(R(g, x, y, 28, 40, { fill: '#16281a', stroke: '#2f5a12', rx: 3 })); smPos.push([x + 14, y + 20]);
    }
    for (let gpc = 0; gpc < 4; gpc++) { T(g, 230 + gpc * 180, 206, 'GPC ' + gpc, { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted }); }
    R(g, 150, 220, 700, 92, { fill: '#1d2a38', stroke: K.data, rx: 6 }); T(g, 500, 258, 'L2 cache (tens of MB, split in slices) + crossbar', { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: K.data }); T(g, 500, 282, 'every SM can reach every slice; data shared by all SMs lives here', { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted });
    R(g, 40, 160, 70, 200, { fill: K.panel, stroke: K.acc, rx: 8 }); T(g, 75, 250, 'NVLink', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.acc }); T(g, 75, 268, 'PCIe', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.acc });
    R(g, 890, 160, 80, 200, { fill: K.panel, stroke: K.warn, rx: 8 }); T(g, 930, 250, 'NV-HBI', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.warn }); T(g, 930, 268, 'to die 1', { 'text-anchor': 'middle', 'font-size': 11, fill: K.warn });
    const req = O(g, 0, 0, 6, { fill: '#fff', filter: 'drop-shadow(0 0 6px #fff)' }); const lab = T(g, 500, 476, '', { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700 });
    R(g, 30, 490, 940, 95, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 516, ['A memory request travels: SM → crossbar → L2 slice. Hit: ~200–300 clock cycles. Miss: on to a memory controller and HBM, ~500–800 ns', 'in total. At ~2 GHz that is over a thousand cycles of waiting, during which a well-written kernel keeps the SM busy with other work.', 'The number of SMs, their clock and the L2 size are what product spec sheets summarise as "FLOPS" and "cache".'], { 'font-size': 12.4 }, 22);
    return { hot: [{ x: 146, y: 96, w: 166, h: 92, target: 'gp-sm', label: 'Inside one SM' }], update(t) {
      const k = Math.floor(t / 2.4) % sms.length, ph = (t / 2.4) % 1; const s = smPos[(k * 7) % sms.length];
      sms.forEach((r, i) => r.setAttribute('fill', i === (k * 7) % sms.length ? '#2f5a12' : '#16281a'));
      const slice = [200 + ((k * 3) % 6) * 120, 266], mc = [195 + ((k * 3) % 6) * 122, s[1] < 260 ? 77 : 443];
      const miss = k % 2 === 0; const path = miss ? [s, slice, mc, slice, s] : [s, slice, s];
      const p = along(path, ph); req.setAttribute('cx', p[0]); req.setAttribute('cy', p[1]); req.setAttribute('fill', miss ? K.ctrl : K.data);
      lab.textContent = miss ? 'L2 miss → HBM: ~600 ns round trip' : 'L2 hit: ~150 ns round trip'; lab.setAttribute('fill', miss ? K.ctrl : K.data);
    } };
  }

  function sSm(g) {
    cap(g, 30, 34, 'ONE STREAMING MULTIPROCESSOR (SM): FOUR PARTITIONS SHARING ONE MEMORY', K.text);
    R(g, 40, 56, 640, 420, { fill: '#0d1218', stroke: K.acc, 'stroke-width': 2, rx: 10 });
    const sched = [], lanes = [], tcs = [];
    for (let q = 0; q < 4; q++) {
      const x = 56 + (q % 2) * 314, y = 70 + Math.floor(q / 2) * 186;
      R(g, x, y, 300, 172, { fill: K.panel, stroke: K.line, rx: 8 });
      sched.push(R(g, x + 10, y + 10, 280, 24, { fill: '#1d2a38', stroke: K.data, rx: 4 })); T(g, x + 150, y + 27, 'warp scheduler + dispatch (1 instr/clk)', { 'text-anchor': 'middle', 'font-size': 11 });
      R(g, x + 10, y + 40, 280, 24, { fill: '#2a2140', stroke: K.ctrl, rx: 4 }); T(g, x + 150, y + 57, 'register file 64 KB (fastest memory)', { 'text-anchor': 'middle', 'font-size': 11 });
      for (let i = 0; i < 32; i++) lanes.push(R(g, x + 10 + (i % 16) * 11, y + 72 + Math.floor(i / 16) * 13, 9, 11, { fill: '#16281a', stroke: 'none', rx: 1 }));
      T(g, x + 98, y + 114, '32 FP32 / INT lanes', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted });
      tcs.push(R(g, x + 196, y + 70, 94, 56, { fill: '#3a1a0d', stroke: K.optic, 'stroke-width': 2, rx: 6 })); T(g, x + 243, y + 94, 'Tensor', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: K.optic }); T(g, x + 243, y + 110, 'Core', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: K.optic });
      R(g, x + 10, y + 132, 130, 30, { fill: '#1b1f27', stroke: K.line, rx: 4 }); T(g, x + 75, y + 152, 'load / store units', { 'text-anchor': 'middle', 'font-size': 10.5 });
      R(g, x + 150, y + 132, 140, 30, { fill: '#1b1f27', stroke: K.line, rx: 4 }); T(g, x + 220, y + 152, 'SFU (exp, sqrt…)', { 'text-anchor': 'middle', 'font-size': 10.5 });
    }
    R(g, 56, 444, 608, 26, { fill: '#1d2a38', stroke: K.data, rx: 5 }); T(g, 360, 462, 'L1 cache / shared memory ~256 KB + TMA (tile copy engine)', { 'text-anchor': 'middle', 'font-size': 12, fill: K.data });
    R(g, 700, 56, 270, 420, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 716, 82, 'PER SM (Hopper-class, typ.)', K.text);
    [['4', 'partitions, 1 Tensor Core each'], ['128', 'FP32 lanes'], ['256 KB', 'registers'], ['~256 KB', 'L1 + shared memory'], ['64', 'warps resident (2,048 threads)'], ['~2 GHz', 'clock']].forEach(([a, b2], i) => { T(g, 716, 120 + i * 52, a, { 'font-size': 17, 'font-weight': 700, fill: K.acc }); T(g, 716, 140 + i * 52, b2, { 'font-size': 12, fill: K.muted }); });
    T(g, 716, 446, 'Blackwell adds 5th-gen Tensor', { 'font-size': 11.5, fill: K.optic }); T(g, 716, 462, 'Cores with FP4 and Tensor Memory.', { 'font-size': 11.5, fill: K.optic });
    R(g, 30, 490, 940, 95, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 516, ['Every clock, each scheduler picks one warp (32 threads) that is ready and issues its next instruction, either to the 32 simple lanes', 'or to the Tensor Core, which does a whole small matrix multiply. For AI, nearly all the FLOPS come from the four Tensor Cores;', 'the rest of the SM exists to feed them: fetch tiles, hold them in registers and shared memory, and hide memory latency.'], { 'font-size': 12.4 }, 22);
    return { hot: [{ x: 52, y: 66, w: 308, h: 34, target: 'gp-warp', label: 'How warps hide latency', below: false }], update(t) {
      const c = Math.floor(t * 4); sched.forEach((s, i) => s.setAttribute('fill', (c + i) % 3 === 0 ? '#22404f' : '#1d2a38'));
      lanes.forEach((l, i) => l.setAttribute('fill', (Math.floor(i / 32) + c) % 4 === 0 ? '#3b6a16' : '#16281a'));
      tcs.forEach((r, i) => r.setAttribute('fill', (c + i) % 2 ? '#5a2410' : '#3a1a0d'));
    } };
  }

  function sWarp(g) {
    cap(g, 30, 34, 'WARPS: HIDING MEMORY LATENCY BY ALWAYS HAVING SOMETHING ELSE TO DO', K.text);
    R(g, 30, 56, 250, 420, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 46, 82, 'THE CUDA HIERARCHY', K.text);
    [['Grid', 'the whole kernel (e.g. one matmul)', K.acc], ['Thread block', 'runs on one SM, shares its memory', K.data], ['Warp', '32 threads, one instruction at a time', K.optic], ['Thread', 'one lane, its own registers', K.ctrl]].forEach(([a, b2, c], i) => { R(g, 46 + i * 12, 100 + i * 88, 218 - i * 24, 74, { fill: '#0d1218', stroke: c, rx: 8 }); T(g, 58 + i * 12, 126 + i * 88, a, { 'font-size': 14, 'font-weight': 700, fill: c }); const w = b2.split(' '), l1 = [], l2 = []; w.forEach(x => ((l1.join(' ') + ' ' + x).length < 26 - i * 3 && !l2.length ? l1 : l2).push(x)); T(g, 58 + i * 12, 146 + i * 88, l1.join(' '), { 'font-size': 11.5, fill: K.muted }); T(g, 58 + i * 12, 162 + i * 88, l2.join(' '), { 'font-size': 11.5, fill: K.muted }); });
    R(g, 300, 56, 670, 420, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, 316, 446, 'one scheduler, 12 warps, time →', { 'font-size': 12, fill: K.muted }); [['■ issuing (compute)', '#76b900'], ['■ waiting for memory', '#8f6bff'], ['■ ready, queued', '#22d3ee']].forEach(([a, c], i) => T(g, 520 + i * 150, 446, a, { 'font-size': 12, fill: c }));
    const rows = []; for (let w = 0; w < 12; w++) { T(g, 316, 112 + w * 28, 'warp ' + w, { 'font-size': 11, fill: K.muted }); const cells = []; for (let c = 0; c < 40; c++) cells.push(R(g, 372 + c * 14.5, 100 + w * 28, 13, 18, { fill: '#1b1f27', stroke: 'none', rx: 2 })); rows.push(cells); }
    const util = T(g, 316, 468, '', { 'font-size': 13, 'font-weight': 700, fill: K.acc });
    R(g, 30, 490, 940, 95, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 516, ['A warp that asks for data from HBM must wait ~1,000 cycles. Instead of stalling, the scheduler switches (for free, in one clock) to', 'another warp that is ready. With enough warps in flight the compute units never sit idle. This is Little\'s law: requests in flight', '= latency × throughput. Fewer warps, or a longer latency, means idle silicon. The same law governs NVLink and the network.'], { 'font-size': 12.4 }, 22);
    // deterministic pseudo-random schedule: each warp computes 3 cycles then waits ~16
    return { hot: [{ x: 296, y: 52, w: 678, h: 428, target: 'gp-tensor', label: 'Tensor Cores & tiles', inside: true }], update(t) {
      const now = Math.floor(t * 8);
      // each warp: 3 cycles of compute, then a long memory wait; 12 staggered warps keep the scheduler busy
      for (let c = 0; c < 40; c++) {
        const cyc = now - 39 + c;
        for (let w = 0; w < 12; w++) { const ph = ((cyc - w * 3) % 36 + 36) % 36; rows[w][c].setAttribute('fill', ph < 3 ? '#76b900' : ph >= 33 ? '#22404f' : '#3a2d5a'); }
      }
      util.textContent = 'every cycle one warp issues: ~1,000-cycle memory waits hidden by 12 staggered warps';
    } };
  }

  function sTensor(g) {
    cap(g, 30, 34, 'A MATRIX MULTIPLY ON A GPU: TILES CLIMB THE MEMORY LADDER TO THE TENSOR CORE', K.text);
    const box = (x, y, w, hh, c, a, b2) => { R(g, x, y, w, hh, { fill: K.panel, stroke: c, 'stroke-width': 2, rx: 8 }); T(g, x + w / 2, y + 24, a, { 'text-anchor': 'middle', 'font-size': 13.5, 'font-weight': 700, fill: c }); T(g, x + w / 2, y + 44, b2, { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted }); };
    box(30, 70, 200, 260, K.ctrl, 'HBM', 'weights W, activations X'); box(270, 110, 180, 180, K.data, 'L2 cache', 'tiles shared by SMs'); box(490, 140, 170, 120, K.data, 'shared memory', 'one tile per block (TMA copy)'); box(700, 160, 120, 80, K.ctrl, 'registers', 'fragments'); box(850, 150, 120, 100, K.optic, 'Tensor Core', 'D = A·B + C');
    const gA = [], gB = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { gA.push(R(g, 46 + c * 14, 120 + r * 14, 12, 12, { fill: '#2a2140', stroke: 'none' })); gB.push(R(g, 140 + c * 14, 120 + r * 14, 12, 12, { fill: '#2a2140', stroke: 'none' })); }
    T(g, 88, 220, 'X (tokens × d)', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted }); T(g, 182, 220, 'W (d × d)', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted });
    const path = [[180, 250], [270, 200], [450, 200], [490, 200], [660, 200], [700, 200], [820, 200], [850, 200]]; P(g, ptsD(path), { stroke: K.line, 'stroke-width': 2, 'stroke-dasharray': '4 4' });
    const tile = R(g, 0, 0, 22, 22, { fill: '#fff', stroke: 'none', rx: 3, filter: 'drop-shadow(0 0 6px #fff)' });
    R(g, 30, 350, 450, 125, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 46, 376, 'NUMBER FORMATS: FEWER BITS, MORE TOKENS', K.text);
    [['FP16 / BF16', 2, 1], ['FP8', 1, 2], ['FP4 (Blackwell)', 0.5, 4]].forEach(([n, by, sp], i) => { T(g, 46, 404 + i * 24, n, { 'font-size': 12.5 }); R(g, 180, 392 + i * 24, by * 50, 14, { fill: K.ctrl, stroke: 'none', rx: 3 }); T(g, 180 + by * 50 + 8, 404 + i * 24, by + ' B/value · ' + sp + '× math & capacity', { 'font-size': 11.5, fill: K.muted }); });
    R(g, 500, 350, 470, 125, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 516, 376, 'REUSE IS EVERYTHING', K.text);
    lines(g, 516, 402, ['A tile loaded once into shared memory is used by many', 'multiply-adds. Bigger tiles and bigger batches = more math', 'per byte from HBM (higher arithmetic intensity).', 'Decode with batch 1 reuses each weight only once: slow.'], { 'font-size': 12.2 }, 19);
    R(g, 30, 490, 940, 95, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 516, ['Each output number is a row of X times a column of W. The kernel cuts X and W into tiles, streams them HBM → L2 → shared memory', '→ registers, and the Tensor Core multiplies whole tiles per instruction. The whole game is to keep the Tensor Cores fed:', 'if tiles arrive slower than the Tensor Core consumes them, the GPU is memory-bound and its FLOPS are wasted.'], { 'font-size': 12.4 }, 22);
    return { hot: [{ x: 846, y: 146, w: 128, h: 108, target: 'gp-ladder', label: 'The latency & bandwidth ladder', below: true }], update(t) {
      const u = (t * 0.25) % 1; const p = along(path, u); tile.setAttribute('x', p[0] - 11); tile.setAttribute('y', p[1] - 11);
      const k = Math.floor(t * 1.5); gA.forEach((c, i) => c.setAttribute('fill', Math.floor(i / 6) % 6 === k % 6 ? '#8f6bff' : '#2a2140')); gB.forEach((c, i) => c.setAttribute('fill', i % 6 === Math.floor(k / 6) % 6 ? '#8f6bff' : '#2a2140'));
    } };
  }

  const LADDER = [
    ['Registers', 'in the SM', '256 KB / SM', 1, '1 cycle (< 1 ns)', 0.6, '≈ 100+ TB/s aggregate', K.acc],
    ['Shared memory / L1', 'in the SM', '~256 KB / SM', 30, '~30 cycles ≈ 15 ns', 15, '≈ 30–40 TB/s aggregate', K.acc],
    ['L2 cache', 'on the die', 'tens of MB', 250, '~250 cycles ≈ 150 ns', 150, '≈ 10–20 TB/s', K.data],
    ['HBM', 'same package', '~190 GB', 1200, '~1,200 cycles ≈ 600 ns', 600, '≈ 8 TB/s', K.ctrl],
    ['Other die (NV-HBI)', 'same package', '(its HBM)', 1400, '≈ +ns over local', 700, '10 TB/s', K.warn],
    ['Peer GPU over NVLink', 'same rack', '72 × 190 GB', 0, '≈ 1–3 µs (with software)', 2000, '1.8 TB/s', K.acc],
    ['CPU memory over C2C', 'same superchip', '480 GB', 0, '≈ 1 µs', 1000, '0.9 TB/s', K.ctrl],
    ['Remote GPU via CPO fabric', 'other racks', 'whole factory', 0, '≈ 3–10 µs (RDMA)', 6000, '0.1 TB/s per 800G port', K.optic],
    ['Storage over network', 'storage cluster', 'petabytes', 0, '≈ 0.1–1 ms', 200000, '≈ 0.05 TB/s per node', K.muted]];
  function sLadder(g) {
    cap(g, 30, 34, 'THE LADDER: EVERY STEP AWAY FROM THE TENSOR CORE COSTS ~10× MORE TIME', K.text);
    T(g, 40, 70, 'level', { 'font-size': 11.5, fill: K.muted }); T(g, 330, 70, 'latency (log scale, 1 ns → 1 ms)', { 'font-size': 11.5, fill: K.muted }); T(g, 760, 70, 'bandwidth', { 'font-size': 11.5, fill: K.muted });
    const lx = ns => 330 + (Math.log10(Math.max(0.5, ns)) - Math.log10(0.5)) / (Math.log10(1e6) - Math.log10(0.5)) * 400;
    [1, 10, 100, 1000, 1e4, 1e5, 1e6].forEach(v => { L(g, lx(v), 78, lx(v), 440, { stroke: '#18202c' }); T(g, lx(v), 456, v >= 1e6 ? '1 ms' : v >= 1e3 ? (v / 1e3) + ' µs' : v + ' ns', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted }); });
    const bars = LADDER.map(([n, where, capy, , lat, ns, bw, c], i) => { const y = 84 + i * 40; T(g, 40, y + 16, n, { 'font-size': 13, 'font-weight': 700, fill: c }); T(g, 40, y + 32, where + ' · ' + capy, { 'font-size': 10.5, fill: K.muted }); const b = R(g, 330, y + 4, lx(ns) - 330, 18, { fill: c, stroke: 'none', rx: 3, opacity: 0.75 }); if (lx(ns) > 560) T(g, lx(ns) - 6, y + 17, lat, { 'font-size': 10.5, fill: '#fff', 'text-anchor': 'end', 'font-weight': 700 }); else T(g, lx(ns) + 6, y + 17, lat, { 'font-size': 10.5, fill: K.text }); T(g, 760, y + 17, bw, { 'font-size': 11.5 }); return b; });
    R(g, 30, 470, 940, 115, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 50, 496, ['Two rules follow from this ladder, and every inference system is built on them:', '1. Keep data as close to the Tensor Cores as possible, and reuse it as many times as you can once it is there.', '2. When data must travel (NVLink, the CPO fabric, storage), move it in big chunks and overlap the transfer with compute.', 'The CPO switch is the rung that connects racks: its microseconds and its 800G ports decide how far a model can be spread.'], { 'font-size': 12.4 }, 22);
    const pulse = O(g, 330, 0, 6, { fill: '#fff', filter: 'drop-shadow(0 0 6px #fff)' });
    return { hot: [], update(t) { const i = Math.floor(t / 1.3) % LADDER.length, u = (t / 1.3) % 1; pulse.setAttribute('cx', 330 + u * (lx(LADDER[i][5]) - 330)); pulse.setAttribute('cy', 97 + i * 40); bars.forEach((b, j) => b.setAttribute('opacity', j === i ? 1 : 0.55)); } };
  }

  const LV = [
    { id: 'gp-server', name: 'The server', size: '~0.5 m', scene: sServer, title: 'Where a request lands: the GPU server', sub: 'CPU, GPUs, memory and three kinds of links',
      plain: 'Your prompt is processed in a GPU server. In an NVL72 rack, each compute tray holds two <b>GB200 superchips</b>: one Grace CPU joined to two Blackwell GPUs. The CPU handles text (tokenizing, scheduling); the GPUs do all the model math. Each GPU has three roads out: <b>NVLink</b> to the other GPUs in the rack, <b>NVLink-C2C</b> to its CPU, and an 800G <b>NIC</b> to the CPO switch fabric.',
      body: '<p>The speeds differ by more than 10×: NVLink 1.8 TB/s per GPU, C2C 900 GB/s, the NIC 100 GB/s. That ratio decides how a model is split across GPUs: the chatty parts stay on NVLink, and only what must leave the rack crosses the CPO switches.</p>',
      facts: [['1 CPU + 2 GPUs', 'per GB200 superchip', 'nv'], ['1.8 TB/s', 'NVLink per GPU', 'nv'], ['900 GB/s', 'NVLink-C2C CPU↔GPU', 'nv'], ['800 Gb/s', 'ConnectX-8 NIC per GPU', 'nv']],
      cpoTxt: 'Each GPU\'s NIC is the far end of a CPO switch port. Every byte that leaves the NVLink domain (KV caches, expert traffic, multi-rack pipelines, training gradients) goes through your switch, at roughly <b>1/18 of NVLink bandwidth</b>.',
      more: 'The front-end network (BlueField DPU) carries user requests, storage and management. It is separate from the compute fabric where the CPO switches sit.', links: [['factory/tray', 'AI Factory course: compute tray']] },
    { id: 'gp-package', name: 'The package', size: '~10 cm', scene: sPackage, title: 'The GPU package: two dies, eight memory towers', sub: '208 billion transistors and ~190 GB of HBM on one base',
      plain: 'The "GPU" is really two huge compute dies joined by a 10 TB/s die-to-die link (<b>NV-HBI</b>) so software sees one GPU, surrounded by eight stacks of <b>HBM</b> memory. Everything sits on one base a few millimetres apart, because moving data costs energy for every millimetre it travels.',
      body: '<p>A die cannot be bigger than the lithography tool\'s field (~800 mm², the reticle limit), so more compute means more dies in one package. The memory is the real bottleneck for inference: model weights and the KV cache live in HBM and must be streamed to the compute dies for every token.</p>',
      facts: [['208 B', 'transistors (B200)', 'nv'], ['10 TB/s', 'NV-HBI die-to-die', 'nv'], ['~8 TB/s', 'HBM3e bandwidth', 'nv'], ['~186–192 GB', 'HBM3e capacity', 'nv']],
      cpoTxt: 'The same physics that puts HBM next to the GPU puts optics next to the switch ASIC: <b>short electrical paths</b> save energy per bit. A GPU package and a CPO package are both answers to "data movement costs more than math".',
      more: 'NVLink and PCIe/C2C I/O also leave from the die edges. Die-edge length ("shoreline") limits total I/O bandwidth for GPUs and switch ASICs alike.', links: [['factory/gpu', 'AI Factory course: GPU package']] },
    { id: 'gp-hbm', name: 'HBM memory', size: '~1 cm', scene: sHbm, title: 'HBM: high bandwidth, but not low latency', sub: 'Stacked DRAM, thousands of wires, rows and banks',
      plain: 'Each HBM stack is a tower of 8–12 DRAM chips connected by vertical wires (TSVs) and sitting on a logic die. It talks to the GPU over 1,024+ wires, so its <b>bandwidth</b> is enormous. But each read must first <b>open a row</b> inside a DRAM bank, so the <b>latency</b> of the first byte is hundreds of nanoseconds.',
      body: '<p>Total HBM bandwidth ≈ stacks × interface width × per-pin rate. DRAM works best when it reads whole open rows: random small reads waste most of the bandwidth. GPU kernels therefore read large, contiguous tiles.</p>',
      facts: [['8–12', 'DRAM dies per stack', 'typ'], ['1,024+', 'data wires per stack', 'typ'], ['~500–800 ns', 'load-to-use latency from an SM', 'est'], ['~1 TB/s', 'per stack (HBM3e)', 'est']],
      cpoTxt: 'Inference throughput per GPU is roughly <b>HBM bandwidth ÷ bytes per token</b>. When a model is too big for one GPU\'s HBM, it is spread over more GPUs, and part of the "memory traffic" becomes <b>network traffic</b>: NVLink first, then your CPO fabric.',
      more: 'HBM power is a few pJ per bit, several times less than going off-package, but at 8 TB/s it still adds up to tens of watts per GPU.', links: [] },
    { id: 'gp-die', name: 'The die', size: '~3 cm', scene: sDie, title: 'Inside the die: SMs, L2 cache, memory controllers', sub: 'Where a memory request travels on the chip',
      plain: 'A die is a grid of identical <b>SMs</b> (streaming multiprocessors) grouped into GPCs, a large shared <b>L2 cache</b> in the middle with a crossbar that every SM can reach, <b>memory controllers</b> on the edges feeding the HBM stacks, and I/O (NVLink, PCIe, NV-HBI) on the sides.',
      body: '<p>A load from an SM first checks its own L1, then crosses the chip to an L2 slice (~150 ns round trip on a hit). On a miss it continues to a memory controller and HBM (~600 ns). Kernels are designed so that most loads hit in shared memory or L2.</p>',
      facts: [['~100–150+', 'SMs per GPU', 'est'], ['tens of MB', 'L2 cache', 'est'], ['~150 ns', 'L2 hit latency', 'est'], ['~600 ns', 'HBM latency', 'est']],
      cpoTxt: 'The die has the same structure as a switch ASIC: many parallel engines (SMs ↔ packet pipelines), a shared buffer (L2 ↔ packet buffer), and I/O around the edges (HBM and NVLink ↔ SerDes to the optical engines).',
      more: 'H100 SXM: 132 SMs and 50 MB of L2 (NVIDIA public). Blackwell has more SMs across two dies and a larger L2; exact figures vary by product.', links: [['factory/die', 'AI Factory course: inside one die']] },
    { id: 'gp-sm', name: 'One SM', size: '~1 mm', scene: sSm, title: 'One SM: four partitions and their Tensor Cores', sub: 'Schedulers, registers, lanes, Tensor Cores, shared memory',
      plain: 'An SM has four partitions. Each has a <b>warp scheduler</b> that issues one instruction per clock, a 64 KB <b>register file</b>, 32 simple arithmetic lanes and one <b>Tensor Core</b>. The four partitions share ~256 KB of <b>L1 / shared memory</b> and a <b>TMA</b> unit that copies whole data tiles in the background.',
      body: '<p>For AI almost all FLOPS come from the Tensor Cores. Everything else in the SM exists to keep them fed: registers and shared memory hold tiles close by, and many warps resident at once hide the long wait for HBM.</p>',
      facts: [['4', 'Tensor Cores per SM', 'typ'], ['256 KB', 'register file per SM', 'typ'], ['~256 KB', 'L1 + shared memory', 'typ'], ['2,048', 'threads resident (64 warps)', 'typ']],
      cpoTxt: 'Registers and shared memory are on-chip "SRAM": ~1–30 cycles away. Each step outward (L2, HBM, NVLink, CPO fabric) costs roughly 10× more time. Your switch is several rungs out, so data crossing it must be <b>prefetched and overlapped</b> with compute.',
      more: 'Blackwell adds 5th-generation Tensor Cores with FP4 support and a dedicated Tensor Memory per SM for accumulators.', links: [['factory/sm', 'AI Factory course: SM']] },
    { id: 'gp-warp', name: 'Warps', scene: sWarp, title: 'Threads, warps and latency hiding', sub: 'Why a GPU needs tens of thousands of threads',
      plain: 'A kernel runs as a <b>grid</b> of <b>thread blocks</b>. Each block runs on one SM and is split into <b>warps</b> of 32 threads that execute the same instruction together. When a warp waits for memory, the scheduler instantly switches to another ready warp. With enough warps, the wait is hidden.',
      body: '<p>This is Little\'s law: <i>work in flight = latency × throughput</i>. A GPU at full speed needs megabytes of memory requests in flight to cover ~600 ns of HBM latency at 8 TB/s. If there isn\'t enough independent work (small batch, small layer), the GPU stalls.</p>',
      facts: [['32', 'threads per warp', 'typ'], ['1 clock', 'to switch warps', 'typ'], ['~5 MB', 'in flight to cover HBM latency (8 TB/s × 600 ns)', 'est'], ['occupancy', 'resident warps / max', 'typ']],
      cpoTxt: 'Exactly the same law applies to the network: to keep an 800G port busy across a 5 µs round trip, ~500 KB must be in flight. Latency at the switch directly raises the amount of work that must be queued to keep GPUs busy.',
      more: 'Divergence (threads of a warp taking different branches) serialises the warp. AI kernels avoid branches and keep all 32 lanes doing the same math.', links: [] },
    { id: 'gp-tensor', name: 'Tensor Cores', scene: sTensor, title: 'Matrix multiply: tiles, reuse and number formats', sub: 'The data path from HBM to the Tensor Core',
      plain: 'Every layer of a model is mostly <b>matrix multiplications</b> (GEMMs): activations × weights. The kernel cuts the matrices into <b>tiles</b>, moves them HBM → L2 → shared memory → registers, and the Tensor Core multiplies a whole tile per instruction. Smaller number formats (<b>FP8, FP4</b>) halve the bytes and double the math per clock.',
      body: '<p>The key ratio is <b>arithmetic intensity</b>: FLOPs per byte loaded. Large batches reuse each weight many times (compute-bound, efficient). Generating one token for one user reuses each weight once (memory-bound: the Tensor Cores mostly wait).</p>',
      facts: [['2·M·N·K', 'FLOPs of one GEMM', 'typ'], ['FP4', 'new in Blackwell Tensor Cores', 'nv'], ['~4.5 PFLOPS', 'dense FP8 per B200-class GPU', 'est'], ['~560', 'FLOP/byte needed to be compute-bound (FP8)', 'est']],
      cpoTxt: 'Quantization (FP8/FP4) also shrinks everything the network carries: KV caches, activations and expert traffic. Halving bytes per value halves the time those transfers spend on your 800G links.',
      more: 'Ridge point = peak FLOPS ÷ memory bandwidth. Below it a kernel is memory-bound; above it compute-bound. Roughly 4.5 PFLOPS ÷ 8 TB/s ≈ 560 FLOP/byte.', links: [['factory/tensor', 'AI Factory course: Tensor Core']] },
    { id: 'gp-ladder', name: 'The ladder', scene: sLadder, title: 'The latency and bandwidth ladder', sub: 'From a register to another rack, and what each step costs',
      plain: 'Data lives on a ladder: registers (1 cycle), shared memory (~15 ns), L2 (~150 ns), HBM (~600 ns), another GPU over NVLink (~µs), another rack through the CPO fabric (several µs), storage (100 µs+). Each step down is roughly <b>10× slower</b> and has <b>less bandwidth</b> per GPU.',
      body: '<p>Every serving and training system is designed around this ladder: keep the hottest data closest, move data in big blocks, and overlap transfers with computation so the Tensor Cores never wait.</p>',
      facts: [['~1 cycle', 'register', 'typ'], ['~600 ns', 'HBM', 'est'], ['~1–3 µs', 'peer GPU via NVLink (incl. software)', 'est'], ['~3–10 µs', 'remote GPU via the CPO fabric (RDMA)', 'est']],
      cpoTxt: 'Your switch adds a few hundred nanoseconds per hop, and the fabric\'s tail latency and congestion behaviour decide the rung below NVLink. For inference it matters most for <b>disaggregated KV transfers</b> and <b>expert all-to-all</b>; for training, for every all-reduce.',
      more: 'Latency values are order-of-magnitude estimates from public microbenchmarks; they vary by product, clock and software stack.', links: [] }
  ];

  // ================================================================ prompt → response journey
  const JP = [[50, 70, 'Your app', 'e', 'up'], [160, 70, 'Internet', 'e', 'up'], [270, 70, 'Front-end', 'e', 'up'], [380, 70, 'CPU: tokenize', 'e', 'up'], [490, 70, 'GPU: prefill', 'e', 'up'], [600, 70, 'NIC', 'e', 'up'], [700, 70, 'CPO leaf', 'o', 'up'], [800, 70, 'CPO spine', 'o', 'up'], [900, 70, 'CPO leaf', 'o', 'up'], [900, 170, 'NIC', 'e', 'down'], [900, 270, 'GPU: decode', 'e', 'down'], [690, 270, 'CPU: detokenize', 'e', 'down'], [480, 270, 'Front-end', 'e', 'down'], [260, 270, 'Internet', 'e', 'down'], [50, 270, 'Your screen', 'e', 'down']];
  const JS = [
    { r: [0, 2], t: 'Prompt leaves your app', d: 'Your text is sent over HTTPS through the internet to the provider\'s data center: typically <b>10–100 ms</b> of round-trip time, the same order as the whole rest of the first-token delay.' },
    { r: [2, 3], t: 'Front-end and scheduler', d: 'A load balancer authenticates the request and a scheduler picks a model replica that has free GPU memory for a new <b>KV cache</b>. If all are busy, the request waits in a queue: often the biggest part of the delay at peak hours.' },
    { r: [3, 4], t: 'Tokenize and hand to the GPU', d: 'The CPU splits the text into <b>tokens</b> (word pieces, ~4 characters each) and turns them into integer IDs. A few kilobytes cross NVLink-C2C into GPU memory: microseconds.' },
    { r: [4, 4], t: 'Prefill', d: 'All prompt tokens go through all layers <b>at once</b>. Big matrix multiplies, so the GPU is <b>compute-bound</b>. Each layer writes its keys and values into the KV cache in HBM. Tensor-parallel GPUs exchange partial results over NVLink after every layer. Result: the first output token (TTFT ≈ 0.1–1 s).' },
    { r: [4, 9], t: 'KV cache crosses the CPO fabric', d: 'In <b>disaggregated serving</b> (e.g. NVIDIA Dynamo), prefill and decode run on different GPU pools. The KV cache (hundreds of MB to GBs) is sent by RDMA: NIC → CPO leaf → spine → leaf → NIC. At 800 Gb/s, 1 GB takes ~10 ms, and it must not stall behind other traffic.' },
    { r: [9, 10], t: 'Into the decode GPU\'s HBM', d: 'The KV cache lands in the decode GPU\'s memory via GPUDirect RDMA (no CPU copy). Decode can start as soon as the first layers arrive.' },
    { r: [10, 10], t: 'Decode loop: one token at a time', d: 'Each step reads <b>all active weights and the whole KV cache</b> from HBM to produce one token for every user in the batch: <b>memory-bound</b>, ~10–50 ms per token. With mixture-of-experts spread over many GPUs, tokens are exchanged (all-to-all) every layer, sometimes across the CPO fabric.' },
    { r: [10, 11], t: 'Sample and detokenize', d: 'The model outputs a score (logit) for every word piece in its vocabulary; sampling picks one, and the CPU turns token IDs back into text.' },
    { r: [11, 14], t: 'Stream back to your screen', d: 'Each token is streamed immediately (server-sent events), so you see the answer appear word by word while decode continues. A 500-token answer at 20 ms/token takes ~10 s.' }
  ];

  // ================================================================ page builders
  function journeyPage(p, ctx) {
    ctx.onFrame(CE.journeyBlock(p, {
      pts: JP, steps: JS, optical: i => i >= 6 && i <= 9, big: l => /CPO/.test(l), stepTime: 5,
      decorate(g) {
        R(g, 340, 30, 190, 120, { fill: 'rgba(118,185,0,.05)', stroke: '#2f5a12', 'stroke-dasharray': '5 5', rx: 10 }); T(g, 435, 144, 'PREFILL SERVER', { 'text-anchor': 'middle', fill: K.acc, 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': 1.5 });
        R(g, 650, 30, 290, 90, { fill: 'rgba(255,107,61,.06)', stroke: K.optic, 'stroke-dasharray': '5 5', rx: 10 }); T(g, 795, 114, 'CPO SWITCH FABRIC', { 'text-anchor': 'middle', fill: K.optic, 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': 1.5 });
        R(g, 640, 200, 320, 110, { fill: 'rgba(118,185,0,.05)', stroke: '#2f5a12', 'stroke-dasharray': '5 5', rx: 10 }); T(g, 800, 215, 'DECODE SERVER', { 'text-anchor': 'middle', fill: K.acc, 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': 1.5 });
      }
    }));
    p.appendChild(h('div', { class: 'callout', html: 'Two phases with opposite needs: <b>prefill</b> is a burst of math (compute-bound) and <b>decode</b> is a long trickle of memory reads (bandwidth-bound). Splitting them onto different GPUs lets each be tuned, but it puts the KV cache on the network. That is a new, latency-sensitive job for the scale-out fabric.' }));
  }

  // toy tokenizer
  function tokensPage(p) {
    const ta = h('textarea', { rows: 3, style: 'width:100%;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;font-size:15px' });
    ta.value = 'Explain how a co-packaged optics switch saves power in an AI factory.';
    const out = h('div', { style: 'margin-top:10px' }), stats = h('div', { class: 'af-out', style: 'margin-top:10px' });
    p.appendChild(h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Type a prompt'), ta, out, stats));
    const cols = ['#2f5a12', '#1d3a4a', '#4a2a5a', '#5a3a12', '#123a3a', '#4a1d2a'];
    function hash(s) { let x = 2166136261; for (const ch of s) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x % 128000; }
    function tok(s) {
      const parts = s.match(/\s?[A-Za-z]+|\s?\d|\s?[^\sA-Za-z\d]|\s+/g) || []; const out2 = [];
      parts.forEach(pp => { const core = pp.trim(); if (core.length <= 6) out2.push(pp); else { const lead = pp.startsWith(' ') ? ' ' : ''; let rest = core; let first = true; while (rest.length) { const n = rest.length > 7 ? 4 + (rest.length % 3) : rest.length; out2.push((first ? lead : '') + rest.slice(0, n)); rest = rest.slice(n); first = false; } } });
      return out2;
    }
    function go() {
      const t = tok(ta.value); out.innerHTML = t.map((x, i) => '<span title="ID ' + hash(x) + '" style="display:inline-block;margin:2px;padding:3px 6px;border-radius:5px;background:' + cols[i % cols.length] + ';font-family:var(--mono);font-size:13.5px;white-space:pre">' + C.esc(x).replace(/ /g, '·') + '</span>').join('') +
        '<div class="muted" style="font-family:var(--mono);font-size:12px;margin-top:8px">IDs: [' + t.slice(0, 24).map(hash).join(', ') + (t.length > 24 ? ', …' : '') + ']</div>';
      const n = t.length, kv = n * 320;
      stats.innerHTML = fx(n, 'tokens (toy tokenizer)', 'est') + fx((ta.value.length / Math.max(1, n)).toFixed(1), 'characters per token', 'est') + fx((kv / 1024).toFixed(1) + ' MB', 'KV cache for this prompt (70B-class model, FP16)', 'est') + fx((n * 2 * 70e9 / 1e12).toFixed(1) + ' TFLOP', 'prefill work (2 × params × tokens)', 'est');
    }
    ta.addEventListener('input', go); go();
    p.appendChild(h('div', { class: 'af-facts', html: fx('~100–200k', 'vocabulary size of modern tokenizers', 'typ') + fx('~4', 'English characters per token', 'typ') + fx('d ≈ 4k–16k', 'numbers per token after embedding', 'typ') + fx('2–4 B', 'per number (FP16/BF16) in activations', 'typ') }));
    p.appendChild(h('div', { class: 'callout', html: '<b>What happens next:</b> each token ID selects one row of the <b>embedding table</b> (a learned vector of thousands of numbers). From here on the model only sees vectors, and every layer transforms each token\'s vector using its neighbours (attention) and a large feed-forward network (MLP). This toy splitter only imitates the idea; real tokenizers (BPE) learn their pieces from data.' }));
  }

  const LAYER = [['Input vectors', 'one vector of d numbers per token', K.muted], ['Norm', 'rescale each vector', K.muted], ['Q, K, V projections', 'GEMM: 3 weight matrices from HBM', K.optic], ['Attention', 'each token looks at earlier tokens; reads the whole KV cache', K.ctrl], ['Output projection', 'GEMM', K.optic], ['All-reduce (TP)', 'GPUs sum partial results over NVLink', K.acc], ['Norm', 'rescale', K.muted], ['MLP / MoE experts', 'the biggest GEMMs; MoE sends each token to 2–8 of many experts', K.optic], ['All-reduce / all-to-all', 'NVLink, or the CPO fabric when experts span racks', K.acc], ['Next layer', 'repeat ×L (e.g. 60–120 layers)', K.muted]];
  function layerPage(p, ctx) {
    const W = 1000, H = 300; let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    LAYER.forEach(([a, b2, c], i) => { const x = 20 + (i % 5) * 196, y = i < 5 ? 40 : 170; s += '<rect id="ly' + i + '" x="' + x + '" y="' + y + '" width="180" height="96" rx="10" fill="#111720" stroke="' + c + '" stroke-width="2"/><text x="' + (x + 90) + '" y="' + (y + 30) + '" text-anchor="middle" fill="' + c + '" font-size="14" font-weight="700">' + a + '</text>'; const w = b2.split(' '), ls = [[]]; w.forEach(x2 => { const cur = ls[ls.length - 1]; if ((cur.join(' ') + ' ' + x2).length > 24) ls.push([x2]); else cur.push(x2); }); ls.forEach((l, j) => { s += '<text x="' + (x + 90) + '" y="' + (y + 52 + j * 16) + '" text-anchor="middle" fill="#c3cfdc" font-size="11.5">' + l.join(' ') + '</text>'; }); });
    s += '<path d="M200 88 L216 88 M396 88 L412 88 M592 88 L608 88 M788 88 L804 88 M890 136 L890 152 L110 152 L110 170 M200 218 L216 218 M396 218 L412 218 M592 218 L608 218 M788 218 L804 218" stroke="#8a99ad" stroke-width="2" fill="none"/><text x="500" y="290" text-anchor="middle" fill="#8a99ad" font-size="12">orange = matrix multiply with weights from HBM · purple = attention over the KV cache · green = communication between GPUs</text></svg>';
    const wrap = h('div', { html: s }); p.appendChild(wrap);
    const desc = h('div', { class: 'callout' }); p.appendChild(desc);
    let tt = 0, cur = -1;
    ctx.onFrame(dt => { tt += C.course.REDUCED ? 0 : dt; const k = Math.floor(tt / 2.2) % LAYER.length; if (k === cur) return; cur = k; LAYER.forEach((_, i) => { const r = wrap.querySelector('#ly' + i); if (r) r.setAttribute('fill', i === k ? '#1d2a38' : '#111720'); }); desc.innerHTML = '<b>' + LAYER[k][0] + ':</b> ' + LAYER[k][1] + '.'; });
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Part</th><th>Work per token</th><th>Data it must read</th><th>Bound by</th></tr>' +
      '<tr><td><b>Projections + MLP</b> (GEMMs)</td><td>≈ 2 × parameters FLOPs</td><td>all (active) weights, once per step for the whole batch</td><td>compute in prefill, <b>HBM bandwidth in decode</b></td></tr>' +
      '<tr><td><b>Attention</b></td><td>grows with context length</td><td>the KV cache of <i>this</i> sequence: grows with every token</td><td>HBM bandwidth (long contexts)</td></tr>' +
      '<tr><td><b>All-reduce (tensor parallel)</b></td><td>2 per layer</td><td>a few KB–MB per step</td><td><b>latency</b> of NVLink (decode) / bandwidth (prefill)</td></tr>' +
      '<tr><td><b>All-to-all (experts)</b></td><td>2 per MoE layer</td><td>tokens × d × top-k × bytes</td><td>NVLink, or the CPO fabric if experts span racks</td></tr>' }));
  }

  function prefillPage(p, ctx) {
    const W = 1000, H = 280; const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'af-jsvg'); svg.style.background = '#05070a'; svg.style.border = '1px solid var(--line)'; svg.style.borderRadius = '12px';
    p.appendChild(svg); const g = svg;
    T(g, 20, 26, 'PREFILL: all prompt tokens at once', { fill: K.optic, 'font-size': 13, 'font-weight': 700 }); T(g, 520, 26, 'DECODE: one new token per step, for every user in the batch', { fill: K.ctrl, 'font-size': 13, 'font-weight': 700 });
    const pt = []; for (let i = 0; i < 16; i++) pt.push(R(g, 20 + i * 28, 44, 24, 24, { fill: '#1b1f27', stroke: K.optic, rx: 4 }));
    T(g, 20, 100, 'GPU compute', { 'font-size': 12, fill: K.muted }); const pc = R(g, 120, 88, 0, 16, { fill: K.optic, stroke: 'none', rx: 3 }); R(g, 120, 88, 340, 16, { fill: 'none', stroke: K.line, rx: 3 });
    T(g, 20, 128, 'HBM traffic', { 'font-size': 12, fill: K.muted }); const pm = R(g, 120, 116, 0, 16, { fill: K.ctrl, stroke: 'none', rx: 3 }); R(g, 120, 116, 340, 16, { fill: 'none', stroke: K.line, rx: 3 });
    const pl = T(g, 20, 160, '', { 'font-size': 12.5 });
    const dt2 = []; for (let i = 0; i < 16; i++) dt2.push(R(g, 520 + i * 28, 44, 24, 24, { fill: '#1b1f27', stroke: '#2a3340', rx: 4 }));
    T(g, 520, 100, 'GPU compute', { 'font-size': 12, fill: K.muted }); const dc = R(g, 620, 88, 0, 16, { fill: K.optic, stroke: 'none', rx: 3 }); R(g, 620, 88, 340, 16, { fill: 'none', stroke: K.line, rx: 3 });
    T(g, 520, 128, 'HBM traffic', { 'font-size': 12, fill: K.muted }); const dm = R(g, 620, 116, 0, 16, { fill: K.ctrl, stroke: 'none', rx: 3 }); R(g, 620, 116, 340, 16, { fill: 'none', stroke: K.line, rx: 3 });
    const dl = T(g, 520, 160, '', { 'font-size': 12.5 });
    R(g, 20, 186, 960, 80, { fill: K.panel, stroke: K.line, rx: 10 });
    T(g, 36, 212, 'Prefill: weights are read once and reused for every prompt token → many FLOPs per byte → Tensor Cores busy (compute-bound).', { 'font-size': 12.6 });
    T(g, 36, 236, 'Decode: all weights + the KV cache are read again for every single new token → few FLOPs per byte → waiting on HBM (memory-bound).', { 'font-size': 12.6 });
    T(g, 36, 258, 'Batching many users together in decode is how serving systems recover efficiency.', { 'font-size': 12.6, fill: K.acc });
    let t = 0;
    ctx.onFrame(d => {
      t += C.course.REDUCED ? 0 : d; const cyc = t % 9;
      const pf = Math.min(1, cyc / 1.2); pt.forEach((r, i) => r.setAttribute('fill', cyc < 1.2 ? '#3a1a0d' : '#1b1f27')); pc.setAttribute('width', cyc < 1.2 ? 330 : 20); pm.setAttribute('width', cyc < 1.2 ? 90 : 0); pl.textContent = cyc < 1.2 ? 'processing 16 prompt tokens together…' : '✓ first token ready (TTFT)'; pl.setAttribute('fill', cyc < 1.2 ? K.text : K.acc); void pf;
      const n = cyc < 1.2 ? 0 : Math.min(16, Math.floor((cyc - 1.2) / 0.45) + 1); const inStep = cyc >= 1.2 && ((cyc - 1.2) % 0.45) < 0.3;
      dt2.forEach((r, i) => { r.setAttribute('fill', i < n ? (i === n - 1 && inStep ? '#4a2a5a' : '#2a2140') : '#1b1f27'); r.setAttribute('stroke', i < n ? K.ctrl : '#2a3340'); });
      dc.setAttribute('width', inStep ? 60 : 0); dm.setAttribute('width', inStep ? 335 : 0); dl.textContent = n ? 'token ' + n + ': read all weights + KV cache again' : 'waiting for prefill…'; dl.setAttribute('fill', K.text);
    });
    p.appendChild(h('table', { class: 'table', html: '<tr><th></th><th>Prefill</th><th>Decode</th></tr>' +
      '<tr><td><b>Tokens per step</b></td><td>the whole prompt (100s–100,000s)</td><td>1 per sequence (× batch)</td></tr>' +
      '<tr><td><b>Limited by</b></td><td>Tensor Core FLOPS</td><td>HBM bandwidth (weights + KV cache)</td></tr>' +
      '<tr><td><b>User-visible metric</b></td><td><b>TTFT</b>: time to first token</td><td><b>TPOT</b>: time per output token</td></tr>' +
      '<tr><td><b>Typical value</b></td><td>0.1–1 s ' + B('est') + '</td><td>10–50 ms per token ' + B('est') + '</td></tr>' +
      '<tr><td><b>Network traffic</b></td><td>bursts: TP all-reduce (NVLink), KV cache export (fabric)</td><td>small, frequent, latency-sensitive collectives every layer</td></tr>' }));
  }

  function kvPage(p) {
    CE.sliders(p, 'KV cache size', [['layers', 'Layers', 16, 128, 1, 80, ''], ['kvh', 'KV heads (GQA)', 1, 64, 1, 8, ''], ['hd', 'Head dimension', 64, 256, 32, 128, ''], ['by', 'Bytes per value (2 = FP16, 1 = FP8)', 0.5, 2, 0.5, 2, 'B'], ['ctx', 'Context length (prompt + answer)', 1, 128, 1, 8, 'k tokens'], ['users', 'Concurrent sequences on the GPU group', 1, 512, 1, 64, ''], ['wgt', 'Model weights', 10, 1500, 10, 140, 'GB'], ['gpus', 'GPUs in the group (× ~190 GB)', 1, 72, 1, 8, '']], (v, el) => {
      const perTok = 2 * v.layers * v.kvh * v.hd * v.by; const perSeq = perTok * v.ctx * 1024; const tot = perSeq * v.users; const hbm = v.gpus * 190e9; const free = hbm * 0.9 - v.wgt * 1e9; const fit = Math.max(0, Math.floor(free / perSeq));
      el.innerHTML = '<div class="af-out">' + fx((perTok / 1024).toFixed(0) + ' KB', 'KV cache per token', 'est') + fx((perSeq / 1e9).toFixed(2) + ' GB', 'per sequence', 'est') + fx((tot / 1e9).toFixed(0) + ' GB', 'for all sequences', 'est') + fx(fit, 'sequences that fit (90 % of HBM minus weights)', 'est') + '</div>' +
        '<div class="callout' + (tot > free ? ' warn' : '') + '">' + (free <= 0 ? 'The weights alone don\'t fit: add GPUs, quantize, or use a smaller model.' : tot > free ? 'Too many sequences: the server must queue requests, offload KV to CPU memory or storage (slower rungs of the ladder), or add GPUs.' : 'Fits. Each decode step reads every active sequence\'s KV cache from HBM, so long contexts slow decode even when they fit.') + '</div>' +
        '<p class="muted" style="font-size:12.5px">Moving one sequence\'s KV cache between GPUs (disaggregated serving): ' + (perSeq / 1e9).toFixed(2) + ' GB ÷ 100 GB/s (one 800G port) ≈ <b>' + (perSeq / 100e9 * 1000).toFixed(1) + ' ms</b>; over NVLink (1.8 TB/s) ≈ ' + (perSeq / 1.8e12 * 1000).toFixed(2) + ' ms ' + B('est') + '.</p>';
    }, 'Defaults resemble a 70B-class model with grouped-query attention (80 layers, 8 KV heads, head dim 128) ' + B('est') + '.');
  }

  function decodePage(p) {
    CE.sliders(p, 'Decode speed from first principles', [['params', 'Model parameters', 7, 1000, 1, 70, 'B'], ['act', 'Active per token (MoE < 100 %)', 3, 100, 1, 100, '%'], ['by', 'Bytes per weight (2 FP16 · 1 FP8 · 0.5 FP4)', 0.5, 2, 0.5, 1, 'B'], ['bw', 'HBM bandwidth per GPU', 2, 10, 0.5, 8, 'TB/s'], ['gpus', 'GPUs (tensor parallel)', 1, 72, 1, 8, ''], ['batch', 'Batch (sequences per step)', 1, 512, 1, 32, ''], ['ctx', 'Average context', 1, 64, 1, 4, 'k tok'], ['kvt', 'KV per token', 32, 1024, 32, 160, 'KB']], (v, el) => {
      const eff = 0.7; const wBytes = v.params * 1e9 * v.act / 100 * v.by; const kvBytes = v.batch * v.ctx * 1024 * v.kvt * 1024;
      const bw = v.bw * 1e12 * v.gpus * eff; const tMem = (wBytes + kvBytes) / bw;
      const peak = 4.5e15 * (1 / v.by) * v.gpus * 0.5; const flops = 2 * v.params * 1e9 * v.act / 100 * v.batch; const tComp = flops / peak;
      const t = Math.max(tMem, tComp); const ai = flops / (wBytes + kvBytes); const ridge = (4.5e15 / v.by) / (v.bw * 1e12);
      el.innerHTML = '<div class="af-out">' + fx((t * 1000).toFixed(1) + ' ms', 'TPOT: time per step', 'est') + fx((1 / t).toFixed(0), 'tokens/s per user', 'est') + fx((v.batch / t).toFixed(0), 'tokens/s for the whole batch', 'est') + fx(tMem > tComp ? 'memory' : 'compute', 'bound by', 'est') + '</div>' +
        '<table class="table"><tr><td>Weights read per step</td><td><b>' + (wBytes / 1e9).toFixed(1) + ' GB</b></td></tr><tr><td>KV cache read per step</td><td><b>' + (kvBytes / 1e9).toFixed(1) + ' GB</b></td></tr><tr><td>Memory time / compute time</td><td>' + (tMem * 1000).toFixed(2) + ' ms / ' + (tComp * 1000).toFixed(2) + ' ms</td></tr><tr><td>Arithmetic intensity vs ridge point</td><td>' + ai.toFixed(0) + ' vs ' + ridge.toFixed(0) + ' FLOP/byte</td></tr></table>' +
        '<div class="callout">' + (tMem > tComp ? 'Memory-bound: the Tensor Cores wait for HBM. Raising the batch adds users almost for free (weights are read once for all of them) until the KV cache traffic or compute catches up. Fewer bytes per weight (FP8 → FP4) speeds every token.' : 'Compute-bound: the batch is large enough that the math dominates. More users now cost proportionally more time per step.') + '</div>' +
        '<p class="muted" style="font-size:12.5px">Not included: communication between the ' + v.gpus + ' GPUs (2 all-reduces per layer, latency-bound in decode). The latency-budget page adds it ' + B('est') + '. Assumes 70 % achievable bandwidth and 50 % of ~4.5 PFLOPS FP8 per GPU.</p>';
    });
  }

  function samplePage(p) {
    const cand = [['GPUs', 3.2], ['lasers', 2.4], ['switch', 2.1], ['links', 1.9], ['rings', 1.3], ['optics', 1.2], ['packets', 0.8], ['bananas', -2.5]];
    const ctxTxt = h('div', { class: 'card', html: '<div class="muted" style="font-size:12.5px">Context so far</div><div style="font-size:17px;margin-top:4px">"The CPO switch connects thousands of <span id="spot" style="border-bottom:2px dashed var(--accent);padding:0 4px">…</span>"</div>' });
    p.appendChild(ctxTxt);
    const out = h('div'), btn = h('button', { class: 'btn primary', style: 'margin-top:8px' }, '🎲 Sample next token');
    const inputs = CE.sliders(p, 'Turn logits into a token', [['temp', 'Temperature', 0.1, 2, 0.05, 0.8, ''], ['topp', 'Top-p (nucleus)', 0.1, 1, 0.05, 0.9, '']], (v, el) => {
      const ex = cand.map(([w, l]) => [w, Math.exp(l / v.temp)]); const z = ex.reduce((a, b2) => a + b2[1], 0); const pr = ex.map(([w, e]) => [w, e / z]).sort((a, b2) => b2[1] - a[1]);
      let cum = 0; const keep = pr.map(([w, q]) => { const k = cum < v.topp; cum += q; return [w, q, k]; });
      el.innerHTML = keep.map(([w, q, k]) => '<div style="display:grid;grid-template-columns:90px 1fr 60px;gap:8px;align-items:center;margin:4px 0;opacity:' + (k ? 1 : 0.35) + '"><span style="font-family:var(--mono)">' + w + '</span><span style="background:#1b1f27;border-radius:4px;height:14px"><span style="display:block;height:14px;border-radius:4px;width:' + (q * 100).toFixed(1) + '%;background:' + (k ? 'var(--accent)' : '#555') + '"></span></span><span>' + (q * 100).toFixed(1) + '%</span></div>').join('') + '<div style="margin-top:8px"></div>';
      el.appendChild(btn); el.appendChild(out); p._keep = keep;
    }, 'logit<sub>i</sub> → p<sub>i</sub> = e<sup>logit/T</sup> / Σ e<sup>logit/T</sup>; top-p keeps the smallest set of tokens whose probability adds up to p ' + B('typ') + '.');
    void inputs;
    btn.addEventListener('click', () => { const keep = (p._keep || []).filter(x => x[2]); const z = keep.reduce((a, x) => a + x[1], 0); let r = Math.random() * z, pick = keep[0]; for (const x of keep) { r -= x[1]; if (r <= 0) { pick = x; break; } } const sp = ctxTxt.querySelector('#spot'); if (sp) sp.textContent = pick[0]; out.innerHTML = '<div class="callout" style="margin-top:8px">Picked <b>' + pick[0] + '</b> (token ID ' + (Math.abs(pick[0].split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 128000) + '). It is appended to the context, its K and V are added to the KV cache, and the next decode step begins.</div>'; });
    p.appendChild(h('div', { class: 'callout', html: 'The last layer produces one <b>logit</b> (score) for each of the ~100–200k tokens in the vocabulary: that "logits" vector is the only output of a decode step. <b>Temperature</b> sharpens or flattens the distribution, <b>top-p</b> drops the unlikely tail, and the chosen ID is turned back into text by the <b>detokenizer</b> and streamed to you. Low temperature → predictable; high → creative (and sometimes "bananas").' }));
  }

  function batchPage(p) {
    p.appendChild(h('div', { class: 'af-nets', html: [
      ['var(--accent)', 'Continuous batching', 'Every decode step', 'Requests join and leave the running batch at every step, so the GPU never waits for the slowest answer. Reads of the weights are shared by all users in the batch.'],
      ['var(--ctrl)', 'Paged KV cache', 'Memory like an OS', 'KV caches are stored in small fixed-size pages (e.g. PagedAttention) so memory isn\'t wasted on reserved space; more users fit.'],
      ['var(--data)', 'Prefix caching', 'Reuse shared prompts', 'System prompts and chat history are cached as KV blocks and reused, skipping prefill for the shared part. The cache can live in HBM, CPU memory or storage, reached over the network.'],
      ['var(--optic)', 'Speculative decoding', 'Guess, then check', 'A small draft model proposes several tokens; the big model verifies them in one step. Turns some memory-bound steps into more efficient batched work.'],
      ['var(--warn)', 'Quantization', 'Fewer bytes', 'FP8 / FP4 weights and KV caches: fewer bytes per token from HBM and over every link.'],
      ['var(--sense)', 'Disaggregation', 'Separate pools', 'Prefill and decode on different GPUs, each sized and tuned for its phase; the KV cache crosses the fabric between them.']
    ].map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') }));
    p.appendChild(h('div', { class: 'callout', html: '<b>The serving trade-off:</b> bigger batches give more tokens per second per GPU (and per watt), but every user waits longer per token. Providers pick an operating point on this <b>throughput–latency curve</b> for each product tier. Network latency eats into the same budget, which is why fabric microseconds show up in the price per token.' }));
  }

  function parallelPage(p) {
    let s = '<svg viewBox="0 0 1000 230" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    s += '<rect x="20" y="20" width="560" height="190" rx="12" fill="rgba(118,185,0,.05)" stroke="#2f5a12" stroke-dasharray="5 5"/><text x="34" y="40" fill="#76b900" font-size="12" font-weight="700" letter-spacing="1.5">ONE NVL72 RACK: NVLINK DOMAIN (1.8 TB/s per GPU)</text>';
    for (let i = 0; i < 18; i++) s += '<rect x="' + (40 + (i % 9) * 60) + '" y="' + (60 + Math.floor(i / 9) * 70) + '" width="48" height="48" rx="6" fill="#16281a" stroke="#76b900"/><text x="' + (64 + (i % 9) * 60) + '" y="' + (89 + Math.floor(i / 9) * 70) + '" text-anchor="middle" fill="#c3cfdc" font-size="11">GPU</text>';
    s += '<text x="300" y="200" text-anchor="middle" fill="#8a99ad" font-size="11.5">tensor parallel + experts inside the rack: thousands of small, latency-critical messages per token</text>';
    s += '<rect x="620" y="20" width="360" height="190" rx="12" fill="rgba(255,107,61,.06)" stroke="#ff6b3d" stroke-dasharray="5 5"/><text x="634" y="40" fill="#ff6b3d" font-size="12" font-weight="700" letter-spacing="1.5">CPO SCALE-OUT FABRIC (800G per GPU)</text>';
    s += '<text x="640" y="72" fill="#e6edf5" font-size="12.5">• KV cache: prefill pool → decode pool</text><text x="640" y="98" fill="#e6edf5" font-size="12.5">• experts spread over several racks</text><text x="640" y="124" fill="#e6edf5" font-size="12.5">• pipeline stages for very large models</text><text x="640" y="150" fill="#e6edf5" font-size="12.5">• data-parallel replicas (training: gradients)</text><text x="640" y="176" fill="#e6edf5" font-size="12.5">• KV / weight loading from storage</text>';
    s += '<path d="M580 115 L620 115" stroke="#ff6b3d" stroke-width="3"/></svg>';
    p.appendChild(h('div', { html: s }));
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Parallelism</th><th>What is split</th><th>Traffic pattern</th><th>Sensitive to</th><th>Usually runs on</th></tr>' +
      '<tr><td><b>Tensor (TP)</b></td><td>each weight matrix, across GPUs</td><td>2 all-reduces per layer, every step</td><td><b>latency</b> (decode), bandwidth (prefill)</td><td>NVLink only</td></tr>' +
      '<tr><td><b>Expert (EP)</b></td><td>the experts of an MoE model</td><td>all-to-all twice per MoE layer</td><td>latency + bandwidth + load imbalance</td><td>NVLink; <b>CPO fabric</b> when wider than a rack</td></tr>' +
      '<tr><td><b>Pipeline (PP)</b></td><td>groups of layers</td><td>point-to-point activations between stages</td><td>bandwidth, bubbles</td><td>NVLink or <b>CPO fabric</b></td></tr>' +
      '<tr><td><b>Data (DP)</b></td><td>whole replicas</td><td>none in inference; gradients all-reduce in training</td><td>bandwidth (training)</td><td><b>CPO fabric</b></td></tr>' +
      '<tr><td><b>Disaggregated P/D</b></td><td>prefill vs decode GPUs</td><td>KV cache transfer per request</td><td>bandwidth + tail latency</td><td><b>CPO fabric</b> (or NVLink within a rack)</td></tr>' +
      '<tr><td><b>Context (CP)</b></td><td>a very long sequence</td><td>ring exchange of K/V blocks</td><td>bandwidth</td><td>NVLink / fabric</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: 'Design rule: put the <b>most frequent, smallest</b> messages on the fastest, shortest links (NVLink), and only <b>large, overlappable</b> transfers on the scale-out fabric. The NVL72 rack exists to make the NVLink domain big enough for today\'s largest models; the CPO fabric connects those domains into a factory.' }));
  }

  function netPage(p) {
    CE.sliders(p, 'Inference traffic on the CPO fabric', [['ptok', 'Prompt length', 1, 128, 1, 8, 'k tokens'], ['kvt', 'KV cache per token', 32, 1024, 32, 160, 'KB'], ['ports', '800G NIC ports used per GPU', 1, 2, 1, 1, ''], ['hops', 'Switch hops (leaf–spine–leaf = 3)', 1, 5, 1, 3, ''], ['hop', 'Latency per CPO switch hop', 100, 1500, 50, 400, 'ns'], ['eff', 'Achieved link efficiency', 50, 95, 5, 85, '%'], ['ept', 'MoE tokens per step crossing racks', 0, 4096, 64, 512, ''], ['hid', 'Hidden size d', 2048, 16384, 1024, 7168, '']], (v, el) => {
      const kv = v.ptok * 1024 * v.kvt * 1024; const bw = v.ports * 100e9 * v.eff / 100; const tKV = kv / bw + v.hops * v.hop * 1e-9 + 3e-6;
      const tNV = kv / (1.8e12 * 0.8) + 2e-6; const a2a = v.ept * v.hid * 1 * 2; const tA2A = a2a / bw + v.hops * v.hop * 1e-9 + 3e-6;
      el.innerHTML = '<div class="af-out">' + fx((kv / 1e9).toFixed(2) + ' GB', 'KV cache to move per request', 'est') + fx((tKV * 1000).toFixed(1) + ' ms', 'over the CPO fabric', 'est') + fx((tNV * 1000).toFixed(2) + ' ms', 'if it stayed on NVLink', 'est') + fx((tA2A * 1e6).toFixed(0) + ' µs', 'one MoE all-to-all leg (FP8 tokens)', 'est') + '</div>' +
        '<div class="callout">' + (tKV > 0.1 ? 'A KV transfer above ~100 ms is a visible part of TTFT: use more ports, FP8 KV caches, layer-by-layer streaming (start decode while later layers arrive) or keep P/D in the same rack.' : 'The transfer is a modest part of TTFT if it overlaps with prefill of later layers. What matters now is the <b>tail</b>: one congested path or flapping link turns ' + (tKV * 1000).toFixed(0) + ' ms into hundreds.') + '</div>' +
        '<p class="muted" style="font-size:12.5px">The switch hops add only ' + (v.hops * v.hop / 1000).toFixed(1) + ' µs: for bulk KV transfers <b>bandwidth</b> dominates. For MoE all-to-all, which runs twice per MoE layer in every decode step, the fixed per-message latency (' + ((v.hops * v.hop * 1e-9 + 3e-6) * 1e6).toFixed(1) + ' µs) is paid 100+ times per token ' + B('est') + '.</p>';
    });
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Switch property</th><th>Shows up in inference as</th></tr>' +
      '<tr><td><b>Port bandwidth</b> (800G, 1.6T next)</td><td>KV transfer time → TTFT; expert all-to-all time → TPOT</td></tr>' +
      '<tr><td><b>Latency per hop</b> and <b>tail latency</b></td><td>every small collective per layer; p99 TPOT that users feel as stutter</td></tr>' +
      '<tr><td><b>Congestion control & adaptive routing</b></td><td>KV bursts colliding with all-to-all; incast at decode servers</td></tr>' +
      '<tr><td><b>Link reliability</b> (no flaps)</td><td>a stalled link stalls every request routed through that expert group or KV path</td></tr>' +
      '<tr><td><b>Power per bit</b> (CPO advantage)</td><td>more of the site\'s power budget left for GPUs → more tokens per second per megawatt</td></tr>' }));
  }

  function budgetPage(p) {
    CE.sliders(p, 'End-to-end response time', [['rtt', 'User ↔ data-center RTT', 5, 200, 5, 50, 'ms'], ['queue', 'Queueing at the scheduler', 0, 2000, 10, 100, 'ms'], ['pre', 'Prefill compute', 20, 3000, 10, 300, 'ms'], ['kv', 'KV transfer (disaggregated)', 0, 200, 1, 15, 'ms'], ['tpot', 'Decode compute per token', 5, 100, 1, 20, 'ms'], ['layers', 'Layers', 16, 128, 1, 80, ''], ['coll', 'Collectives per layer per step', 0, 4, 1, 2, ''], ['clat', 'Latency per collective', 2, 50, 1, 6, 'µs'], ['slow', 'Extra delay from one slow link / congestion', 0, 50, 1, 0, 'µs'], ['outtok', 'Answer length', 50, 2000, 50, 500, 'tokens']], (v, el) => {
      const comm = v.layers * v.coll * (v.clat + v.slow) / 1000; const tp = v.tpot + comm; const ttft = v.rtt + v.queue + v.pre + v.kv + comm; const total = ttft + tp * (v.outtok - 1);
      const share = comm / tp;
      el.innerHTML = '<div class="af-out">' + fx((ttft / 1000).toFixed(2) + ' s', 'TTFT', 'est') + fx(tp.toFixed(1) + ' ms', 'TPOT incl. communication', 'est') + fx((1000 / tp).toFixed(0), 'tokens/s seen by the user', 'est') + fx((total / 1000).toFixed(1) + ' s', 'whole answer', 'est') + '</div>' +
        '<div style="display:flex;height:22px;border-radius:6px;overflow:hidden;margin:8px 0">' + [['rtt', v.rtt, '#8a99ad'], ['queue', v.queue, '#f5b301'], ['prefill', v.pre, '#ff6b3d'], ['KV', v.kv, '#22d3ee'], ['decode', tp * (v.outtok - 1), '#a78bfa']].map(([n, x, c]) => '<div title="' + n + '" style="width:' + (x / total * 100).toFixed(2) + '%;background:' + c + '"></div>').join('') + '</div><div class="muted" style="font-size:12px">grey RTT · yellow queue · orange prefill · cyan KV transfer · purple decode</div>' +
        '<div class="callout' + (share > 0.15 ? ' warn' : '') + '" style="margin-top:10px">Communication is <b>' + (share * 100).toFixed(0) + ' %</b> of every decode step: ' + (v.layers * v.coll) + ' collectives × ' + (v.clat + v.slow) + ' µs = ' + comm.toFixed(2) + ' ms per token. ' + (v.slow > 0 ? 'One slow link adds ' + (v.layers * v.coll * v.slow / 1000).toFixed(2) + ' ms to <b>every token of every user</b> in that group, ' + ((v.layers * v.coll * v.slow / 1000) * (v.outtok - 1) / 1000).toFixed(2) + ' s over this answer.' : 'Microseconds per message become milliseconds per token, because they are paid hundreds of times per token.') + '</div>';
    }, 'Collectives inside an NVL72 rack ride NVLink; when the group spans racks they cross the CPO switches and their per-hop latency and tail add up ' + B('est') + '.');
  }

  function impactPage(p) {
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Your switch KPI</th><th>GPU-side mechanism</th><th>AI KPI the customer sees</th></tr>' +
      '<tr><td><b>Bandwidth per port</b></td><td>KV transfers, expert all-to-all, training all-reduce finish sooner</td><td>TTFT, tokens/s, training step time</td></tr>' +
      '<tr><td><b>Latency per hop, p99 tail</b></td><td>hundreds of collectives per token; synchronous steps wait for the slowest message</td><td>TPOT and its jitter (stutter)</td></tr>' +
      '<tr><td><b>Energy per bit</b></td><td>watts saved on optics go to more GPUs in a fixed site power budget</td><td>tokens per second per megawatt, cost per token</td></tr>' +
      '<tr><td><b>Link resiliency</b> (no flaps, fast recovery)</td><td>no stalled collectives, no restarted requests or checkpoint restores</td><td>availability, goodput, p99.9 latency</td></tr>' +
      '<tr><td><b>Radix (ports per switch)</b></td><td>fewer tiers and hops for the same number of GPUs</td><td>latency, cost, power</td></tr>' +
      '<tr><td><b>Telemetry</b></td><td>finds the one slow link before it slows thousands of GPUs</td><td>MTTR, consistent performance</td></tr>' }));
    p.appendChild(h('div', { class: 'af-facts', html: fx('~18×', 'NVLink vs one 800G port per GPU', 'est') + fx('100s', 'collectives per token in large models', 'est') + fx('µs → ms', 'per-message latency × count per token', 'est') + fx('1 link', 'can slow a whole expert or TP group', 'typ') }));
    p.appendChild(h('div', { class: 'callout', html: '<b>How to say it in a design review:</b> "Our fabric sits one rung below NVLink on the GPU\'s latency ladder. For inference it carries the KV cache between prefill and decode and the expert traffic of the largest MoE models. Its <b>tail latency</b> and <b>link stability</b> show up directly in TPOT, and its <b>pJ/bit</b> shows up in tokens per megawatt."' }));
  }

  const APX = [
    { id: 'apx-gpunum', short: 'GPU numbers', title: 'GPU numbers and latencies cheat sheet', lead: 'Orders of magnitude to carry into meetings. Badges show where numbers come from; latencies are microbenchmark-class estimates.',
      html: '<table class="table"><tr><th>Item</th><th>Value</th><th>Source</th></tr>' + [
        ['Blackwell B200 transistors', '208 B, 2 dies', 'nv'], ['NV-HBI die-to-die', '10 TB/s', 'nv'], ['HBM3e per GPU', '~186–192 GB, ~8 TB/s', 'nv'], ['NVLink 5 per GPU', '1.8 TB/s (18 links)', 'nv'], ['NVL72 NVLink domain', '72 GPUs, ~130 TB/s', 'nv'], ['NVLink-C2C (Grace ↔ GPU)', '900 GB/s', 'nv'], ['ConnectX-8 NIC', '800 Gb/s = 100 GB/s', 'nv'],
        ['Dense FP8 per B200-class GPU', '~4.5 PFLOPS', 'est'], ['Clock', '~2 GHz', 'est'], ['Register access', '~1 cycle', 'typ'], ['Shared memory / L1', '~30 cycles (~15 ns)', 'est'], ['L2 hit', '~200–300 cycles (~150 ns)', 'est'], ['HBM access', '~500–800 ns', 'est'], ['Kernel launch overhead', '~2–5 µs (less with CUDA graphs)', 'est'], ['NVLink peer transfer, small message', '~1–3 µs', 'est'], ['RDMA across the fabric, small message', '~3–10 µs', 'est'], ['Switch hop', '~0.1–1 µs', 'est'], ['Fiber propagation', '~5 ns/m', 'typ']].map(([a, b2, c]) => '<tr><td>' + a + '</td><td><b>' + b2 + '</b></td><td>' + B(c) + '</td></tr>').join('') + '</table>' },
    { id: 'apx-infmath', short: 'Inference math', title: 'Inference math with a worked example', lead: 'A 70B-parameter dense model in FP8 on 8 GPUs. Every number is an estimate to show the method.',
      html: '<table class="table"><tr><th>Quantity</th><th>Formula</th><th>Example</th></tr>' +
        '<tr><td>Weights</td><td>params × bytes</td><td>70e9 × 1 B = <b>70 GB</b> (8.75 GB per GPU)</td></tr>' +
        '<tr><td>KV per token</td><td>2 × layers × kv_heads × head_dim × bytes</td><td>2 × 80 × 8 × 128 × 2 = <b>320 KB</b> (FP16)</td></tr>' +
        '<tr><td>Prefill FLOPs</td><td>≈ 2 × params × prompt tokens</td><td>2 × 70e9 × 4,000 = <b>560 TFLOP</b></td></tr>' +
        '<tr><td>Prefill time</td><td>FLOPs ÷ (GPUs × peak × MFU)</td><td>560e12 ÷ (8 × 4.5e15 × 0.4) ≈ <b>39 ms</b></td></tr>' +
        '<tr><td>Decode step (batch 1)</td><td>bytes read ÷ (GPUs × HBM BW × eff)</td><td>70 GB ÷ (8 × 8 TB/s × 0.7) ≈ <b>1.6 ms</b></td></tr>' +
        '<tr><td>+ TP communication</td><td>layers × 2 × t<sub>all-reduce</sub></td><td>80 × 2 × 5 µs = <b>0.8 ms</b> (≈ 33 % of the step!)</td></tr>' +
        '<tr><td>Ridge point</td><td>peak FLOPS ÷ HBM BW</td><td>4.5e15 ÷ 8e12 ≈ <b>560 FLOP/B</b> → batch ≈ 280 to be compute-bound</td></tr>' +
        '<tr><td>KV transfer for P/D split</td><td>prompt × KV/token ÷ link BW</td><td>4,000 × 320 KB ÷ 100 GB/s ≈ <b>13 ms</b></td></tr></table>' +
        '<div class="callout">Notice the third-to-last row: at small batch, the fixed latency of collectives is a big share of decode time. That is the strongest argument for keeping tensor parallelism on NVLink, and for low-latency switches when a group must span racks.</div>' },
    { id: 'apx-train', short: 'Training vs inference', title: 'Training vs inference on the network', lead: 'The same fabric, very different traffic.',
      html: '<table class="table"><tr><th></th><th>Training</th><th>Inference</th></tr>' +
        '<tr><td><b>Main traffic</b></td><td>gradient all-reduce / reduce-scatter (data parallel), pipeline activations, expert all-to-all</td><td>KV cache transfers, expert all-to-all, prefix-cache / weight loading</td></tr>' +
        '<tr><td><b>Pattern</b></td><td>synchronous, huge, periodic (every step)</td><td>bursty, per request, many tenants</td></tr>' +
        '<tr><td><b>Main metric</b></td><td>step time, goodput, MFU</td><td>TTFT, TPOT, tokens/s/W, p99 latency</td></tr>' +
        '<tr><td><b>Failure impact</b></td><td>one link stalls the whole job → checkpoint restart</td><td>affected requests slow down or are retried</td></tr>' +
        '<tr><td><b>Fabric need</b></td><td>full bisection bandwidth, all-reduce efficiency</td><td>low tail latency, isolation between tenants, fast KV moves</td></tr></table>' +
        '<p>Many sites run both, and models are trained on the same type of fabric they are served on. A CPO switch must do well on both: bandwidth and reliability for training, tail latency and congestion control for inference.</p>' },
    { id: 'apx-cuda', short: 'How a kernel runs', title: 'How a kernel runs: from Python to the Tensor Core', lead: 'The software layers between a model and the hardware.',
      html: '<ol><li><b>Framework</b> (PyTorch, JAX) or an <b>inference engine</b> (TensorRT-LLM, vLLM, SGLang, Dynamo) decides which operations to run and how the model is split across GPUs.</li><li>Each operation becomes one or more <b>CUDA kernels</b> (often fused: several steps in one kernel to avoid trips to HBM).</li><li>The CPU <b>launches</b> kernels into <b>streams</b> (queues); <b>CUDA graphs</b> record a whole decode step so it can be replayed with one launch, cutting µs of overhead per kernel.</li><li>The GPU\'s scheduler assigns <b>thread blocks</b> to SMs; each block\'s warps load tiles (TMA), run Tensor Core instructions and write results.</li><li>Communication between GPUs uses <b>NCCL</b> (collectives: all-reduce, all-to-all) or <b>NIXL</b>/RDMA for point-to-point transfers like KV caches, over NVLink or the NIC and the CPO fabric. Collectives can overlap with compute on separate streams.</li></ol><div class="callout">For a system engineer the key point is the <b>overlap</b>: well-tuned software hides network time behind compute. It can only hide what is predictable. Tail latency and link flaps cannot be hidden, and that is where switch quality appears in AI performance.</div>' }
  ];

  CE.register({
    id: 'gpu-course', title: 'GPUs & Inference', icon: '🧠', order: 8.5, storeKey: 'gp-last-step',
    levels: LV, levelCh: 'Inside the GPU', levelBoxTitle: '🔗 Connection to the CPO switch',
    finish: { go: 'cpo-course', label: 'Continue: the CPO Switch Course →' },
    pages: [
      CE.startPage({ eyebrow: 'Guided course · about 60 minutes', title: 'How a <em>GPU</em> turns your prompt into an <em>answer</em>, and where the <em>switch</em> comes in',
        intro: 'A detailed tour of the GPU: the package, HBM memory, the die, the SM, warps and Tensor Cores, and what <b>latency and memory</b> cost at every level of data movement. Then follow a prompt from your app to tokens, through prefill and decode, back to your screen. Finally, connect it to the <b>CPO switch fabric</b>: which traffic crosses it and how its bandwidth, latency and reliability shape the answer you see. Just press <b>Next</b>.',
        analogy: [['🏗️', 'Structure', 'package → HBM → die → SM → Tensor Core'], ['🪜', 'Latency ladder', 'each step out ~10× slower'], ['💬', 'Prompt → answer', 'tokens, prefill, decode, sampling'], ['🔆', 'The switch', 'KV caches, experts, collectives']],
        route: ['<b>Inside the GPU, 8 steps:</b> the server → the package → HBM → the die → one SM → warps & latency hiding → Tensor Cores & tiles → the latency/bandwidth ladder.', '<b>Prompt → response, 8 steps:</b> the journey → tokens → one transformer layer → prefill vs decode → KV cache → decode speed → sampling → batching.', '<b>Connect to the switch, 4 steps:</b> how a model is split across GPUs, inference traffic on the CPO fabric, the end-to-end latency budget, and switch KPIs → AI KPIs.', '<b>Appendix, 4 chapters:</b> GPU numbers, inference math, training vs inference traffic, how a kernel runs.'] }),
      '@levels',
      CE.page('gp-journey', 'A prompt\'s journey', 'Prompt → response', 'Follow one prompt: from your app to the GPUs and back', 'The animation steps through it by itself: cyan = electrical, orange = light through the CPO switches. Click a step to stop on it.', journeyPage),
      CE.page('gp-tokens', 'Text → tokens', 'Prompt → response', 'Step 1: text becomes tokens', 'The model never sees letters. A tokenizer splits text into word pieces and maps each to an integer ID. Try it (toy tokenizer).', tokensPage),
      CE.page('gp-layer', 'One transformer layer', 'Prompt → response', 'Inside one transformer layer', 'A model is a stack of identical layers. Each one does a few big matrix multiplies, an attention step over the KV cache, and (with several GPUs) some communication.', layerPage),
      CE.page('gp-prefill', 'Prefill vs decode', 'Prompt → response', 'Two phases: prefill and decode', 'Answering a prompt has two very different phases, with opposite bottlenecks.', prefillPage),
      CE.page('gp-kv', 'Calculator: KV cache', 'Prompt → response', 'The KV cache: the model\'s short-term memory', 'Every token of the conversation leaves behind a key and a value vector in every layer. They are stored so they never need recomputing, and they fill HBM fast.', kvPage),
      CE.page('gp-decode', 'Calculator: decode speed', 'Prompt → response', 'How fast can it generate? Bandwidth, bytes and batch', 'In decode every step reads the weights and KV caches from HBM. Change the model, format, GPUs and batch to see tokens per second and what limits them.', decodePage),
      CE.page('gp-sample', 'Logits → token → text', 'Prompt → response', 'From scores to a word: sampling', 'The model doesn\'t output a word: it outputs a probability for every token. Play with temperature and top-p, then sample.', samplePage),
      CE.page('gp-batch', 'Serving many users', 'Prompt → response', 'Serving thousands of users at once', 'The techniques every serving system uses to get more tokens per GPU, and what they do to memory and the network.', batchPage),
      CE.page('gp-parallel', 'Splitting a model', 'Connect to the switch', 'Splitting a model across GPUs, and which network each split uses', 'Big models don\'t fit, or run fast enough, on one GPU. How they are split decides what crosses NVLink and what crosses the CPO fabric.', parallelPage),
      CE.page('gp-net', 'Calculator: the fabric', 'Connect to the switch', 'Inference traffic on the CPO switch fabric', 'Size the two main inference flows that cross your switches: KV cache transfers and expert all-to-all.', netPage),
      CE.page('gp-budget', 'Calculator: latency budget', 'Connect to the switch', 'The end-to-end latency budget of one answer', 'From the user\'s tap to the last word: see where the time goes, and what microseconds in the fabric do to every token.', budgetPage),
      CE.page('gp-impact', 'Switch KPIs → AI KPIs', 'Connect to the switch', 'From switch KPIs to AI KPIs', 'Translate what you own (bandwidth, latency, pJ/bit, resiliency) into what AI customers measure (TTFT, TPOT, tokens per megawatt).', impactPage)
    ].concat(CE.appendixPages(APX)).concat([
      CE.donePage({ title: 'You can now follow a <em>token</em> from the transistor to the <em>switch</em>', takeaways: [
        'A GPU is a package of compute dies and HBM; nearly all AI math runs on <b>Tensor Cores</b>, and the rest of the chip exists to <b>feed them data</b>.',
        'Data lives on a <b>latency ladder</b>: registers → shared memory → L2 → HBM → NVLink → CPO fabric → storage, each step ~10× slower.',
        'GPUs hide latency with <b>many warps in flight</b> (Little\'s law). The network obeys the same law.',
        '<b>Prefill</b> is compute-bound (TTFT); <b>decode</b> is memory-bandwidth-bound (TPOT), and batching recovers efficiency.',
        'The <b>KV cache</b> grows with every token; moving it between GPUs is new, latency-sensitive traffic for the fabric.',
        'Tensor parallelism stays on NVLink; <b>KV transfers, wide experts, pipelines and training</b> cross the CPO switches, where <b>tail latency, bandwidth, pJ/bit and link stability</b> become AI KPIs.'],
        next: [['Continue: CPO Switch Course →', 'cpo-course'], ['Networking & Protocols', 'net-course']] })
    ])
  });
})();
