/* "Networking standards" chapter for the Networking & Protocols course (read by js/sections/net-course.js).
   How standards are made, the Ethernet roadmap, 802.1 / IETF, AI-fabric standards, optics and form factors,
   and compliance / interoperability, plus a "where do I look?" finder. Dates and status as publicly known;
   standards evolve, so always check the current revision. */
(function () {
  'use strict';
  const C = window.CPO;
  const h = C.h, B = C.badge;
  const CH = 'Networking standards';
  const head = (p, t, s) => { p.appendChild(h('h2', { class: 'af-ph' }, t)); p.appendChild(h('p', { class: 'h-sub', html: s })); };
  const table = (hd, rows) => h('table', { class: 'table', html: '<tr>' + hd.map(x => '<th>' + x + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map((x, i) => '<td>' + (i ? x : '<b>' + x + '</b>') + '</td>').join('') + '</tr>').join('') });
  const cards = arr => h('div', { class: 'af-nets', html: arr.map(([c, a, b2, d]) => '<div class="card af-net" style="--nc:' + c + '"><div class="tag">' + b2 + '</div><h3>' + a + '</h3><p>' + d + '</p></div>').join('') });

  // ---------------------------------------------------------------- how standards are made
  function howPage(p, ctx) {
    head(p, 'How a networking standard is made', 'Standards are negotiated agreements between competitors, so that parts from different vendors work together. Knowing the process tells you how "real" a spec is at any moment.');
    const steps = [['Idea', 'Call for Interest (CFI): is there a market need? Vote to start.', '#8a99ad'], ['Study group', 'Objectives: speed, reach, media, power, cost targets.', '#a78bfa'], ['Task force', 'Engineers bring proposals; draft 0.x … 1.0 written.', '#22d3ee'], ['Working-group ballot', 'Drafts 2.x, 3.x: comments must be resolved.', '#f5b301'], ['Sponsor / SA ballot', 'Wider vote; technically frozen.', '#ff6b3d'], ['Approved & published', 'Board approval; e.g. "IEEE Std 802.3df-2024".', '#76b900']];
    let s = '<svg viewBox="0 0 1000 200" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px">';
    steps.forEach(([a, b2, c], i) => { const x = 14 + i * 164; s += '<rect class="std-st" data-i="' + i + '" x="' + x + '" y="26" width="150" height="112" rx="10" fill="#111720" stroke="' + c + '" stroke-width="2"/><text x="' + (x + 75) + '" y="56" text-anchor="middle" fill="' + c + '" font-size="13" font-weight="700">' + a + '</text>';
      const w = b2.split(' '); let l = '', y = 78; w.forEach(t => { if ((l + ' ' + t).length > 22) { s += '<text x="' + (x + 75) + '" y="' + y + '" text-anchor="middle" fill="#c3cfdc" font-size="11">' + l.trim() + '</text>'; y += 15; l = t; } else l += ' ' + t; }); s += '<text x="' + (x + 75) + '" y="' + y + '" text-anchor="middle" fill="#c3cfdc" font-size="11">' + l.trim() + '</text>';
      if (i < 5) s += '<text x="' + (x + 157) + '" y="86" text-anchor="middle" fill="#8a99ad" font-size="16">→</text>'; });
    s += '<rect x="14" y="152" width="970" height="10" rx="5" fill="#1b2330"/><rect id="std-bar" x="14" y="152" width="0" height="10" rx="5" fill="#76b900"/><text x="14" y="185" fill="#8a99ad" font-size="12">IEEE 802.3 example: typically ~3–5 years from CFI to a published amendment. Products often ship on "draft" specs before that.</text></svg>';
    const box = h('div', { html: s }); p.appendChild(box);
    let t = 0; ctx.onFrame(dt => { t += dt; const k = Math.floor(t / 1.5) % 6; box.querySelectorAll('.std-st').forEach(r => r.setAttribute('fill', +r.dataset.i === k ? '#1b2530' : '#111720')); box.querySelector('#std-bar').setAttribute('width', 970 * (k + 1) / 6); });
    p.appendChild(table(['Type of document', 'Who writes it', 'Examples', 'How binding'], [
      ['Formal standard', 'standards development organisation (IEEE, ITU, IEC), open consensus ballots', 'IEEE 802.3, ITU-T G.652', 'the reference for compliance and procurement'],
      ['RFC', 'IETF working groups, "rough consensus and running code"', 'RFC 9293 (TCP), RFC 3168 (ECN)', '"Standards Track" RFCs are the Internet\'s standards; "Informational" RFCs are guidance'],
      ['Implementation agreement (IA)', 'industry forum (OIF), member vote', 'CEI-224G, CMIS, CPO / ELSFP IAs', 'voluntary, but the de-facto rules for electrical and module interfaces'],
      ['Specification (consortium)', 'member companies of a consortium', 'InfiniBand (IBTA), Ultra Ethernet (UEC), UALink, PCIe (PCI-SIG)', 'binding for compliance / logo programs of that consortium'],
      ['MSA (multi-source agreement)', 'a group of vendors', 'QSFP-DD MSA, OSFP MSA', 'mechanical, electrical and thermal fit so modules are interchangeable'],
      ['Proprietary', 'one company', 'NVLink, vendor SDKs and APIs', 'defined by that vendor\'s documentation and roadmap']
    ]));
    p.appendChild(h('div', { class: 'callout', html: '<b>Reading a spec as a system engineer:</b> "<b>shall</b>" is a requirement you must verify, "<b>should</b>" is a recommendation, "<b>may</b>" is optional. IEEE 802.3 clauses end with a <b>PICS</b> (protocol implementation conformance statement) proforma: a checklist of every "shall" that you can turn directly into a verification matrix ' + B('typ') + '.' }));
  }

  // ---------------------------------------------------------------- 802.3 roadmap
  function ethPage(p, ctx) {
    head(p, 'IEEE 802.3: the Ethernet roadmap', 'Every few years a new amendment raises the lane rate. Port speed = lanes × lane rate. The lane rate drives SerDes, FEC, optics and, ultimately, CPO.');
    const pts = [[2010, 10, '802.3ba', '40G / 100G, 10G NRZ lanes'], [2014, 25, '802.3bj/bm', '100G with 25G lanes, RS-FEC'], [2017, 50, '802.3bs', '200G / 400G, 50G PAM4, RS(544,514) FEC'], [2018, 50, '802.3cd', '50G / 100G / 200G on 50G lanes'], [2022, 100, '802.3ck/cu/db', '100G-per-lane electrical and optical'], [2024, 100, '802.3df', '800G Ethernet (8 × 100G)'], [2026, 200, '802.3dj', '200G per lane: 800G and 1.6T ports'], [2029, 400, 'next', '400G per lane: under study']];
    const X = y => 70 + (y - 2009) / 21 * 880, Y = r => 250 - Math.log2(r / 10) / Math.log2(40) * 200;
    let s = '<svg viewBox="0 0 1000 300" class="af-jsvg" style="background:#05070a;border:1px solid var(--line);border-radius:12px"><text x="20" y="24" fill="#e6edf5" font-size="13" font-weight="700">Lane rate per IEEE 802.3 generation (log scale)</text>';
    [10, 25, 50, 100, 200, 400].forEach(r => s += '<line x1="70" x2="950" y1="' + Y(r) + '" y2="' + Y(r) + '" stroke="#1a222d"/><text x="62" y="' + (Y(r) + 4) + '" text-anchor="end" fill="#8a99ad" font-size="11">' + r + 'G</text>');
    [2010, 2014, 2018, 2022, 2026, 2030].forEach(y => s += '<text x="' + X(y) + '" y="275" text-anchor="middle" fill="#8a99ad" font-size="11">' + y + '</text>');
    s += '<path d="' + pts.map((q, i) => (i ? 'L' : 'M') + X(q[0]) + ' ' + Y(q[1])).join(' ') + '" stroke="#22d3ee" stroke-width="2" fill="none" stroke-dasharray="1 0"/>';
    pts.forEach((q, i) => { const fut = q[0] >= 2026; s += '<circle class="eth-pt" data-i="' + i + '" cx="' + X(q[0]) + '" cy="' + Y(q[1]) + '" r="7" fill="' + (fut ? '#05070a' : '#22d3ee') + '" stroke="#22d3ee" stroke-width="2"/><text x="' + X(q[0]) + '" y="' + (i === 3 ? Y(q[1]) + 24 : Y(q[1]) - 14) + '" text-anchor="middle" fill="#e6edf5" font-size="11">' + q[2] + '</text>'; });
    s += '<text id="eth-lbl" x="80" y="56" fill="#76b900" font-size="13" font-weight="700"></text></svg>';
    const box = h('div', { html: s }); p.appendChild(box);
    let t = 0; ctx.onFrame(dt => { t += dt; const k = Math.floor(t / 2) % pts.length; box.querySelectorAll('.eth-pt').forEach(c => c.setAttribute('r', +c.dataset.i === k ? 11 : 7)); box.querySelector('#eth-lbl').textContent = pts[k][2] + ' (' + pts[k][0] + (pts[k][0] >= 2026 ? ', expected' : '') + '): ' + pts[k][3]; });
    p.appendChild(table(['Amendment', 'Year', 'What it added', 'Lane signalling / FEC'], [
      ['802.3ba', '2010', '40GbE and 100GbE', '10G NRZ lanes'],
      ['802.3bj / 802.3bm', '2014 / 2015', '100G backplane, copper and optics on 25G lanes', '25G NRZ, RS(528,514) "KR4" FEC'],
      ['802.3bs', '2017', '200GbE and 400GbE', '50G PAM4 lanes, RS(544,514) "KP4" FEC'],
      ['802.3cd', '2018', '50/100/200G on 50G lanes', '50G PAM4'],
      ['802.3ck / cu / db', '2021–2022', '100G-per-lane electrical (ck), single-mode (cu) and multimode (db) optics', '~53 GBd PAM4, KP4 FEC'],
      ['802.3df', '2024', '800GbE MAC and 100G-lane PMDs (e.g. 800GBASE-DR8)', '100G PAM4 lanes'],
      ['802.3dj', 'expected ~2026 ' + B('est'), '200G per lane electrical and optical; 800G and 1.6T ports', '~113 GBd PAM4, stronger / concatenated FEC options'],
      ['Beyond 200G/lane', 'study phase ' + B('est'), '400G per lane: modulation (PAM4/PAM6/coherent-lite) and reach are open questions', 'to be decided']
    ]));
    p.appendChild(h('div', { class: 'callout', html: '<b>Why you care:</b> the CPO switch\'s port types, FEC, link-budget numbers and compliance tests all trace back to these clauses. Product timelines often run <b>ahead of</b> the final standard, so the team builds to a draft and tracks changes until publication. Use the <a href="#net-course/nw-names">port-name decoder</a> to read names such as 1.6TBASE-DR8.' }));
  }

  // ---------------------------------------------------------------- 802.1 + IETF
  function bridgePage(p) {
    head(p, 'IEEE 802.1 and the IETF: switching, lossless Ethernet and IP', 'IEEE 802.1 defines how Ethernet bridges (switches) behave; the IETF defines IP, transport, routing and telemetry protocols on top.');
    p.appendChild(table(['IEEE 802.1 standard', 'What it defines', 'Where it shows up in an AI fabric'], [
      ['802.1Q', 'VLAN tags and the 3-bit priority (PCP); the base bridging standard (many features are folded into it)', 'traffic classes, RoCE priority'],
      ['802.1Qbb (PFC)', 'Priority-based Flow Control: per-priority PAUSE', 'lossless class for RoCE'],
      ['802.1Qaz (ETS, DCBX)', 'Enhanced Transmission Selection (bandwidth shares per class) and the DCB exchange protocol', 'guarantees for storage vs compute vs management traffic'],
      ['802.1Qau (CN / QCN)', 'Layer-2 congestion notification', 'mostly superseded in practice by ECN-based DCQCN'],
      ['802.1Qcz', 'Congestion isolation: moving congesting flows to a separate queue', 'reducing head-of-line blocking'],
      ['802.1AB (LLDP)', 'neighbour discovery: who is connected to which port', 'cabling validation in huge clusters'],
      ['802.1AX (LAG)', 'link aggregation', 'bundling links between switches or to hosts'],
      ['802.1AE (MACsec)', 'link-layer encryption', 'securing links between sites or tenants'],
      ['802.1AS / IEEE 1588', 'precise time synchronisation (PTP profiles)', 'aligning telemetry timestamps across the fleet']
    ]));
    p.appendChild(table(['IETF RFC', 'Title (short)', 'Why it matters'], [
      ['RFC 791 / RFC 8200', 'IPv4 / IPv6', 'addressing every GPU NIC'],
      ['RFC 768 / RFC 9293', 'UDP / TCP', 'RoCEv2 rides on UDP; management and storage on TCP'],
      ['RFC 3168', 'Explicit Congestion Notification (ECN)', 'the marking that drives DCQCN'],
      ['RFC 4271', 'BGP-4', 'the routing protocol of most large data-center fabrics'],
      ['RFC 7938', 'BGP for routing in large-scale data centers', 'the design pattern for leaf–spine fabrics'],
      ['RFC 2992', 'Analysis of an equal-cost multi-path algorithm', 'ECMP hashing and its limits'],
      ['RFC 7348 / RFC 8926', 'VXLAN / Geneve', 'overlay networks for multi-tenant clouds'],
      ['RFC 5880', 'Bidirectional Forwarding Detection (BFD)', 'fast failure detection → fast re-route'],
      ['RFC 9232', 'Network telemetry framework', 'the vocabulary of streaming telemetry']
    ]));
    p.appendChild(h('div', { class: 'callout', html: 'Alongside the formal standards, open-source and industry projects define how switches are <b>managed</b>: <b>SONiC</b> (open network OS) with <b>SAI</b> (Switch Abstraction Interface, OCP), <b>OpenConfig</b> data models with <b>gNMI</b> streaming telemetry, and <b>P4</b> / in-band network telemetry (INT) specifications ' + B('typ') + '.' }));
  }

  // ---------------------------------------------------------------- AI fabric standards
  function aiPage(p) {
    head(p, 'Standards for AI fabrics: InfiniBand, RoCE, Ultra Ethernet, UALink', 'AI pushed networking standards faster than anything since the Internet. Here is who defines the scale-out and scale-up fabrics.');
    p.appendChild(cards([
      ['var(--ctrl)', 'InfiniBand (IBTA)', 'Scale-out, lossless by design', 'The InfiniBand Trade Association specification defines the link (credit-based flow control), transport (RDMA verbs, reliable connections), management (subnet manager) and speed generations: EDR 100G, HDR 200G, NDR 400G, XDR 800G per 4-lane port. NVIDIA Quantum switches implement it ' + B('typ') + '.'],
      ['var(--data)', 'RoCEv2 (IBTA annex)', 'RDMA over Ethernet', 'An annex to the InfiniBand spec (2014) carries the InfiniBand transport inside UDP/IP over Ethernet. Congestion behaviour comes from Ethernet standards (PFC, ECN) plus vendor congestion-control algorithms such as DCQCN.'],
      ['var(--accent)', 'Ultra Ethernet (UEC)', 'A new AI/HPC transport for Ethernet', 'Ultra Ethernet Consortium specification 1.0 (June 2025): UET transport with multipath packet spraying, new congestion control, packet trimming, and optional link-level retry and credit-based flow control. Works on standard 802.3 links ' + B('typ') + '.'],
      ['var(--warn)', 'UALink', 'Open scale-up for accelerators', 'UALink Consortium specification 1.0 (2025): memory-semantic links between accelerators in a pod, at 200G per lane, as an industry alternative to proprietary scale-up links ' + B('typ') + '.'],
      ['var(--optic)', 'NVLink & NVLink Fusion', 'Proprietary scale-up', 'NVIDIA\'s scale-up fabric (fifth generation: 1.8 TB/s per GPU, 72-GPU domains). NVLink Fusion opens it to selected partner CPUs and accelerators ' + B('nv') + '.'],
      ['var(--sense)', 'Spectrum-X', 'Vendor platform on standard Ethernet', 'NVIDIA\'s AI Ethernet: standard Ethernet/RoCE links plus adaptive routing, telemetry-based congestion control and NIC reordering, implemented in Spectrum switches and SuperNICs ' + B('nv') + '.']
    ]));
    p.appendChild(table(['', 'InfiniBand', 'RoCEv2 Ethernet', 'Ultra Ethernet (UET)', 'NVLink / UALink'], [
      ['Role', 'scale-out', 'scale-out, front-end', 'scale-out (AI/HPC)', 'scale-up (inside a pod)'],
      ['Loss handling', 'lossless: credits', 'lossless class: PFC + ECN', 'tolerates loss: fast recovery, trimming; lossless optional', 'link-level reliability'],
      ['Multipath', 'adaptive routing', 'ECMP; adaptive routing in some platforms', 'packet spraying built in', 'switch fabric within the domain'],
      ['Semantics', 'RDMA send/write/read', 'RDMA', 'RDMA-like (libfabric API)', 'load/store memory access'],
      ['Defined by', 'IBTA', 'IBTA + IEEE 802.1/802.3 + IETF', 'UEC (on IEEE 802.3)', 'NVIDIA / UALink Consortium']
    ]));
    p.appendChild(h('div', { class: 'callout', html: 'All of these run over the <b>same kind of physical layer</b>: 100G–200G PAM4 lanes, the same FEC families and the same optics. That is why a CPO switch\'s photonics and SerDes can serve InfiniBand (Quantum-X Photonics) and Ethernet (Spectrum-X Photonics) alike ' + B('nv') + '.' }));
  }

  // ---------------------------------------------------------------- optics and form factors
  function opticsPage(p) {
    head(p, 'Optics, electrical interfaces and form factors', 'The standards closest to your hardware: how the ASIC talks to the optics, what the module looks like, how it is managed, and the fiber it plugs into.');
    p.appendChild(table(['Area', 'Body / document', 'Defines', 'You use it for'], [
      ['Electrical lanes', 'OIF CEI-112G, CEI-224G', 'SerDes channels: chip-to-module, chip-to-chip, backplane, die-to-die', 'ASIC ↔ optical engine / module signal integrity'],
      ['Co-packaged optics', 'OIF CPO implementation agreements; external laser small form-factor pluggable (ELSFP)', 'CPO module framework, the replaceable external laser module', 'laser module interfaces, power and management'],
      ['Module management', 'OIF CMIS (5.x)', 'register map, state machine, diagnostics of optical modules and engines', 'firmware, telemetry, bring-up'],
      ['Legacy management', 'SNIA SFF-8636, SFF-8472, SFF-8024', 'QSFP / SFP memory maps, identifier codes', 'older modules, ID tables'],
      ['Form factors', 'QSFP-DD MSA, OSFP MSA (incl. OSFP-XD)', 'mechanics, connector, thermal, power classes', 'NIC-side pluggables at the other end of a CPO link'],
      ['Optical PMDs', 'IEEE 802.3 (e.g. DR, FR, LR clauses); 100G Lambda MSA', 'Tx/Rx optical specs, TDECQ, link budgets', 'optical compliance testing'],
      ['Fiber & grids', 'ITU-T G.652 / G.657, G.694.1 / G.694.2', 'fiber types, WDM grids', 'cabling and WDM plans'],
      ['Cabling & connectors', 'TIA-568, IEC 61754 (connector interfaces), IEC 61300-3-35', 'MPO polarity, connector geometry, end-face inspection', 'installation and field quality'],
      ['Safety & reliability', 'IEC 60825, Telcordia GR-468', 'laser safety classes; optoelectronic qualification', 'safety certification and qualification plans']
    ]));
    p.appendChild(h('div', { class: 'callout', html: 'For CPO the electrical and management standards matter most: the <b>OIF</b> defines the lanes between the ASIC and the optical engine and the external laser module, and <b>CMIS</b> defines how firmware talks to them. The <a href="#sipho-course/apx-standards">Silicon Photonics course appendix</a> lists the fiber and optical standards in more detail.' }));
  }

  // ---------------------------------------------------------------- compliance + finder
  const FIND = [
    ['What optical power and TDECQ must an 800G DR8 port meet?', 'IEEE 802.3', 'the 800GBASE-DR8 PMD clause (802.3df); 200G-lane versions in 802.3dj', 'Transmitter and receiver tables, plus the test methods.'],
    ['Which FEC and how many symbol errors are tolerated?', 'IEEE 802.3', 'RS-FEC clauses (e.g. Clause 91 / 119 and the 802.3dj FEC clauses)', 'Defines the code, the interleaving and the error-correction capability.'],
    ['How should a PFC pause frame look and act?', 'IEEE 802.1Qbb (now in 802.1Q)', 'Priority-based Flow Control', 'Frame format, pause quanta per priority, timing.'],
    ['How does ECN marking work in IP headers?', 'IETF RFC 3168', 'Explicit Congestion Notification', 'The two ECN bits, the CE mark and the echo.'],
    ['Which register holds the module temperature or laser bias?', 'OIF CMIS', 'the CMIS memory map (lower page / page 11h-type diagnostics)', 'Also SFF-8636 for older QSFP modules.'],
    ['What are the dimensions and power class of an OSFP module?', 'OSFP MSA', 'OSFP specification', 'Mechanical drawings, thermal and power classes.'],
    ['What is allowed on the 224G electrical channel to the optics?', 'OIF', 'CEI-224G implementation agreement', 'Channel loss, jitter and reference receivers.'],
    ['How does RDMA run over UDP/IP?', 'IBTA', 'RoCEv2 annex to the InfiniBand Architecture Specification', 'Packet format and transport behaviour.'],
    ['What does packet spraying in Ultra Ethernet require of the switch?', 'Ultra Ethernet Consortium', 'UEC specification 1.0 (UET, network layer profiles)', 'Transport, congestion control and switch features.'],
    ['How many times may a fiber end face be scratched in the core zone?', 'IEC 61300-3-35', 'end-face inspection criteria', 'Pass/fail zones for single-mode and multimode connectors.'],
    ['Which fiber bend radius can we use in the tray?', 'ITU-T G.657', 'bend-insensitive single-mode fiber classes A1/A2/B3', 'Macro-bend loss limits per radius.'],
    ['How do we read sensors from the BMC remotely?', 'DMTF Redfish', 'Redfish schemas (Sensor, Thermal, Power)', 'REST API used by fleet management.']
  ];
  function complyPage(p) {
    head(p, 'Compliance, interoperability and "where do I look?"', 'A standard only helps if products are tested against it. And when a question comes up in a design review, you need to know which document answers it.');
    p.appendChild(cards([
      ['var(--accent)', 'Compliance testing', 'Does our product meet the spec?', 'Measure every "shall" with the reference test method: optical TDECQ and power, receiver stress tests, jitter, BER, protocol behaviour. Results go into the verification matrix.'],
      ['var(--data)', 'Interoperability', 'Does it work with others?', 'Two compliant products can still disagree on an option or an ambiguity. Plugfests (Ethernet Alliance, IBTA, UNH-IOL) and OIF interop demos catch this early.'],
      ['var(--ctrl)', 'Conformance statements', 'PICS', 'A filled-in checklist of which mandatory and optional features you implement: useful for customers and for your own requirements traceability.'],
      ['var(--warn)', 'Participating', 'Shaping the next spec', 'Companies send engineers to contribute proposals and vote. System engineers often supply the use cases, budgets and test data that drive decisions.']
    ]));
    const sel = h('select', { style: 'width:100%' }, FIND.map((f, i) => h('option', { value: i }, f[0])));
    const out = h('div', { class: 'callout' });
    const upd = () => { const f = FIND[+sel.value]; out.innerHTML = '<b>Look in:</b> ' + f[1] + '<br><b>Document / section:</b> ' + f[2] + '<br><span class="muted">' + f[3] + '</span>'; C.linkify && C.linkify(out); };
    sel.addEventListener('change', upd);
    p.appendChild(h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🔎 Which document answers my question?'), sel, h('div', { style: 'height:10px' }), out));
    upd();
    p.appendChild(h('div', { class: 'callout warn', html: 'Always check the <b>current revision</b>: amendments get merged into new editions (e.g. 802.1Qbb now lives inside 802.1Q), clause numbers change, and draft numbers in early product specs must be updated when the standard is published.' }));
  }

  C.netStandardsPages = [
    { id: 'nw-std-how', title: 'How standards are made', ch: CH, build: howPage },
    { id: 'nw-std-8023', title: 'IEEE 802.3 Ethernet roadmap', ch: CH, build: ethPage },
    { id: 'nw-std-8021', title: '802.1 & IETF', ch: CH, build: bridgePage },
    { id: 'nw-std-ai', title: 'AI fabric standards', ch: CH, build: aiPage },
    { id: 'nw-std-optics', title: 'Optics & form factors', ch: CH, build: opticsPage },
    { id: 'nw-std-comply', title: 'Compliance & "where do I look?"', ch: CH, build: complyPage }
  ];
})();
