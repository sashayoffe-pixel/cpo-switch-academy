/* Silicon Photonics & Fiber Optics course: how light is guided, switched, modulated and detected on a silicon
   chip, and how it travels through fiber between switches. Written for an optics / mechanics engineer, with
   the network-system view (reach, loss budgets, connectors, cabling, laser variation) throughout. Uses js/course-engine.js. */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, B = C.badge, CE = C.course;
  const K = CE.K;
  const { R, T, L, P, O, cap, along } = CE.svg;
  const fx = CE.fact;

  C.addGlossary({
    'SOI': { full: 'Silicon-on-insulator', def: 'Wafer with a thin silicon layer (typically 220 nm for photonics) on a buried oxide layer; the standard platform for silicon photonics.', cat: 'optics' },
    'Waveguide': { full: 'Optical waveguide', def: 'A higher-index core surrounded by lower-index cladding that confines and guides light by total internal reflection.', cat: 'optics' },
    'Effective index': { full: 'Effective index (n_eff)', def: 'The refractive index a guided mode "feels"; sets its phase velocity and the length scale of interferometers and rings.', cat: 'optics' },
    'Grating coupler': { full: 'Grating coupler', def: 'Periodic etched structure that couples light between a waveguide and a fiber held near-vertically above the chip; easy to test on wafer, but band- and polarization-limited.', cat: 'optics' },
    'Edge coupler': { full: 'Edge coupler / spot-size converter', def: 'A tapered waveguide at the chip edge that expands the mode to match a fiber; low loss and broadband, but needs a polished facet and precise alignment.', cat: 'optics' },
    'MMI': { full: 'Multimode interference coupler', def: 'A wide waveguide section where self-imaging splits or combines light, e.g. a robust 1×2 or 2×2 splitter.', cat: 'optics' },
    'MZI': { full: 'Mach-Zehnder interferometer', def: 'Light is split into two arms and recombined; the phase difference between the arms sets the output power. Basis of MZ modulators and switches.', cat: 'optics' },
    'Plasma dispersion': { full: 'Free-carrier plasma dispersion effect', def: 'Changing the electron/hole density in silicon changes its refractive index and absorption; the main way silicon modulators work.', cat: 'optics' },
    'Vπ·L': { full: 'Half-wave voltage–length product', def: 'Voltage × length needed for a π phase shift in a phase modulator; a figure of merit for modulator efficiency (~1.5–2.5 V·cm for silicon depletion modulators).', cat: 'optics' },
    'Extinction ratio': { full: 'Extinction ratio (ER)', def: 'Ratio of optical power in the "1" level to the "0" level of a modulated signal, in dB.', cat: 'optics' },
    'Responsivity': { full: 'Photodetector responsivity', def: 'Photocurrent per optical power (A/W); ideal value is ηqλ/(hc) ≈ 1.05 A/W at 1310 nm for η = 1.', cat: 'optics' },
    'PDK': { full: 'Process Design Kit', def: 'A foundry\'s library of verified building blocks, models and design rules used to design photonic (or electronic) chips.', cat: 'optics' },
    'SMF': { full: 'Single-mode fiber', def: 'Fiber with a ~8–9 µm core that carries only one spatial mode; used for all long and most data-center optics (ITU-T G.652).', cat: 'optics' },
    'MMF': { full: 'Multimode fiber', def: 'Fiber with a 50 µm core carrying many modes; used with cheap VCSEL optics for short reaches (OM3, OM4, OM5).', cat: 'optics' },
    'MFD': { full: 'Mode field diameter', def: 'Width of the light spot in a single-mode fiber (~9.2 µm at 1310 nm for G.652); mismatches cause coupling loss.', cat: 'optics' },
    'Chromatic dispersion': { full: 'Chromatic dispersion', def: 'Different wavelengths travel at different speeds in fiber, so pulses spread; near zero at ~1310 nm in standard SMF.', cat: 'optics' },
    'Rayleigh scattering': { full: 'Rayleigh scattering', def: 'Scattering from microscopic density variations in glass; scales as 1/λ⁴ and sets the fiber loss floor.', cat: 'optics' },
    'APC': { full: 'Angled physical contact', def: 'Connector polish at 8° so reflections leave the core; return loss typically > 60 dB. Green connectors.', cat: 'optics' },
    'UPC': { full: 'Ultra physical contact', def: 'Flat, domed connector polish; return loss typically > 50 dB. Blue connectors.', cat: 'optics' },
    'MPO': { full: 'Multi-fiber push-on connector', def: 'Connector carrying 8–24 (or more) fibers in a row; used for parallel optics like DR4/DR8 and for trunk cables.', cat: 'optics' },
    'OTDR': { full: 'Optical time-domain reflectometer', def: 'Instrument that sends pulses into a fiber and measures backscatter versus time to locate losses, connectors and breaks.', cat: 'optics' },
    'TDECQ': { full: 'Transmitter and dispersion eye closure quaternary', def: 'IEEE metric for PAM4 transmitter quality: the extra power penalty of the transmitted eye versus an ideal one, in dB.', cat: 'optics' },
    'OCS': { full: 'Optical circuit switch', def: 'A switch that redirects light beams (e.g. with MEMS mirrors) without converting to electrical; reconfigures topology rather than routing packets.', cat: 'optics' }
  });

  function dots(g, n, col, r) { const a = []; for (let k = 0; k < n; k++) a.push(O(g, -9, -9, r || 4, { fill: col })); return a; }
  function run(ds, pts, t, sp) { ds.forEach((d, k) => { const p = along(pts, (t * sp + k / ds.length) % 1); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); }); }
  function lines(g, x, y, arr, o, dy) { arr.forEach((s, i) => T(g, x, y + i * (dy || 20), s, Object.assign({ 'font-size': 12.6 }, o || {}))); }
  function foot(g, arr) { R(g, 30, 482, 940, 103, { fill: K.panel, stroke: K.line, rx: 10 }); lines(g, 50, 508, arr, { 'font-size': 12.4 }, 23); }
  function glow(g) { return O(g, -20, -20, 7, { fill: K.optic, filter: 'drop-shadow(0 0 6px ' + K.optic + ')' }); }
  const cards = arr => '<div class="af-nets">' + arr.map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') + '</div>';

  // ================================================================ level scenes
  function sWhy(g) {
    cap(g, 30, 34, 'WHY LIGHT? LOSS VERSUS DISTANCE AT 200 Gb/s PER LANE', K.text);
    R(g, 40, 56, 560, 300, { fill: '#05080b', stroke: K.line, rx: 10 });
    const X = m => 90 + Math.log10(m / 0.01) / 6 * 490, Y = db => 80 + db / 60 * 240;
    [0.01, 0.1, 1, 10, 100, 1000, 10000].forEach(m => { L(g, X(m), 80, X(m), 320, { stroke: '#1a222d' }); T(g, X(m), 340, m >= 1000 ? (m / 1000) + ' km' : m >= 1 ? m + ' m' : (m * 100) + ' cm', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.muted }); });
    [0, 20, 40, 60].forEach(d => T(g, 82, Y(d) + 4, d + ' dB', { 'text-anchor': 'end', 'font-size': 10.5, fill: K.muted }));
    let dc = '', dp = '', dfo = ''; for (let k = 0; k <= 120; k++) { const m = 0.01 * Math.pow(10, k / 20); const cu = Math.min(60, 3 + m * 15); const pcb = Math.min(60, 2 + m * 110); const fo = Math.min(60, 3 + m / 1000 * 0.35); dc += (k ? 'L' : 'M') + X(m).toFixed(1) + ' ' + Y(cu).toFixed(1); dp += (k ? 'L' : 'M') + X(m).toFixed(1) + ' ' + Y(pcb).toFixed(1); dfo += (k ? 'L' : 'M') + X(m).toFixed(1) + ' ' + Y(fo).toFixed(1); }
    P(g, dp, { stroke: K.copper, 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }); P(g, dc, { stroke: K.copper, 'stroke-width': 2.5 }); P(g, dfo, { stroke: K.optic, 'stroke-width': 3 });
    L(g, 90, Y(30), 580, Y(30), { stroke: K.bad, 'stroke-dasharray': '4 4' }); T(g, 575, Y(30) - 6, '~30 dB: practical electrical limit', { 'text-anchor': 'end', 'font-size': 11, fill: K.bad });
    T(g, X(0.42) - 8, Y(50), 'PCB trace', { 'text-anchor': 'end', 'font-size': 11.5, fill: K.copper }); T(g, X(2.6) + 8, Y(42), 'copper cable', { 'font-size': 11.5, fill: K.copper }); T(g, X(300), Y(8), 'fiber + optics (coupling ~3 dB)', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.optic });
    const mk = O(g, 0, 0, 6, { fill: '#fff' }); const mkT = T(g, 0, 0, '', { 'font-size': 11.5, 'font-weight': 700 });
    R(g, 620, 56, 350, 300, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 636, 82, 'COPPER VS LIGHT', K.text);
    lines(g, 636, 110, ['Electrical loss rises with frequency', '(skin effect, dielectric loss), so faster', 'lanes reach shorter: ~1–2 m of copper', 'at 200 Gb/s per lane.', '', 'Glass loses ~0.3 dB per KILOMETRE', 'and its loss barely depends on data rate.', 'The cost moves to the ends: converting', 'electrons ↔ photons (lasers, modulators,', 'detectors). Silicon photonics makes', 'those ends cheap, small and dense.'], { 'font-size': 12.2 }, 21);
    R(g, 40, 370, 930, 100, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 56, 396, 'WHAT SILICON PHOTONICS IS', K.text);
    lines(g, 56, 422, ['Optical circuits made in a CMOS-style fab on silicon wafers: waveguides, splitters, modulators and germanium detectors, thousands per wafer.', 'The laser is the one thing silicon can\'t do (indirect bandgap), so light comes from III-V lasers bonded on or fed in from outside.'], { 'font-size': 12.3 }, 22);
    foot(g, ['Every network link is an energy budget problem: send enough signal to reach the receiver above its noise. Copper loses signal per metre and per GHz;', 'fiber loses almost nothing per metre, so once a link is longer than a rack, light wins. The engineering then moves to the chip: how cheaply,', 'densely and efficiently you can convert between electrons and photons. That is what this course is about, then the fiber that connects it all.']);
    return { hot: [{ x: 616, y: 52, w: 358, h: 308, target: 'sp-wg', label: 'How a chip guides light', below: true }], update(t) {
      const m = 0.01 * Math.pow(10, (t * 0.5) % 6); const v = Math.min(60, 3 + m * 15); const fo = 3 + m / 1000 * 0.35; mk.setAttribute('cx', X(m)); mk.setAttribute('cy', Y(v)); mkT.setAttribute('x', 100); mkT.setAttribute('y', 118); mkT.textContent = (m >= 1 ? m.toFixed(m < 10 ? 1 : 0) + ' m' : (m * 100).toFixed(0) + ' cm') + ': copper cable ' + (v >= 60 ? '> 60' : v.toFixed(0)) + ' dB vs light ' + fo.toFixed(1) + ' dB'; mkT.setAttribute('fill', v > 30 ? K.bad : K.text);
    } };
  }

  function sWg(g) {
    cap(g, 30, 34, 'THE SILICON WAVEGUIDE: A GLASS-CLAD WIRE FOR LIGHT, 220 nm × 480 nm', K.text);
    R(g, 40, 60, 440, 290, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 84, 'CROSS-SECTION', K.muted);
    R(g, 60, 280, 400, 50, { fill: '#2a2f38' }); T(g, 260, 310, 'silicon substrate', { 'text-anchor': 'middle', 'font-size': 11.5, fill: K.muted });
    R(g, 60, 200, 400, 80, { fill: '#163246' }); T(g, 76, 262, 'buried oxide SiO₂  n ≈ 1.44 (2–3 µm)', { 'font-size': 11.5, fill: K.data });
    R(g, 60, 100, 400, 100, { fill: '#123044', opacity: 0.7 }); T(g, 76, 122, 'oxide cladding  n ≈ 1.44', { 'font-size': 11.5, fill: K.data });
    const mode = O(g, 260, 186, 40, { fill: K.optic, opacity: 0.35 }); const mode2 = O(g, 260, 186, 22, { fill: K.optic, opacity: 0.6 });
    R(g, 220, 175, 80, 25, { fill: '#b8c3cf' }); T(g, 260, 192, 'Si n≈3.48', { 'text-anchor': 'middle', 'font-size': 10.5, fill: '#111', 'font-weight': 700 });
    T(g, 310, 170, '← 480 nm →', { 'font-size': 11, fill: K.text }); T(g, 330, 196, '220 nm', { 'font-size': 11, fill: K.text });
    R(g, 500, 60, 470, 290, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 516, 84, 'TOP VIEW: TIR AND TIGHT BENDS', K.muted);
    P(g, 'M520 280 L700 280 A 60 60 0 0 0 760 220 L760 150 A 40 40 0 0 1 800 110 L950 110', { stroke: '#b8c3cf', 'stroke-width': 8 });
    const ph = dots(g, 5, K.optic, 5);
    lines(g, 520, 170, ['High index contrast (3.48 vs 1.44)', '→ light stays trapped even in', 'bends of a few µm radius.', 'Fiber (contrast ~0.4 %) needs', 'bends of ~10–30 mm.'], { 'font-size': 12 }, 20);
    lines(g, 520, 316, ['Propagation loss ~1–3 dB/cm (sidewall roughness):', 'fine on a 1 cm chip, useless for distance.'], { 'font-size': 11.6, fill: K.muted }, 18);
    R(g, 40, 364, 930, 106, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 56, 390, 'NUMBERS THAT SET THE DESIGN', K.text);
    lines(g, 56, 418, ['Wavelength in silicon = λ / n_eff ≈ 1310 / 2.5 ≈ 520 nm: devices are designed at this scale, so ±5 nm of width changes the phase noticeably.', 'Silicon\'s index changes with temperature: dn/dT ≈ 1.8 × 10⁻⁴ /K, so resonant devices drift ~0.07–0.1 nm/K and need heaters and control loops.', 'Light is guided in one polarization (TE) best: fibers don\'t preserve polarization, so couplers and receivers must deal with that.'], { 'font-size': 12.2 }, 22);
    foot(g, ['A waveguide is the optical version of a wire: a strip of high-index silicon surrounded by low-index glass. Light bounces inside by total internal', 'reflection (the same physics as in a fiber), but the much higher index contrast squeezes the light into ~0.1 µm² and allows bends of a few µm.', 'That is what makes dense photonic circuits possible, and also what makes them sensitive to nanometre-level fabrication and temperature variations.']);
    return { hot: [{ x: 496, y: 56, w: 478, h: 298, target: 'sp-passive', label: 'Building blocks: split, combine, filter', below: true }], update(t) {
      run(ph, [[520, 280], [700, 280], [745, 260], [760, 220], [760, 150], [775, 120], [800, 110], [950, 110]], t, 0.35); const s = 1 + 0.06 * Math.sin(t * 4); mode.setAttribute('r', 40 * s); mode2.setAttribute('r', 22 * s);
    } };
  }

  function sPassive(g) {
    cap(g, 30, 34, 'PASSIVE BUILDING BLOCKS: SPLIT, INTERFERE, FILTER', K.text);
    const blk = [[40, 'Directional coupler', 'two waveguides close together trade power; length sets the split ratio'], [270, 'MMI splitter', 'a wide section images the input into two equal outputs; robust to fab errors'], [500, 'Mach-Zehnder (MZI)', 'split, delay one arm, recombine: phase difference → output power'], [730, 'Ring resonator', 'a loop that traps only wavelengths fitting a whole number of times']];
    blk.forEach(([x, a, b2]) => { R(g, x, 56, 220, 250, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, x + 12, 80, a, { 'font-size': 13.5, 'font-weight': 700, fill: K.optic }); lines(g, x + 12, 250, wrap(b2, 30), { 'font-size': 11.6, fill: K.muted }, 17); });
    function wrap(s, n) { const w = s.split(' '), out = []; let l = ''; w.forEach(x => { if ((l + ' ' + x).trim().length > n) { out.push(l); l = x; } else l = (l + ' ' + x).trim(); }); out.push(l); return out; }
    const st = { stroke: '#b8c3cf', 'stroke-width': 5, fill: 'none' };
    P(g, 'M50 130 L100 130 C130 130 130 150 160 150 L180 150 C210 150 210 130 250 130', st); P(g, 'M50 190 L100 190 C130 190 130 170 160 170 L180 170 C210 170 210 190 250 190', st);
    P(g, 'M280 160 L320 160', st); R(g, 320, 135, 80, 50, { fill: '#b8c3cf', opacity: 0.85 }); P(g, 'M400 147 L480 120 M400 173 L480 200', st);
    P(g, 'M510 160 L540 160 L560 120 L660 120 L680 160 L710 160 M540 160 L560 200 L660 200 L680 160', st); const heat = R(g, 575, 205, 70, 10, { fill: K.therm, rx: 2 }); T(g, 610, 230, 'heater / phase shifter', { 'text-anchor': 'middle', 'font-size': 10.5, fill: K.therm });
    P(g, 'M740 200 L940 200', st); const ring = O(g, 840, 140, 45, { fill: 'none', stroke: '#b8c3cf', 'stroke-width': 5 });
    const d1 = dots(g, 3, K.optic, 4), d2a = dots(g, 2, K.optic, 4), d2b = dots(g, 2, K.optic, 4), d3 = dots(g, 3, K.optic, 4), dr = dots(g, 4, K.optic, 4);
    const outM = T(g, 610, 105, '', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700 }); const outR = T(g, 840, 228, '', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700 });
    R(g, 40, 320, 930, 150, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 56, 346, 'BIGGER CIRCUITS FROM THESE PARTS', K.text);
    lines(g, 56, 374, ['Modulators: an MZI or a ring whose phase is changed electrically, fast (next steps).', 'Power splitters: trees of MMIs or Y-junctions share one laser between several lanes (with a little excess loss and imbalance).', 'Switches and tunable filters: MZIs with heaters, used for routing and for locking rings to the laser.', 'Polarization splitters/rotators, tap monitors (1–5 % taps to a photodiode), and optical delay lines.', 'All behave like a mechanical interferometer, only on a chip: the arm lengths and indexes must match to a fraction of a wavelength.'], { 'font-size': 12.2 }, 21);
    foot(g, ['Every photonic circuit is built from a few passive parts that split, combine and filter light by interference. An MZI is the on-chip version of the', 'interferometers you know from optics labs; a ring resonator is a tiny Fabry-Pérot cavity. Their behaviour depends on the phase accumulated in', 'each path (2π·n_eff·L/λ), so a few nanometres of width or a few kelvin of temperature shift them: they are tuned and controlled, not just built.']);
    return { hot: [{ x: 726, y: 52, w: 248, h: 258, target: 'sp-coupling', label: 'Getting light on and off the chip', below: true }], update(t) {
      run(d1, [[50, 130], [100, 130], [160, 150], [180, 150], [250, 130]], t, 0.4); run(d2a, [[280, 160], [360, 160], [400, 147], [480, 120]], t, 0.4); run(d2b, [[280, 160], [360, 160], [400, 173], [480, 200]], t, 0.4);
      const phs = (t * 0.6) % (2 * Math.PI); const out = Math.cos(phs / 2) ** 2; outM.textContent = 'phase ' + (phs / Math.PI).toFixed(2) + 'π → output ' + (out * 100).toFixed(0) + ' %'; outM.setAttribute('fill', out > 0.5 ? K.acc : K.bad); heat.setAttribute('opacity', 0.3 + 0.7 * (phs / (2 * Math.PI)));
      run(d3, [[510, 160], [540, 160], [560, 200], [660, 200], [680, 160], [710, 160]], t, 0.4); d3.forEach(d => d.setAttribute('opacity', out));
      const res = Math.floor(t / 3) % 2 === 0; outR.textContent = res ? 'λ on resonance: dropped into ring' : 'λ off resonance: passes by'; outR.setAttribute('fill', res ? K.optic : K.text);
      if (res) run(dr, [[795, 140], [840, 95], [885, 140], [840, 185], [795, 140]], t, 0.5); else run(dr, [[740, 200], [940, 200]], t, 0.4); ring.setAttribute('stroke', res ? K.optic : '#b8c3cf');
    } };
  }

  function sCoupling(g) {
    cap(g, 30, 34, 'COUPLING: THE HARDEST 10 µm IN THE SYSTEM, FIBER MODE ≈ 9 µm, CHIP MODE ≈ 0.4 µm', K.text);
    R(g, 40, 56, 450, 300, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, 56, 82, 'Grating coupler (surface)', { 'font-size': 14, 'font-weight': 700, fill: K.data });
    R(g, 60, 250, 410, 40, { fill: '#163246' }); R(g, 60, 236, 410, 14, { fill: '#b8c3cf' }); for (let i = 0; i < 12; i++) R(g, 200 + i * 14, 236, 7, 7, { fill: '#163246' });
    R(g, 220, 100, 50, 120, { fill: '#2b3a4a', stroke: K.muted, transform: 'rotate(10 245 160)' }); T(g, 285, 130, 'fiber ~10° off vertical', { 'font-size': 11, fill: K.muted });
    const gd = dots(g, 4, K.optic, 4);
    lines(g, 56, 312, ['+ test on the wafer, loose alignment (±2 µm), anywhere on chip', '− ~1.5–3 dB loss, ~30–40 nm bandwidth, one polarization'], { 'font-size': 11.8 }, 20);
    R(g, 510, 56, 460, 300, { fill: '#05080b', stroke: K.line, rx: 10 }); T(g, 526, 82, 'Edge coupler (spot-size converter)', { 'font-size': 14, 'font-weight': 700, fill: K.acc });
    R(g, 530, 130, 260, 100, { fill: '#163246' }); P(g, 'M530 180 L700 180 L780 178 L790 180 L780 182 L700 180', { stroke: '#b8c3cf', 'stroke-width': 4, fill: 'none' }); T(g, 650, 210, 'taper narrows → mode expands', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted });
    R(g, 800, 160, 150, 40, { fill: '#2b3a4a', stroke: K.muted }); R(g, 800, 175, 150, 10, { fill: '#3b5266' }); T(g, 875, 222, 'fiber at chip facet', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted });
    const md = O(g, 790, 180, 6, { fill: K.optic, opacity: 0.5 }); const ed = dots(g, 4, K.optic, 4);
    lines(g, 526, 312, ['+ ~0.5–1.5 dB, broadband, both polarizations', '− needs a polished/etched facet, ±0.5–1 µm alignment, edge only'], { 'font-size': 11.8 }, 20);
    R(g, 40, 370, 930, 100, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 56, 396, 'MODE MISMATCH LOSS (GAUSSIAN MODES)', K.text);
    const mm = T(g, 56, 426, '', { 'font-size': 13, 'font-weight': 700 });
    lines(g, 56, 452, ['A 1 µm lateral offset between two 9.2 µm modes costs ~0.2 dB; 2 µm costs ~0.8 dB. A CPO switch has thousands of these joints, made in a factory.'], { 'font-size': 12.2 });
    foot(g, ['The fiber\'s light spot is about 9 µm wide; the silicon waveguide\'s is about 0.4 µm. It is like pouring a garden hose into a straw.', 'Grating couplers diffract light up out of the chip surface (easy to test, more loss); edge couplers taper the waveguide so the mode grows to', 'fiber size at the chip edge (less loss, harder assembly). Coupling loss, alignment tolerance and their stability over temperature are key CPO specs.']);
    return { hot: [{ x: 796, y: 156, w: 158, h: 48, target: 'sp-mod', label: 'Putting data on light: modulators' }], update(t) {
      run(gd, [[260, 110], [248, 236], [210, 243], [60, 243]], t, 0.35); run(ed, [[540, 180], [700, 180], [790, 180], [950, 180]], t, 0.35); const u = (t * 0.35) % 1; md.setAttribute('r', 4 + 16 * Math.max(0, (u - 0.35) / 0.25 > 1 ? 1 : (u - 0.35) / 0.25));
      const off = 2 * Math.abs(Math.sin(t * 0.5)); const w = 4.6; const db = -10 * Math.log10(Math.exp(-(off * off) / (w * w))); mm.textContent = 'lateral offset ' + off.toFixed(2) + ' µm → ' + db.toFixed(2) + ' dB extra loss (w₀ = 4.6 µm)'; mm.setAttribute('fill', db > 0.5 ? K.warn : K.acc);
    } };
  }

  function sMod(g) {
    cap(g, 30, 34, 'MODULATORS: CHANGE SILICON\'S INDEX WITH VOLTAGE, TURN PHASE INTO ON/OFF', K.text);
    R(g, 40, 56, 450, 260, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 80, 'PN JUNCTION IN THE WAVEGUIDE (DEPLETION MODE)', K.muted);
    R(g, 80, 200, 370, 40, { fill: '#163246' }); const pS = R(g, 80, 120, 185, 80, { fill: '#3a2350' }), nS = R(g, 265, 120, 185, 80, { fill: '#173a2a' });
    T(g, 120, 165, 'p-doped', { 'font-size': 12, fill: K.ctrl }); T(g, 370, 165, 'n-doped', { 'font-size': 12, fill: K.acc }); const dep = R(g, 255, 120, 20, 80, { fill: '#0d1218' }); T(g, 265, 112, 'depletion region', { 'text-anchor': 'middle', 'font-size': 11, fill: K.text });
    const vT = T(g, 56, 270, '', { 'font-size': 13, 'font-weight': 700, fill: K.warn });
    lines(g, 56, 296, ['Reverse voltage widens the carrier-free region → index rises slightly (~10⁻⁴)'], { 'font-size': 11.8, fill: K.muted });
    R(g, 510, 56, 460, 260, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 526, 80, 'TWO WAYS TO TURN PHASE INTO AMPLITUDE', K.muted);
    T(g, 526, 110, 'MZ modulator (MZM)', { 'font-size': 13.5, 'font-weight': 700, fill: K.data }); lines(g, 526, 132, ['2–4 mm long, broadband, temperature-tolerant', 'needs larger swing (Vπ·L ≈ 1.5–2.5 V·cm)', 'used in many pluggables (DR4/DR8)'], { 'font-size': 11.8 }, 19);
    T(g, 526, 206, 'Micro-ring modulator (MRM)', { 'font-size': 13.5, 'font-weight': 700, fill: K.optic }); lines(g, 526, 228, ['~10 µm across, low voltage, very low energy', 'narrowband: must be locked to the laser (heater)', 'one ring per lane, all on the same λ (CPO)'], { 'font-size': 11.8 }, 19);
    R(g, 40, 330, 930, 140, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 56, 354, 'PAM4 OUTPUT (4 LEVELS = 2 BITS PER SYMBOL)', K.muted);
    const eye = P(g, '', { stroke: K.optic, 'stroke-width': 2.5 });
    lines(g, 680, 384, ['Key specs: bandwidth (> 50–60 GHz for', '200G lanes), extinction ratio (~3–5 dB),', 'insertion loss, energy (fJ–pJ per bit),', 'linearity of the 4 levels (TDECQ).'], { 'font-size': 12 }, 21);
    foot(g, ['Silicon has no strong electro-optic effect, so modulators use free carriers: a PN junction in the waveguide is reverse-biased, sweeping out electrons', 'and holes and slightly changing the refractive index. An MZI or a ring converts that small phase change into an intensity change: the 0s and 1s', '(or four PAM4 levels). The MZ is forgiving but long and power-hungry; the ring is tiny and efficient but needs active thermal control.']);
    return { hot: [{ x: 506, y: 52, w: 468, h: 268, target: 'sp-det', label: 'Detecting light: photodiodes', below: true }], update(t) {
      const v = 1.5 + 1.5 * Math.sin(t * 2); dep.setAttribute('width', 12 + v * 10); dep.setAttribute('x', 265 - (12 + v * 10) / 2); vT.textContent = 'reverse bias ' + v.toFixed(1) + ' V → Δn ≈ ' + (v * 0.4).toFixed(1) + ' × 10⁻⁴'; void pS; void nS;
      let d = ''; const lv = [0, 1, 2, 3]; for (let k = 0; k < 24; k++) { const s = lv[(Math.floor(t * 3) + k * 7 + (k * k) % 5) % 4]; const x = 60 + k * 25, y = 450 - s * 26; d += (k ? 'L' : 'M') + x + ' ' + y + ' L' + (x + 22) + ' ' + y; } eye.setAttribute('d', d);
    } };
  }

  function sDet(g) {
    cap(g, 30, 34, 'PHOTODETECTORS: GERMANIUM ON SILICON TURNS PHOTONS INTO CURRENT', K.text);
    R(g, 40, 56, 460, 280, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 80, 'WAVEGUIDE Ge PHOTODIODE', K.muted);
    R(g, 70, 210, 400, 30, { fill: '#b8c3cf' }); const ge = R(g, 240, 160, 160, 50, { fill: '#4b3a2a', stroke: K.copper }); T(g, 320, 190, 'germanium', { 'text-anchor': 'middle', 'font-size': 12, fill: K.copper });
    T(g, 80, 232, 'Si waveguide', { 'font-size': 11, fill: '#111' }); R(g, 250, 120, 20, 40, { fill: K.copper }); R(g, 370, 120, 20, 40, { fill: K.copper }); T(g, 320, 115, 'contacts → TIA', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted });
    const ph = dots(g, 4, K.optic, 4), el = dots(g, 3, K.data, 3.5);
    lines(g, 56, 270, ['Silicon is transparent at 1310/1550 nm (that is why it guides).', 'Germanium absorbs there, and grows on silicon in the same fab.'], { 'font-size': 11.8 }, 20);
    R(g, 520, 56, 450, 280, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 536, 80, 'THE RECEIVE CHAIN', K.text);
    [['light', K.optic], ['Ge PD', K.copper], ['TIA', K.data], ['CDR / DSP', K.ctrl], ['bits', K.acc]].forEach(([n, c], i) => { R(g, 536 + i * 86, 100, 76, 40, { fill: '#0d1218', stroke: c, rx: 6 }); T(g, 574 + i * 86, 125, n, { 'text-anchor': 'middle', 'font-size': 11.5, fill: c }); });
    lines(g, 536, 172, ['Responsivity R ≈ 0.8–1.0 A/W: 1 mW → ~0.9 mA', 'Bandwidth > 50 GHz (small, fast diode)', 'Dark current: nA–µA, grows with temperature', 'Sensitivity: the weakest power that still gives', 'BER below the FEC limit (e.g. about −8 dBm OMA).', 'The TIA (trans-impedance amplifier) turns', 'µA of current into a voltage for the ASIC.'], { 'font-size': 12 }, 21);
    R(g, 40, 350, 930, 120, { fill: '#0d1218', stroke: K.line, rx: 10 }); cap(g, 56, 376, 'NOISE DECIDES THE SENSITIVITY', K.text);
    lines(g, 56, 404, ['Thermal noise of the TIA dominates in data-center receivers; shot noise and laser RIN add to it. The ratio of signal to noise sets the bit error rate.', 'Every dB lost in couplers, connectors or fiber comes out of this margin. In PAM4 each eye is 1/3 of the full swing, costing ~4.8 dB vs NRZ.', 'Monitor photodiodes (tiny taps) also sit everywhere in the chip, measuring power for control loops: the eyes of the firmware.'], { 'font-size': 12.2 }, 22);
    foot(g, ['A photodiode is a solar cell built for speed: each absorbed photon frees an electron, so current is proportional to optical power. Silicon can\'t absorb', 'at telecom wavelengths, so germanium is grown on it. The receive chain is photodiode → TIA → clock-and-data recovery or DSP. Its sensitivity, set by', 'noise, is the bottom of every link budget: transmit power minus all losses must stay above it with margin.']);
    return { hot: [{ x: 516, y: 52, w: 458, h: 288, target: 'sp-laser', label: 'The light source: lasers', below: true }], update(t) {
      run(ph, [[70, 225], [250, 225], [300, 200]], t, 0.5); run(el, [[300, 180], [260, 160], [260, 125]], t, 0.6); ge.setAttribute('fill', (Math.floor(t * 4) % 2) ? '#5b4530' : '#4b3a2a');
    } };
  }

  function sLaser(g) {
    cap(g, 30, 34, 'THE LASER: THE ONE PART SILICON CANNOT MAKE', K.text);
    const opts = [['External laser source (ELS)', 'lasers in a separate, replaceable module; light reaches the chip by fiber. Used by many CPO designs: keeps the hot, failure-prone part serviceable.', K.acc], ['Bonded / heterogeneous III-V', 'InP material bonded onto the silicon wafer, lasers made in place. Compact, no fiber, but the laser sits by the hot ASIC and can\'t be swapped.', K.warn], ['Flip-chip / micro-optic laser', 'separate laser chips attached and aligned onto the photonic chip (common in pluggables).', K.data]];
    opts.forEach(([a, b2, c], i) => { R(g, 40 + i * 315, 56, 300, 160, { fill: '#05080b', stroke: c, rx: 10 }); T(g, 56 + i * 315, 82, a, { 'font-size': 13, 'font-weight': 700, fill: c }); const w = b2.split(' '); let l = '', y = 108; w.forEach(x => { if ((l + ' ' + x).length > 40) { T(g, 56 + i * 315, y, l.trim(), { 'font-size': 11.6 }); y += 18; l = x; } else l += ' ' + x; }); T(g, 56 + i * 315, y, l.trim(), { 'font-size': 11.6 }); });
    R(g, 40, 230, 470, 240, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 254, 'DFB LASER: L–I CURVE', K.muted);
    const X = i => 80 + i / 200 * 400, Y = pw => 440 - pw / 60 * 170; L(g, 80, 440, 480, 440, { stroke: K.muted }); L(g, 80, 440, 80, 260, { stroke: K.muted });
    T(g, 280, 462, 'drive current (mA)', { 'text-anchor': 'middle', 'font-size': 11, fill: K.muted }); T(g, 88, 272, 'optical power (mW)', { 'font-size': 11, fill: K.muted });
    const curveC = P(g, '', { stroke: K.acc, 'stroke-width': 3 }), curveH = P(g, '', { stroke: K.therm, 'stroke-width': 3 });
    T(g, 470, 300, '25 °C', { 'text-anchor': 'end', 'font-size': 11, fill: K.acc }); const hotT = T(g, 470, 360, '', { 'text-anchor': 'end', 'font-size': 11, fill: K.therm });
    R(g, 530, 230, 440, 240, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 546, 254, 'WHAT MATTERS IN A NETWORK LASER', K.text);
    lines(g, 546, 282, ['Output power: CPO sources give ~16–25 dBm (40–300 mW)', '  per fiber, split to many modulators.', 'Wavelength: DFB grating locks one colour; drifts', '  ~0.08–0.1 nm/K → temperature controlled (TEC).', 'Efficiency: power out ÷ electrical in (wall-plug ~20–30 %).', 'Noise (RIN) and back-reflections: isolators/APC.', 'Reliability: lasers are the #1 optics failure mode;', '  hot operation shortens life sharply (Arrhenius).'], { 'font-size': 12 }, 22);
    foot(g, ['Silicon has an indirect bandgap, so it can\'t emit light efficiently. Lasers come from III-V semiconductors (InP family). A DFB laser has a grating', 'inside that selects a single wavelength. Above a threshold current, output rises linearly with current; heat raises the threshold and lowers', 'efficiency. Where to put the laser (outside the switch package or on it) is one of the biggest CPO architecture decisions: power, heat, serviceability.']);
    return { hot: [], update(t) {
      const hot = 60 + 25 * (0.5 + 0.5 * Math.sin(t * 0.8)); const ith = 20 * Math.exp((hot - 25) / 60), eff = 0.38 * Math.exp(-(hot - 25) / 90);
      let a = '', b2 = ''; for (let i = 0; i <= 200; i += 4) { const p1 = Math.max(0, 0.38 * (i - 20)); const p2 = Math.max(0, eff * (i - ith)); a += (i ? 'L' : 'M') + X(i) + ' ' + Y(Math.min(60, p1)); b2 += (i ? 'L' : 'M') + X(i) + ' ' + Y(Math.min(60, p2)); }
      curveC.setAttribute('d', a); curveH.setAttribute('d', b2); hotT.textContent = hot.toFixed(0) + ' °C: threshold ' + ith.toFixed(0) + ' mA, ' + (eff * 1000).toFixed(0) + ' mW/A'; hotT.setAttribute('y', 425);
    } };
  }

  function sPdk(g) {
    cap(g, 30, 34, 'DESIGN AND FABRICATION: CMOS FABS, NANOMETRE TOLERANCES, ACTIVE TUNING', K.text);
    const flow = [['Spec', K.text], ['PDK cells', K.ctrl], ['Circuit sim', K.data], ['Layout + DRC', K.warn], ['Fab (litho, etch, dope, Ge, metal)', K.optic], ['Wafer test', K.acc], ['Package + calibrate', K.sense]];
    const fb = flow.map(([n, c], i) => { const x = 40 + i * 134; const r = R(g, x, 60, 124, 56, { fill: K.panel, stroke: c, rx: 8 }); const w = n.split(' '); if (n.length > 16) { T(g, x + 62, 84, w.slice(0, 2).join(' '), { 'text-anchor': 'middle', 'font-size': 11.3, fill: c }); T(g, x + 62, 101, w.slice(2).join(' '), { 'text-anchor': 'middle', 'font-size': 11.3, fill: c }); } else T(g, x + 62, 93, n, { 'text-anchor': 'middle', 'font-size': 12, fill: c, 'font-weight': 700 }); return r; });
    R(g, 40, 132, 420, 330, { fill: '#05080b', stroke: K.line, rx: 10 }); cap(g, 56, 156, 'WAFER MAP: RING RESONANCE OFFSET (nm)', K.muted);
    const cells = []; for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) { const dx = c - 5.5, dy = r - 5.5; if (dx * dx + dy * dy > 36) continue; const v = 0.9 * Math.sqrt(dx * dx + dy * dy) / 6 + 0.25 * Math.sin(c * 1.3 + r); cells.push([R(g, 100 + c * 25, 172 + r * 23, 23, 21, { rx: 3 }), v]); }
    const legend = T(g, 56, 457, '', { 'font-size': 11.5 });
    R(g, 480, 132, 490, 330, { fill: K.panel, stroke: K.line, rx: 10 }); cap(g, 496, 156, 'WHY EVERY CHIP IS SLIGHTLY DIFFERENT', K.text);
    lines(g, 496, 184, ['Silicon thickness varies ±5–10 nm across a wafer, widths', 'by a few nm: each nm shifts a ring by ~1 nm (≈ 10 ring', 'linewidths!). So devices are designed to be', 'tuned: heaters on rings and MZIs, calibrated at test.', '', 'Yield = good chips ÷ all chips. Photonics yield is set by', 'optical loss, resonance spread, Ge detector dark current,', 'and later by packaging (fiber attach, laser).', '', 'Silicon photonics foundries: GlobalFoundries, TSMC (COUPE),', 'Tower, imec, AIM, and in-house fabs. Many 300 mm wafers,', '45–90 nm class lithography, shared PDKs.'], { 'font-size': 12 }, 21);
    foot(g, ['Photonic chips are designed like electronic ones: a foundry\'s PDK provides proven building blocks, the circuit is simulated and laid out, then made with', 'the same lithography and etching as CMOS. But optics is analogue and phase-sensitive, so nanometre variations matter. The answer is design for', 'tolerance plus active tuning and calibration in test, plus statistical process control in the factory (see the Optics Manufacturing course).']);
    return { hot: [], update(t) {
      const k = Math.floor(t * 1.2) % flow.length; fb.forEach((r, i) => r.setAttribute('fill', i === k ? '#1b2530' : K.panel));
      const tuned = Math.floor(t / 4) % 2 === 1; cells.forEach(([r, v]) => { const e = tuned ? v * 0.08 : v; const c = e < 0.3 ? '#2f6b1a' : e < 0.6 ? '#7a6a12' : e < 0.9 ? '#8a4a12' : '#7a1d26'; r.setAttribute('fill', c); });
      legend.textContent = tuned ? 'after heater calibration: all within ±0.1 nm (costs heater power)' : 'as fabricated: offsets up to ~1.1 nm (green < 0.3, red > 0.9)'; legend.setAttribute('fill', tuned ? K.acc : K.warn);
    } };
  }

  const LV = [
    { id: 'sp-why', name: 'Why light?', size: 'cm → km', scene: sWhy, title: 'Why networks use light, and what silicon photonics is', sub: 'Copper loss vs fiber loss, and moving the cost to the chip',
      plain: 'Electrical signals lose strength quickly in copper, and faster signals lose it faster: at 200 Gb/s per lane copper reaches only a metre or two. Glass fiber loses about <b>0.3 dB per kilometre</b>, almost independent of data rate. <b>Silicon photonics</b> makes the electrical-to-optical conversion chips (modulators, detectors, waveguides) in silicon fabs, so they become cheap, small and dense.',
      body: '<p>Once light is used, the cost moves to the ends of the link: converting electrons to photons and back. Making that conversion efficient (pJ/bit), dense (Tb/s per mm of chip edge) and reliable is the whole game, and CPO is the extreme case.</p>',
      facts: [['~0.33 dB/km', 'SMF loss at 1310 nm', 'typ'], ['~1–2 m', 'copper reach at 200G/lane', 'est'], ['~30 dB', 'practical electrical loss budget', 'est'], ['300 mm', 'SiPh wafer size in leading fabs', 'typ']],
      cpoTxt: 'CPO pushes this logic to the end: the electrical path from ASIC to optics shrinks from ~20 cm of PCB plus a connector to a few mm on the package, which is where the power saving comes from.',
      more: 'Optics analogy: the fiber is a nearly perfect lens train; all the losses and the engineering are in the interfaces.', links: [['cpo-course/cs-why', 'CPO course: why co-packaged']] },
    { id: 'sp-wg', name: 'Waveguides', size: '~0.5 µm', scene: sWg, title: 'The silicon waveguide', sub: 'Total internal reflection at a 3.48 / 1.44 index contrast',
      plain: 'A silicon waveguide is a tiny strip of silicon, about <b>220 nm thick and 450–500 nm wide</b>, surrounded by glass. Silicon\'s refractive index (≈3.48) is much higher than glass (≈1.44), so light is trapped by <b>total internal reflection</b>, exactly like in a fiber, but squeezed much tighter. That allows bends just a few micrometres wide.',
      body: '<p>The tight confinement is the strength and the weakness: circuits are tiny, but a few nanometres of width or thickness and a few kelvin of temperature change the phase of the light. Silicon photonics is therefore always designed together with tuning and control.</p>',
      facts: [['3.48', 'Si index @1310 nm', 'typ'], ['1.44', 'SiO₂ index', 'typ'], ['~1–3 dB/cm', 'strip waveguide loss', 'typ'], ['1.8×10⁻⁴ /K', 'Si dn/dT', 'typ']],
      cpoTxt: 'Thermal sensitivity is why the CPO optical engine needs heaters and ring-locking firmware, and why the engine\'s position near a 1 kW ASIC is a thermal-design problem.',
      more: 'Silicon nitride (SiN, n ≈ 2.0) waveguides are a lower-contrast option with lower loss and less temperature sensitivity, often used for filters and couplers alongside silicon.', links: [['thermal-course', 'Thermal course']] },
    { id: 'sp-passive', name: 'Passive parts', size: '~10–500 µm', scene: sPassive, title: 'Passive building blocks', sub: 'Couplers, MMIs, Mach-Zehnders and rings',
      plain: 'Photonic circuits are built from a few <b>passive</b> parts: a <b>directional coupler</b> or <b>MMI</b> splits and combines light; a <b>Mach-Zehnder interferometer</b> (MZI) splits light into two arms and recombines it, so the phase difference sets the output; a <b>ring resonator</b> is a tiny loop that captures only wavelengths that fit a whole number of times around it.',
      body: '<p>These are the on-chip versions of beam splitters, interferometers and Fabry-Pérot cavities. Combined, they make modulators, power splitters, switches and filters.</p>',
      facts: [['~0.1–0.3 dB', 'MMI splitter loss', 'est'], ['~5–10 µm', 'ring radius', 'typ'], ['~10–20 nm', 'ring free spectral range', 'est'], ['2π·n·L/λ', 'phase in a path', 'typ']],
      cpoTxt: 'The CPO optical engine uses one ring per lane as a modulator, and every lane runs at the same laser wavelength. Each ring must be held on its own laser\'s actual wavelength — which differs a little from laser to laser — and that is the "ring-locking" problem.',
      more: 'Free spectral range (FSR) = λ² / (n_g·L): the spacing between a ring\'s resonances. With a single laser wavelength any resonance order works, so a heater range of one FSR guarantees a ring can always reach the laser — whatever the fab, temperature and laser-to-laser spread.', links: [['cpo-course/cs-mrm', 'CPO course: micro-ring modulator']] },
    { id: 'sp-coupling', name: 'Fiber coupling', size: '~10 µm', scene: sCoupling, title: 'Coupling light between fiber and chip', sub: 'Grating couplers vs edge couplers',
      plain: 'The fiber\'s light spot is about <b>9 µm</b>; the chip waveguide\'s is about <b>0.4 µm</b>. A <b>grating coupler</b> diffracts light out of the chip surface towards a fiber held almost vertically (easy to test on wafer, ~1.5–3 dB loss). An <b>edge coupler</b> tapers the waveguide so the mode expands to fiber size at the chip edge (~0.5–1.5 dB, broadband, but harder to assemble).',
      body: '<p>Loss from misalignment follows the overlap of two Gaussian spots: a 1 µm offset costs ~0.2 dB on standard fiber modes. In a CPO switch with thousands of fibers, alignment tolerance and stability over temperature and years are critical specs.</p>',
      facts: [['~1.5–3 dB', 'grating coupler loss', 'est'], ['~0.5–1.5 dB', 'edge coupler loss', 'est'], ['±0.5–1 µm', 'edge-coupler alignment for 0.5 dB', 'est'], ['~9.2 µm', 'SMF mode field @1310 nm', 'typ']],
      cpoTxt: 'The fiber-attach unit (FAU) and its adhesive must hold sub-micron alignment through reflow, temperature cycling and humidity. This joint appears in your reliability tests and in the manufacturing yield.',
      more: 'Detachable fiber connectors to the package (instead of glued pigtails) are an active CPO topic: they ease assembly and service but add a connector loss.', links: [['optics-mfg/om-fa', 'Optics manufacturing: fiber attach']] },
    { id: 'sp-mod', name: 'Modulators', size: '10 µm – 4 mm', scene: sMod, title: 'Modulators: putting data on light', sub: 'Carrier depletion, Mach-Zehnder and ring modulators',
      plain: 'Silicon changes its refractive index slightly when free electrons and holes are added or removed (<b>plasma dispersion</b>). A reverse-biased PN junction in the waveguide does this at tens of GHz. An <b>MZ modulator</b> (millimetres long, robust) or a <b>ring modulator</b> (~10 µm, very efficient but temperature-sensitive) turns that phase change into light intensity: the data.',
      body: '<p>Key numbers: Vπ·L of ~1.5–2.5 V·cm for silicon MZMs, extinction ratio ~3–5 dB, bandwidths beyond 50 GHz for 200G PAM4. Newer materials (thin-film lithium niobate, BTO, polymers, III-V) are being added for higher speed and lower voltage.</p>',
      facts: [['~1.5–2.5 V·cm', 'Si MZM Vπ·L', 'typ'], ['~10 µm', 'ring modulator size', 'typ'], ['> 50 GHz', 'needed for 200G PAM4 lanes', 'est'], ['fJ–pJ/bit', 'modulator energy', 'est']],
      cpoTxt: 'NVIDIA\'s CPO engines use micro-ring modulators: small and efficient enough to fit many lanes next to the ASIC, at the cost of heater control loops to hold each ring on its wavelength.',
      more: 'Driving an MZM is like driving a long transmission line (travelling-wave electrodes); driving a ring is like driving a small capacitor, which is why rings use far less energy.', links: [['cpo-course/cs-mrm', 'CPO course: micro-ring modulator'], ['cpo-course/cs-ringlock', 'CPO course: ring locking']] },
    { id: 'sp-det', name: 'Detectors', size: '~10 µm', scene: sDet, title: 'Photodetectors and the receiver', sub: 'Germanium on silicon, TIA, sensitivity',
      plain: 'Silicon is transparent at 1310 and 1550 nm, so detectors use <b>germanium</b> grown on silicon. Each absorbed photon frees an electron: current is proportional to light power, about <b>0.8–1 A/W</b>. A <b>TIA</b> turns that tiny current into a voltage for the ASIC. Noise in the receiver sets the weakest signal it can read, the bottom of every link budget.',
      body: '<p>Receiver sensitivity is quoted as the minimum optical modulation amplitude (OMA) for a target BER. PAM4 needs more signal than NRZ because its eye is a third of the swing. Small "tap" photodiodes also monitor power everywhere for control loops.</p>',
      facts: [['~0.8–1.0 A/W', 'Ge PD responsivity', 'typ'], ['> 50 GHz', 'PD bandwidth', 'est'], ['nA–µA', 'dark current', 'est'], ['1.05 A/W', 'ideal R at 1310 nm', 'typ']],
      cpoTxt: 'Monitor photodiodes in the optical engine feed firmware loops (ring locking, power monitoring, health telemetry). Their calibration and drift directly affect the switch\'s diagnostics.',
      more: 'Avalanche photodiodes (APDs) add internal gain for long reaches, but data-center links mostly use plain PIN-type photodiodes.', links: [['cpo-course/cs-rx', 'CPO course: the receiver']] },
    { id: 'sp-laser', name: 'Lasers', size: '~0.3–1 mm', scene: sLaser, title: 'Lasers: the light source', sub: 'Why silicon needs a partner, and where to put the laser',
      plain: 'Silicon can\'t emit light efficiently, so lasers are made from <b>III-V semiconductors</b> (InP). A <b>DFB</b> laser has a built-in grating that selects one wavelength. Light comes on above a <b>threshold current</b> and rises linearly with current; heat raises the threshold and lowers efficiency. Lasers can sit in a separate replaceable module (<b>external laser source</b>) or be bonded onto the silicon chip.',
      body: '<p>Lasers are the most failure-prone and heat-sensitive part of an optical link. Keeping them away from the hot switch ASIC, and replaceable, is a major reason for external laser sources in CPO.</p>',
      facts: [['~1310 nm', 'O-band DFB lasers for DC optics', 'typ'], ['~0.08–0.1 nm/K', 'DFB wavelength drift', 'typ'], ['16–25 dBm', 'high-power CPO laser sources', 'est'], ['~20–30 %', 'laser wall-plug efficiency', 'est']],
      cpoTxt: 'In NVIDIA CPO switches, external laser source modules feed the optical engines over fiber. Laser power, efficiency, reliability (FIT) and field replacement are top-level system requirements.',
      more: 'One high-power laser can feed many modulators through a splitter: "shared" lasers cut the number of lasers, but make each one more critical.', links: [['cpo-course/cs-laser', 'CPO course: external laser']] },
    { id: 'sp-pdk', name: 'Design & fab', size: '300 mm wafer', scene: sPdk, title: 'Designing and making photonic chips', sub: 'PDKs, process variation, tuning and yield',
      plain: 'Photonic chips are designed with a foundry\'s <b>PDK</b> (a library of proven components and rules), then made with CMOS-style lithography and etching on 200–300 mm wafers. Because optics is phase-sensitive, nanometre variations across a wafer shift every ring and interferometer a little. Designs therefore include <b>heaters for tuning</b>, and every chip is <b>tested and calibrated</b>.',
      body: '<p>The cost of tuning is power and test time. The factory controls variation with statistical process control; the design controls it with tolerant components; the firmware controls what remains.</p>',
      facts: [['±5–10 nm', 'Si thickness variation', 'est'], ['~1 nm', 'ring shift per nm of width', 'est'], ['45–90 nm', 'litho node class for SiPh', 'typ'], ['mW per ring', 'heater tuning power', 'est']],
      cpoTxt: 'Wafer-level optical test, known-good-die selection and calibration data that travels with each engine into the switch are part of the CPO supply chain you will specify.',
      more: 'TSMC\'s COUPE stacks an electronic die on the photonic die (3D), shortening the electrical link between driver and modulator.', links: [['optics-mfg/om-fab', 'Optics manufacturing: wafer fab'], ['optics-mfg/om-wtest', 'Optics manufacturing: wafer test']] }
  ];

  // ================================================================ fiber pages
  function fiberPage(p) {
    let s = '<svg viewBox="0 0 1000 260" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    [[170, 'Single-mode (SMF)', 9, '#ff6b3d', 'core ~8–9 µm · MFD 9.2 µm @1310 nm', 'one mode: no modal dispersion · km reach'], [500, 'Multimode (MMF)', 50, '#22d3ee', 'core 50 µm (OM3 / OM4 / OM5)', 'many modes · ~70–150 m at high speed'], [830, 'Cladding & coating', 0, '#8a99ad', 'cladding 125 µm (all types)', 'coating 250 µm (or 200 µm for dense cables)']].forEach(([x, n, core, c, a, b2]) => {
      s += '<circle cx="' + x + '" cy="105" r="62" fill="#163246" stroke="#3b5266"/>'; if (core) s += '<circle cx="' + x + '" cy="105" r="' + (core * 62 / 125) + '" fill="' + c + '" opacity=".85"/>'; else s += '<circle cx="' + x + '" cy="105" r="78" fill="none" stroke="#5b6b7c" stroke-width="12" opacity=".6"/>';
      s += '<text x="' + x + '" y="30" text-anchor="middle" fill="' + c + '" font-size="14" font-weight="700">' + n + '</text><text x="' + x + '" y="210" text-anchor="middle" fill="#e6edf5" font-size="12">' + a + '</text><text x="' + x + '" y="232" text-anchor="middle" fill="#8a99ad" font-size="11.5">' + b2 + '</text>'; });
    s += '</svg>'; p.appendChild(h('div', { html: s }));
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Fiber</th><th>Standard</th><th>Core</th><th>Typical use in AI / data centers</th></tr>' +
      '<tr><td><b>Standard SMF</b></td><td>ITU-T G.652.D</td><td>~9 µm</td><td>DR / FR / LR optics, CPO links, campus and long haul</td></tr>' +
      '<tr><td><b>Bend-insensitive SMF</b></td><td>ITU-T G.657.A1/A2</td><td>~9 µm (trench)</td><td>dense trays and patch panels: small bend radius (7.5–10 mm)</td></tr>' +
      '<tr><td><b>OM4 / OM5 MMF</b></td><td>TIA-492AAAD / AAAE</td><td>50 µm</td><td>short VCSEL links (SR4/SR8), ~50–100 m at 100G/lane</td></tr>' +
      '<tr><td><b>Polarization-maintaining</b></td><td>(various)</td><td>stress rods</td><td>laser-to-chip feeds where polarization must be kept, e.g. some external laser sources</td></tr>' +
      '<tr><td><b>Multicore / hollow-core</b></td><td>emerging</td><td>several cores / air</td><td>research and early deployments: more density, lower latency</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: '<b>Numerical aperture (NA)</b> sets the acceptance cone: NA = √(n<sub>core</sub>² − n<sub>clad</sub>²) ≈ 0.14 for SMF and 0.2 for MMF. A fiber is single-mode when V = 2πa·NA/λ &lt; 2.405 (a = core radius); for G.652 that holds above ~1260 nm (the cut-off), which is why the O-band starts there. AI data centers are moving almost entirely to <b>single-mode</b>, because 200G-per-lane VCSEL/multimode reach is short and CPO uses single-mode ' + B('typ') + '.' }));
  }

  function lossPage(p) {
    let s = '<svg viewBox="0 0 1000 300" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    const X = l => 60 + (l - 1200) / 500 * 900, Y = a => 260 - a / 0.6 * 220;
    [['O', 1260, 1360, '#ff6b3d'], ['E', 1360, 1460, '#8a99ad'], ['S', 1460, 1530, '#a78bfa'], ['C', 1530, 1565, '#22d3ee'], ['L', 1565, 1625, '#76b900']].forEach(([n, a, b2, c]) => { s += '<rect x="' + X(a) + '" y="40" width="' + (X(b2) - X(a)) + '" height="220" fill="' + c + '" opacity=".08"/><text x="' + ((X(a) + X(b2)) / 2) + '" y="56" text-anchor="middle" fill="' + c + '" font-size="13" font-weight="700">' + n + '</text>'; });
    let d = '', dr = ''; for (let l = 1200; l <= 1700; l += 5) { const ray = 0.95 * Math.pow(1000 / l, 4) * 1.18; const ir = 0.006 * Math.exp((l - 1600) / 35); const oh = 0.03 * Math.exp(-Math.pow((l - 1383) / 12, 2)); d += (l > 1200 ? 'L' : 'M') + X(l).toFixed(1) + ' ' + Y(ray + ir + oh + 0.02).toFixed(1); dr += (l > 1200 ? 'L' : 'M') + X(l).toFixed(1) + ' ' + Y(ray).toFixed(1); }
    s += '<path d="' + dr + '" stroke="#8a99ad" stroke-dasharray="5 4" fill="none" stroke-width="1.5"/><path d="' + d + '" stroke="#ff6b3d" fill="none" stroke-width="3"/>';
    [1300, 1400, 1500, 1600, 1700].forEach(l => s += '<text x="' + X(l) + '" y="280" text-anchor="middle" fill="#8a99ad" font-size="11">' + l + ' nm</text>'); [0, 0.2, 0.4, 0.6].forEach(a => s += '<text x="52" y="' + (Y(a) + 4) + '" text-anchor="end" fill="#8a99ad" font-size="11">' + a + '</text>');
    s += '<text x="' + X(1240) + '" y="' + Y(0.5) + '" fill="#8a99ad" font-size="11">Rayleigh ∝ λ⁻⁴</text><text x="' + X(1310) + '" y="' + (Y(0.33) - 10) + '" text-anchor="middle" fill="#e6edf5" font-size="11.5">0.33 dB/km</text><text x="' + X(1550) + '" y="' + (Y(0.19) - 12) + '" text-anchor="middle" fill="#e6edf5" font-size="11.5">~0.19 dB/km</text><text x="60" y="24" fill="#e6edf5" font-size="13" font-weight="700">Attenuation of standard SMF (dB/km) and the telecom bands</text></svg>';
    p.appendChild(h('div', { html: s }));
    CE.sliders(p, 'Chromatic dispersion: how much pulses spread', [['lam', 'Wavelength', 1260, 1360, 1, 1331, 'nm'], ['len', 'Fiber length', 0.1, 10, 0.1, 2, 'km'], ['dl', 'Laser spectral width', 0.05, 2, 0.05, 0.3, 'nm'], ['gb', 'Symbol rate', 25, 225, 1, 113, 'GBd']], (v, el) => {
      const S0 = 0.092, l0 = 1312; const D = S0 / 4 * (v.lam - Math.pow(l0, 4) / Math.pow(v.lam, 3)); const spread = Math.abs(D) * v.len * v.dl; const ui = 1000 / v.gb; const frac = spread / ui;
      el.innerHTML = '<div class="af-out">' + fx(D.toFixed(2) + ' ps/(nm·km)', 'dispersion D at this λ', 'est') + fx(spread.toFixed(1) + ' ps', 'pulse spread', 'est') + fx(ui.toFixed(1) + ' ps', 'one symbol (unit interval)', 'est') + fx((frac * 100).toFixed(0) + ' %', 'of a symbol', 'est') + '</div>' +
        '<div class="callout' + (frac > 0.3 ? ' warn' : '') + '">' + (frac > 0.3 ? 'Pulses smear into their neighbours: a dispersion penalty of several dB, or the DSP must equalise hard. Shorten the link, move closer to 1310 nm, or narrow the spectrum.' : frac > 0.1 ? 'Noticeable spreading: a small dispersion penalty in the link budget (≈0.5–1.5 dB).' : 'Negligible spreading: this is why short data-center links use the O-band near the zero-dispersion wavelength.') + '</div>';
    }, 'G.652 model: D(λ) = S₀/4·(λ − λ₀⁴/λ³), S₀ = 0.092 ps/(nm²·km), λ₀ ≈ 1312 nm ' + B('typ') + '. Spread ≈ |D|·L·Δλ.');
    p.appendChild(h('div', { class: 'callout', html: '<b>Why data centers use the O-band (1260–1360 nm):</b> dispersion is near zero, so cheap directly-modulated or simply-modulated lasers work without dispersion compensation over 2–10 km. Long haul uses the C-band (lowest loss, optical amplifiers) with coherent DSP to undo dispersion. Other limits: <b>bend loss</b> (tight bends leak light), <b>polarization-mode dispersion</b> (small for short links), and <b>back-reflections</b> from connectors that disturb lasers.' }));
  }

  function connectPage(p) {
    p.appendChild(h('div', { html: cards([
      ['var(--optic)', 'LC duplex', 'Small form factor', 'Two fibers (Tx, Rx) in 1.25 mm ferrules. Used by duplex optics with one fiber pair. Typical loss ~0.1–0.3 dB per mated pair.'],
      ['var(--data)', 'MPO / MTP', 'Parallel fibers', '8, 12, 16 or 24 fibers in a row (and multi-row). Used by DR4/DR8 and SR8 parallel optics and trunk cables. Loss ~0.2–0.75 dB; pin/no-pin and polarity must match.'],
      ['var(--accent)', 'APC vs UPC', 'Polish', '<b>APC</b> (green, 8° angle) sends reflections into the cladding: return loss > 60 dB, required by many single-mode optics. <b>UPC</b> (blue, flat): > 50 dB. Never mate APC with UPC: big loss and possible damage.'],
      ['var(--warn)', 'Expanded-beam & CPO connectors', 'New interfaces', 'Lens-based connectors tolerate dust better; CPO switches use high-density detachable connectors at the front panel and fiber shuffles inside.']
    ]) }));
    p.appendChild(h('table', { class: 'table', html: '<tr><th>MPO polarity (TIA-568)</th><th>How fibers map end to end</th><th>Note</th></tr><tr><td><b>Type A</b></td><td>straight: 1→1, 12→12</td><td>key-up to key-down</td></tr><tr><td><b>Type B</b></td><td>reversed: 1→12, 12→1</td><td>key-up to key-up; common for parallel optics</td></tr><tr><td><b>Type C</b></td><td>pair-wise flipped: 1→2, 2→1</td><td>for duplex breakouts</td></tr>' }));
    p.appendChild(h('div', { class: 'callout warn', html: '<b>Dirty connectors are the #1 cause of optical link problems in the field.</b> A single dust particle on a 9 µm core can block light or burn into the end face at high power. The rule: <b>inspect, clean, inspect again, then connect</b>, every time, using a fiber scope and IEC 61300-3-35 pass/fail zones. CPO laser feeds carry hundreds of mW: contamination there can be destructive, and eye safety rules (IEC 60825) apply.' }));
  }

  function cablingPage(p) {
    CE.sliders(p, 'How many fibers does an AI cluster need?', [['gpus', 'GPUs in the cluster', 1024, 131072, 1024, 16384, ''], ['nic', 'Scale-out bandwidth per GPU', 400, 1600, 400, 800, 'Gb/s'], ['lane', 'Bandwidth per fiber pair (one lane)', 100, 400, 100, 200, 'Gb/s'], ['tiers', 'Switch tiers above the leaf', 1, 2, 1, 2, '']], (v, el) => {
      const links = v.gpus * v.nic / v.lane; const pairs = links * (1 + v.tiers); const fibers = pairs * 2; const km = fibers * 0.03; const conns = pairs * 2 * 2;
      el.innerHTML = '<div class="af-out">' + fx(Math.round(fibers).toLocaleString(), 'fibers', 'est') + fx(Math.round(km).toLocaleString() + ' km', 'of fiber (~30 m average)', 'est') + fx(Math.round(conns).toLocaleString(), 'connector end faces', 'est') + fx(Math.round(pairs * 2 / 2).toLocaleString(), 'optical transceiver ends (or CPO ports)', 'est') + '</div>' +
        '<div class="callout">At this scale, cabling is an engineering discipline of its own: structured trunks, fiber shuffles, labelling, bend control, airflow, and installation time. Every connector end face is a place for dirt or damage, so cleaning, inspection and link-level monitoring are part of the system design.</div>';
    }, 'Rough model: scale-out only (no NVLink, storage or management); non-blocking fat tree; parallel single-mode lanes (e.g. DR-type) ' + B('est') + '.');
    p.appendChild(h('div', { html: cards([
      ['var(--accent)', 'Structured cabling', 'Trunks and panels', 'High-count MPO trunks (144–3456 fibers) run between rows; patch panels break them out to switches. Changes are made at the panel, not by pulling new cable.'],
      ['var(--data)', 'Fiber shuffles', 'Wiring a fat tree', 'A shuffle box routes each leaf\'s uplinks to many spines in one pre-tested unit, replacing hundreds of patch cords and wiring mistakes.'],
      ['var(--ctrl)', 'Bend radius & routing', 'Mechanics matters', 'Respect minimum bend radius (≈10× cable diameter, or fiber spec), avoid crushing, plan trays for airflow and service. G.657 fiber helps in tight spaces.'],
      ['var(--optic)', 'Inside the CPO switch', 'Internal fiber management', 'Hundreds of fibers run from the front panel to the optical engines around the ASIC, plus laser feeds. Routing, strain relief and serviceability are part of the mechanical design.']
    ]) }));
  }

  function ifacePage(p) {
    // one nominal wavelength for every lane; each laser unit is slightly off nominal
    const off = [0.12, -0.35, 0.28, -0.08, 0.41, -0.22, 0.05, -0.5];
    let s = '<svg viewBox="0 0 1000 190" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px"><text x="20" y="24" fill="#e6edf5" font-size="13" font-weight="700">One nominal wavelength (~1310 nm) for every lane — but every laser unit is slightly different</text>';
    const X = d => 500 + d * 300;
    s += '<rect x="' + X(-1) + '" y="40" width="' + (X(1) - X(-1)) + '" height="110" fill="#76b900" opacity=".08"/><text x="' + X(1) + '" y="54" text-anchor="end" fill="#76b900" font-size="11">laser spec window (e.g. ±1 nm)</text>';
    s += '<line x1="' + X(0) + '" y1="40" x2="' + X(0) + '" y2="150" stroke="#8a99ad" stroke-dasharray="4 4"/><text x="' + X(0) + '" y="166" text-anchor="middle" fill="#8a99ad" font-size="11">nominal λ</text>';
    off.forEach((d, i) => s += '<rect x="' + (X(d) - 3) + '" y="' + (70 + i * 9) + '" width="6" height="8" rx="2" fill="#ffb24a"/><text x="' + (X(d) + 8) + '" y="' + (77 + i * 9) + '" fill="#ffb24a" font-size="9">laser ' + (i + 1) + '</text>');
    [-1, -0.5, 0.5, 1].forEach(d => s += '<text x="' + X(d) + '" y="182" text-anchor="middle" fill="#8a99ad" font-size="10.5">' + (d > 0 ? '+' : '') + d + ' nm</text>');
    s += '</svg>';
    p.appendChild(h('div', { html: s }));
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Interface name</th><th>Fibers</th><th>Wavelength</th><th>Reach</th><th>Example</th></tr>' +
      '<tr><td><b>SR (short reach)</b></td><td>parallel MMF</td><td>850 nm, 1 lane per fiber</td><td>~50–100 m</td><td>400G-SR4, 800G-SR8</td></tr>' +
      '<tr><td><b>DR (data-center reach)</b></td><td>parallel SMF</td><td>~1311 nm, 1 lane per fiber</td><td>500 m</td><td>800G-DR8, 1.6T-DR8 (200G/lane)</td></tr>' +
      '<tr><td><b>CPO switch (this course)</b></td><td>parallel SMF: 8 TX + 8 RX per 1.6T engine</td><td>one nominal O-band λ for all lanes</td><td>data hall</td><td>external lasers split to many lanes</td></tr>' +
      '<tr><td><b>ZR / coherent</b></td><td>duplex SMF</td><td>1 C-band channel, phase + polarization</td><td>80–120 km+</td><td>400ZR, 800ZR: data-center interconnect</td></tr>' }));
    p.appendChild(h('div', { html: cards([
      ['var(--accent)', 'One wavelength, one lane per fiber', 'Parallel optics', 'Every lane has its own fiber and all lanes share one nominal wavelength: no wavelength plan, no filters at the receiver — simpler optics, more fibers to route, clean and connect.'],
      ['var(--optic)', 'Laser-to-laser variation', 'Same spec, real spread', 'Lasers built to the same wavelength still differ by a few tenths of a nm and ~±1 dB in power, and drift apart with aging. Rings lock to their own laser, so heater range must cover the spread and the link budget must close with the weakest laser.'],
      ['var(--data)', 'PAM4', 'Intensity modulation', 'Four light levels carry 2 bits per symbol: 113 GBd → 200 Gb/s (with FEC overhead). Simple direct detection; the data-center workhorse.'],
      ['var(--ctrl)', 'Breakout', 'One port, many links', 'An 800G-DR8 port can break out to 2 × 400G or 8 × 100G over an MPO-to-LC harness: fiber count and polarity must match the plan.']
    ]) }));
  }

  function budgetPage(p) {
    CE.sliders(p, 'Single-mode link budget', [['tx', 'Transmitter OMA', -4, 6, 0.1, 1, 'dBm'], ['rx', 'Receiver sensitivity (OMA)', -12, -2, 0.1, -6, 'dBm'], ['len', 'Fiber length', 0, 10, 0.1, 0.5, 'km'], ['att', 'Fiber attenuation', 0.25, 0.5, 0.01, 0.4, 'dB/km'], ['nc', 'Connector pairs', 0, 8, 1, 4, ''], ['cl', 'Loss per connector pair', 0.1, 0.75, 0.05, 0.5, 'dB'], ['pen', 'Penalties (dispersion, reflections, crosstalk)', 0, 4, 0.1, 1.5, 'dB']], (v, el) => {
      const budget = v.tx - v.rx; const loss = v.len * v.att + v.nc * v.cl + v.pen; const margin = budget - loss;
      const parts = [['fiber', v.len * v.att, '#ff6b3d'], ['connectors', v.nc * v.cl, '#22d3ee'], ['penalties', v.pen, '#a78bfa'], ['margin', Math.max(0, margin), '#76b900']]; const tot = Math.max(budget, loss);
      el.innerHTML = '<div class="af-out">' + fx(budget.toFixed(1) + ' dB', 'power budget (Tx − Rx sensitivity)', 'est') + fx(loss.toFixed(1) + ' dB', 'total channel loss + penalties', 'est') + fx(margin.toFixed(1) + ' dB', 'margin', 'est') + '</div>' +
        '<div style="display:flex;height:26px;border-radius:6px;overflow:hidden;margin:10px 0">' + parts.map(([n, x, c]) => x > 0 ? '<div title="' + n + '" style="width:' + (x / tot * 100) + '%;background:' + c + ';font-size:11px;color:#111;padding:4px;white-space:nowrap;overflow:hidden">' + n + '</div>' : '').join('') + '</div>' +
        '<div class="callout' + (margin < 1 ? ' warn' : '') + '">' + (margin < 0 ? 'Link fails: the receiver gets less than it needs. Remove connectors, shorten the fiber, or use stronger optics.' : margin < 1 ? 'Too little margin: dirt on one connector, ageing lasers or temperature will push this link into errors.' : 'Healthy margin for ageing, temperature and one dirty connector. Designers typically keep ≥ 1–3 dB.') + '</div>';
    }, 'Notice: in data-center links, connectors and penalties, not the fiber, usually eat the budget ' + B('est') + '. IEEE 802.3 PMD specs define the allowed channel insertion loss (e.g. 3 dB for DR).');
  }

  function systemPage(p) {
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Architecture</th><th>Where the optics sit</th><th>Electrical path</th><th>Strengths</th><th>Challenges</th></tr>' +
      '<tr><td><b>Pluggable (with DSP)</b></td><td>front-panel module (OSFP / QSFP-DD)</td><td>~20–30 cm PCB + connector; DSP retimes</td><td>serviceable, interoperable, mature</td><td>power (DSP + SerDes), front-panel density</td></tr>' +
      '<tr><td><b>LPO / LRO</b> (linear)</td><td>pluggable without (or with half) DSP</td><td>host SerDes drives the optics directly</td><td>~30–50 % lower module power</td><td>tight host channel specs, interoperability</td></tr>' +
      '<tr><td><b>CPO</b></td><td>optical engines on the switch package</td><td>a few mm on the substrate</td><td>lowest pJ/bit, highest density</td><td>serviceability, thermal, yield, new supply chain</td></tr>' +
      '<tr><td><b>Optical I/O chiplets</b></td><td>inside GPU/CPU packages</td><td>die-to-die on the package</td><td>TB/s off the chip, memory pooling</td><td>early stage, laser sources, standards</td></tr>' +
      '<tr><td><b>OCS</b> (optical circuit switch)</td><td>MEMS mirrors redirect beams between fibers</td><td>none: stays optical</td><td>rate-agnostic, very low power per port</td><td>ms reconfiguration, not a packet switch</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: 'All these trade the same quantities: <b>energy per bit</b>, <b>bandwidth per mm of chip edge</b>, <b>reach</b>, <b>serviceability</b> and <b>cost per Gb/s</b>. Silicon photonics is the common technology under pluggables, LPO, CPO and optical I/O; the difference is how close to the switch or GPU silicon it sits. NVIDIA Quantum-X and Spectrum-X Photonics switches are CPO with external laser sources ' + B('nv') + '.' }));
  }

  function testPage(p) {
    p.appendChild(h('table', { class: 'table', html: '<tr><th>Instrument</th><th>What it measures</th><th>Where you use it</th></tr>' +
      '<tr><td><b>Optical power meter + light source</b></td><td>average power, insertion loss of a link</td><td>installation, acceptance, field checks</td></tr>' +
      '<tr><td><b>Fiber inspection scope</b></td><td>end-face dirt and damage (IEC 61300-3-35)</td><td>before every connection</td></tr>' +
      '<tr><td><b>OTDR</b></td><td>loss vs distance, connector/splice locations, breaks</td><td>cable plant faults, long links</td></tr>' +
      '<tr><td><b>OSA / wavemeter</b></td><td>laser wavelength, side-mode suppression, linewidth</td><td>laser characterisation and laser-to-laser spread at incoming test</td></tr>' +
      '<tr><td><b>Sampling scope</b></td><td>eye diagram, OMA, ER, TDECQ</td><td>transmitter compliance</td></tr>' +
      '<tr><td><b>BERT</b> (bit error ratio tester)</td><td>pre-FEC and post-FEC BER vs received power</td><td>receiver sensitivity, link margin, stress</td></tr>' +
      '<tr><td><b>Return-loss meter</b></td><td>back-reflection (dB)</td><td>connectors, chips sensitive to reflections</td></tr>' +
      '<tr><td><b>Wafer-level optical prober</b></td><td>loss, resonances, responsivity on every die</td><td>silicon-photonics fab and known-good-die selection</td></tr>' }));
    p.appendChild(h('div', { class: 'callout', html: 'In a deployed switch, the same quantities come from <b>built-in telemetry</b>: per-lane received power (monitor photodiodes), laser bias and temperature, pre-FEC BER and FEC codeword histograms. Trending these lets operations replace a laser module or clean a connector before the link fails. Designing which counters exist, and their accuracy, is a system-engineering task.' }));
  }

  const APX = [
    { id: 'apx-formulas', short: 'Photonics formulas', title: 'Photonics and fiber formulas', lead: 'The relationships behind the numbers in this course.',
      html: '<table class="table">' + [['Photon energy', 'E = hc/λ ≈ 1.24 / λ[µm] eV → 0.95 eV at 1310 nm'], ['dB and dBm', 'dB = 10·log₁₀(P₂/P₁); dBm = 10·log₁₀(P / 1 mW); 0 dBm = 1 mW, 10 dBm = 10 mW'], ['Snell / TIR', 'n₁ sin θ₁ = n₂ sin θ₂; critical angle θc = arcsin(n₂/n₁)'], ['Numerical aperture', 'NA = √(n_core² − n_clad²)'], ['Single-mode condition', 'V = 2πa·NA/λ < 2.405'], ['Phase in a waveguide', 'φ = 2π·n_eff·L / λ'], ['Ring resonance / FSR', 'm·λ = n_eff·L; FSR = λ² / (n_g·L)'], ['MZI output', 'P_out = P_in·cos²(Δφ/2)'], ['Responsivity', 'R = η·q·λ / (h·c) ≈ η·λ[µm] / 1.24 A/W'], ['Gaussian offset loss', 'Loss = −10·log₁₀(exp(−d² / w₀²)) dB for two identical modes'], ['Dispersion spread', 'Δτ = D·L·Δλ'], ['Thermal drift', 'Δλ = λ·(dn/dT)·ΔT / n_g'], ['Link margin', 'Margin = P_tx − S_rx − (α·L + N_c·L_c + penalties)']].map(([a, b2]) => '<tr><td><b>' + a + '</b></td><td>' + b2 + '</td></tr>').join('') + '</table>' },
    { id: 'apx-standards', short: 'Standards', title: 'Standards you will meet', lead: 'Where the specs come from.',
      html: '<table class="table">' + [['ITU-T G.652 / G.657', 'standard and bend-insensitive single-mode fiber'], ['IEEE 802.3 (df, dj, …)', 'Ethernet optical PMDs: SR, DR, FR, LR at 100/200 G per lane, TDECQ and link budgets'], ['OIF', 'CEI electrical interfaces, 400ZR/800ZR, CPO and external-laser implementation agreements'], ['TIA-568 / ISO 11801', 'structured cabling, MPO polarity'], ['TIA-492 (OM3/OM4/OM5)', 'multimode fiber grades'], ['IEC 61300-3-35', 'connector end-face inspection criteria'], ['IEC 61753 / 61755', 'performance of fiber-optic components and connector optical interfaces'], ['IEC 60825-1/-2', 'laser safety (classes, high-power fiber systems)'], ['Telcordia GR-468', 'reliability qualification of optoelectronic devices'], ['CMIS (OIF)', 'management interface for optical modules and engines']].map(([a, b2]) => '<tr><td><b>' + a + '</b></td><td>' + b2 + '</td></tr>').join('') + '</table>' },
    { id: 'apx-bands', short: 'Optical bands', title: 'Optical bands and wavelengths', lead: 'Which light is used where.',
      html: '<table class="table"><tr><th>Band</th><th>Range</th><th>Used for</th></tr>' + [['850 nm', '840–860 nm', 'VCSEL multimode short reach (SR)'], ['O-band', '1260–1360 nm', 'data-center SMF optics, CPO: near-zero dispersion'], ['E-band', '1360–1460 nm', 'little used (water peak in older fiber)'], ['S-band', '1460–1530 nm', 'some PON'], ['C-band', '1530–1565 nm', 'long haul, coherent (EDFA amplifiers)'], ['L-band', '1565–1625 nm', 'extra long-haul capacity'], ['CPO lasers', 'one nominal O-band λ (~1310 nm), each unit within a spec window (e.g. ±1 nm)', 'every lane of the switch, one lane per fiber']].map(r => '<tr>' + r.map((x, i) => '<td>' + (i ? x : '<b>' + x + '</b>') + '</td>').join('') + '</tr>').join('') + '</table>' },
    { id: 'apx-materials', short: 'Material properties', title: 'Material properties at a glance', lead: 'Typical values near 1310–1550 nm.',
      html: '<table class="table"><tr><th>Material</th><th>Index</th><th>Role</th><th>Notes</th></tr>' + [['Silicon (Si)', '~3.48', 'waveguides, modulators', 'transparent > 1.1 µm; dn/dT ≈ 1.8×10⁻⁴ /K'], ['Silicon dioxide (SiO₂)', '~1.44', 'cladding, fiber', 'very low loss; dn/dT ≈ 1×10⁻⁵ /K'], ['Silicon nitride (SiN)', '~2.0', 'low-loss waveguides, filters', 'less thermal drift, higher power handling'], ['Germanium (Ge)', '~4.2', 'photodetectors', 'absorbs to ~1.6 µm'], ['Indium phosphide (InP)', '~3.2', 'lasers, EMLs, SOAs', 'direct bandgap: emits light'], ['Thin-film lithium niobate', '~2.2', 'fast, low-voltage modulators', 'Pockels effect'], ['Polymers / adhesives', '~1.5', 'fiber attach, lenses', 'index-matched epoxies; watch moisture and creep']].map(r => '<tr>' + r.map((x, i) => '<td>' + (i ? x : '<b>' + x + '</b>') + '</td>').join('') + '</tr>').join('') + '</table>' }
  ];

  CE.register({
    id: 'sipho-course', title: 'Silicon Photonics & Fiber', icon: '💠', order: 9.05, storeKey: 'sp-last-step',
    levels: LV, levelCh: 'Light on a chip', levelBoxTitle: '🔗 Connection to the CPO switch',
    finish: { go: 'thermal-course', label: 'Continue: Thermal & Heat Transfer →' },
    pages: [
      CE.startPage({ eyebrow: 'Guided course · about 60 minutes', title: '<em>Silicon photonics</em> and the <em>fiber</em> that connects the network',
        intro: 'How light is guided, split, modulated and detected on a silicon chip, where the laser comes from, and how the chips are designed and made. Then the fiber side of network systems: fiber types, loss and dispersion, connectors and cleaning, cabling an AI cluster, and interface names with laser-to-laser variation. It ends with link budgets, system architectures (pluggable, LPO, CPO, OCS) and test. Just press <b>Next</b>.',
        analogy: [['🧵', 'Waveguide', 'a glass-clad wire for light'], ['🎚️', 'Modulator', 'a fast light valve'], ['🔌', 'Coupler', 'a hose into a straw'], ['🎯', 'One wavelength', 'every lane the same colour, its own fiber']],
        route: ['<b>Light on a chip, 8 steps:</b> why light → waveguides → passive parts → fiber coupling → modulators → detectors → lasers → design & fab.', '<b>Fiber optics for networks, 5 steps:</b> fiber types → loss & dispersion → connectors & cleaning → cabling an AI cluster → interfaces & laser variation.', '<b>Systems, 3 steps:</b> link-budget calculator, pluggable vs LPO vs CPO vs OCS, and test & measurement.', '<b>Appendix, 4 chapters:</b> formulas, standards, optical bands, materials.'] }),
      '@levels',
      CE.page('fo-fiber', 'Fiber types', 'Fiber optics for networks', 'Optical fiber: single-mode and multimode', 'The same total internal reflection as the chip waveguide, at a much lower index contrast, over kilometres.', fiberPage),
      CE.page('fo-loss', 'Loss & dispersion', 'Fiber optics for networks', 'Loss, bands and dispersion', 'Why the O-band rules data centers and the C-band rules long haul. Try the dispersion calculator.', lossPage),
      CE.page('fo-connect', 'Connectors & cleaning', 'Fiber optics for networks', 'Connectors, polarity and cleanliness', 'The joints in the network: where most loss and most field failures happen.', connectPage),
      CE.page('fo-cabling', 'Cabling a cluster', 'Fiber optics for networks', 'Cabling an AI cluster', 'Fiber count grows with GPUs × bandwidth × switch tiers. Estimate your own cluster.', cablingPage),
      CE.page('fo-iface', 'Interfaces & laser variation', 'Fiber optics for networks', 'Interface names, one wavelength per lane, and laser variation', 'How SR, DR and the CPO switch map lanes to fibers, and why lasers built to one spec still differ.', ifacePage),
      CE.page('sp-budget', 'Calculator: link budget', 'Systems', 'The optical link budget', 'Transmit power minus everything lost along the way must stay above the receiver\'s sensitivity, with margin.', budgetPage),
      CE.page('sp-system', 'Pluggable → CPO → OCS', 'Systems', 'Where silicon photonics sits in network systems', 'The same chips, at different distances from the switch silicon.', systemPage),
      CE.page('sp-test', 'Test & measurement', 'Systems', 'Test and measurement', 'The instruments, and the in-system telemetry that replaces them in the field.', testPage)
    ].concat(CE.appendixPages(APX)).concat([
      CE.donePage({ title: 'You can now follow <em>light</em> from the chip, through the fiber, to the next switch', takeaways: [
        'Fiber wins over copper beyond a rack because glass loss is ~0.3 dB/km and rate-independent; the engineering moves to the <b>E/O conversion</b>.',
        'Silicon waveguides guide light by <b>total internal reflection</b> at high index contrast: tiny circuits, but nm- and K-level sensitivity, so <b>tuning and control</b> are essential.',
        'Modulators (MZM, ring), Ge detectors and III-V lasers make the link; <b>coupling to fiber</b> and the <b>laser</b> are the hardest parts.',
        'Data centers use <b>single-mode O-band</b> optics near zero dispersion; connectors and <b>cleanliness</b> dominate field losses.',
        'A <b>link budget</b> (Tx − losses − penalties ≥ Rx sensitivity + margin) ties chip, fiber and connector specs together.',
        'Pluggables, LPO, CPO and optical I/O use the same silicon photonics, just <b>closer and closer to the switch silicon</b>.'],
        next: [['Continue: Thermal & Heat Transfer →', 'thermal-course'], ['Optics Manufacturing', 'optics-mfg']] })
    ])
  });
})();
