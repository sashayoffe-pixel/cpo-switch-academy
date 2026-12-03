/* Computer Engineering course: how computers are organised and designed, and what an operating system does,
   for a system engineer from a mechanics / optics background. Ends by showing that a CPO switch is itself a
   computer. Uses js/course-engine.js. */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, B = C.badge, CE = C.course;
  const K = CE.K;
  const { R, T, L, P, O, cap, along, ptsD } = CE.svg;
  const fx = CE.fact;

  C.addGlossary({
    'ISA': { full: 'Instruction Set Architecture', def: 'The list of instructions a processor understands and how they are encoded: the contract between hardware and software (x86, Arm, RISC-V).', cat: 'system' },
    'ALU': { full: 'Arithmetic Logic Unit', def: 'The part of a CPU core that adds, subtracts, compares and does logic operations.', cat: 'system' },
    'Program counter': { full: 'Program counter (PC)', def: 'Register holding the memory address of the next instruction to execute.', cat: 'system' },
    'Pipelining': { full: 'Instruction pipelining', def: 'Splitting instruction execution into stages so several instructions are in progress at once, like an assembly line.', cat: 'system' },
    'Branch prediction': { full: 'Branch prediction', def: 'Guessing which way an if/else will go so the pipeline can keep working; a wrong guess flushes the pipeline.', cat: 'system' },
    'Cache line': { full: 'Cache line', def: 'The unit of data moved between memory and caches, typically 64 bytes.', cat: 'system' },
    'Cache coherence': { full: 'Cache coherence', def: 'Hardware protocol that keeps copies of the same data in different cores\' caches consistent.', cat: 'system' },
    'Kernel': { full: 'Operating-system kernel', def: 'The core of the OS that runs with full hardware privileges: scheduling, memory, drivers, file systems, networking.', cat: 'control' },
    'System call': { full: 'System call', def: 'The controlled doorway through which an application asks the kernel to do something (read a file, send a packet).', cat: 'control' },
    'Process': { full: 'Process', def: 'A running program with its own private memory space; contains one or more threads.', cat: 'control' },
    'Thread': { full: 'Thread', def: 'A sequence of instructions the OS can schedule on a core; threads of one process share its memory.', cat: 'control' },
    'Context switch': { full: 'Context switch', def: 'Saving one thread\'s registers and loading another\'s so the core can run it; costs microseconds.', cat: 'control' },
    'Virtual memory': { full: 'Virtual memory', def: 'Each process sees its own address space; hardware (MMU) translates virtual addresses to physical memory pages.', cat: 'control' },
    'TLB': { full: 'Translation Lookaside Buffer', def: 'Small cache of recent virtual-to-physical address translations inside the CPU.', cat: 'control' },
    'MMU': { full: 'Memory Management Unit', def: 'Hardware that translates virtual addresses to physical ones and enforces memory protection.', cat: 'control' },
    'DMA': { full: 'Direct Memory Access', def: 'A device (NIC, SSD, GPU) reads or writes main memory by itself, without the CPU copying each byte.', cat: 'control' },
    'Interrupt': { full: 'Interrupt', def: 'A hardware signal that makes the CPU pause and run a handler, e.g. "a packet has arrived".', cat: 'control' },
    'Hypervisor': { full: 'Hypervisor', def: 'Software that runs several virtual machines on one physical computer, each with its own OS.', cat: 'control' },
    'Container': { full: 'Container', def: 'An application packaged with its libraries, isolated by the host OS kernel; lighter than a virtual machine.', cat: 'control' },
    'CPI': { full: 'Cycles Per Instruction', def: 'Average clock cycles a processor needs per instruction; lower is better.', cat: 'system' },
    'Amdahl\'s law': { full: 'Amdahl\'s law', def: 'Speed-up from N processors is limited by the part of the work that cannot run in parallel: S = 1 / ((1 − p) + p/N).', cat: 'system' }
  });

  function dots(g, n, col, r) { const a = []; for (let k = 0; k < n; k++) a.push(O(g, -9, -9, r || 4, { fill: col })); return a; }
  function run(ds, pts, t, sp) { ds.forEach((d, k) => { const p = along(pts, (t * sp + k / ds.length) % 1); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); }); }
  function lines(g, x, y, arr, o, dy) { arr.forEach((s, i) => T(g, x, y + i * (dy || 20), s, Object.assign({ 'font-size': 12.6 }, o || {}))); }
  function box(g, x, y, w, hh, c, a, b2, o) { const r = R(g, x, y, w, hh, Object.assign({ fill: K.panel, stroke: c, 'stroke-width': 2, rx: 10 }, o || {})); T(g, x + w / 2, y + (b2 ? hh / 2 - 2 : hh / 2 + 5), a, { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: c }); if (b2) T(g, x + w / 2, y + hh / 2 + 18, b2, { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted }); return r; }
  function foot(g, arr) { R(g, 30, 482, 940, 103, { fill: K.panel, stroke: K.line, rx: 10 }); lines(g, 50, 508, arr, { 'font-size': 12.4 }, 23); }

  // ================================================================ level scenes
  function sBlocks(g) {
    cap(g, 30, 34, 'EVERY COMPUTER: PROCESSOR, MEMORY, STORAGE AND I/O ON SHARED ROADS', K.text);
    const cpu = box(g, 380, 70, 240, 130, K.acc, 'Processor (CPU)', 'follows instructions, one after another');
    const mem = box(g, 80, 90, 220, 90, K.ctrl, 'Memory (RAM)', 'fast, temporary: lost at power-off');
    const sto = box(g, 80, 300, 220, 90, K.warn, 'Storage (SSD)', 'slow, permanent: files, programs');
    const io = [box(g, 700, 62, 240, 48, K.data, 'Network card (NIC)', ''), box(g, 700, 118, 240, 48, K.optic, 'Accelerator (GPU)', ''), box(g, 700, 174, 240, 48, K.muted, 'Keyboard, screen, USB', '')];
    R(g, 80, 240, 860, 22, { fill: '#1d2a38', stroke: K.data, rx: 6 }); T(g, 510, 256, 'buses / interconnect (memory bus, PCIe): the roads between the blocks', { 'text-anchor': 'middle', 'font-size': 12, fill: K.data });
    [[190, 180, 190, 240], [500, 200, 500, 240], [190, 262, 190, 300], [820, 222, 820, 240], [700, 86, 620, 100]].forEach(([a, b2, c, d]) => L(g, a, b2, c, d, { stroke: K.data, 'stroke-width': 3 }));
    R(g, 380, 300, 560, 160, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 396, 326, 'THE ENDLESS LOOP: FETCH → DECODE → EXECUTE', K.text);
    const ph = ['FETCH: read the next instruction from memory', 'DECODE: work out what it asks for', 'EXECUTE: do it (add, compare, load, store, jump)', 'WRITE BACK: store the result, move to the next one'];
    const phT = ph.map((s, i) => T(g, 396, 356 + i * 24, (i + 1) + '. ' + s, { 'font-size': 12.8 }));
    const cnt = T(g, 396, 450, '', { 'font-size': 12.5, fill: K.acc, 'font-weight': 700 });
    foot(g, ['This "stored-program" design (von Neumann, 1945) is still inside every phone, laptop, server and network switch: the program is just data in memory,', 'and the processor repeats a simple loop billions of times per second. Everything else in this course is a way to make that loop faster,', 'safer, or shared between many programs, and almost every speed-up comes from not waiting for memory.']);
    const d = dots(g, 2, '#fff', 5);
    return { hot: [{ x: 76, y: 86, w: 228, h: 98, target: 'ce-bits', label: 'What is stored: bits & bytes', below: false }], update(t) {
      const k = Math.floor(t * 1.4) % 4; phT.forEach((x, i) => x.setAttribute('fill', i === k ? K.acc : K.text));
      cpu.setAttribute('fill', k >= 1 ? '#16240f' : K.panel); mem.setAttribute('fill', k === 0 || k === 3 ? '#211a38' : K.panel);
      const u = (t * 1.4) % 1; const p = k === 0 ? along([[300, 135], [380, 135]], u) : k === 3 ? along([[380, 150], [300, 150]], u) : [500, 135]; d[0].setAttribute('cx', p[0]); d[0].setAttribute('cy', p[1]);
      run([d[1]], [[820, 222], [820, 251], [190, 251], [190, 300]], t, 0.2); io.forEach((b2, i) => b2.setAttribute('fill', i === Math.floor(t / 2) % 3 ? '#1b2530' : K.panel)); void sto;
      cnt.textContent = 'a 3 GHz core can repeat this ~3 billion times per second, per core'; } };
  }

  function sBits(g) {
    cap(g, 30, 34, 'BITS AND BYTES: EVERYTHING IS A PATTERN OF 0s AND 1s', K.text);
    const cells = [], vals = []; for (let i = 0; i < 8; i++) { cells.push(R(g, 120 + i * 90, 80, 76, 76, { fill: K.panel, stroke: K.acc, 'stroke-width': 2, rx: 8 })); vals.push(T(g, 158 + i * 90, 130, '0', { 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 700, fill: K.acc })); T(g, 158 + i * 90, 176, String(Math.pow(2, 7 - i)), { 'text-anchor': 'middle', 'font-size': 12, fill: K.muted }); }
    T(g, 60, 130, 'byte', { 'font-size': 13, fill: K.muted }); T(g, 60, 176, 'value', { 'font-size': 12, fill: K.muted });
    const dec = T(g, 120, 214, '', { 'font-size': 16, 'font-weight': 700 }), hex = T(g, 420, 214, '', { 'font-size': 16, 'font-weight': 700, fill: K.data }), chr = T(g, 680, 214, '', { 'font-size': 16, 'font-weight': 700, fill: K.warn });
    R(g, 30, 240, 940, 110, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 46, 266, 'A 32-BIT FLOATING-POINT NUMBER (FP32): HOW A COMPUTER STORES 0.15625', K.text);
    const fp = [['sign', 1, K.bad], ['exponent (8 bits)', 8, K.warn], ['fraction / mantissa (23 bits)', 23, K.data]]; let x0 = 46;
    fp.forEach(([n, bits, c]) => { const w = bits * 27; R(g, x0, 282, w - 2, 30, { fill: K.panel, stroke: c, rx: 4 }); T(g, x0 + w / 2, 302, n, { 'text-anchor': 'middle', 'font-size': 11.5, fill: c }); x0 += w; });
    T(g, 46, 336, 'value = (−1)^sign × 1.fraction × 2^(exponent − 127). Fewer bits (FP16, FP8, FP4) = less precision, but less memory and faster math: that is what AI uses.', { 'font-size': 12 });
    R(g, 30, 364, 940, 106, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 46, 390, 'SIZES YOU WILL HEAR', K.text);
    [['bit (b)', '0 or 1'], ['byte (B)', '8 bits'], ['word', '32 or 64 bits'], ['KB · MB · GB · TB', '10³ · 10⁶ · 10⁹ · 10¹² bytes'], ['Gb/s vs GB/s', 'bits vs bytes per second (÷ 8)'], ['hex 0x…', '4 bits per digit (0–9, A–F)']].forEach(([a, b2], i) => { T(g, 46 + (i % 3) * 310, 418 + Math.floor(i / 3) * 30, a, { 'font-size': 13, 'font-weight': 700, fill: K.acc }); T(g, 46 + (i % 3) * 310 + 125, 418 + Math.floor(i / 3) * 30, b2, { 'font-size': 12 }); });
    foot(g, ['A bit is one switch: on or off (one transistor pair holding a voltage). Eight bits make a byte, which can mean a number (0–255), a letter (ASCII/UTF-8),', 'part of a colour, or part of an instruction: the meaning depends only on how the program interprets it. Network speeds are quoted in bits (800 Gb/s),', 'memory and storage in bytes (192 GB): divide by 8 to compare them. 800 Gb/s = 100 GB/s.']);
    return { hot: [{ x: 116, y: 76, w: 724, h: 84, target: 'ce-cpu', label: 'Inside a processor core' }], update(t) {
      const v = 32 + Math.floor(t * 2) % 95; for (let i = 0; i < 8; i++) { const b2 = (v >> (7 - i)) & 1; vals[i].textContent = b2; cells[i].setAttribute('fill', b2 ? '#1b2d10' : K.panel); }
      dec.textContent = 'decimal: ' + v; hex.textContent = 'hex: 0x' + v.toString(16).toUpperCase().padStart(2, '0'); chr.textContent = 'as a letter (ASCII): "' + String.fromCharCode(v) + '"';
    } };
  }

  function sCpu(g) {
    cap(g, 30, 34, 'INSIDE ONE CPU CORE: A TINY FACTORY THAT RUNS ONE INSTRUCTION AT A TIME', K.text);
    const pc = box(g, 40, 70, 180, 70, K.warn, 'Program counter', 'address of next instruction');
    const ir = box(g, 260, 70, 200, 70, K.ctrl, 'Instruction register', 'the instruction being run');
    const cu = box(g, 500, 70, 200, 70, K.ctrl, 'Control unit', 'decodes, gives orders');
    const rf = box(g, 260, 200, 200, 110, K.acc, 'Registers', '~32 tiny, ultra-fast slots');
    const alu = box(g, 500, 200, 200, 110, K.optic, 'ALU', 'add, subtract, compare, logic');
    const ca = box(g, 740, 130, 220, 110, K.data, 'L1 cache → memory', 'where data and code live');
    [[220, 105, 260, 105], [460, 105, 500, 105], [460, 255, 500, 255], [600, 140, 600, 200], [360, 140, 360, 200], [700, 255, 740, 200], [740, 160, 460, 160]].forEach(([a, b2, c, d]) => L(g, a, b2, c, d, { stroke: K.muted, 'stroke-width': 2 }));
    R(g, 40, 330, 420, 140, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 56, 356, 'PROGRAM: c = a + b', K.text);
    const prog = ['LOAD  r1, [a]     ; bring a from memory', 'LOAD  r2, [b]     ; bring b', 'ADD   r3, r1, r2  ; r3 = r1 + r2', 'STORE [c], r3     ; put the result in memory'];
    const pl = prog.map((s, i) => T(g, 56, 384 + i * 22, s, { 'font-size': 12.5, 'font-family': 'var(--mono)' }));
    R(g, 490, 330, 470, 140, { fill: K.panel, stroke: K.line, rx: 10 });
    const stp = T(g, 506, 360, '', { 'font-size': 14, 'font-weight': 700, fill: K.acc });
    lines(g, 506, 390, ['Each instruction is tiny. Even "c = a + b" needs four,', 'and two of them only move data between memory and', 'registers. Real programs are billions of such steps;', 'the clock (GHz) sets how many steps per second.'], { 'font-size': 12.4 }, 20);
    foot(g, ['The core keeps a pointer to the next instruction (program counter), fetches it, decodes it, and the control unit tells the registers and the ALU what to do.', 'Registers are the core\'s workbench: only a few dozen slots, but reachable in one clock cycle. Memory is far away (≈100 ns ≈ 300 cycles),', 'so "load" and "store" are the expensive instructions. A system engineer\'s intuition: arithmetic is cheap, moving data is expensive.']);
    const tok = O(g, 0, 0, 7, { fill: '#fff', filter: 'drop-shadow(0 0 6px #fff)' });
    const bxs = [pc, ir, cu, rf, alu, ca];
    return { hot: [{ x: 736, y: 126, w: 228, h: 118, target: 'ce-isa', label: 'Instructions & the ISA', below: true }], update(t) {
      const i = Math.floor(t / 2.4) % 4, ph = Math.floor((t % 2.4) / 0.6); pl.forEach((x, j) => x.setAttribute('fill', j === i ? K.acc : K.text));
      const stage = ['fetch', 'decode', 'execute', 'write back'][ph]; stp.textContent = 'instruction ' + (i + 1) + ': ' + stage;
      const act = [[0, 1], [2], i === 2 ? [3, 4] : [5, 3], i === 3 ? [5] : [3]][ph]; bxs.forEach((b2, j) => b2.setAttribute('fill', act.includes(j) ? '#1b2530' : K.panel));
      const c = bxs[act[0]]; const x = +c.getAttribute('x') + +c.getAttribute('width') / 2, y = +c.getAttribute('y') + 14; tok.setAttribute('cx', x); tok.setAttribute('cy', y);
    } };
  }

  function sIsa(g) {
    cap(g, 30, 34, 'FROM YOUR CODE TO THE CHIP: COMPILERS AND THE INSTRUCTION SET (ISA)', K.text);
    const st = [['Your code', 'c = a + b', 'Python, C, C++…', K.acc], ['Compiler', 'translates', 'gcc, clang, nvcc…', K.ctrl], ['Assembly', 'add x3, x1, x2', 'human-readable instructions', K.warn], ['Machine code', '0x002081B3', '32 bits the CPU decodes', K.optic], ['Hardware', 'decoder → ALU', 'transistors switch', K.data]];
    const bx = st.map(([a, b2, c, col], i) => { const x = 30 + i * 192; const r = R(g, x, 70, 176, 140, { fill: K.panel, stroke: col, 'stroke-width': 2, rx: 10 }); T(g, x + 88, 100, a, { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: col }); T(g, x + 88, 140, b2, { 'text-anchor': 'middle', 'font-size': 14, 'font-family': 'var(--mono)' }); T(g, x + 88, 180, c, { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted }); if (i < 4) T(g, x + 184, 146, '→', { 'text-anchor': 'middle', 'font-size': 20, fill: K.muted }); return r; });
    R(g, 30, 230, 600, 240, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 46, 256, 'THE THREE ISA FAMILIES YOU WILL MEET', K.text);
    [['x86 (Intel, AMD)', 'most servers and PCs; complex instructions (CISC); many switch control CPUs', K.data], ['Arm', 'phones, Apple Macs, NVIDIA Grace; simple instructions (RISC); low power', K.acc], ['RISC-V', 'open standard; growing in microcontrollers and custom chips (e.g. in optical engines)', K.warn]].forEach(([a, b2, c], i) => { T(g, 46, 292 + i * 58, a, { 'font-size': 14, 'font-weight': 700, fill: c }); T(g, 46, 314 + i * 58, b2, { 'font-size': 12.2 }); });
    R(g, 650, 230, 320, 240, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 666, 256, 'WHY THE ISA MATTERS', K.text);
    lines(g, 666, 284, ['It is the contract between software', 'and hardware: code compiled for Arm', 'won\'t run on x86 and vice versa.', '', 'Inside one switch you may find an', 'x86 or Arm host CPU, Arm/RISC-V', 'microcontrollers, and the ASIC\'s own', 'programmable engines: each needs its', 'own compiler, toolchain and updates.'], { 'font-size': 12.2 }, 20);
    foot(g, ['Humans write code in languages like Python or C. A compiler (or interpreter) translates it into the instructions a specific processor family understands.', 'That list of instructions and their binary encoding is the ISA. Above it, software can change freely; below it, chip designers can change the', 'implementation freely. The 0x002081B3 above is the real RISC-V encoding of "add x3, x1, x2".']);
    const tok = O(g, 0, 0, 7, { fill: '#fff', filter: 'drop-shadow(0 0 6px #fff)' });
    return { hot: [{ x: 26, y: 226, w: 608, h: 248, target: 'ce-pipeline', label: 'Making it fast: pipelines', inside: false }], update(t) { const u = (t * 0.25) % 1; const p = along([[118, 60], [886, 60]], u); tok.setAttribute('cx', p[0]); tok.setAttribute('cy', p[1]); const k = Math.min(4, Math.floor(u * 5)); bx.forEach((r, i) => r.setAttribute('fill', i === k ? '#1b2530' : K.panel)); } };
  }

  function sPipeline(g) {
    cap(g, 30, 34, 'PIPELINING: AN ASSEMBLY LINE FOR INSTRUCTIONS', K.text);
    const stg = [['F', 'fetch', K.warn], ['D', 'decode', K.ctrl], ['E', 'execute', K.optic], ['M', 'memory', K.data], ['W', 'write back', K.acc]];
    T(g, 40, 76, 'instruction', { 'font-size': 11.5, fill: K.muted }); T(g, 200, 76, 'clock cycle →', { 'font-size': 11.5, fill: K.muted });
    const grid = []; for (let r = 0; r < 7; r++) { T(g, 40, 108 + r * 34, 'instr ' + (r + 1), { 'font-size': 12 }); const row = []; for (let c = 0; c < 12; c++) { const rr = R(g, 140 + c * 46, 90 + r * 34, 42, 28, { fill: '#141a22', stroke: 'none', rx: 4 }); const tt = T(g, 161 + c * 46, 109 + r * 34, '', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700 }); row.push([rr, tt]); } grid.push(row); }
    R(g, 720, 70, 250, 260, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 736, 96, 'TRICKS MODERN CORES USE', K.text);
    lines(g, 736, 124, ['Pipelining: 5–20 stages,', 'one finished per cycle.', 'Superscalar: several pipelines', 'side by side (4–8 wide).', 'Branch prediction: guess the', 'if/else to keep going (>95 %).', 'Out-of-order: run whatever is', 'ready, finish in order.'], { 'font-size': 12.2 }, 24);
    stg.forEach(([a, b2, c], i) => { R(g, 140 + i * 110, 340, 100, 26, { fill: '#141a22', stroke: c, rx: 5 }); T(g, 190 + i * 110, 358, a + ' = ' + b2, { 'text-anchor': 'middle', 'font-size': 11.5, fill: c }); });
    const note = T(g, 140, 400, '', { 'font-size': 13, 'font-weight': 700 });
    T(g, 140, 430, 'Without a pipeline: 5 cycles per instruction. With it: ~1 per cycle once full, about 5× faster with the same transistors.', { 'font-size': 12.2 });
    T(g, 140, 452, 'A wrong branch guess throws away the partly done work ("flush"): ~15–20 lost cycles on a modern core.', { 'font-size': 12.2, fill: K.muted });
    foot(g, ['Like a car assembly line, a pipeline doesn\'t make one instruction faster: it keeps every stage busy with a different instruction so one finishes every cycle.', 'Modern cores go further: several pipelines in parallel, guessing branches, and executing out of order while waiting for memory.', 'The cost is complexity and power. That is why simple, specialised engines (GPUs, switch ASICs) can be far more efficient for repetitive work.']);
    return { hot: [{ x: 716, y: 66, w: 258, h: 268, target: 'ce-cache', label: 'Caches & the memory wall', below: true }], update(t) {
      const cyc = Math.floor(t * 2) % 16; const flush = cyc >= 9 && cyc < 11;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 12; c++) { const s = c - r; const [rr, tt] = grid[r][c]; const shown = c <= cyc && s >= 0 && s < 5; const killed = r >= 4 && r <= 5 && c >= 7 && cyc >= 8; rr.setAttribute('fill', shown ? (killed ? '#3a1d22' : '#1d2a38') : '#141a22'); tt.textContent = shown ? (killed ? '✕' : stg[s][0]) : ''; tt.setAttribute('fill', shown ? (killed ? K.bad : stg[s][2]) : K.muted); }
      note.textContent = cyc >= 8 ? '✕ branch mispredicted at instr 4: instrs 5–6 flushed, refetched' : 'cycle ' + (cyc + 1) + ': up to 5 instructions in flight'; note.setAttribute('fill', cyc >= 8 ? K.bad : K.acc); void flush;
    } };
  }

  function sCache(g) {
    cap(g, 30, 34, 'CACHES: KEEP RECENTLY USED DATA CLOSE, BECAUSE MEMORY IS ~100× SLOWER', K.text);
    const lv = [['Registers', '< 1 ns', '~1 KB', K.acc], ['L1 cache', '~1 ns', '32–64 KB', K.acc], ['L2 cache', '~4 ns', '1–2 MB', K.data], ['L3 cache', '~12 ns', '32–100+ MB', K.data], ['DRAM memory', '~80–100 ns', '64 GB – 1 TB', K.ctrl]];
    const bx = lv.map(([a, b2, c, col], i) => { const w = 120 + i * 40, x = 60; const r = R(g, x, 66 + i * 76, w, 62, { fill: K.panel, stroke: col, 'stroke-width': 2, rx: 8 }); T(g, x + 12, 92 + i * 76, a, { 'font-size': 13.5, 'font-weight': 700, fill: col }); T(g, x + 12, 114 + i * 76, b2 + ' · ' + c, { 'font-size': 11.5, fill: K.muted }); return r; });
    R(g, 380, 66, 590, 200, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 396, 92, 'WALKING THROUGH AN ARRAY: SEQUENTIAL VS RANDOM', K.text);
    const memc = []; for (let i = 0; i < 64; i++) memc.push(R(g, 396 + (i % 32) * 17.5, 108 + Math.floor(i / 32) * 22, 15, 18, { fill: '#1b1f27', stroke: 'none', rx: 2 }));
    T(g, 396, 170, 'each box = 8 bytes · a cache line = 64 bytes = 8 boxes, fetched together', { 'font-size': 11.5, fill: K.muted });
    const modeT = T(g, 396, 200, '', { 'font-size': 13, 'font-weight': 700 }), hitT = T(g, 396, 226, '', { 'font-size': 12.5 }), timeT = T(g, 396, 250, '', { 'font-size': 12.5, fill: K.warn });
    R(g, 380, 280, 590, 190, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 396, 306, 'WHY CACHES WORK: LOCALITY', K.text);
    lines(g, 396, 334, ['Temporal locality: what you used, you will use again soon.', 'Spatial locality: what you used, its neighbours are next.', 'Hit rate 95 % with 1 ns hits and 100 ns misses →', 'average ≈ 0.95 × 1 + 0.05 × 100 ≈ 6 ns: still 6× slower than a hit.', 'Software that walks memory in order can run 10× faster', 'than the same math done in random order.'], { 'font-size': 12.4 }, 22);
    foot(g, ['A cache is a small, fast memory that keeps copies of recently used data. When the core needs something, it checks L1, then L2, then L3, then', 'goes to DRAM. Each level is bigger and slower. The same idea repeats everywhere in computing: GPUs (shared memory, L2, HBM), switch ASICs', '(on-chip buffers), operating systems (page cache), and web services (CDNs). Locality and hit rate decide performance.']);
    return { hot: [{ x: 56, y: 366, w: 288, h: 70, target: 'ce-multicore', label: 'Many cores at once', below: true }], update(t) {
      const seq = Math.floor(t / 6) % 2 === 0; const k = Math.floor(t * 8) % 64; const idx = seq ? k : (k * 37 + 11) % 64; const line = Math.floor(idx / 8);
      memc.forEach((c, i) => c.setAttribute('fill', i === idx ? '#fff' : Math.floor(i / 8) === line ? '#3a2d5a' : '#1b1f27'));
      const hit = seq ? k % 8 !== 0 : false; modeT.textContent = seq ? 'Sequential: 1 miss loads a line, the next 7 reads hit' : 'Random: almost every read is a miss'; modeT.setAttribute('fill', seq ? K.acc : K.bad);
      hitT.textContent = 'this read: ' + (hit ? 'HIT in L1 (~1 ns)' : 'MISS → DRAM (~100 ns)'); timeT.textContent = seq ? 'hit rate 87.5 % → ~13 ns average per read' : 'hit rate ~0 % → ~100 ns average per read';
      bx.forEach((b2, i) => b2.setAttribute('fill', (hit ? i === 1 : i === 4) ? '#1b2530' : K.panel));
    } };
  }

  function sMulticore(g) {
    cap(g, 30, 34, 'MULTICORE: MORE WORKERS, BUT THEY MUST SHARE AND AGREE', K.text);
    R(g, 40, 60, 460, 300, { fill: '#0d1218', stroke: K.acc, 'stroke-width': 2, rx: 12 });
    const cores = []; for (let i = 0; i < 8; i++) { const x = 60 + (i % 4) * 108, y = 80 + Math.floor(i / 4) * 92; cores.push(R(g, x, y, 96, 76, { fill: K.panel, stroke: K.acc, rx: 8 })); T(g, x + 48, y + 30, 'core ' + i, { 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700 }); T(g, x + 48, y + 52, 'L1 + L2', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted }); }
    R(g, 60, 276, 420, 64, { fill: '#1d2a38', stroke: K.data, rx: 8 }); T(g, 270, 304, 'shared L3 cache + coherence fabric', { 'text-anchor': 'middle', 'font-size': 13, fill: K.data, 'font-weight': 700 }); T(g, 270, 324, 'keeps every core\'s copy of shared data consistent', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    const msg = dots(g, 3, K.warn, 4);
    // Amdahl chart
    R(g, 530, 60, 440, 300, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, 546, 84, 'Amdahl\'s law: speed-up vs number of cores', { 'font-size': 12.5, 'font-weight': 700 });
    const X = n => 570 + Math.log2(n) / 10 * 380, Y = s => 330 - Math.min(s, 100) / 100 * 220;
    [1, 4, 16, 64, 256, 1024].forEach(n => T(g, X(n), 350, String(n), { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted })); [1, 25, 50, 100].forEach(s => T(g, 562, Y(s) + 4, String(s), { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted }));
    [[0.5, K.bad], [0.9, K.warn], [0.99, K.acc]].forEach(([p, c]) => { let d = ''; for (let k = 0; k <= 100; k++) { const n = Math.pow(2, k / 10); const s = 1 / ((1 - p) + p / n); d += (k ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(s).toFixed(1); } P(g, d, { stroke: c, 'stroke-width': 2.5 }); T(g, 940, Y(1 / ((1 - p) + p / 1024)) - 6, (p * 100) + ' % parallel', { 'text-anchor': 'end', 'font-size': 11.5, fill: c }); });
    R(g, 40, 376, 930, 94, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 56, 402, ['Since ~2005 clock speeds have stopped rising (power limits), so chips add cores instead. But a program only speeds up if its work can be split.', 'With 10 % serial work, even infinite cores give at most 10×. Shared data also costs: when one core writes, other cores\' copies must be updated', '(coherence traffic, orange dots). GPUs push the idea to the extreme: thousands of simple cores for work that is ~100 % parallel.'], { 'font-size': 12.2 }, 22);
    foot(g, ['A thread is one stream of instructions; a multicore CPU runs many threads truly at once. Programmers must split work, and protect shared data', 'with locks or atomic operations, or results get corrupted ("race conditions"). For a switch control plane, multicore lets routing, telemetry and', 'management run side by side; for AI, the same scaling law explains why the slowest serial step (or slowest link) limits the whole job.']);
    return { hot: [{ x: 56, y: 272, w: 428, h: 72, target: 'ce-io', label: 'Talking to devices: I/O', below: true }], update(t) {
      cores.forEach((c, i) => c.setAttribute('fill', (Math.floor(t * 3) + i * 3) % 5 < 3 ? '#16240f' : K.panel));
      const a = Math.floor(t) % 8, b2 = (a * 5 + 3) % 8; const pa = [108 + (a % 4) * 108, 156 + Math.floor(a / 4) * 92], pb = [108 + (b2 % 4) * 108, 156 + Math.floor(b2 / 4) * 92];
      run(msg, [pa, [pa[0], 290], [pb[0], 290], pb], t, 0.9);
    } };
  }

  function sIo(g) {
    cap(g, 30, 34, 'I/O: HOW DEVICES TALK TO THE PROCESSOR (INTERRUPTS AND DMA)', K.text);
    const cpu = box(g, 60, 80, 220, 110, K.acc, 'CPU cores', 'run the driver code');
    const mem = box(g, 60, 290, 220, 110, K.ctrl, 'Main memory', 'packet buffers live here');
    const rc = box(g, 380, 180, 200, 90, K.data, 'PCIe root complex', 'the I/O "post office"');
    const nic = box(g, 700, 70, 260, 70, K.data, 'NIC', 'network packets');
    const ssd = box(g, 700, 190, 260, 70, K.warn, 'NVMe SSD', 'storage blocks');
    const gpu = box(g, 700, 310, 260, 70, K.optic, 'GPU / switch ASIC', 'accelerators');
    [[280, 135, 380, 210], [280, 345, 380, 245], [580, 210, 700, 105], [580, 225, 700, 225], [580, 245, 700, 345]].forEach(([a, b2, c, d]) => L(g, a, b2, c, d, { stroke: K.data, 'stroke-width': 3 }));
    const st = T(g, 380, 330, '', { 'font-size': 13.5, 'font-weight': 700 }); const st2 = T(g, 380, 354, '', { 'font-size': 12, fill: K.muted });
    R(g, 40, 410, 930, 62, { fill: K.panel, stroke: K.line, rx: 10 });
    lines(g, 56, 436, ['Polling = the CPU keeps asking "anything new?" (fast reaction, wastes CPU). Interrupt = the device rings a bell when something happens.', 'High-speed devices combine them (interrupt moderation, busy-polling) to balance latency against CPU load.'], { 'font-size': 12.2 }, 22);
    foot(g, ['Devices connect through buses, today mostly PCIe. A fast device doesn\'t hand data to the CPU byte by byte: it uses DMA to write into main memory', 'then raises an interrupt so the driver knows new data is waiting. This is how a NIC delivers 800 Gb/s of packets, an SSD delivers files, and a', 'switch ASIC hands control packets (routing updates, LLDP) to the switch\'s CPU. The OS chapter shows what software does next.']);
    const pk = O(g, 0, 0, 7, { fill: '#fff', filter: 'drop-shadow(0 0 6px #fff)' });
    const bxs = [nic, rc, mem, cpu]; void ssd; void gpu;
    return { hot: [], update(t) {
      const ph = Math.floor(t / 1.6) % 4, u = (t / 1.6) % 1;
      const paths = [[[960, 90], [830, 105]], [[700, 105], [580, 210], [480, 225]], [[380, 245], [280, 345], [170, 345]], [[480, 210], [380, 210], [280, 135], [170, 135]]];
      const p = along(paths[ph], u); pk.setAttribute('cx', p[0]); pk.setAttribute('cy', p[1]); pk.setAttribute('fill', ph === 3 ? K.warn : '#fff');
      st.textContent = ['1. packet arrives at the NIC', '2. NIC writes it over PCIe (DMA)', '3. …straight into a buffer in memory', '4. interrupt: "packet waiting" → driver runs'][ph];
      st2.textContent = ['from the network cable', 'no CPU work per byte', 'a "ring buffer" of descriptors', 'the CPU only now gets involved'][ph];
      bxs.forEach((b2, i) => b2.setAttribute('fill', i === ph ? '#1b2530' : K.panel));
    } };
  }

  const LV = [
    { id: 'ce-blocks', name: 'The big picture', scene: sBlocks, title: 'The computer in one picture', sub: 'Processor, memory, storage, I/O, and the loop that runs everything',
      plain: 'Every computer, from a phone to a switch\'s control board, has the same four blocks: a <b>processor</b> that follows instructions, <b>memory</b> (RAM) that holds the program and data while it runs, <b>storage</b> (SSD) that keeps files when power is off, and <b>I/O devices</b> (network card, GPU, screen). They talk over shared roads called <b>buses</b>. The processor endlessly repeats: <b>fetch</b> an instruction, <b>decode</b> it, <b>execute</b> it.',
      body: '<p>The key idea (von Neumann, 1945) is that the <b>program is just data in memory</b>. Change the bytes, and the same hardware does something completely different. Everything in this course is about making that loop faster, safer, or shared by many programs.</p>',
      facts: [['~3 GHz', 'typical CPU clock', 'typ'], ['~100 ns', 'to read main memory', 'typ'], ['~100 µs', 'to read an SSD', 'typ'], ['1945', 'stored-program design', 'typ']],
      cpoTxt: 'A CPO switch contains this exact structure on its control board: a host CPU (x86 or Arm) with RAM and an SSD running the network operating system, connected over PCIe to the switch ASIC, plus a BMC (a second small computer) for management.',
      more: 'Mechanics analogy: the processor is a CNC machine, memory is the work table with the drawings on it, storage is the archive, and the program is the G-code.', links: [] },
    { id: 'ce-bits', name: 'Bits & bytes', scene: sBits, title: 'Bits, bytes and numbers', sub: 'How everything becomes 0s and 1s',
      plain: 'A <b>bit</b> is one on/off switch. Eight bits make a <b>byte</b>, which can mean a number from 0 to 255, a letter, part of a colour or part of an instruction. The meaning depends only on how the program reads it. Real numbers are stored as <b>floating point</b>: a sign, an exponent and a fraction, like scientific notation in binary.',
      body: '<p><b>Hexadecimal</b> (0x…) writes 4 bits per digit, so engineers use it to read registers and memory dumps. Precision is a design choice: FP64 for science, FP32 for graphics, and FP16/FP8/FP4 for AI because fewer bits mean less memory and faster math.</p>',
      facts: [['8', 'bits per byte', 'typ'], ['0–255', 'values in one byte', 'typ'], ['32 / 64-bit', 'CPU word sizes', 'typ'], ['÷ 8', 'Gb/s → GB/s', 'typ']],
      cpoTxt: 'You will read register values in hex every day: CMIS pages, I2C dumps, error counters, temperatures stored as signed 16-bit values in 1/256 °C. Knowing binary, hex and two\'s complement turns those dumps into physics.',
      more: 'Two\'s complement: negative integers are stored so that ordinary addition still works; the top bit acts as the sign. 0xFF in an 8-bit signed register is −1.', links: [['net-course/nw-cmis', 'Networking course: CMIS registers']] },
    { id: 'ce-cpu', name: 'A CPU core', scene: sCpu, title: 'Inside one processor core', sub: 'Program counter, registers, control unit, ALU',
      plain: 'A core is a tiny factory. The <b>program counter</b> points at the next instruction; it is fetched into the <b>instruction register</b>; the <b>control unit</b> decodes it and gives orders; data sits in a handful of ultra-fast <b>registers</b>; and the <b>ALU</b> does the arithmetic. Even "c = a + b" takes four instructions: two loads, an add and a store.',
      body: '<p>Arithmetic takes one cycle, but a load from main memory takes hundreds. So the real art of computer design is <b>moving data efficiently</b>, which is the same lesson as GPUs, switches and optical links.</p>',
      facts: [['~16–32', 'general-purpose registers', 'typ'], ['1 cycle', 'add in the ALU', 'typ'], ['~300 cycles', 'load from DRAM (100 ns at 3 GHz)', 'est'], ['64-bit', 'modern server cores', 'typ']],
      cpoTxt: 'The microcontrollers inside optical engines and laser modules are simple cores like this one (often Arm Cortex-M or RISC-V), running control loops at kHz–MHz rates. Their speed and memory limit how fast ring locking and telemetry can run.',
      more: 'A clock is a metronome: every tick, every register can update. Clock speed × instructions per tick = performance.', links: [] },
    { id: 'ce-isa', name: 'The ISA', scene: sIsa, title: 'Instructions, compilers and the ISA', sub: 'From your code to the chip',
      plain: 'People write code in languages like Python or C. A <b>compiler</b> translates it into <b>machine instructions</b> for a specific processor family. That family\'s list of instructions and their binary encoding is the <b>ISA</b> (instruction set architecture): x86 (Intel, AMD), Arm (phones, NVIDIA Grace) or RISC-V (open, used in many microcontrollers).',
      body: '<p>The ISA is a contract: software above it and hardware below it can change independently. Code compiled for one ISA won\'t run on another, so every processor in a product needs its own toolchain, build and update path.</p>',
      facts: [['x86', 'most servers, many switch CPUs', 'typ'], ['Arm', 'Grace, phones, BMCs', 'typ'], ['RISC-V', 'open ISA, microcontrollers', 'typ'], ['32 bits', 'per RISC-V instruction', 'typ']],
      cpoTxt: 'One CPO switch may contain four or more ISAs: the host CPU, the BMC, the microcontrollers in engines and lasers, and the ASIC\'s internal engines. The <b>version compatibility</b> between all their firmware images is a system-level requirement you will own.',
      more: 'Interpreted languages (Python) translate at run time; compiled languages (C, C++, Rust) translate ahead of time and usually run 10–100× faster.', links: [['firmware/fw-stack', 'Firmware course: the software stack']] },
    { id: 'ce-pipeline', name: 'Pipelines', scene: sPipeline, title: 'Pipelining and the tricks of modern cores', sub: 'Assembly lines, prediction and out-of-order execution',
      plain: 'A <b>pipeline</b> splits each instruction into stages (fetch, decode, execute, memory, write back) so five instructions are in progress at once, like an assembly line. Modern cores add several pipelines side by side, <b>guess</b> which way branches go, and run instructions <b>out of order</b> while waiting for memory.',
      body: '<p>These tricks give big speed-ups but cost transistors and power, and a wrong guess wastes work. Simple, repetitive workloads (matrix math, packet forwarding) are much more efficient on specialised engines without these overheads: that is why GPUs and switch ASICs exist.</p>',
      facts: [['5–20', 'pipeline stages', 'typ'], ['4–8', 'instructions per cycle (wide cores)', 'typ'], ['> 95 %', 'branch prediction accuracy', 'typ'], ['~15–20', 'cycles lost per misprediction', 'est']],
      cpoTxt: 'A switch ASIC\'s packet pipeline is the same idea applied to packets: parse → look up → modify → queue, with a new packet entering every clock. Its fixed latency (hundreds of ns) is the pipeline depth.',
      more: 'Throughput (instructions per second) and latency (time for one instruction) are different things. Pipelines improve throughput, not latency. The same distinction matters for networks.', links: [] },
    { id: 'ce-cache', name: 'Caches', scene: sCache, title: 'Caches and the memory wall', sub: 'Why locality decides performance',
      plain: 'Main memory is about 100× slower than the core, so CPUs keep recently used data in small, fast <b>caches</b> (L1, L2, L3). Data moves in 64-byte <b>cache lines</b>. Programs that use data in order (<b>locality</b>) mostly hit in cache and run fast; random access mostly misses and waits for memory.',
      body: '<p>Average access time = hit time + miss rate × miss penalty. A few percent of misses can dominate run time. This "memory wall" is the main reason modern chips devote most of their area to caches, and why GPUs pair compute with HBM.</p>',
      facts: [['~1 ns', 'L1 hit', 'typ'], ['~12 ns', 'L3 hit', 'est'], ['~80–100 ns', 'DRAM', 'typ'], ['64 B', 'cache line', 'typ']],
      cpoTxt: 'Same pattern in a switch: the ASIC keeps forwarding tables and packet buffers in on-chip SRAM because external memory would be far too slow for billions of packets per second. Buffer size is a key switch spec.',
      more: 'Caches also explain "it ran fine in the lab but slow in production": bigger data sets no longer fit in cache.', links: [['gpu-course/gp-ladder', 'GPU course: the latency ladder']] },
    { id: 'ce-multicore', name: 'Multicore', scene: sMulticore, title: 'Multicore, threads and Amdahl\'s law', sub: 'More workers, if the work can be split',
      plain: 'Clock speeds stopped rising around 2005 because of power, so chips now add more <b>cores</b>. Each core runs its own <b>thread</b>. But speed-up is limited by the part of the work that must run alone (<b>Amdahl\'s law</b>), and cores sharing data must keep their caches consistent (<b>coherence</b>), which costs traffic and time.',
      body: '<p>With 90 % parallel work, the best possible speed-up is 10×, however many cores you add. Shared data needs locks or atomic operations, and bugs here (race conditions, deadlocks) are some of the hardest to find.</p>',
      facts: [['8–144', 'cores per server CPU', 'typ'], ['72', 'Arm cores in NVIDIA Grace', 'nv'], ['1 / (1 − p)', 'max speed-up', 'typ'], ['MESI', 'common coherence protocol', 'typ']],
      cpoTxt: 'Amdahl\'s law is the CPU version of "the slowest link sets the pace" in an AI cluster: synchronous training waits for the slowest GPU or the slowest network path. Tail latency in your fabric is a serial fraction for the whole job.',
      more: 'GPUs are the extreme case: thousands of simple cores for problems that are almost 100 % parallel.', links: [] },
    { id: 'ce-io', name: 'I/O', scene: sIo, title: 'I/O: buses, DMA and interrupts', sub: 'How a NIC, an SSD or an ASIC hands data to the CPU',
      plain: 'Devices connect over buses, today mostly <b>PCIe</b>. Fast devices use <b>DMA</b> (direct memory access) to write data straight into main memory, then raise an <b>interrupt</b> to tell the CPU "data is waiting". The CPU\'s driver code only runs when needed, instead of copying every byte.',
      body: '<p>Interrupts give low CPU load but some delay; polling (constantly checking) gives the lowest latency but burns a core. High-speed networking mixes both, and RDMA goes further by letting the NIC write into application memory directly.</p>',
      facts: [['~64 GB/s', 'PCIe Gen5 ×16, each direction', 'typ'], ['DMA', 'no CPU copy per byte', 'typ'], ['~µs', 'interrupt-to-driver latency', 'est'], ['ring buffer', 'how NICs queue packets', 'typ']],
      cpoTxt: 'In a switch, the ASIC sends control-plane packets (routing protocols, LLDP, telemetry) to the host CPU over PCIe with DMA and interrupts, exactly as shown. The data plane never touches the CPU: it stays inside the ASIC.',
      more: 'Memory-mapped I/O: device registers appear as memory addresses, so the CPU "writes to an address" to configure a device. That is how drivers program a switch ASIC or a NIC.', links: [['net-course/nw-pcie', 'Networking course: PCIe']] }
  ];

  // ================================================================ OS pages
  function osPage(p) {
    let s = '<svg viewBox="0 0 1000 340" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    const rows = [['Applications (user space)', 'browser · network OS services · routing daemon · telemetry agent · your Python script', '#76b900', 20], ['System calls', 'open · read · write · send · recv · mmap · ioctl: the only doors into the kernel', '#f5b301', 96], ['Kernel', '', '#a78bfa', 150], ['Hardware', 'CPU cores · memory · SSD · NIC · switch ASIC · sensors', '#8a99ad', 270]];
    rows.forEach(([a, b2, c, y]) => { const hh = a === 'Kernel' ? 104 : a === 'System calls' ? 40 : 60; s += '<rect x="20" y="' + y + '" width="960" height="' + hh + '" rx="10" fill="#111720" stroke="' + c + '" stroke-width="2"/><text x="36" y="' + (y + 24) + '" fill="' + c + '" font-size="14" font-weight="700">' + a + '</text>'; if (b2) s += '<text x="36" y="' + (y + (hh > 40 ? 46 : 34) - (a === 'System calls' ? 10 : 0)) + '" fill="#c3cfdc" font-size="12.5">' + (a === 'System calls' ? '' : b2) + '</text>' + (a === 'System calls' ? '<text x="200" y="120" fill="#c3cfdc" font-size="12.5">' + b2 + '</text>' : ''); });
    ['Scheduler', 'Memory manager', 'File systems', 'Network stack', 'Device drivers', 'Security'].forEach((n, i) => { s += '<rect x="' + (36 + i * 157) + '" y="184" width="145" height="56" rx="8" fill="#1b1530" stroke="#a78bfa"/><text x="' + (108 + i * 157) + '" y="217" text-anchor="middle" fill="#e6edf5" font-size="12.5">' + n + '</text>'; });
    s += '</svg>';
    p.appendChild(h('div', { html: s }));
    p.appendChild(h('table', { class: 'table', html: '<tr><th>The OS job</th><th>What it means</th><th>Analogy</th></tr>' +
      '<tr><td><b>Share the CPU</b></td><td>runs hundreds of programs by switching between them many times per second (scheduler)</td><td>a traffic officer giving each car a turn</td></tr>' +
      '<tr><td><b>Share and protect memory</b></td><td>each program gets its own private address space; one can\'t corrupt another (virtual memory)</td><td>separate locked apartments in one building</td></tr>' +
      '<tr><td><b>Hide the hardware</b></td><td>drivers turn "write to SSD sector 81,920" into "save file report.txt"</td><td>a receptionist who knows every department</td></tr>' +
      '<tr><td><b>Move data</b></td><td>file systems, the network stack (TCP/IP), and inter-process communication</td><td>the building\'s post room</td></tr>' +
      '<tr><td><b>Enforce rules</b></td><td>users, permissions, privilege levels: apps can\'t touch hardware directly</td><td>security badges</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: 'The CPU itself enforces the split: code in <b>user mode</b> cannot touch hardware or other programs\' memory; only the <b>kernel</b>, running in privileged mode, can. An application crosses over only through a <b>system call</b>, which costs roughly 0.1–1 µs. Linux is the kernel used by almost every server and network switch, including NVIDIA\'s switch operating systems ' + B('typ') + '.' }));
  }

  function processPage(p) {
    const bursts = [30, 12, 45, 20, 8, 25];
    CE.sliders(p, 'Round-robin scheduler', [['n', 'Number of processes', 2, 6, 1, 4, ''], ['q', 'Time slice (quantum)', 1, 50, 1, 10, 'ms'], ['cs', 'Context-switch cost', 0, 5, 0.1, 0.5, 'ms']], (v, el) => {
      const rem = bursts.slice(0, v.n), fin = new Array(v.n).fill(0), seg = []; let t = 0, sw = 0; const q = [...Array(v.n).keys()];
      while (q.length) { const i = q.shift(); const r = Math.min(v.q, rem[i]); seg.push([i, t, r]); t += r; rem[i] -= r; if (rem[i] > 0) q.push(i); else fin[i] = t; if (q.length) { t += v.cs; sw++; } }
      const tot = t, avg = fin.reduce((a, b2) => a + b2, 0) / v.n, over = sw * v.cs / tot; const cols = ['#76b900', '#22d3ee', '#a78bfa', '#f5b301', '#ff6b3d', '#f472b6'];
      let s = '<svg viewBox="0 0 600 ' + (40 + v.n * 26) + '" style="width:100%;height:auto;background:#05070a;border:1px solid var(--line);border-radius:10px">';
      for (let i = 0; i < v.n; i++) s += '<text x="6" y="' + (38 + i * 26) + '" fill="#c3cfdc" font-size="11">P' + (i + 1) + ' (' + bursts[i] + ' ms)</text>';
      seg.forEach(([i, a, d]) => { s += '<rect x="' + (90 + a / tot * 500).toFixed(1) + '" y="' + (24 + i * 26) + '" width="' + Math.max(1, d / tot * 500).toFixed(1) + '" height="18" fill="' + cols[i] + '" rx="2"/>'; });
      s += '<text x="90" y="16" fill="#8a99ad" font-size="11">time → total ' + tot.toFixed(1) + ' ms</text></svg>';
      el.innerHTML = '<div class="af-out">' + fx(avg.toFixed(1) + ' ms', 'average completion time', 'est') + fx(sw, 'context switches', 'est') + fx((over * 100).toFixed(1) + ' %', 'time lost to switching', 'est') + '</div>' + s +
        '<div class="callout' + (over > 0.1 ? ' warn' : '') + '" style="margin-top:10px">' + (over > 0.1 ? 'Slices too short: the CPU spends a big share of its time switching instead of working.' : v.q >= 45 ? 'Slices so long that it behaves like first-come-first-served: short jobs wait behind long ones, so interactive tasks feel sluggish.' : 'A balanced slice: every process gets regular turns with little switching overhead.') + '</div>';
    }, 'Real schedulers (Linux CFS/EEVDF) use priorities and fairness rules, but the trade-off is the same: responsiveness vs switching overhead ' + B('typ') + '.');
    p.appendChild(h('div', { class: 'callout', html: '<b>Process vs thread:</b> a <b>process</b> is a running program with its own private memory; its <b>threads</b> share that memory and are what the scheduler actually runs on cores. Real-time tasks (like a control loop that must run every 1 ms) get special priorities, or run on a separate microcontroller with a <b>real-time OS</b> so a busy Linux system can never delay them.' }));
  }

  function vmPage(p) {
    let s = '<svg viewBox="0 0 1000 200" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    s += '<text x="20" y="26" fill="#e6edf5" font-size="13" font-weight="700">Every program believes it owns all of memory. The MMU translates its virtual addresses to physical pages.</text>';
    [['Program A', 50, '#76b900'], ['Program B', 50 + 90, '#22d3ee']].forEach(([n, y, c]) => { s += '<rect x="20" y="' + y + '" width="200" height="60" rx="8" fill="#111720" stroke="' + c + '"/><text x="120" y="' + (y + 26) + '" text-anchor="middle" fill="' + c + '" font-size="13" font-weight="700">' + n + '</text><text x="120" y="' + (y + 46) + '" text-anchor="middle" fill="#8a99ad" font-size="11">virtual address 0x4000…</text>'; });
    s += '<rect x="300" y="70" width="200" height="90" rx="8" fill="#1b1530" stroke="#a78bfa"/><text x="400" y="104" text-anchor="middle" fill="#a78bfa" font-size="13" font-weight="700">MMU + TLB</text><text x="400" y="126" text-anchor="middle" fill="#c3cfdc" font-size="11">page table lookup</text><text x="400" y="144" text-anchor="middle" fill="#c3cfdc" font-size="11">(cached in the TLB)</text>';
    for (let i = 0; i < 10; i++) s += '<rect x="' + (580 + i * 40) + '" y="70" width="34" height="90" rx="4" fill="' + (i === 2 ? '#1b2d10' : i === 7 ? '#12303a' : '#141a22') + '" stroke="#243042"/>';
    s += '<text x="780" y="186" text-anchor="middle" fill="#8a99ad" font-size="11">physical memory pages (4 KB each, or 2 MB "huge pages")</text>';
    s += '<path d="M220 80 L300 100 M220 170 L300 130 M500 100 L677 100 M500 130 L877 130" stroke="#8a99ad" stroke-width="2" fill="none"/></svg>';
    p.appendChild(h('div', { html: s }));
    CE.sliders(p, 'Cost of address translation', [['hit', 'TLB hit rate', 80, 100, 0.1, 99, '%'], ['mem', 'Memory access time', 50, 150, 5, 90, 'ns'], ['lv', 'Page-table levels', 2, 5, 1, 4, ''], ['ent', 'TLB entries', 64, 4096, 64, 1536, ''], ['pg', 'Page size (4 KB or 2048 KB)', 4, 2048, 2044, 4, 'KB']], (v, el) => {
      const hit = v.hit / 100, eat = hit * (1 + v.mem) + (1 - hit) * (1 + v.lv * v.mem + v.mem); const reach = v.ent * v.pg * 1024;
      el.innerHTML = '<div class="af-out">' + fx(eat.toFixed(1) + ' ns', 'effective memory access time', 'est') + fx(((eat / (1 + v.mem) - 1) * 100).toFixed(1) + ' %', 'slower than a perfect TLB', 'est') + fx(reach >= 1e9 ? (reach / 1e9).toFixed(1) + ' GB' : (reach / 1e6).toFixed(1) + ' MB', 'memory covered by the TLB ("TLB reach")', 'est') + '</div>' +
        '<div class="callout">' + (v.pg > 4 ? 'Huge pages: the TLB now covers gigabytes, so big buffers (AI models, packet buffers, RDMA regions) rarely miss. High-performance networking and GPU software use them heavily.' : 'With 4 KB pages, the TLB covers only a few MB. Programs that touch large memory regions spend real time walking page tables: try 2 MB huge pages.') + '</div>';
    }, 'Page-table walks are partly cached in practice; this is the simple textbook model ' + B('est') + '.');
    p.appendChild(h('div', { class: 'callout', html: '<b>Why you care:</b> virtual memory is why a crashing application can\'t take down the switch\'s other services, and why devices doing DMA must use <b>pinned</b> (locked-in-place) memory: the OS must not move a page while a NIC or GPU is writing into it. RDMA and GPUDirect "register" memory for exactly this reason. When memory runs out, the OS swaps pages to SSD (very slow) or kills a process ("OOM killer"), a classic cause of field incidents.' }));
  }

  function filesPage(p) {
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Storage</th><th>Typical latency</th><th>Typical throughput</th><th>Keeps data at power-off?</th><th>Where you meet it</th></tr>' +
      '<tr><td><b>DRAM</b></td><td>~100 ns</td><td>tens–hundreds of GB/s</td><td>no</td><td>main memory, OS page cache</td></tr>' +
      '<tr><td><b>NVMe SSD</b> (PCIe flash)</td><td>~10–100 µs</td><td>~3–14 GB/s</td><td>yes</td><td>servers, switch control boards</td></tr>' +
      '<tr><td><b>SATA SSD</b></td><td>~100 µs</td><td>~0.5 GB/s</td><td>yes</td><td>older systems</td></tr>' +
      '<tr><td><b>Hard disk</b></td><td>~5–10 ms</td><td>~0.2 GB/s</td><td>yes</td><td>bulk archives</td></tr>' +
      '<tr><td><b>Network storage</b> (NVMe-oF, parallel FS)</td><td>~50 µs – ms</td><td>scales with nodes and links</td><td>yes</td><td>AI training data, checkpoints, KV-cache offload</td></tr>' +
      '<tr><td><b>SPI NOR flash</b></td><td>~µs (read)</td><td>~10–100 MB/s</td><td>yes</td><td>firmware and boot images in every device</td></tr>' }));
    p.appendChild(h('div', { class: 'af-nets', html: [
      ['var(--accent)', 'Blocks and files', 'File system', 'Disks store numbered blocks (e.g. 4 KB). The file system (ext4, XFS) keeps the map: which blocks make up "config.json", plus names, folders, sizes and permissions (stored in inodes).'],
      ['var(--ctrl)', 'Journaling', 'Surviving power loss', 'Changes are written to a journal first, so a power cut mid-write leaves the file system consistent instead of corrupted. Essential in network equipment.'],
      ['var(--data)', 'Page cache', 'RAM as a cache for files', 'Recently read file blocks stay in free RAM. A second read comes from memory (~µs instead of ~100 µs). That is why "free" memory on Linux is rarely free.'],
      ['var(--warn)', 'Flash wear', 'Endurance', 'Flash cells survive a limited number of writes. Logging telemetry too often to a small SSD or eMMC can wear it out within the product life: a real reliability requirement.']
    ].map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') }));
  }

  const NJP = [[50, 170, 'Fiber', 'o', 'up'], [150, 170, 'NIC', 'e', 'down'], [250, 170, 'DMA → RAM', 'e', 'up'], [350, 170, 'Ring buffer', 'e', 'down'], [450, 170, 'Interrupt', 'e', 'up'], [550, 170, 'Driver', 'e', 'down'], [650, 170, 'IP', 'e', 'up'], [740, 170, 'TCP / UDP', 'e', 'down'], [840, 170, 'Socket', 'e', 'up'], [950, 170, 'App', 'e', 'down']];
  const NJS = [
    { r: [0, 1], t: 'Light arrives at the NIC', d: 'The NIC turns light back into bits, checks the Ethernet checksum and filters frames not addressed to it.' },
    { r: [1, 3], t: 'DMA into a ring buffer', d: 'The NIC writes the packet over PCIe directly into a pre-allocated buffer in RAM and fills in a descriptor ("packet of 1,500 bytes at address X"). No CPU work yet.' },
    { r: [3, 4], t: 'Interrupt', d: 'The NIC raises an interrupt (or the driver is already polling under heavy load). Modern NICs spread packets over many queues so many cores share the work.' },
    { r: [4, 5], t: 'Driver', d: 'Kernel driver code reads the descriptors, wraps each packet in a kernel structure and hands it up the stack. Typical cost: microseconds per packet batch.' },
    { r: [5, 7], t: 'IP and TCP/UDP', d: 'The kernel network stack checks addresses, routes, reassembles, acknowledges (TCP) and finds which socket the packet belongs to.' },
    { r: [7, 8], t: 'Socket buffer', d: 'Data waits in the socket\'s buffer until the application asks for it.' },
    { r: [8, 9], t: 'Application', d: 'The app calls recv() (a system call) and the kernel copies the data into the app\'s memory. Total path: ~5–20 µs and several copies: fine for management traffic, far too slow for AI data, which is why RDMA bypasses all of it.' }
  ];
  function netstackPage(p, ctx) {
    ctx.onFrame(CE.journeyBlock(p, { pts: NJP, steps: NJS, optical: i => i === 1, big: l => /NIC|App/.test(l), stepTime: 4.5,
      decorate(g) {
        R(g, 20, 110, 270, 120, { fill: 'rgba(34,211,238,.05)', stroke: K.data, 'stroke-dasharray': '5 5', rx: 10 }); T(g, 30, 226, 'HARDWARE', { fill: K.data, 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': 1.5 });
        R(g, 310, 110, 480, 120, { fill: 'rgba(167,139,250,.06)', stroke: K.ctrl, 'stroke-dasharray': '5 5', rx: 10 }); T(g, 320, 226, 'KERNEL SPACE', { fill: K.ctrl, 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': 1.5 });
        R(g, 805, 110, 180, 120, { fill: 'rgba(118,185,0,.05)', stroke: K.acc, 'stroke-dasharray': '5 5', rx: 10 }); T(g, 815, 226, 'USER SPACE', { fill: K.acc, 'font-size': 10.5, 'font-weight': 700, 'letter-spacing': 1.5 });
        P(g, 'M150 250 C 400 320, 700 320, 950 250', { stroke: K.optic, 'stroke-width': 2, 'stroke-dasharray': '6 5' }); T(g, 550, 318, 'RDMA / kernel bypass: NIC writes straight into application memory', { 'text-anchor': 'middle', 'font-size': 12, fill: K.optic });
      } }));
    p.appendChild(h('div', { class: 'callout', html: 'Each kernel step costs CPU time and adds microseconds. That is fine for a switch\'s management traffic, but AI traffic at 800 Gb/s would need many CPU cores just to move bytes. <b>Kernel bypass</b> (RDMA, DPDK) lets the NIC place data directly where the application or GPU needs it, the dashed orange path. It is the OS-level reason RDMA networks exist.' }));
  }

  function virtPage(p) {
    p.appendChild(h('div', { class: 'af-nets', html: [
      ['var(--accent)', 'Virtual machines', 'A whole computer in software', 'A <b>hypervisor</b> (KVM, ESXi) runs several complete OSes on one server; each VM believes it has its own hardware. Strong isolation; each VM carries a full OS (GBs, slower to start).'],
      ['var(--data)', 'Containers', 'An app and its libraries', 'Applications packaged with their dependencies (Docker images) share the host kernel but are isolated from each other. Start in seconds, MBs in size. Network operating systems (e.g. SONiC) run their services as containers.'],
      ['var(--ctrl)', 'Orchestration', 'Thousands of servers as one', '<b>Kubernetes</b> and schedulers like Slurm decide which job or container runs on which server and GPU, restart failures, and roll out updates. AI factories run on these.'],
      ['var(--warn)', 'Accelerator sharing', 'Slicing GPUs and NICs', 'Devices can be split between VMs and containers: SR-IOV gives each VM its own slice of a NIC; MIG splits a GPU into isolated parts.']
    ].map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') }));
    p.appendChild(h('table', { class: 'table', html: '<tr><th></th><th>Bare metal</th><th>Virtual machine</th><th>Container</th></tr><tr><td><b>Isolation</b></td><td>physical</td><td>strong (separate kernels)</td><td>good (shared kernel)</td></tr><tr><td><b>Overhead</b></td><td>none</td><td>a few %, more for I/O</td><td>~none</td></tr><tr><td><b>Start time</b></td><td>minutes (boot)</td><td>~10 s – minutes</td><td>~1 s</td></tr><tr><td><b>Typical use</b></td><td>AI training nodes, switches</td><td>cloud tenants, legacy apps</td><td>services, NOS components, inference servers</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: 'Why it matters for a network system: cloud tenants share the same physical fabric, so the network must <b>isolate</b> them (VLANs, VXLAN, partitions in InfiniBand) and give each its fair share. A noisy tenant\'s traffic must not raise another tenant\'s latency, which is a switch requirement that starts as an OS/virtualization concept.' }));
  }

  function perfPage(p) {
    CE.sliders(p, 'The performance equation', [['ins', 'Instructions in the program', 1, 100, 1, 20, 'billion'], ['cpi', 'Cycles per instruction (CPI)', 0.25, 4, 0.05, 1, ''], ['f', 'Clock frequency', 1, 5, 0.1, 3, 'GHz'], ['par', 'Parallel fraction of the work', 0, 100, 1, 90, '%'], ['cores', 'Cores', 1, 128, 1, 16, '']], (v, el) => {
      const t1 = v.ins * 1e9 * v.cpi / (v.f * 1e9); const pp = v.par / 100; const s = 1 / ((1 - pp) + pp / v.cores); const tn = t1 / s; const smax = pp < 1 ? 1 / (1 - pp) : Infinity;
      el.innerHTML = '<div class="af-out">' + fx(t1.toFixed(2) + ' s', 'time on one core', 'est') + fx(tn.toFixed(2) + ' s', 'time on ' + v.cores + ' cores', 'est') + fx(s.toFixed(1) + '×', 'speed-up', 'est') + fx(smax === Infinity ? '∞' : smax.toFixed(0) + '×', 'max speed-up with infinite cores', 'est') + '</div>' +
        '<div class="callout">' + (s < v.cores * 0.5 ? 'The serial part dominates: more cores give little. Reduce the serial fraction (or the CPI, or raise the clock) instead.' : 'Good scaling: most of the work runs in parallel.') + ' Three levers only: fewer instructions (better algorithm/compiler), fewer cycles per instruction (better hardware, fewer cache misses), or a faster clock (limited by power).</div>';
    });
  }

  function powerPage(p) {
    CE.sliders(p, 'Power, voltage and frequency', [['v', 'Supply voltage', 0.6, 1.2, 0.01, 0.9, 'V'], ['f', 'Clock frequency', 0.5, 5, 0.1, 3, 'GHz'], ['cores', 'Cores', 1, 128, 1, 32, ''], ['ceff', 'Switched capacitance per core', 0.5, 3, 0.1, 1.2, 'nF'], ['act', 'Activity factor', 0.05, 1, 0.05, 0.3, ''], ['leak', 'Leakage per core', 0, 3, 0.1, 0.8, 'W']], (v, el) => {
      const dyn = v.act * v.ceff * 1e-9 * v.v * v.v * v.f * 1e9; const pc = dyn + v.leak; const tot = pc * v.cores; const fmax = Math.max(0.3, 5 * (v.v - 0.45) / (1.2 - 0.45)); const perf = v.cores * v.f; const ok = v.f <= fmax + 1e-9;
      el.innerHTML = '<div class="af-out">' + fx(pc.toFixed(1) + ' W', 'per core', 'est') + fx(tot.toFixed(0) + ' W', 'whole chip', 'est') + fx((perf / tot).toFixed(2), 'GHz·cores per watt', 'est') + fx(fmax.toFixed(1) + ' GHz', 'max stable clock at this voltage', 'est') + '</div>' +
        '<div class="callout' + (!ok ? ' warn' : tot > 500 ? ' warn' : '') + '">' + (!ok ? 'Too fast for this voltage: transistors switch too slowly and the chip would make errors. Raise the voltage (power grows with V²) or lower the clock.' : tot > 500 ? 'Over ~500 W the chip needs liquid cooling: power, not transistor count, now limits the design.' : 'Notice: halving the clock lets you lower the voltage too, so power drops far more than performance. That is why chips use many slower cores instead of one very fast one.') + '</div>' +
        '<p class="muted" style="font-size:12.5px">P = α·C·V²·f + leakage. The maximum clock rises roughly with (V − V<sub>th</sub>) ' + B('est') + '.</p>';
    });
    p.appendChild(h('div', { class: 'callout', html: '<b>The end of "free" speed-ups:</b> until ~2005, smaller transistors also used proportionally less power (Dennard scaling), so clocks rose every year. Since then, leakage and heat have stopped that. The industry\'s answer was multicore, then <b>specialised accelerators</b> (GPUs, switch ASICs, DPUs) that do one kind of work with far less energy per operation. Energy per bit and per operation is now the master metric, from the CPU to your CPO switch.' }));
  }

  function tradePage(p) {
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Engine</th><th>Good at</th><th>Flexibility</th><th>Energy per operation</th><th>In an AI factory</th></tr>' +
      '<tr><td><b>CPU</b></td><td>anything, especially branchy, serial logic</td><td>highest (any program)</td><td>highest</td><td>Grace, host CPUs, switch control planes</td></tr>' +
      '<tr><td><b>GPU</b></td><td>massively parallel math</td><td>high (CUDA programs)</td><td>low for matrix math</td><td>all AI training and inference</td></tr>' +
      '<tr><td><b>DPU / SmartNIC</b></td><td>networking, storage, security offload</td><td>medium</td><td>low for packet work</td><td>BlueField front-end, ConnectX</td></tr>' +
      '<tr><td><b>FPGA</b></td><td>custom logic, glue, early prototypes</td><td>reprogrammable hardware</td><td>medium</td><td>CPLDs/FPGAs on boards (power sequencing, I/O)</td></tr>' +
      '<tr><td><b>ASIC</b></td><td>one fixed job at huge scale</td><td>lowest (fixed in silicon)</td><td>lowest</td><td>switch ASICs, NVLink switches</td></tr>' }));
    p.appendChild(h('div', { class: 'af-nets', html: [
      ['var(--accent)', 'Latency vs throughput', 'Two different goals', 'A design that finishes one task fastest (latency) is rarely the one that finishes the most tasks per second (throughput). Batching, pipelining and queues trade one for the other.'],
      ['var(--ctrl)', 'General vs specialised', 'Flexibility costs energy', 'Every layer of flexibility (instruction decoding, caches, prediction) costs power. Specialise the hot path; keep a general CPU for everything else.'],
      ['var(--data)', 'Reliability', 'Errors happen', 'Cosmic rays and noise flip bits. Server memory uses ECC (error-correcting codes) to fix single-bit errors; watchdogs reset hung software. Same idea as FEC on your links.'],
      ['var(--warn)', 'Security', 'Trust nothing by default', 'Privilege levels, memory protection, secure boot and signed firmware. Speculative execution bugs (Spectre) showed that performance tricks can leak data.'],
      ['var(--optic)', 'Cost and time', 'Build vs buy', 'A new ASIC costs tens to hundreds of millions of dollars and years; software on a CPU can change tomorrow. The split between hardware and software is a business decision too.'],
      ['var(--sense)', 'Observability', 'Design in the counters', 'Performance counters, logs and telemetry must be designed in. You can\'t fix what you can\'t measure.']
    ].map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') }));
  }

  function switchPage(p) {
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Computer concept</th><th>Where it lives in a CPO switch</th><th>What you specify or verify</th></tr>' +
      '<tr><td><b>CPU, RAM, SSD</b></td><td>control board: x86 or Arm host running the Linux-based network OS</td><td>enough CPU and memory for routing, telemetry and updates at full scale; SSD endurance</td></tr>' +
      '<tr><td><b>Second computer (BMC)</b></td><td>baseboard management controller, always on</td><td>out-of-band access, power control, sensor monitoring, recovery when the host is down</td></tr>' +
      '<tr><td><b>PCIe, DMA, interrupts</b></td><td>host ↔ switch ASIC link; control packets to the CPU</td><td>control-plane packet rate, protection of the CPU from packet floods (CoPP)</td></tr>' +
      '<tr><td><b>Drivers and SDK</b></td><td>kernel driver + vendor SDK program the ASIC tables and SerDes</td><td>version compatibility, boot time, error handling</td></tr>' +
      '<tr><td><b>Microcontrollers & RTOS</b></td><td>optical engines, laser modules, power controllers</td><td>control-loop rates, firmware update path, watchdogs</td></tr>' +
      '<tr><td><b>Pipelines</b></td><td>the ASIC\'s packet pipeline (parse → lookup → queue)</td><td>latency, packets per second, buffer size</td></tr>' +
      '<tr><td><b>Caches / SRAM</b></td><td>on-chip tables and packet buffers in the ASIC</td><td>table sizes, buffer per port, congestion behaviour</td></tr>' +
      '<tr><td><b>Processes, containers</b></td><td>NOS services (routing, LLDP, telemetry, management) as processes or containers</td><td>a crashed service restarts without dropping traffic</td></tr>' +
      '<tr><td><b>Virtual memory, OOM</b></td><td>Linux on the host</td><td>memory headroom; no service can starve the others</td></tr>' +
      '<tr><td><b>Boot, storage, file system</b></td><td>SPI flash (BIOS/BMC), SSD (OS), A/B images</td><td>secure boot, safe updates, journaling against power loss</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: '<b>Key distinction: control plane vs data plane.</b> The CPU and OS form the <b>control plane</b>: they decide (routing tables, configuration, monitoring) at thousands of events per second. The ASIC and optics form the <b>data plane</b>: they move billions of packets per second without involving the CPU. A switch can keep forwarding even while its CPU reboots, if designed for it (that is "hitless" upgrade).' }));
  }

  const APX = [
    { id: 'apx-units', short: 'Numbers & units', title: 'Number systems and units cheat sheet', lead: 'The conversions you will do in every meeting.',
      html: '<table class="table">' + [['Binary ↔ hex', '1111 = 0xF; 1010 0101 = 0xA5; each hex digit = 4 bits'], ['Bits vs bytes', '1 B = 8 b; 800 Gb/s = 100 GB/s'], ['Decimal vs binary prefixes', 'GB = 10⁹ B (disks, networks); GiB = 2³⁰ B ≈ 1.074 GB (memory, OS tools)'], ['Two\'s complement', 'n-bit signed range: −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1; 0xFFFF as int16 = −1'], ['Fixed point', 'temperature 0x1A80 with 1/256 °C steps = 6784/256 = 26.5 °C'], ['Floating point', 'FP32: 1 sign + 8 exponent + 23 fraction bits; FP16: 1+5+10; BF16: 1+8+7; FP8 (E4M3): 1+4+3'], ['Endianness', 'little-endian (x86, Arm by default) stores the lowest byte first; network protocols use big-endian ("network byte order")'], ['Time', '1 ns at 3 GHz = 3 cycles; 1 µs = 3,000 cycles; 1 ms = 3 million']].map(([a, b2]) => '<tr><td><b>' + a + '</b></td><td>' + b2 + '</td></tr>').join('') + '</table>' },
    { id: 'apx-latency', short: 'Latency numbers', title: 'Latency numbers every engineer should know', lead: 'Orders of magnitude (modern server, approximate). Multiply by 3 for CPU cycles at 3 GHz.',
      html: '<table class="table"><tr><th>Operation</th><th>Time</th><th>If 1 ns were 1 second…</th></tr>' + [['CPU cycle (3 GHz)', '0.3 ns', '0.3 s'], ['L1 cache hit', '~1 ns', '1 s'], ['L3 cache hit', '~12 ns', '12 s'], ['DRAM access', '~100 ns', '~2 minutes'], ['System call', '~0.1–1 µs', '2–17 minutes'], ['Context switch', '~2–5 µs', '~1 hour'], ['NVLink / RDMA small message', '~1–5 µs', '~1 hour'], ['Kernel TCP round trip in a data center', '~10–50 µs', '3–14 hours'], ['NVMe SSD read', '~10–100 µs', '3–28 hours'], ['Process start', '~1 ms', '~12 days'], ['Hard-disk seek', '~5 ms', '~2 months'], ['Internet round trip across a continent', '~50 ms', '~1.6 years']].map(([a, b2, c]) => '<tr><td>' + a + '</td><td><b>' + b2 + '</b> ' + B('est') + '</td><td>' + c + '</td></tr>').join('') + '</table>' },
    { id: 'apx-osvocab', short: 'OS vocabulary', title: 'Operating-system vocabulary', lead: 'Terms you will hear from software and operations teams.',
      html: '<table class="table">' + [['Kernel / user space', 'privileged OS core vs normal applications'], ['Process / thread', 'running program with private memory / schedulable stream of instructions inside it'], ['Daemon / service', 'background program (systemd starts and supervises them on Linux)'], ['System call', 'the doorway from an app into the kernel'], ['Interrupt / IRQ', 'hardware signal that a device needs attention'], ['Scheduler', 'decides which thread runs on which core, when'], ['Virtual memory, page, TLB', 'per-process address spaces, 4 KB/2 MB units, translation cache'], ['Swap, OOM killer', 'paging memory out to disk / killing a process when memory runs out'], ['File system, inode, journal', 'how files map to blocks, the per-file record, the crash-safety log'], ['Driver, kernel module', 'code that controls a device, loadable into the running kernel'], ['Real-time OS (RTOS)', 'small OS that guarantees deadlines (microcontrollers)'], ['Watchdog', 'timer that resets a system if software stops responding'], ['Hypervisor, VM, container', 'virtualization layers'], ['Kernel panic', 'the kernel hit an unrecoverable error and stopped'], ['dmesg / syslog / journal', 'where the kernel and services write their logs']].map(([a, b2]) => '<tr><td><b>' + a + '</b></td><td>' + b2 + '</td></tr>').join('') + '</table>' },
    { id: 'apx-linux', short: 'Linux for system engineers', title: 'Linux commands a hardware system engineer actually uses', lead: 'Read-only commands that help in the lab and in bring-up. On a real switch, follow the team\'s procedures and use the network OS CLI where one exists.',
      html: '<table class="table"><tr><th>Command</th><th>What it shows</th></tr>' + [['uname -a; cat /etc/os-release', 'kernel and OS version'], ['lscpu; free -h; df -h', 'CPU, memory and disk usage'], ['top / htop', 'which processes use CPU and memory right now'], ['dmesg -T | tail', 'recent kernel messages: driver errors, PCIe link problems, OOM kills'], ['journalctl -u <service>', 'logs of one service'], ['lspci -vv', 'PCIe devices, link speed and width (is the ASIC at Gen5 ×16?)'], ['ip -s link; ethtool -S <port>', 'interface counters, errors, drops'], ['ethtool -m <port>', 'optical module data (CMIS/SFF): temperature, power, bias'], ['i2cdetect -l; i2cdump', 'list I2C buses / dump a device\'s registers (careful: lab use only)'], ['sensors', 'temperatures, voltages, fan speeds from hardware monitors'], ['ipmitool sdr; ipmitool sel list', 'BMC sensor readings and the system event log'], ['cat /proc/interrupts', 'interrupt counts per device and core']].map(([a, b2]) => '<tr><td><code>' + a + '</code></td><td>' + b2 + '</td></tr>').join('') + '</table>' }
  ];

  CE.register({
    id: 'comp-course', title: 'Computer Engineering', icon: '💻', order: 8.3, storeKey: 'ce-last-step',
    levels: LV, levelCh: 'How a computer works', levelBoxTitle: '🔗 Connection to the CPO switch',
    finish: { go: 'gpu-course', label: 'Continue: GPUs & Inference →' },
    pages: [
      CE.startPage({ eyebrow: 'Guided course · about 60 minutes · no electronics background needed', title: 'How <em>computers</em> work: architecture, design and <em>operating systems</em>',
        intro: 'From bits and a single processor core to caches, multicore, I/O and the operating system that shares it all, explained with everyday analogies. It ends by showing that a <b>CPO switch is itself a computer</b>, and which of these ideas you will meet in its design. Just press <b>Next</b>.',
        analogy: [['🏭', 'Processor', 'a tiny factory following instructions'], ['🗄️', 'Memory', 'desk, drawer, filing room'], ['🚦', 'Operating system', 'the building manager'], ['⚖️', 'Design', 'every speed-up has a cost']],
        route: ['<b>How a computer works, 8 steps:</b> the big picture → bits & bytes → a CPU core → instructions & the ISA → pipelines → caches → multicore → I/O.', '<b>Operating systems, 6 steps:</b> what an OS does → processes & scheduling → virtual memory → storage & files → the network stack → virtualization & containers.', '<b>Design considerations, 4 steps:</b> the performance equation, power and the end of free speed-ups, design trade-offs, and the CPO switch as a computer.', '<b>Appendix, 4 chapters:</b> numbers & units, latency numbers, OS vocabulary, Linux commands for system engineers.'] }),
      '@levels',
      CE.page('ce-os', 'What an OS does', 'Operating systems', 'What an operating system does', 'The OS is the manager that lets many programs share one machine safely, and hides the messy details of the hardware.', osPage),
      CE.page('ce-process', 'Processes & scheduling', 'Operating systems', 'Processes, threads and the scheduler', 'A few cores run hundreds of programs by taking turns, many times per second. Try a scheduler.', processPage),
      CE.page('ce-vm', 'Virtual memory', 'Operating systems', 'Virtual memory: every program gets its own address space', 'How programs are kept apart, and what address translation costs.', vmPage),
      CE.page('ce-files', 'Storage & files', 'Operating systems', 'Storage and file systems', 'From flash cells to files, and why storage latency spans six orders of magnitude.', filesPage),
      CE.page('ce-netstack', 'The network stack', 'Operating systems', 'From the fiber to the application: the OS network stack', 'Follow one packet from the NIC through the kernel to an application, and see why AI networks bypass the kernel.', netstackPage),
      CE.page('ce-virt', 'VMs & containers', 'Operating systems', 'Virtual machines, containers and orchestration', 'How data centers share hardware between many users and services.', virtPage),
      CE.page('ce-perf', 'Calculator: performance', 'Design considerations', 'The performance equation and Amdahl\'s law', 'Execution time = instructions × cycles per instruction ÷ clock. Add cores and see how far parallelism goes.', perfPage),
      CE.page('ce-power', 'Calculator: power', 'Design considerations', 'Power: why chips stopped getting faster', 'Dynamic power grows with voltage squared and frequency. Explore why the industry chose many cores and accelerators.', powerPage),
      CE.page('ce-tradeoffs', 'Design trade-offs', 'Design considerations', 'Design trade-offs: CPU, GPU, DPU, FPGA, ASIC', 'Every engine trades flexibility for efficiency. Plus the considerations every computer design balances.', tradePage),
      CE.page('ce-switch', 'The switch is a computer', 'Design considerations', 'A CPO switch is a computer, too', 'Where each idea from this course shows up in the product you will engineer.', switchPage)
    ].concat(CE.appendixPages(APX)).concat([
      CE.donePage({ title: 'You can now talk <em>computers</em> with hardware and software teams', takeaways: [
        'A computer = processor + memory + storage + I/O; the processor repeats <b>fetch → decode → execute</b>, and the program is just data.',
        'Arithmetic is cheap, <b>moving data is expensive</b>: caches, locality and DMA exist because memory is ~100× slower than the core.',
        'Pipelines, multicore and accelerators all trade complexity or flexibility for speed; <b>Amdahl\'s law</b> limits parallel speed-up.',
        'The <b>OS</b> shares the CPU (scheduler), protects memory (virtual memory), hides hardware (drivers) and moves data (file systems, network stack).',
        '<b>Power</b>, not transistor count, now limits chips, so energy per operation and per bit is the master metric.',
        'A CPO switch is a computer: a <b>control plane</b> (CPU + Linux) that decides, and a <b>data plane</b> (ASIC + optics) that moves the bits.'],
        next: [['Continue: GPUs & Inference →', 'gpu-course'], ['Firmware & Software', 'firmware']] })
    ])
  });
})();
