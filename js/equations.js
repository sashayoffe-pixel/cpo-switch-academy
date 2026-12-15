/* Key engineering equations for every technical step of every course.
   CPO_EQUATIONS[courseId][stepId] = [[equation (html), what it means (html)], ...]
   Numbers in the notes are typical / illustrative unless stated. */
window.CPO_EQUATIONS = {
  'cc-course': {
    'cc-why': [
      ['Oversubscription = Σ R<sub>in</sub> / C<sub>out</sub>', '8 × 400G into 400G = 8:1'],
      ['dQ/dt = Σ R<sub>in</sub> − C', 'Queue growth rate during a burst'],
      ['T<sub>step</sub> = T<sub>compute</sub> + max<sub>i</sub>(T<sub>comm,i</sub>)', 'The slowest flow sets the step']
    ],
    'cc-queue': [
      ['t<sub>queue</sub> = Q / C', '1 MB / 50 GB/s = 20 µs'],
      ['BDP = C × RTT', '400 Gb/s × 10 µs = 500 KB'],
      ['L = λ × W', 'Little\'s law: queue = arrival rate × wait']
    ],
    'cc-loss': [
      ['T<sub>loss</sub> ≈ RTO + resend', 'A single drop can cost a full timeout'],
      ['Go-back-N resend ≈ window = C × RTT', 'RoCE may resend everything after the lost packet'],
      ['Throughput<sub>TCP</sub> ∝ MSS / (RTT·√p)', 'Mathis model: loss rate p cuts throughput']
    ],
    'cc-pfc': [
      ['Xon < Xoff < Buffer − headroom', 'Threshold ordering'],
      ['Pause quantum = 512 bit times', 'At 400 Gb/s ≈ 1.28 ns; max 65535 quanta'],
      ['Victim throughput ≈ (1 − f<sub>paused</sub>) × C', 'Fraction of time paused hits everyone on the link']
    ],
    'cc-ecn': [
      ['p(Q) = 0 for Q < K<sub>min</sub>', 'No marks below Kmin'],
      ['p(Q) = P<sub>max</sub> · (Q − K<sub>min</sub>)/(K<sub>max</sub> − K<sub>min</sub>)', 'Linear ramp (WRED)'],
      ['p(Q) = 1 for Q ≥ K<sub>max</sub>', 'Mark everything'],
      ['K<sub>min</sub> &lt; K<sub>max</sub> ≪ X<sub>off</sub>', 'ECN must act before PFC']
    ],
    'cc-dcqcn': [
      ['R<sub>T</sub> ← R<sub>C</sub>;  R<sub>C</sub> ← R<sub>C</sub>(1 − α/2)', 'Rate cut on a CNP'],
      ['α ← (1 − g)α + g', 'α update on a CNP (decays without)'],
      ['R<sub>C</sub> ← (R<sub>T</sub> + R<sub>C</sub>)/2', 'Fast recovery step'],
      ['R<sub>T</sub> ← R<sub>T</sub> + R<sub>AI</sub>', 'Additive increase after 5 recovery steps']
    ],
    'cc-delay': [
      ['t<sub>queue</sub> = RTT − RTT<sub>base</sub>', 'Delay-based signal'],
      ['U = q/(C·T) + txRate/C', 'HPCC per-link utilisation from INT'],
      ['W ← W · η / U<sub>max</sub> + W<sub>AI</sub>', 'HPCC window update (η ≈ 0.95)']
    ],
    'cc-lb': [
      ['path = hash(5-tuple) mod N', 'ECMP'],
      ['E[paths used] = N(1 − (1 − 1/N)<sup>F</sup>)', 'F flows on N paths'],
      ['gap > ΔRTT<sub>paths</sub>', 'Flowlet: safe to switch path without reordering']
    ],
    'cc-incast': [
      ['T<sub>ideal</sub> = N × S / C', 'Best possible completion'],
      ['Q<sub>peak</sub> ≈ (N − 1) · C · t<sub>react</sub>', 'Queue built before senders react'],
      ['t<sub>react</sub> ≈ k × T<sub>CNP</sub>', 'DCQCN needs several CNP rounds to cut N-fold']
    ],
    'cc-fair': [
      ['J = (Σx<sub>i</sub>)² / (n · Σx<sub>i</sub>²)', 'Jain fairness index (1 = equal)'],
      ['R<sub>fair</sub> = C / n', 'Target share'],
      ['Utilisation = Σ R<sub>i</sub> / C', 'Keep near 100 % with short queues']
    ],
    'cc-buffer': [
      ['H = 2·d<sub>cable</sub>·C + 2·MTU + t<sub>resp</sub>·C + 64 B', 'PFC headroom per port per priority'],
      ['d<sub>cable</sub> ≈ 5 ns/m', 'Fiber propagation'],
      ['H<sub>total</sub> = H × ports × lossless priorities', 'Buffer reserved for PFC']
    ],
    'cc-ecmp': [
      ['P(no collision) = N! / ((N − F)! · N<sup>F</sup>)', 'Birthday problem (F ≤ N)'],
      ['E[max load] ≈ ln N / ln ln N', 'Balls into bins, F = N'],
      ['Efficiency = (F/N) / E[max load]', 'Collective speed vs perfect spraying']
    ],
    'cc-collectives': [
      ['T<sub>ring AR</sub> = 2(N − 1)/N · S/B + 2(N − 1)·α', 'Ring all-reduce time'],
      ['T<sub>step</sub> = T<sub>comp</sub> + max(0, k·T<sub>comm</sub> − overlap)', 'Congestion factor k'],
      ['Waste = 1 − T<sub>ideal</sub>/T<sub>actual</sub>', 'Fraction of the cluster idle']
    ],
    'cc-ib': [
      ['send only if credits ≥ packet size', 'Credit-based flow control'],
      ['IRD ← CCT[index]', 'IB CC: inter-packet delay from the congestion control table'],
      ['Data<sub>SHARP</sub> ≈ Data<sub>AR</sub> / 2', 'In-network reduction roughly halves all-reduce traffic']
    ],
    'cc-eth': [
      ['path<sub>pkt</sub> = argmin(queue)', 'Per-packet adaptive routing'],
      ['Reorder buffer ≈ ΔRTT × C', 'NIC must absorb path-delay differences'],
      ['Trimmed size ≈ header (~64 B)', 'Packet trimming keeps the loss signal tiny']
    ],
    'cc-cpo': [
      ['P<sub>drop</sub> ≈ FER<sub>uncorrectable</sub> × codewords per packet', 'Bit errors become packet loss'],
      ['Rehash impact ≈ flows moved / total flows', 'Link flap disturbs a share of traffic'],
      ['RTT = Σ(t<sub>prop</sub> + t<sub>switch</sub> + t<sub>FEC</sub>) × 2', 'Physical layer sets the loop delay']
    ],
    'cc-debug': [
      ['marks ↑, pauses ≈ 0', 'Healthy control loop'],
      ['pauses ↑, marks ≈ 0', 'Congestion control not working'],
      ['drops on lossless + CRC ↑', 'Layer-1 problem, not congestion']
    ],
    'apx-knobs': [
      ['K<sub>min</sub> ≈ fraction of BDP', 'Common starting point'],
      ['g = 1/16 … 1/256', 'Typical α gain'],
      ['H ∝ C × cable length', 'Headroom scales with speed and distance']
    ],
    'apx-algos': [
      ['cwnd ← cwnd/2 on loss', 'TCP Reno'],
      ['cwnd ← cwnd(1 − α/2), α = marked fraction', 'DCTCP'],
      ['R ← R(1 − α/2)', 'DCQCN']
    ],
    'apx-counters': [
      ['rate = Δcounter / Δt', 'Always sample twice'],
      ['pause time = quanta × 512 / C', 'From pause quanta to seconds'],
      ['mark fraction = ECN marks / packets', 'Strength of the control signal']
    ],
    'apx-ccstd': [
      ['ECN codepoints: 00 Not-ECT, 01/10 ECT, 11 CE', 'RFC 3168'],
      ['PFC: 8 priorities, per-priority pause time', '802.1Qbb'],
      ['CNP rate ≤ 1 per T<sub>CNP</sub> per flow', 'RoCEv2 / DCQCN']
    ]
  },
  'comp-course': {
    'ce-blocks': [
      ['Instructions/s = N<sub>cores</sub> × f × IPC', 'Raw throughput: cores × clock × instructions per cycle'],
      ['t<sub>cycle</sub> = 1 / f', '3 GHz → 0.33 ns per cycle'],
      ['t<sub>mem</sub> / t<sub>cycle</sub> ≈ 100 ns / 0.33 ns ≈ 300', 'A memory access costs hundreds of cycles']
    ],
    'ce-bits': [
      ['N<sub>values</sub> = 2<sup>n</sup>', 'n bits → 2ⁿ patterns (8 bits → 256)'],
      ['value = Σ b<sub>i</sub> · 2<sup>i</sup>', 'Binary to decimal'],
      ['x = (−1)<sup>s</sup> × 1.f × 2<sup>e − bias</sup>', 'Floating point (FP32 bias = 127)'],
      ['GB/s = Gb/s ÷ 8', 'Bits vs bytes']
    ],
    'ce-cpu': [
      ['t = N<sub>instr</sub> × CPI / f', 'Time to run a program'],
      ['PC<sub>next</sub> = PC + 4', 'Sequential fetch of 4-byte instructions (unless a jump)'],
      ['Data width = register width (32 / 64 bit)', 'How much the ALU handles per operation']
    ],
    'ce-isa': [
      ['RISC-V R-type: funct7 | rs2 | rs1 | funct3 | rd | opcode', '7 + 5 + 5 + 3 + 5 + 7 = 32 bits'],
      ['add x3,x1,x2 → 0x002081B3', 'One real encoding'],
      ['N<sub>registers</sub> = 2<sup>field bits</sup>', '5-bit register field → 32 registers']
    ],
    'ce-pipeline': [
      ['Speed-up<sub>ideal</sub> ≈ N<sub>stages</sub>', 'A k-stage pipeline finishes one instruction per cycle'],
      ['CPI = 1 + stalls per instruction', 'Hazards and misses add cycles'],
      ['CPI<sub>branch</sub> = f<sub>branch</sub> × miss rate × penalty', 'e.g. 0.2 × 0.05 × 18 ≈ 0.18 cycles lost per instruction']
    ],
    'ce-cache': [
      ['AMAT = t<sub>hit</sub> + miss rate × t<sub>miss</sub>', 'Average memory access time'],
      ['AMAT = t<sub>L1</sub> + m<sub>1</sub>(t<sub>L2</sub> + m<sub>2</sub>(t<sub>L3</sub> + m<sub>3</sub>·t<sub>DRAM</sub>))', 'Multi-level hierarchy'],
      ['Hit rate (sequential) = 1 − element size / line size', '8 B elements in 64 B lines → 87.5 %']
    ],
    'ce-multicore': [
      ['S(N) = 1 / ((1 − p) + p / N)', 'Amdahl\'s law: p = parallel fraction'],
      ['S<sub>max</sub> = 1 / (1 − p)', 'p = 0.9 → at most 10×'],
      ['Efficiency = S(N) / N', 'How well the cores are used']
    ],
    'ce-io': [
      ['t<sub>transfer</sub> = latency + size / BW', 'Any I/O transfer'],
      ['BW<sub>PCIe</sub> = lanes × rate × encoding', 'Gen5 ×16: 16 × 32 GT/s × 128/130 ≈ 63 GB/s each way'],
      ['CPU load ∝ interrupt rate × cost per interrupt', 'Why NICs batch (interrupt moderation)']
    ],
    'ce-os': [
      ['t<sub>syscall</sub> ≈ 0.1–1 µs', 'Cost of crossing into the kernel'],
      ['Overhead = calls/s × t<sub>syscall</sub>', '1 M calls/s × 0.5 µs = half a core'],
      ['Privilege: user mode < kernel mode', 'Enforced by the CPU itself']
    ],
    'ce-process': [
      ['Turnaround = t<sub>finish</sub> − t<sub>arrival</sub>', 'Per-process completion time'],
      ['Overhead = t<sub>cs</sub> / (q + t<sub>cs</sub>)', 'Fraction of time lost to context switches (quantum q)'],
      ['Wait<sub>max</sub> ≈ (N − 1) × q', 'Longest time before a process gets its next turn']
    ],
    'ce-vm': [
      ['EAT = h(t<sub>TLB</sub> + t<sub>m</sub>) + (1 − h)(t<sub>TLB</sub> + L·t<sub>m</sub> + t<sub>m</sub>)', 'Effective access time with an L-level page table'],
      ['TLB reach = entries × page size', '1536 × 4 KB ≈ 6 MB; × 2 MB ≈ 3 GB'],
      ['address = page number × page size + offset', 'Virtual → physical translation']
    ],
    'ce-files': [
      ['t<sub>read</sub> = latency + size / BW', 'Storage access time'],
      ['IOPS ≈ queue depth / latency', 'Little\'s law for storage'],
      ['Life = endurance (TBW) / write rate', 'Flash wear-out time']
    ],
    'ce-netstack': [
      ['CPU cores needed ≈ BW × cycles per byte / f', 'Why kernel networking can\'t keep up at 800 Gb/s'],
      ['packets/s = BW / (8 × packet size)', '800 Gb/s at 1500 B ≈ 67 M packets/s'],
      ['t<sub>budget</sub> per packet = 1 / packets/s', '≈ 15 ns per packet: too little for the kernel']
    ],
    'ce-virt': [
      ['Overhead<sub>VM</sub> ≈ a few %', 'More for I/O-heavy work without SR-IOV'],
      ['Density = host resources / per-instance resources', 'How many VMs or containers fit'],
      ['N<sub>VF</sub> per NIC (SR-IOV)', 'Each VM gets its own hardware slice']
    ],
    'ce-perf': [
      ['t = N<sub>instr</sub> × CPI / f', 'The performance equation'],
      ['S(N) = 1 / ((1 − p) + p/N)', 'Amdahl speed-up'],
      ['Perf ∝ 1 / t', 'Only three levers: instructions, CPI, clock']
    ],
    'ce-power': [
      ['P<sub>dyn</sub> = α · C · V² · f', 'Dynamic (switching) power'],
      ['P = P<sub>dyn</sub> + P<sub>leak</sub>', 'Total power'],
      ['f<sub>max</sub> ∝ (V − V<sub>th</sub>)<sup>a</sup> / V', 'Higher clock needs higher voltage (a ≈ 1.3)'],
      ['E<sub>op</sub> = P / ops/s', 'Energy per operation: the master metric']
    ],
    'ce-tradeoffs': [
      ['E/op: ASIC < GPU < CPU', 'Specialisation saves energy'],
      ['Throughput = parallelism / latency', 'Little\'s law view of a design'],
      ['Cost/unit = NRE / volume + unit cost', 'Why ASICs need volume']
    ],
    'ce-switch': [
      ['Data plane: packets/s ≈ BW<sub>total</sub> / (8 × size)', '102.4 Tb/s at 512 B ≈ 25 G packets/s, no CPU involved'],
      ['Control plane: events/s ≪ packets/s', 'Routing updates, telemetry, management'],
      ['CoPP rate ≤ CPU capacity', 'Control-plane policing protects the CPU']
    ],
    'apx-units': [
      ['1 hex digit = 4 bits', '0xFF = 255'],
      ['1 GiB = 2<sup>30</sup> B ≈ 1.074 GB', 'Binary vs decimal prefixes'],
      ['signed range = −2<sup>n−1</sup> … 2<sup>n−1</sup> − 1', 'Two\'s complement']
    ],
    'apx-latency': [
      ['cycles = t × f', '100 ns × 3 GHz = 300 cycles'],
      ['t<sub>light</sub> ≈ 5 ns/m in fiber', 'Propagation delay floor'],
      ['Each level ≈ 10× slower', 'The latency ladder']
    ],
    'apx-osvocab': [
      ['Process = address space + threads', 'What the OS schedules and protects'],
      ['Context switch ≈ µs', 'Cost of changing threads'],
      ['Page = 4 KB (or 2 MB huge)', 'Unit of virtual memory']
    ],
    'apx-linux': [
      ['Link BW = lanes × GT/s × encoding', 'Check what lspci reports (e.g. 32 GT/s ×16)'],
      ['Error rate = Δerrors / Δt', 'From ethtool -S counters, sampled twice'],
      ['T[°C] = raw / 256', 'Typical fixed-point sensor decode']
    ]
  },
  'sipho-course': {
    'sp-why': [
      ['Loss<sub>Cu</sub> ∝ √f (skin) + f (dielectric)', 'Electrical loss grows with frequency'],
      ['Loss<sub>fiber</sub> = α × L', 'α ≈ 0.33 dB/km at 1310 nm'],
      ['dB = 10 log<sub>10</sub>(P<sub>in</sub>/P<sub>out</sub>)', '30 dB = 1000× power loss']
    ],
    'sp-wg': [
      ['θ<sub>c</sub> = arcsin(n<sub>clad</sub> / n<sub>core</sub>)', 'Si/SiO₂: θc ≈ 24°: strong confinement'],
      ['λ<sub>eff</sub> = λ / n<sub>eff</sub>', '1310 nm → ~520 nm inside the waveguide'],
      ['Δλ<sub>res</sub> = λ · (dn/dT) · ΔT / n<sub>g</sub>', '≈ 0.07–0.1 nm/K for silicon devices']
    ],
    'sp-passive': [
      ['φ = 2π · n<sub>eff</sub> · L / λ', 'Phase accumulated along a path'],
      ['P<sub>out</sub> = P<sub>in</sub> · cos²(Δφ / 2)', 'MZI transfer function'],
      ['m · λ = n<sub>eff</sub> · L<sub>ring</sub>', 'Ring resonance condition'],
      ['FSR = λ² / (n<sub>g</sub> · L)', 'Spacing between ring resonances']
    ],
    'sp-coupling': [
      ['η = (2w<sub>1</sub>w<sub>2</sub> / (w<sub>1</sub>² + w<sub>2</sub>²))² · exp(−2d² / (w<sub>1</sub>² + w<sub>2</sub>²))', 'Gaussian mode overlap with offset d'],
      ['Loss = −10 log<sub>10</sub>(η)', 'In dB'],
      ['sin θ = n<sub>eff</sub> − λ / Λ', 'Grating coupler angle (period Λ)']
    ],
    'sp-mod': [
      ['Δφ = 2π · Δn · L / λ', 'Phase shift from an index change'],
      ['V<sub>π</sub> = (V<sub>π</sub>L) / L', 'e.g. 2 V·cm / 0.3 cm ≈ 6.7 V'],
      ['ER = 10 log<sub>10</sub>(P<sub>1</sub> / P<sub>0</sub>)', 'Extinction ratio'],
      ['E<sub>bit</sub> ≈ C · V² / 4', 'Energy per bit for a ring (capacitive) modulator']
    ],
    'sp-det': [
      ['I<sub>ph</sub> = R · P<sub>opt</sub>', 'Photocurrent'],
      ['R = η · q · λ / (h · c) ≈ η · λ[µm] / 1.24', '≈ 1.05 A/W at 1310 nm for η = 1'],
      ['f<sub>3dB</sub> ≈ 1 / (2π R<sub>L</sub> C)', 'RC limit of the diode + TIA'],
      ['SNR = I<sub>sig</sub>² / (i<sub>th</sub>² + i<sub>shot</sub>² + i<sub>RIN</sub>²)', 'Noise sets sensitivity']
    ],
    'sp-laser': [
      ['P<sub>out</sub> = η<sub>d</sub> · (hν/q) · (I − I<sub>th</sub>)', 'L–I curve above threshold'],
      ['I<sub>th</sub>(T) = I<sub>0</sub> · exp(T / T<sub>0</sub>)', 'Threshold rises with temperature'],
      ['λ<sub>B</sub> = 2 · n<sub>eff</sub> · Λ', 'DFB Bragg wavelength'],
      ['η<sub>WPE</sub> = P<sub>opt</sub> / (I · V)', 'Wall-plug efficiency']
    ],
    'sp-pdk': [
      ['Δλ ≈ (∂λ/∂w) · Δw', '~1 nm shift per nm of width'],
      ['P<sub>tune</sub> = Δλ / (tuning efficiency)', 'e.g. 1 nm / (0.25 nm/mW) = 4 mW'],
      ['Yield = Π yield<sub>i</sub>', 'Each step multiplies']
    ],
    'fo-fiber': [
      ['NA = √(n<sub>core</sub>² − n<sub>clad</sub>²)', 'Acceptance; SMF ≈ 0.14'],
      ['V = 2π · a · NA / λ < 2.405', 'Single-mode condition'],
      ['λ<sub>c</sub> = 2π · a · NA / 2.405', 'Cut-off wavelength (~1260 nm for G.652)']
    ],
    'fo-loss': [
      ['α<sub>R</sub> ∝ 1 / λ⁴', 'Rayleigh scattering'],
      ['D(λ) = (S<sub>0</sub>/4)(λ − λ<sub>0</sub>⁴/λ³)', 'G.652 dispersion, S₀ ≈ 0.092 ps/(nm²·km)'],
      ['Δτ = |D| · L · Δλ', 'Pulse spread'],
      ['UI = 1 / baud rate', '113 GBd → 8.8 ps']
    ],
    'fo-connect': [
      ['RL = −10 log<sub>10</sub>(P<sub>refl</sub> / P<sub>in</sub>)', 'Return loss (APC > 60 dB)'],
      ['R = ((n<sub>1</sub> − n<sub>2</sub>) / (n<sub>1</sub> + n<sub>2</sub>))²', 'Fresnel reflection: glass–air ≈ 3.4 % (−14.7 dB)'],
      ['IL<sub>total</sub> = Σ IL<sub>connector</sub>', 'Every mated pair adds loss']
    ],
    'fo-cabling': [
      ['N<sub>links</sub> = N<sub>GPU</sub> × BW<sub>GPU</sub> / BW<sub>lane</sub>', 'Leaf-level links'],
      ['N<sub>fibers</sub> = 2 × N<sub>links</sub> × (1 + tiers)', 'Tx + Rx, per tier'],
      ['Bend radius ≥ ~10 × cable diameter', 'Typical installation rule']
    ],
    'fo-iface': [
      ['Δf = c · Δλ / λ²', '1 nm at 1310 nm ≈ 175 GHz: how far a laser is off nominal, in frequency'],
      ['bit rate = baud × bits/symbol', 'PAM4: 113 GBd × 2 ≈ 226 Gb/s line rate'],
      ['N<sub>fiber</sub> = 2 × N<sub>lanes</sub>', 'One wavelength, one lane per fiber (TX + RX)'],
      ['Δλ<sub>worst</sub> ≈ μ ± σ·√(2 ln N)', 'Expected worst laser of N units from a spread σ']
    ],
    'sp-budget': [
      ['Budget = P<sub>tx</sub> − S<sub>rx</sub>', 'Available dB'],
      ['Loss = α·L + N<sub>c</sub>·L<sub>c</sub> + penalties', 'Channel loss'],
      ['Margin = Budget − Loss ≥ 1–3 dB', 'Design target'],
      ['P[dBm] = 10 log<sub>10</sub>(P / 1 mW)', 'Absolute power']
    ],
    'sp-system': [
      ['E<sub>bit</sub> = P / data rate', 'pJ/bit: W ÷ Tb/s'],
      ['Shoreline density = BW / edge length', 'Tb/s per mm of chip edge'],
      ['P<sub>switch optics</sub> = E<sub>bit</sub> × total BW', 'e.g. 5 pJ/b × 102.4 Tb/s ≈ 512 W']
    ],
    'sp-test': [
      ['BER = errors / bits', 'Pre-FEC and post-FEC'],
      ['OMA = P<sub>1</sub> − P<sub>0</sub>', 'Optical modulation amplitude'],
      ['z = c · t / (2 n<sub>g</sub>)', 'OTDR: distance from round-trip time']
    ],
    'apx-formulas': [
      ['E = hc / λ', 'Photon energy'],
      ['dBm = 10 log<sub>10</sub>(P / 1 mW)', 'Power in dBm'],
      ['Margin = P<sub>tx</sub> − S<sub>rx</sub> − losses', 'Link budget']
    ],
    'apx-standards': [
      ['IL<sub>max</sub>(DR) ≈ 3 dB, (FR) ≈ 4 dB', 'IEEE channel insertion-loss allocations'],
      ['RL<sub>APC</sub> > 60 dB', 'Connector return loss'],
      ['FIT = failures / 10⁹ device-hours', 'Reliability unit (GR-468)']
    ],
    'apx-bands': [
      ['f = c / λ', '1310 nm ≈ 229 THz'],
      ['E = hc / λ', '1310 nm photon ≈ 0.95 eV'],
      ['λ<sub>laser</sub> = λ<sub>nom</sub> ± Δλ<sub>spec</sub>', 'Every CPO laser shares one nominal λ inside a spec window']
    ],
    'apx-materials': [
      ['n<sub>Si</sub> ≈ 3.48, n<sub>SiO₂</sub> ≈ 1.44', 'High contrast → tight confinement'],
      ['λ<sub>g</sub> = 1.24 / E<sub>g</sub>[eV] µm', 'Absorption edge: Si 1.1 µm, Ge ~1.6 µm'],
      ['Δn = (dn/dT) · ΔT', 'Thermo-optic shift']
    ]
  },
  'gpu-course': {
    'gp-server': [
      ['BW<sub>NVLink</sub> : BW<sub>C2C</sub> : BW<sub>NIC</sub> = 1.8 : 0.9 : 0.1 TB/s', 'The three roads out of a GPU'],
      ['t = size / BW + latency', 'Time to move data on any of them'],
      ['P<sub>tray</sub> = Σ P<sub>GPU</sub> + Σ P<sub>CPU</sub> + P<sub>NIC</sub> + P<sub>misc</sub>', 'Tray power']
    ],
    'gp-package': [
      ['BW<sub>HBM</sub> = N<sub>stacks</sub> × BW<sub>stack</sub>', '8 × ~1 TB/s ≈ 8 TB/s'],
      ['E<sub>move</sub> ∝ distance', 'Why memory sits millimetres from the dies'],
      ['Y = e<sup>−D₀A</sup>', 'Why two reticle-size dies instead of one giant die']
    ],
    'gp-hbm': [
      ['BW<sub>stack</sub> = width × rate<sub>pin</sub> / 8', '1,024 bits × ~8 Gb/s / 8 ≈ 1 TB/s'],
      ['t<sub>access</sub> ≈ t<sub>RCD</sub> + t<sub>CL</sub> + t<sub>on-chip</sub>', 'Open row + column read + trip across the die'],
      ['efficiency = useful bytes / bytes transferred', 'Random small reads waste bandwidth']
    ],
    'gp-die': [
      ['t<sub>avg</sub> = h<sub>L1</sub>t<sub>L1</sub> + (1−h<sub>L1</sub>)[h<sub>L2</sub>t<sub>L2</sub> + (1−h<sub>L2</sub>)t<sub>HBM</sub>]', 'Average memory access time with hit rates h'],
      ['cycles = t × f<sub>clk</sub>', '600 ns at 2 GHz = 1,200 cycles'],
      ['FLOPS = N<sub>SM</sub> × FLOP/clk/SM × f', 'Peak compute']
    ],
    'gp-sm': [
      ['issue rate = 4 instr/clk per SM', 'One per partition'],
      ['threads<sub>max</sub> = 64 warps × 32 = 2,048', 'Resident per SM'],
      ['occupancy = active warps / 64', 'Limited by registers and shared memory per block']
    ],
    'gp-warp': [
      ['bytes in flight = latency × bandwidth', 'Little\'s law: 600 ns × 8 TB/s ≈ 4.8 MB'],
      ['warps needed ≈ latency / work per warp between loads', 'To keep a scheduler busy'],
      ['same law: 5 µs × 100 GB/s = 500 KB', 'In flight to fill one 800G port']
    ],
    'gp-tensor': [
      ['FLOPs = 2 M N K', 'One GEMM'],
      ['AI = 2MNK / [bytes(A) + bytes(B) + bytes(C)]', 'Arithmetic intensity'],
      ['ridge = FLOPS<sub>peak</sub> / BW<sub>HBM</sub> ≈ 560 FLOP/B', 'Below it: memory-bound (FP8, est.)']
    ],
    'gp-ladder': [
      ['t = latency + size / BW', 'Cost of a transfer at any rung'],
      ['size<sub>½</sub> = latency × BW', 'Message size where latency and bandwidth cost the same'],
      ['5 µs × 100 GB/s = 500 KB', 'Below ~500 KB, fabric latency dominates']
    ],
    'gp-journey': [
      ['T<sub>answer</sub> = RTT + queue + T<sub>prefill</sub> + T<sub>KV</sub> + (n<sub>out</sub> − 1) × TPOT', 'End-to-end'],
      ['TTFT = RTT + queue + T<sub>prefill</sub> + T<sub>KV</sub>', 'First token'],
      ['T<sub>KV</sub> = bytes<sub>KV</sub> / BW<sub>link</sub>', 'Disaggregated hand-off']
    ],
    'gp-tokens': [
      ['n<sub>tokens</sub> ≈ characters / 4', 'English rule of thumb'],
      ['x = E[token_id] ∈ ℝ<sup>d</sup>', 'Embedding lookup'],
      ['bytes<sub>embed</sub> = V × d × bytes', 'Embedding table size (vocabulary V)']
    ],
    'gp-layer': [
      ['Attn(Q,K,V) = softmax(QKᵀ / √d<sub>k</sub>) V', 'Attention'],
      ['FLOPs/token ≈ 2 × params', 'Matrix multiplies dominate'],
      ['all-reduces per step = 2 × layers', 'With tensor parallelism']
    ],
    'gp-prefill': [
      ['T<sub>prefill</sub> ≈ 2 N<sub>params</sub> n<sub>prompt</sub> / (FLOPS × MFU)', 'Compute-bound'],
      ['T<sub>decode step</sub> ≈ (bytes<sub>weights</sub> + bytes<sub>KV</sub>) / BW<sub>HBM</sub>', 'Memory-bound'],
      ['AI<sub>prefill</sub> ∝ n<sub>prompt</sub>,  AI<sub>decode</sub> ∝ batch', 'Why the bottlenecks differ']
    ],
    'gp-kv': [
      ['KV/token = 2 × L × h<sub>kv</sub> × d<sub>head</sub> × bytes', '2 = keys and values'],
      ['KV/seq = KV/token × context', 'Per conversation'],
      ['users<sub>max</sub> = (HBM − weights) / KV/seq', 'Capacity limit']
    ],
    'gp-decode': [
      ['TPOT = max[(W + KV) / BW<sub>eff</sub>, 2 N<sub>act</sub> B / FLOPS<sub>eff</sub>]', 'Memory vs compute'],
      ['tokens/s per user = 1 / TPOT', 'What one user sees'],
      ['tokens/s total = B / TPOT', 'What the GPU group delivers']
    ],
    'gp-sample': [
      ['p<sub>i</sub> = e<sup>z<sub>i</sub>/T</sup> / Σ<sub>j</sub> e<sup>z<sub>j</sub>/T</sup>', 'Softmax with temperature T'],
      ['top-p: smallest set with Σ p<sub>i</sub> ≥ p', 'Nucleus sampling'],
      ['logits = h W<sub>out</sub> ∈ ℝ<sup>V</sup>', 'One score per vocabulary token']
    ],
    'gp-batch': [
      ['throughput = B / TPOT(B)', 'Grows with batch until compute-bound'],
      ['TPOT(B) ≈ (W + B·KV) / BW', 'Each user slows slightly as B grows'],
      ['tokens/s/W = throughput / P<sub>GPU</sub>', 'Efficiency metric']
    ],
    'gp-parallel': [
      ['T<sub>all-reduce</sub> ≈ 2(N−1)/N · S/BW + 2(N−1)α', 'Ring all-reduce'],
      ['bytes<sub>a2a</sub> = tokens × d × top-k × bytes', 'MoE all-to-all per leg'],
      ['bubble = (stages − 1) / (microbatches + stages − 1)', 'Pipeline idle fraction']
    ],
    'gp-net': [
      ['T<sub>KV</sub> = n<sub>prompt</sub> × KV/token / (BW × η) + hops × t<sub>hop</sub>', 'KV cache transfer'],
      ['T<sub>a2a</sub> = bytes<sub>a2a</sub> / BW + α', 'One all-to-all leg'],
      ['800 Gb/s = 100 GB/s', 'Per GPU NIC port']
    ],
    'gp-budget': [
      ['TPOT = T<sub>compute</sub> + L × n<sub>coll</sub> × (α + Δ<sub>slow</sub>)', 'Communication paid every token'],
      ['80 layers × 2 × 6 µs ≈ 1 ms', 'Microseconds become milliseconds'],
      ['T<sub>answer</sub> = TTFT + (n<sub>out</sub> − 1) TPOT', 'Total time']
    ],
    'gp-impact': [
      ['tokens/s/MW = tokens/s ÷ (P<sub>GPU</sub> + P<sub>network</sub> + …)', 'Network watts compete with GPU watts'],
      ['P<sub>optics</sub> = E<sub>bit</sub> × BW', 'CPO lowers E<sub>bit</sub>'],
      ['p99 TPOT ≈ TPOT + tail of slowest message', 'Tail latency becomes user-visible']
    ],
    'apx-gpunum': [
      ['cycles = ns × GHz', 'Convert latency to clock cycles'],
      ['1 B = 8 b,  800 Gb/s = 100 GB/s', 'Bits vs bytes'],
      ['BDP = BW × RTT', 'Bytes in flight']
    ],
    'apx-infmath': [
      ['W = params × bytes', 'Weight memory'],
      ['FLOPs<sub>prefill</sub> ≈ 2 N n<sub>prompt</sub>', 'Prefill work'],
      ['TPOT ≈ W / (N<sub>GPU</sub> BW η) + 2L α', 'Decode step incl. TP latency']
    ],
    'apx-train': [
      ['FLOPs<sub>train</sub> ≈ 6 N D', 'Parameters N, tokens D'],
      ['T<sub>step</sub> = T<sub>comp</sub> + T<sub>comm</sub> − T<sub>overlap</sub>', 'Training step'],
      ['bytes<sub>grad AR</sub> ≈ 2 × N × bytes per GPU', 'Ring all-reduce traffic per step']
    ],
    'apx-cuda': [
      ['blocks = ⌈work / block size⌉', 'Grid size'],
      ['T<sub>launch</sub> × kernels per step', 'Launch overhead (CUDA graphs reduce it)'],
      ['T<sub>visible</sub> = T<sub>comm</sub> − T<sub>overlap</sub>', 'Only un-hidden communication costs time']
    ]
  },

  factory: {
    factory: [
      ['P<sub>IT</sub> = N<sub>GPU</sub> × P<sub>GPU</sub> × k<sub>overhead</sub>', 'IT power: GPUs plus CPUs, memory, network and fans (k ≈ 1.3–1.6)'],
      ['PUE = P<sub>facility</sub> / P<sub>IT</sub>', 'Power usage effectiveness; liquid-cooled sites ≈ 1.1–1.3'],
      ['E<sub>year</sub> = P × 8,760 h', 'Annual energy; 100 MW ≈ 876 GWh/year'],
      ['efficiency = tokens/s ÷ W', 'The factory\'s output per watt (tokens per joule)']
    ],
    fabric: [
      ['N<sub>hosts,2-tier</sub> = k² / 2', 'Max non-blocking hosts in a leaf–spine with switch radix k'],
      ['N<sub>hosts,3-tier</sub> = k³ / 4', 'Max hosts in a three-tier fat tree'],
      ['oversubscription = BW<sub>down</sub> / BW<sub>up</sub>', '1:1 = non-blocking; AI back-end fabrics aim for 1:1'],
      ['hops = leaf → spine → leaf = 3 switches', 'Any GPU to any GPU in a 2-tier fabric']
    ],
    rack: [
      ['BW<sub>NVLink,rack</sub> = 72 × 1.8 TB/s ≈ 130 TB/s', 'Total GPU-to-GPU bandwidth in an NVL72 rack'],
      ['P<sub>rack</sub> = Σ P<sub>trays</sub> + P<sub>NVSwitch</sub> + P<sub>aux</sub>', 'Rack power, on the order of 120 kW'],
      ['IL<sub>copper</sub>(dB) ≈ α(f) × L', 'Copper loss grows with frequency and length, which is why copper stays inside the rack']
    ],
    tray: [
      ['BW<sub>scale-up</sub> / BW<sub>scale-out</sub> = 14.4 Tb/s ÷ 0.8 Tb/s = 18', 'NVLink per GPU vs one 800G network port'],
      ['P<sub>tray</sub> = 2 × P<sub>superchip</sub> + P<sub>NICs</sub> + P<sub>misc</sub>', 'One compute tray\'s power budget'],
      ['I = P / V', 'At 54 V, a 6 kW tray draws ≈ 110 A from the busbar']
    ],
    gpu: [
      ['BW<sub>HBM</sub> = stacks × bus width × data rate / 8', 'Memory bandwidth in bytes/s'],
      ['AI = FLOPs / bytes moved', 'Arithmetic intensity of a kernel'],
      ['Perf = min(Peak<sub>FLOPS</sub>, BW<sub>mem</sub> × AI)', 'Roofline: compute-bound or memory-bound']
    ],
    die: [
      ['Y = e<sup>−D₀·A</sup>', 'Poisson die yield: defect density D₀, die area A (big dies yield less)'],
      ['DPW ≈ π(d/2)²/A − πd/√(2A)', 'Dies per wafer of diameter d'],
      ['cost per good die = wafer cost / (DPW × Y)', 'Why huge dies are expensive and why chiplets help']
    ],
    sm: [
      ['FLOPS<sub>peak</sub> = N<sub>SM</sub> × ops/clk/SM × f<sub>clk</sub>', 'Peak throughput of the whole GPU'],
      ['1 FMA = 2 FLOPs', 'Multiply-add counts as two operations'],
      ['occupancy = active warps / max warps', 'How well the SM hides memory latency']
    ],
    tensor: [
      ['C<sub>ij</sub> = Σ<sub>k</sub> A<sub>ik</sub> · B<sub>kj</sub>', 'Each output = row × column, summed'],
      ['FLOPs<sub>GEMM</sub> = 2 · M · N · K', 'Work of an (M×K)·(K×N) matrix multiply'],
      ['FLOPs<sub>train</sub> ≈ 6 · N<sub>params</sub> · N<sub>tokens</sub>', 'Rule of thumb for training a transformer']
    ],
    gates: [
      ['S = A ⊕ B ⊕ C<sub>in</sub>', 'Sum bit of a full adder'],
      ['C<sub>out</sub> = A·B + C<sub>in</sub>·(A ⊕ B)', 'Carry bit to the next column'],
      ['t<sub>ripple</sub> = n × t<sub>carry</sub>', 'Ripple-carry delay grows with word width n']
    ],
    cmos: [
      ['P<sub>dyn</sub> = α · C · V² · f', 'Switching power: activity × capacitance × voltage² × clock'],
      ['P<sub>leak</sub> = V · I<sub>leak</sub>', 'Static leakage power'],
      ['t<sub>d</sub> ∝ C · V / I<sub>on</sub>', 'Gate delay; why lower V saves power but slows the gate']
    ],
    transistor: [
      ['I<sub>D,sat</sub> ≈ ½ μ C<sub>ox</sub> (W/L)(V<sub>GS</sub> − V<sub>th</sub>)²', 'Classic MOSFET on-current (long-channel model)'],
      ['SS ≥ (kT/q)·ln10 ≈ 60 mV/decade', 'Sub-threshold swing limit at room temperature'],
      ['I<sub>on</sub> / I<sub>off</sub>', 'Switch quality: high current on, tiny leakage off']
    ],
    networks: [
      ['N<sub>links</sub> ≈ N<sub>GPU</sub> × tiers', 'Optical links in a non-blocking fat tree (one port per GPU)'],
      ['N<sub>optics</sub> = 2 × N<sub>links</sub> (pluggables)', 'Each link has a transceiver at both ends'],
      ['BW<sub>bisection</sub> = N/2 × R<sub>link</sub>', 'Capacity across the middle of the network']
    ],
    journey: [
      ['t = t<sub>ser</sub> + t<sub>prop</sub> + t<sub>switch</sub> + t<sub>queue</sub>', 'End-to-end latency'],
      ['t<sub>ser</sub> = bits / rate', '4 KB at 800 Gb/s ≈ 41 ns'],
      ['t<sub>prop</sub> = L · n / c ≈ 5 ns/m', 'Propagation in fiber (n ≈ 1.47)']
    ],
    savings: [
      ['E<sub>bit</sub> = P / R  (1 W per Tb/s = 1 pJ/bit)', 'Energy per bit'],
      ['ΔP = N<sub>ports</sub> × (P<sub>pluggable</sub> − P<sub>CPO</sub>)', 'Power saved by CPO switches'],
      ['ΔE<sub>year</sub> = ΔP × PUE × 8,760 h', 'Facility energy saved per year']
    ],
    scale: [
      ['E<sub>bit</sub> ∝ distance', 'Moving data farther costs more energy: on-chip ≪ package ≪ board ≪ fiber'],
      ['t<sub>prop</sub> = L / v', 'Delay scales with length at every level'],
      ['size ratio factory : transistor ≈ 10<sup>10</sup>', '~500 m down to ~50 nm']
    ],
    'apx-factory': [
      ['PUE = P<sub>facility</sub> / P<sub>IT</sub>', 'Cooling and conversion overhead'],
      ['Q = ṁ · c<sub>p</sub> · ΔT', 'Coolant flow needed to carry away the heat'],
      ['λ<sub>sys</sub> = Σ λ<sub>i</sub>, MTBF = 1/λ<sub>sys</sub>', 'Why failures become frequent at huge scale'],
      ['cost<sub>energy</sub> = P × PUE × hours × price', 'Electricity bill']
    ],
    'apx-topology': [
      ['k² / 2 (2-tier), k³ / 4 (3-tier)', 'Max hosts for radix-k switches'],
      ['N<sub>switch,2-tier</sub> = k leaves + k/2 spines', 'Switches for a full 2-tier fat tree'],
      ['BW<sub>bisection</sub> = N/2 × R', 'Full bisection bandwidth'],
      ['oversub = BW<sub>down</sub>/BW<sub>up</sub>', 'Blocking ratio per tier']
    ],
    'apx-gpu': [
      ['Perf = min(Peak, BW × AI)', 'Roofline model'],
      ['concurrency = latency × throughput', 'Little\'s law: why GPUs need thousands of threads in flight'],
      ['mem<sub>train</sub> ≈ 16 B × N<sub>params</sub>', 'Mixed-precision Adam: weights, gradients, optimizer states']
    ],
    'apx-traffic': [
      ['T<sub>ring AR</sub> ≈ 2(N−1)/N · S/B + 2(N−1)·α', 'Ring all-reduce time: size S, bandwidth B, per-step latency α'],
      ['T<sub>step</sub> = T<sub>comp</sub> + T<sub>comm</sub> − T<sub>overlap</sub>', 'Communication only costs what doesn\'t hide behind compute'],
      ['T<sub>job</sub> = max over all GPUs', 'Synchronous training waits for the slowest link']
    ]
  },

  'cpo-course': {
    'cs-fabric': [
      ['BW<sub>switch</sub> = N<sub>ports</sub> × R<sub>port</sub> = 144 × 800G ≈ 115 Tb/s', 'Total switching capacity'],
      ['pps = R / (8 × (L + 20 B))', 'Packet rate (20 B = preamble + inter-frame gap)'],
      ['k² / 2', 'Hosts reachable by a 2-tier fabric of radix-k switches']
    ],
    'cs-why': [
      ['IL<sub>trace</sub>(dB) = α(f) × L', 'Electrical loss grows with distance and frequency'],
      ['E<sub>bit</sub> = P / R', 'Energy per bit'],
      ['P<sub>pluggable</sub> = P<sub>long SerDes</sub> + P<sub>DSP</sub> + P<sub>optics</sub>', 'What CPO removes: the long trace driver and the DSP']
    ],
    'cs-chassis': [
      ['P<sub>box</sub> = P<sub>ASIC</sub> + P<sub>OE</sub> + P<sub>ELS</sub> + P<sub>fans/pumps</sub> + P<sub>conv loss</sub>', 'Switch power budget'],
      ['P<sub>conv loss</sub> = P<sub>out</sub>(1/η − 1)', 'Power-conversion losses'],
      ['Q = ṁ c<sub>p</sub> ΔT', 'Coolant flow for the heat load']
    ],
    'cs-package': [
      ['BW density = lanes × R<sub>lane</sub> / edge length', 'Shoreline density (Tb/s per mm of die edge)'],
      ['N<sub>OE</sub> = BW<sub>total</sub> / BW<sub>per OE</sub>', 'Number of optical engines'],
      ['Y<sub>pkg</sub> = Y<sub>OE</sub><sup>N</sup> × Y<sub>ASIC</sub> × Y<sub>assy</sub>', 'Package yield']
    ],
    'cs-asic': [
      ['B ≥ RTT × C', 'Buffer to cover one round trip at line rate'],
      ['t<sub>queue</sub> = Q / C', 'Queueing delay: queue size ÷ output rate'],
      ['ρ = λ / μ', 'Port utilisation; queues explode as ρ → 1']
    ],
    'cs-serdes': [
      ['R<sub>b</sub> = R<sub>s</sub> × log₂M', 'PAM4: M = 4 → 2 bits per symbol'],
      ['R<sub>s</sub> = 212.5 Gb/s ÷ 2 ≈ 106 GBd', '200G-class lane (incl. FEC overhead)'],
      ['f<sub>Nyquist</sub> = R<sub>s</sub> / 2 ≈ 53 GHz', 'Frequency that sets the channel loss spec'],
      ['eye<sub>PAM4</sub> = eye<sub>NRZ</sub> / 3  (−9.5 dB)', 'SNR cost of 4 levels']
    ],
    'cs-oe': [
      ['P<sub>OE</sub> = P<sub>drivers</sub> + P<sub>TIAs</sub> + P<sub>heaters</sub> + P<sub>ctrl</sub>', 'Optical engine power'],
      ['P<sub>drive</sub> ≈ ¼ C V² R<sub>b</sub>', 'Driving a capacitive modulator with random data'],
      ['E<sub>bit,OE</sub> = P<sub>OE</sub> / BW<sub>OE</sub>', 'Engine energy per bit']
    ],
    'cs-laser': [
      ['P<sub>out</sub> = η<sub>slope</sub> (I − I<sub>th</sub>)', 'Laser L-I curve'],
      ['WPE = P<sub>opt</sub> / (I · V)', 'Wall-plug efficiency'],
      ['P<sub>lane</sub>(dBm) = P<sub>laser</sub> − 10 log₁₀N − IL<sub>split</sub>', 'Power per lane when one laser feeds N lanes']
    ],
    'cs-mrm': [
      ['FSR = λ² / (n<sub>g</sub> L)', 'Spacing between ring resonances (L = circumference)'],
      ['Q = λ / Δλ<sub>FWHM</sub>', 'Sharpness of the resonance'],
      ['Δλ = λ · Δn<sub>eff</sub> / n<sub>g</sub>', 'Resonance shift from the data voltage'],
      ['ER = 10 log₁₀(P₁ / P₀)', 'Extinction ratio of the modulated light']
    ],
    'cs-ringlock': [
      ['Δλ / ΔT ≈ 0.07–0.08 nm/K', 'Thermal drift of a silicon ring'],
      ['P<sub>heater</sub> = Δλ / η<sub>tune</sub>', 'Heater power for a shift (η<sub>tune</sub> in nm/mW)'],
      ['f<sub>loop</sub> ≫ f<sub>disturbance</sub>', 'Lock loop must be faster than the thermal changes']
    ],
    'cs-fiber': [
      ['P<sub>lane</sub> = P<sub>laser</sub> − 10 log₁₀(N<sub>split</sub>) − IL<sub>split</sub>', 'One laser shared by N lanes'],
      ['Δλ<sub>tune</sub> ≥ Δλ<sub>fab</sub> + (dλ/dT)·ΔT + Δλ<sub>laser</sub>', 'Ring heater range must also cover laser-to-laser spread'],
      ['P<sub>lane,min</sub> = P<sub>lane,nom</sub> − ΔP<sub>laser</sub> − ΔP<sub>imbalance</sub>', 'Close the budget with the weakest laser and splitter port']
    ],
    'cs-rx': [
      ['I<sub>ph</sub> = ℜ · P<sub>in</sub>', 'Photocurrent (ℜ ≈ 0.8–1 A/W for Ge)'],
      ['V<sub>out</sub> = I<sub>ph</sub> · Z<sub>TIA</sub>', 'TIA turns current into voltage'],
      ['i²<sub>n,th</sub> = 4kTB / R', 'Thermal noise current'],
      ['SNR = I²<sub>ph</sub> / Σ i²<sub>n</sub>', 'Signal-to-noise at the decision point']
    ],
    'cs-lane': [
      ['P<sub>rx</sub> = P<sub>laser</sub> − Σ IL<sub>i</sub>', 'Light remaining at the detector'],
      ['E<sub>bit,link</sub> = Σ P<sub>i</sub> / R', 'Every block in the chain adds energy per bit'],
      ['BER<sub>post</sub> = f(BER<sub>pre</sub>, FEC)', 'FEC turns ~1e-5 into effectively error-free']
    ],
    'cs-budget': [
      ['P(dBm) = 10 log₁₀(P / 1 mW)', '0 dBm = 1 mW; −3 dB = half'],
      ['P<sub>rx</sub> = P<sub>laser</sub> − Σ IL<sub>i</sub>', 'Losses simply subtract in dB'],
      ['Margin = P<sub>rx</sub> − S<sub>rx</sub> − Σ penalties', 'Must stay ≥ the guardband at end of life']
    ],
    'cs-power': [
      ['E<sub>bit</sub> = P / R', '1 W per Tb/s = 1 pJ/bit'],
      ['P<sub>optics</sub> = N<sub>ports</sub> × R<sub>port</sub> × E<sub>bit</sub>', 'Optics power of the whole switch'],
      ['ratio = E<sub>pluggable</sub> / E<sub>CPO</sub>', 'Headline CPO improvement factor']
    ],
    'cs-loops': [
      ['u = K<sub>p</sub>e + K<sub>i</sub>∫e dt', 'PI controller'],
      ['f<sub>s</sub> ≥ 10 × f<sub>BW</sub>', 'Sample rate vs loop bandwidth'],
      ['headroom = (u<sub>max</sub> − u) / u<sub>max</sub>', 'Actuator headroom: the telemetry to trend']
    ],
    'cs-job': [
      ['σ<sub>total</sub> = √(Σ σ<sub>i</sub>²)', 'RSS budget for independent variations'],
      ['worst case = Σ |Δ<sub>i</sub>|', 'Worst-case stack-up'],
      ['A = MTBF / (MTBF + MTTR)', 'Availability'],
      ['margin = capability − requirement', 'Every budget you own']
    ],
    'apx-photonics': [
      ['f = c / λ', '1310 nm ≈ 229 THz'],
      ['E<sub>ph</sub> = h c / λ', '≈ 0.95 eV at 1310 nm'],
      ['dB = 10 log₁₀(P₂/P₁)', 'Power ratio in decibels'],
      ['n = c / v', 'Refractive index']
    ],
    'apx-si': [
      ['BER<sub>NRZ</sub> = ½ erfc(Q / √2)', 'Q = 7 ≈ 1e-12'],
      ['Q = (μ₁ − μ₀) / (σ₁ + σ₀)', 'Eye opening vs noise'],
      ['RS(544,514): corrects 15 symbols / codeword', 'KP4 FEC; pre-FEC BER limit ≈ 2.4e-4']
    ],
    'apx-ppt': [
      ['I = P / V', '600 W at 0.75 V = 800 A'],
      ['V<sub>drop</sub> = I · R', '0.1 mΩ at 800 A = 80 mV'],
      ['T<sub>j</sub> = T<sub>coolant</sub> + P · Σθ', 'Junction temperature'],
      ['ε = Δα · ΔT', 'Thermal mismatch strain']
    ],
    'apx-rel': [
      ['FIT = failures per 10⁹ device-hours', '100 FIT ≈ 1 failure per 1,140 device-years'],
      ['R(t) = e<sup>−λt</sup>', 'Constant failure rate'],
      ['AF = exp[(E<sub>a</sub>/k)(1/T<sub>use</sub> − 1/T<sub>stress</sub>)]', 'Arrhenius acceleration']
    ],
    'apx-cheat': [
      ['P(dBm) = 10 log₁₀(P/1 mW)', 'Optical power'],
      ['E<sub>bit</sub> = P / R', 'Energy per bit'],
      ['T<sub>j</sub> = T<sub>c</sub> + P·θ', 'Thermal'],
      ['R<sub>b</sub> = R<sub>s</sub> log₂M', 'Line rate']
    ]
  },

  'thermal-course': {
    'th-map': [
      ['q″ = P / A', 'Heat flux (W/cm²); hot spots can be several × average'],
      ['P<sub>total</sub> = Σ P<sub>i</sub>', 'All electrical power ends up as heat'],
      ['P = V · I', 'Electrical power in = heat out']
    ],
    'th-modes': [
      ['q = k A ΔT / L', 'Conduction (Fourier)'],
      ['q = h A ΔT', 'Convection (Newton)'],
      ['q = ε σ A (T₁⁴ − T₂⁴)', 'Radiation (Stefan–Boltzmann), σ = 5.67e-8 W/m²K⁴']
    ],
    'th-network': [
      ['ΔT = P · θ', 'Ohm\'s law for heat'],
      ['θ<sub>cond</sub> = L / (k A)', 'Conduction resistance of a layer'],
      ['T<sub>j</sub> = T<sub>coolant</sub> + P · Σθ<sub>i</sub>', 'Series stack'],
      ['1/θ<sub>tot</sub> = Σ 1/θ<sub>i</sub>', 'Parallel paths']
    ],
    'th-tim': [
      ['R″<sub>TIM</sub> = BLT / k + R″<sub>c1</sub> + R″<sub>c2</sub>', 'Bulk + contact resistances (K·cm²/W)'],
      ['θ<sub>TIM</sub> = R″<sub>TIM</sub> / A', 'Per-area resistance divided by area'],
      ['ΔT<sub>TIM</sub> = q″ · R″<sub>TIM</sub>', 'Temperature drop across the TIM']
    ],
    'th-spread': [
      ['θ<sub>sp</sub> ≈ 1 / (4 k a)', 'Spreading from a small disk of radius a into a large block'],
      ['ΔT<sub>hot spot</sub> = q″<sub>local</sub> · R″', 'Hot spots see the local flux, not the average'],
      ['k<sub>eff,VC</sub> ≫ k<sub>Cu</sub>', 'Vapor chambers spread heat better than solid copper']
    ],
    'th-coldplate': [
      ['θ<sub>conv</sub> = 1 / (h A<sub>eff</sub>)', 'Convection resistance'],
      ['A<sub>eff</sub> = A<sub>base</sub> + η<sub>fin</sub> A<sub>fins</sub>', 'Fins multiply area'],
      ['η<sub>fin</sub> = tanh(mL) / (mL), m = √(hP/(kA<sub>c</sub>))', 'Fin efficiency'],
      ['h = Nu · k / D<sub>h</sub>', 'Heat-transfer coefficient from Nusselt number']
    ],
    'th-loop': [
      ['Q = ṁ c<sub>p</sub> ΔT', 'Energy balance of every stage'],
      ['ṁ = ρ V̇', 'Mass flow from volume flow'],
      ['P<sub>pump</sub> = ΔP · V̇ / η', 'Pump power']
    ],
    'th-crosstalk': [
      ['ΔT<sub>ring</sub> = θ<sub>c</sub> · ΔP<sub>ASIC</sub>', 'Thermal coupling from ASIC to ring'],
      ['Δλ = (dλ/dT) · ΔT ≈ 0.08 nm/K · ΔT', 'Resonance drift'],
      ['P<sub>heater,max</sub> ≥ Δλ<sub>worst</sub> / η<sub>tune</sub>', 'Heater headroom must cover the worst case']
    ],
    'th-transient': [
      ['τ = R<sub>th</sub> · C<sub>th</sub>', 'Thermal time constant'],
      ['C<sub>th</sub> = m · c<sub>p</sub>', 'Heat capacity of a layer'],
      ['T(t) = T₀ + P R (1 − e<sup>−t/τ</sup>)', 'Response to a power step']
    ],
    'th-laser': [
      ['I<sub>th</sub>(T) = I₀ · e<sup>T/T₀</sup>', 'Threshold rises with temperature'],
      ['Δλ ≈ 0.1 nm/K', 'DFB laser wavelength drift'],
      ['AF = exp[(E<sub>a</sub>/k)(1/T<sub>use</sub> − 1/T<sub>op</sub>)]', 'Hotter lasers age faster']
    ],
    'th-mech': [
      ['δ = α L ΔT', 'Free thermal expansion'],
      ['ε = Δα · ΔT', 'Mismatch strain between materials'],
      ['η = exp(−d² / w²)', 'Coupling vs lateral offset d (mode radius w)']
    ],
    'th-test': [
      ['θ = (T<sub>j</sub> − T<sub>ref</sub>) / P', 'Measured thermal resistance'],
      ['ΔV<sub>f</sub> = K · ΔT (K ≈ −2 mV/K)', 'Diode used as a thermometer (TSP)'],
      ['error = T<sub>model</sub> − T<sub>measured</sub>', 'Correlate until within a few °C']
    ],
    'th-calc-stack': [
      ['T<sub>j</sub> = T<sub>coolant</sub> + P (θ<sub>die</sub> + θ<sub>TIM1</sub> + θ<sub>lid</sub> + θ<sub>TIM2</sub> + θ<sub>CP</sub>)', 'The stack you are building'],
      ['θ = L / (k A)', 'Each conduction layer'],
      ['θ<sub>conv</sub> = 1 / (h A)', 'Cold-plate convection']
    ],
    'th-calc-flow': [
      ['ΔT<sub>coolant</sub> = Q / (ṁ c<sub>p</sub>)', 'Coolant temperature rise'],
      ['1 L/min of water ≈ 70 W/K', 'Handy rule of thumb'],
      ['T<sub>out</sub> = T<sub>in</sub> + ΔT', 'Outlet temperature']
    ],
    'th-calc-step': [
      ['ΔT<sub>ring</sub>(t) = θ<sub>c</sub> ΔP (1 − e<sup>−t/τ</sup>)', 'Ring temperature after a load step'],
      ['(dλ/dt)<sub>max</sub> = (dλ/dT) θ<sub>c</sub> ΔP / τ', 'Fastest drift the lock loop must track'],
      ['τ<sub>loop</sub> ≪ τ<sub>thermal</sub>', 'Loop must be much faster than the heat']
    ],
    'apx-thermo': [
      ['ΔU = Q − W', '1st law: energy is conserved'],
      ['COP = Q<sub>cold</sub> / W', 'Chiller coefficient of performance'],
      ['COP<sub>Carnot</sub> = T<sub>c</sub> / (T<sub>h</sub> − T<sub>c</sub>)', 'Ideal limit (kelvin)'],
      ['PUE = P<sub>facility</sub> / P<sub>IT</sub>', 'Data-center efficiency']
    ],
    'apx-props': [
      ['α<sub>th</sub> = k / (ρ c<sub>p</sub>)', 'Thermal diffusivity: how fast heat spreads'],
      ['Bi = h L / k', 'Biot number: is the part isothermal (Bi < 0.1)?'],
      ['δ = α<sub>CTE</sub> L ΔT', 'Expansion']
    ],
    'apx-fluids': [
      ['Re = ρ v D / μ', 'Laminar < ~2,300 < turbulent'],
      ['Nu = 0.023 Re<sup>0.8</sup> Pr<sup>0.4</sup>', 'Dittus–Boelter (turbulent, heating)'],
      ['ΔP = f (L/D) ρ v² / 2', 'Pressure drop (Darcy–Weisbach)'],
      ['Pr = μ c<sub>p</sub> / k', 'Water ≈ 7, air ≈ 0.7']
    ],
    'apx-thform': [
      ['q = k A ΔT / L,  q = h A ΔT', 'Conduction and convection'],
      ['T<sub>j</sub> = T<sub>coolant</sub> + P Σθ', 'Stack'],
      ['Q = ṁ c<sub>p</sub> ΔT', 'Fluid energy balance'],
      ['τ = R C', 'Transients']
    ]
  },

  'optics-mfg': {
    'om-flow': [
      ['Y<sub>line</sub> = Π Y<sub>step</sub>', 'Rolled yield through every step'],
      ['WIP = throughput × cycle time', 'Little\'s law for a factory'],
      ['cost per good unit = Σ cost / Y<sub>line</sub>', 'Yield losses multiply cost']
    ],
    'om-fab': [
      ['Y = e<sup>−D₀A</sup>', 'Defect-limited die yield'],
      ['IL<sub>wg</sub> = α (dB/cm) × L', 'Waveguide propagation loss'],
      ['Δn<sub>eff</sub> ↔ Δw, Δh', 'Width/thickness variation shifts every resonance']
    ],
    'om-wtest': [
      ['Y<sub>wafer</sub> = good dies / tested dies', 'Wafer yield'],
      ['escapes = (1 − Y)(1 − coverage)', 'Bad dies that slip through'],
      ['value of test = escapes avoided × downstream cost', 'Test early, where it is cheap']
    ],
    'om-bond': [
      ['density = 1 / p²', '9 µm pitch ≈ 12,000 connections/mm²'],
      ['C<sub>pad</sub> ↓ ⇒ P = ¼ C V² R<sub>b</sub> ↓', 'Short, small bonds cut drive power'],
      ['overlay error ≤ p / 4 (rule of thumb)', 'Alignment must be a fraction of the pitch']
    ],
    'om-fa': [
      ['η = exp(−d² / w²)', 'Lateral offset d, mode radius w'],
      ['IL(dB) ≈ 4.34 (d / w)²', 'Same, in dB'],
      ['η = exp[−(π n w θ / λ)²]', 'Angular tilt θ']
    ],
    'om-laser': [
      ['P = η<sub>d</sub> (I − I<sub>th</sub>)', 'L-I curve screened at test'],
      ['ΔI<sub>op</sub> / I<sub>op</sub> after burn-in', 'Screens infant mortality'],
      ['λ(T) = λ₀ + 0.1 nm/K · ΔT', 'Wavelength binning at temperature']
    ],
    'om-pkg': [
      ['Y<sub>pkg</sub> = Y<sub>OE</sub><sup>N</sup> × Y<sub>ASIC</sub> × Y<sub>assy</sub>', 'Yields multiply'],
      ['0.98<sup>16</sup> ≈ 72 %', 'Why known-good engines matter'],
      ['cost<sub>good</sub> = cost<sub>pkg</sub> / Y<sub>pkg</sub>', 'Each scrap throws away all good parts inside']
    ],
    'om-final': [
      ['t<sub>test</sub> = N<sub>lanes</sub> × t<sub>lane</sub> / parallelism', 'Test time per switch'],
      ['cost<sub>test</sub> = t<sub>test</sub> × tester rate', 'Test cost'],
      ['margin = measured − limit', 'Recorded per lane for the field baseline']
    ],
    'om-yield': [
      ['Y<sub>pkg</sub> = [1 − (1 − Y<sub>OE</sub>)(1 − c)]<sup>N</sup> × Y<sub>assy</sub>', 'Engine yield, test coverage c, N engines'],
      ['cost per good = (Σ part costs + assembly) / Y<sub>pkg</sub>', 'Cost of a good package']
    ],
    'om-align': [
      ['η<sub>lat</sub> = exp(−d²/w²)', 'Lateral offset'],
      ['η<sub>ang</sub> = exp[−(π n w θ/λ)²]', 'Angular tilt'],
      ['η<sub>gap</sub> = 4 / [4 + (λz / (π w²))²]', 'Longitudinal gap z'],
      ['IL = −10 log₁₀(η<sub>lat</sub> η<sub>ang</sub> η<sub>gap</sub>)', 'Total coupling loss']
    ],
    'om-role': [
      ['Cpk = min(USL − μ, μ − LSL) / 3σ', 'Can the process hold the tolerance?'],
      ['σ<sub>stack</sub> = √Σσ<sub>i</sub>²', 'RSS tolerance stack-up'],
      ['DPPM ≈ 10⁶ · Φ(−3 Cpk)', 'Defects per million (one-sided)']
    ],
    'apx-spc': [
      ['Cp = (USL − LSL) / 6σ', 'Spec width vs process spread'],
      ['Cpk = min(USL − μ, μ − LSL) / 3σ', 'Includes centring'],
      ['test limit = spec − k · σ<sub>meas</sub>', 'Guardband for measurement uncertainty'],
      ['UCL/LCL = μ ± 3σ / √n', 'Control limits for subgroup means']
    ],
    'apx-eco': [
      ['Y<sub>total</sub> = Π Y<sub>supplier</sub>', 'Every supplier\'s yield multiplies'],
      ['lead time = Σ t<sub>stage</sub> (critical path)', 'Supply-chain lead time'],
      ['landed cost = part + logistics + test + yield loss', 'True cost of a component']
    ]
  },

  'elec-course': {
    'el-basics': [
      ['V = I R', 'Ohm\'s law'],
      ['P = V I = I² R = V² / R', 'Power'],
      ['E = P · t', 'Energy'],
      ['ΣI<sub>node</sub> = 0,  ΣV<sub>loop</sub> = 0', 'Kirchhoff\'s laws']
    ],
    'el-rlc': [
      ['I = C dV/dt,  V = L dI/dt', 'Capacitor and inductor'],
      ['Z<sub>C</sub> = 1/(jωC),  Z<sub>L</sub> = jωL', 'Impedance vs frequency'],
      ['f<sub>0</sub> = 1 / (2π√(LC))', 'Resonance'],
      ['τ = RC,  τ = L/R', 'Time constants']
    ],
    'el-semis': [
      ['I = I<sub>s</sub>(e<sup>V/(nV<sub>T</sub>)</sup> − 1)', 'Diode equation (V<sub>T</sub> ≈ 26 mV)'],
      ['P<sub>cond</sub> = I² R<sub>DS(on)</sub>', 'MOSFET conduction loss'],
      ['P<sub>sw</sub> ≈ ½ V I (t<sub>r</sub> + t<sub>f</sub>) f<sub>sw</sub>', 'MOSFET switching loss']
    ],
    'el-pcb': [
      ['R = ρ L / (w t)', 'Trace resistance (ρ<sub>Cu</sub> ≈ 1.7e-8 Ω·m)'],
      ['Z₀ ≈ 87/√(ε<sub>r</sub>+1.41) · ln(5.98h / (0.8w + t))', 'Microstrip impedance (IPC approximation)'],
      ['t<sub>pd</sub> = √ε<sub>eff</sub> / c ≈ 6–7 ps/mm', 'Propagation delay on FR-4-class material']
    ],
    'el-power': [
      ['V<sub>out</sub> = D · V<sub>in</sub>', 'Ideal buck converter'],
      ['η = P<sub>out</sub> / P<sub>in</sub>', 'Stage efficiency'],
      ['η<sub>chain</sub> = Π η<sub>i</sub>', 'Efficiency of the whole power tree'],
      ['I<sub>in</sub> = P<sub>out</sub> / (η V<sub>in</sub>)', 'Input current']
    ],
    'el-pdn': [
      ['Z<sub>target</sub> = V · ripple% / ΔI', 'Max PDN impedance over frequency'],
      ['ΔV = L<sub>loop</sub> · dI/dt', 'Inductive droop'],
      ['C ≥ ΔI · Δt / ΔV', 'Capacitance to bridge a load step']
    ],
    'el-si': [
      ['Z₀ = √(L′ / C′)', 'Characteristic impedance'],
      ['v = c / √ε<sub>eff</sub>', 'Signal speed'],
      ['UI = 1 / R<sub>s</sub>  (≈ 9.4 ps at 106 GBd)', 'Unit interval'],
      ['length of one symbol = v × UI ≈ 1.5 mm', 'Why a trace is "many symbols long"']
    ],
    'el-diff': [
      ['V<sub>diff</sub> = V₊ − V₋', 'What the receiver sees'],
      ['V<sub>cm</sub> = (V₊ + V₋) / 2', 'Common mode (rejected)'],
      ['Z<sub>diff</sub> = 2 Z<sub>odd</sub> (≈ 85–100 Ω)', 'Differential impedance'],
      ['Δt<sub>skew</sub> = ΔL · t<sub>pd</sub>', 'Length mismatch → skew']
    ],
    'el-channel': [
      ['IL(f) = (a√f + b·f) · L', 'Conductor (skin) + dielectric loss'],
      ['α<sub>d</sub> ≈ 2.3 · f<sub>GHz</sub> · tanδ · √ε<sub>r</sub> dB/inch', 'Dielectric loss rule of thumb'],
      ['COM ≥ 3 dB', 'Channel operating margin pass criterion']
    ],
    'el-thermo': [
      ['Δγ ≈ Δα · ΔT · DNP / h', 'Solder shear strain (DNP = distance from centre)'],
      ['N<sub>f</sub> ∝ (Δγ)<sup>−n</sup>', 'Coffin–Manson fatigue life (n ≈ 2)'],
      ['δ = α L ΔT', 'Expansion mismatch']
    ],
    'el-emc': [
      ['E ≈ 1.32×10<sup>−14</sup> f² A I / r', 'Radiated field from a small loop (V/m)'],
      ['I<sub>ESD,peak</sub> ≈ V / 1.5 kΩ', 'Human-body-model discharge'],
      ['SE(dB) = 20 log₁₀(E<sub>without</sub> / E<sub>with</sub>)', 'Shielding effectiveness']
    ],
    'el-flow': [
      ['cost to fix ≈ 10<sup>stage</sup>', 'Rule of ten: errors get ~10× costlier each phase'],
      ['schedule = Σ critical-path tasks', 'Board spin timeline'],
      ['N<sub>spins</sub> × cost<sub>spin</sub>', 'Why reviews and simulation pay']
    ],
    'el-ir': [
      ['V<sub>drop</sub> = I · R', '400 A × 0.3 mΩ = 120 mV'],
      ['P<sub>loss</sub> = I² R', '400 A × 0.3 mΩ → 48 W of heat'],
      ['R = ρ L / A,  R(T) = R₀(1 + 0.0039 ΔT)', 'Copper resistance and its temperature coefficient']
    ],
    'el-buck': [
      ['ΔI<sub>L</sub> = (V<sub>in</sub> − V<sub>out</sub>) · D / (L f<sub>sw</sub>)', 'Inductor ripple current'],
      ['ΔV<sub>out</sub> ≈ ΔI<sub>L</sub> / (8 f<sub>sw</sub> C)', 'Output ripple'],
      ['I<sub>phase</sub> = I<sub>out</sub> / N', 'Current per phase'],
      ['f<sub>ripple</sub> = N × f<sub>sw</sub>', 'Interleaving raises ripple frequency']
    ],
    'el-refl': [
      ['Γ = (Z<sub>L</sub> − Z₀) / (Z<sub>L</sub> + Z₀)', 'Reflection coefficient'],
      ['RL = −20 log₁₀|Γ|', 'Return loss (dB)'],
      ['r = (n₁ − n₂) / (n₁ + n₂)', 'The optical twin (Fresnel)']
    ],
    'el-review': [
      ['V<sub>min</sub> = V<sub>nom</sub> − tol − ripple − droop − IR', 'Does every rail stay in spec?'],
      ['C<sub>bulk</sub> ≥ I · Δt / ΔV', 'Decoupling check'],
      ['derating: P<sub>op</sub> ≤ 50–70 % P<sub>rated</sub>', 'Component stress margin']
    ],
    'apx-dict': [
      ['F = m a  ↔  V = L dI/dt', 'Mass ↔ inductance'],
      ['F = k x  ↔  V = q / C', 'Spring ↔ capacitor (1/k ↔ C)'],
      ['F = c v  ↔  V = R I', 'Damper ↔ resistor'],
      ['ΔT = P θ  ↔  V = I R', 'Thermal ↔ electrical']
    ],
    'apx-schem': [
      ['V<sub>out</sub> = V<sub>in</sub> · R₂ / (R₁ + R₂)', 'Voltage divider (feedback, sense)'],
      ['R<sub>series</sub> = ΣR,  1/R<sub>par</sub> = Σ1/R', 'Combining resistors'],
      ['R = (V<sub>s</sub> − V<sub>f</sub>) / I', 'Current-limit resistor (LEDs)']
    ],
    'apx-mfg': [
      ['v = c / √D<sub>k</sub>', 'Signal speed in the laminate'],
      ['α<sub>d</sub> ∝ f · √D<sub>k</sub> · D<sub>f</sub>', 'Dielectric loss'],
      ['δ<sub>z</sub> = α<sub>z</sub> · t · ΔT', 'Z-axis expansion stresses vias']
    ],
    'apx-lab': [
      ['BW<sub>scope</sub> ≈ 0.35 / t<sub>r</sub>', 'Scope bandwidth for a rise time'],
      ['f<sub>sample</sub> ≥ 2.5 × BW', 'Sampling rate'],
      ['P = V<sub>rms</sub>² / 50 Ω', 'dBm ↔ volts on a 50 Ω instrument'],
      ['BER = errors / bits', 'BERT measurement']
    ]
  },

  'net-course': {
    'nw-std-how': [
      ['CFI → SG → TF → WG ballot → SA ballot → publish', 'IEEE standards path'],
      ['~3–5 years', 'Typical 802.3 amendment duration'],
      ['"shall" → requirement → PICS item → test', 'From spec text to verification']
    ],
    'nw-std-8023': [
      ['Port rate = lanes × lane rate', '1.6T = 8 × 200G'],
      ['Line rate = baud × bits/symbol', '106.25 GBd × 2 = 212.5 Gb/s per lane (200G)'],
      ['RS(544,514): overhead = 544/514 ≈ 1.058', 'KP4 FEC'],
      ['256b/257b transcoding', 'Coding efficiency ≈ 99.6 %']
    ],
    'nw-std-8021': [
      ['PCP = 3 bits → 8 priorities', '802.1Q tag'],
      ['ETS share<sub>i</sub> = w<sub>i</sub> / Σw', 'Bandwidth guarantee per class'],
      ['ECN: 2 bits in the IP header', 'RFC 3168']
    ],
    'nw-std-ai': [
      ['IB port = 4 lanes × lane rate', 'XDR: 4 × 200G = 800G'],
      ['RoCEv2 = Eth + IP + UDP(4791) + BTH', 'Header stack'],
      ['UALink lane = 200G', 'Scale-up lane rate']
    ],
    'nw-std-optics': [
      ['P[dBm] = 10 log<sub>10</sub>(P / 1 mW)', 'CMIS power fields'],
      ['T = raw / 256 °C', 'CMIS temperature encoding'],
      ['Channel IL ≤ spec (e.g. DR: 3 dB)', 'IEEE PMD budget']
    ],
    'nw-std-comply': [
      ['Coverage = verified shalls / total shalls', 'Compliance completeness'],
      ['BER ≤ target at P<sub>rx,min</sub>', 'Receiver compliance'],
      ['TDECQ ≤ limit (dB)', 'Transmitter compliance']
    ],
    'nw-map': [
      ['t = bits / rate', 'Transfer time on any bus'],
      ['800 Gb/s ÷ 400 kb/s = 2 × 10⁶', 'Data port vs I2C speed ratio'],
      ['utilisation = offered load / capacity', 'Applies to every conversation']
    ],
    'nw-layers': [
      ['η = payload / (payload + Σ headers)', 'Efficiency after all envelopes'],
      ['frame = Eth(14) + IP(20) + UDP(8) + payload + FCS(4)', 'Typical encapsulation (bytes)'],
      ['MTU ≥ payload + upper headers', 'What fits in one frame']
    ],
    'nw-phy': [
      ['R<sub>port</sub> = N<sub>lanes</sub> × R<sub>lane</sub>', '800G = 4 × 200G or 8 × 100G'],
      ['FEC overhead = 544 / 514 ≈ 1.058', 'RS(544,514) KP4'],
      ['R<sub>s</sub> = R<sub>line</sub> / log₂M', 'PAM4 symbol rate']
    ],
    'nw-cabling': [
      ['IL<sub>fiber</sub> = α · L (SMF ≈ 0.35 dB/km @1310)', 'Fiber loss'],
      ['t<sub>prop</sub> ≈ 5 ns/m', 'Fiber delay'],
      ['reach ≈ (budget − IL<sub>connectors</sub>) / α', 'Max distance'],
      ['MMF: BW × L = constant (modal)', 'Why multimode is short-reach']
    ],
    'nw-ethernet': [
      ['wire bytes = frame + 8 preamble + 12 IFG', 'Real cost of a frame on the wire'],
      ['pps<sub>max</sub> = R / (8 × (L + 20))', '64 B at 800G ≈ 1.19 Gpps'],
      ['CRC-32 FCS', 'Error detection per frame']
    ],
    'nw-ip': [
      ['hosts per /n = 2<sup>32−n</sup> − 2', '/24 → 254 hosts'],
      ['path = hash(5-tuple) mod N<sub>paths</sub>', 'ECMP'],
      ['P(collision) ≈ 1 − (1 − 1/N)<sup>k−1</sup>', 'Chance a flow shares a path with others']
    ],
    'nw-tcp': [
      ['throughput ≤ window / RTT', 'TCP window limit'],
      ['rate ≈ (MSS / RTT) · 1.22 / √p', 'Mathis formula: loss rate p hurts badly'],
      ['RTO ≈ SRTT + 4·RTTVAR', 'Retransmission timeout']
    ],
    'nw-rdma': [
      ['t = latency + size / BW', 'Transfer time'],
      ['BDP = BW × RTT', 'Data that must be in flight to fill the pipe'],
      ['CPU load ≈ 0 for data path', 'NIC does the copy']
    ],
    'nw-ib': [
      ['buffer ≥ BW × RTT', 'Credit-based flow control needs one RTT of buffer'],
      ['XDR port = 4 × 200 Gb/s = 800 Gb/s', 'Lane math'],
      ['LID: 16 bits → ~48k unicast addresses', 'Subnet size limit']
    ],
    'nw-lossless': [
      ['headroom ≈ 2 × BW × t<sub>cable</sub> + 2 × MTU + t<sub>response</sub> × BW', 'PFC buffer headroom'],
      ['p<sub>mark</sub> = P<sub>max</sub> (Q − K<sub>min</sub>)/(K<sub>max</sub> − K<sub>min</sub>)', 'ECN marking (RED-style)'],
      ['R ← R (1 − α/2)', 'DCQCN rate cut on congestion notification']
    ],
    'nw-nvlink': [
      ['BW<sub>GPU</sub> = 18 links × 100 GB/s = 1.8 TB/s', 'NVLink 5 per GPU'],
      ['BW<sub>domain</sub> = 72 × 1.8 TB/s ≈ 130 TB/s', 'NVL72'],
      ['1.8 TB/s ÷ 100 GB/s (800G NIC) = 18×', 'Scale-up vs scale-out']
    ],
    'nw-pcie': [
      ['BW = GT/s × lanes × encoding / 8', 'Gen5 ×16: 32 × 16 × 128/130 / 8 ≈ 63 GB/s per direction'],
      ['Gen6 = 64 GT/s PAM4 + FLIT', 'Doubles again'],
      ['latency ≈ hundreds of ns per hop', 'Why NVLink is used between GPUs']
    ],
    'nw-mgmt': [
      ['t<sub>byte</sub> = 9 / f<sub>SCL</sub>', 'I2C: 8 bits + ACK (22.5 µs at 400 kHz)'],
      ['t<sub>r</sub> = 0.8473 R<sub>p</sub> C<sub>bus</sub>', 'I2C rise time sets the pull-up'],
      ['R<sub>p,max</sub> = t<sub>r,max</sub> / (0.8473 C<sub>bus</sub>)', 'Max pull-up resistor']
    ],
    'nw-cmis': [
      ['P(mW) = raw × 0.1 µW', 'CMIS optical power LSB'],
      ['P(dBm) = 10 log₁₀(raw × 10⁻⁴)', 'Convert to dBm'],
      ['T(°C) = raw<sub>s16</sub> / 256', 'Temperature LSB = 1/256 °C']
    ],
    'nw-oob': [
      ['T<sub>rollout</sub> = (N / batch) × t<sub>batch</sub>', 'Fleet upgrade time'],
      ['A = MTBF / (MTBF + MTTR)', 'Management keeps MTTR low'],
      ['exposure = batch size × P(bad update)', 'Why staged rollouts']
    ],
    'nw-trace': [
      ['t<sub>total</sub> = Σ (t<sub>ser</sub> + t<sub>switch</sub> + t<sub>queue</sub>) + t<sub>prop</sub>', 'Latency through 3 switches'],
      ['t<sub>ser</sub> = 8L / R', '4 KB at 800G ≈ 41 ns per hop'],
      ['t<sub>prop</sub> = 5 ns/m × L', 'Cable delay']
    ],
    'nw-names': [
      ['R<sub>port</sub> = lanes × R<sub>lane</sub>', 'DR4 = 4 lanes'],
      ['SR ≈ 50–100 m (MMF), DR = 500 m, FR = 2 km, LR = 10 km', 'Reach codes'],
      ['lanes(fiber pairs) for DRn = n', 'Parallel single-mode']
    ],
    'nw-eff': [
      ['η = payload / (payload + headers + 20 B)', 'Wire efficiency'],
      ['goodput = η × R<sub>port</sub>', 'Useful data rate'],
      ['RoCEv2 headers = 14+20+8+12+4+4 = 62 B', 'Per packet overhead']
    ],
    'nw-standards': [
      ['R<sub>port</sub> = lanes × R<sub>lane</sub>', 'How IEEE names scale'],
      ['BER<sub>pre-FEC</sub> ≤ 2.4×10⁻⁴', '802.3 KP4 FEC threshold'],
      ['COM ≥ 3 dB', '802.3 electrical channel criterion']
    ],
    'nw-debug': [
      ['BER = errors / (R × t)', 'Measured bit error ratio'],
      ['n<sub>bits</sub> = −ln(1 − CL) / BER', 'Bits to prove a BER with zero errors (≈ 3/BER at 95 %)'],
      ['margin = P<sub>rx</sub> − S<sub>rx</sub>', 'Layer-1 health']
    ],
    'apx-numbers': [
      ['1 B = 8 b', 'Bytes vs bits'],
      ['BDP = BW × RTT', '800 Gb/s × 10 µs = 1 MB in flight'],
      ['L = λ W', 'Little\'s law: items in system = rate × time'],
      ['t<sub>ser</sub> = 8L / R', 'Serialization']
    ],
    'apx-ethip': [
      ['hosts = 2<sup>32−n</sup> − 2', 'Subnet size'],
      ['payload<sub>max</sub> = MTU − 20 (IP) − 8 (UDP) − 12 (BTH) − 4 (ICRC)', 'RoCEv2 payload that fits in one MTU'],
      ['path = hash(src, dst, sport, dport, proto) mod N', 'ECMP']
    ],
    'apx-ibnv': [
      ['t<sub>msg</sub> = t<sub>post</sub> + size/BW + t<sub>wire</sub> + t<sub>CQE</sub>', 'RDMA message time'],
      ['data per GPU: 2(N−1)/N · S → S', 'SHARP in-network reduction halves traffic'],
      ['msg rate = 1 / t<sub>per message</sub>', 'Small-message limit']
    ],
    'apx-buses': [
      ['t = bits / rate', 'Any transaction'],
      ['utilisation = Σ t<sub>txn</sub> / period', 'Bus load'],
      ['f<sub>SPI</sub> ≫ f<sub>I2C</sub>', 'Choose the bus by speed and wire count']
    ]
  },

  firmware: {
    'fw-stack': [
      ['U = Σ C<sub>i</sub> / T<sub>i</sub>', 'CPU utilisation of periodic tasks'],
      ['U ≤ n(2<sup>1/n</sup> − 1)', 'Rate-monotonic schedulability bound (≈ 69 % for many tasks)'],
      ['latency = Σ layer latencies', 'Device → BMC → host → cloud']
    ],
    'fw-boot': [
      ['T<sub>boot</sub> = Σ t<sub>stage</sub>', 'Sequential bring-up time'],
      ['I<sub>inrush</sub> = C · dV/dt', 'Soft-start limits rail inrush'],
      ['t<sub>seq,i</sub> ≥ t<sub>PG,i−1</sub> + delay', 'Each rail waits for the previous power-good']
    ],
    'fw-loops': [
      ['u = K<sub>p</sub>e + K<sub>i</sub>∫e dt + K<sub>d</sub> de/dt', 'PID'],
      ['u[k] = u[k−1] + K<sub>p</sub>(e[k]−e[k−1]) + K<sub>i</sub>T<sub>s</sub>e[k]', 'Discrete (velocity form)'],
      ['PM ≥ 45°', 'Phase margin for a well-damped loop']
    ],
    'fw-telemetry': [
      ['data rate = N<sub>sensors</sub> × bytes × f<sub>sample</sub>', 'Per switch'],
      ['storage/day = rate × 86,400 s × N<sub>switches</sub>', 'Fleet storage'],
      ['alert if |x − baseline| > kσ or slope > limit', 'Threshold and trend alerts']
    ],
    'fw-update': [
      ['t<sub>xfer</sub> = image size / link rate', 'Download/flash time'],
      ['risk = batch fraction × P(failure)', 'Staged rollout exposure'],
      ['P(brick) ≈ 0 with A/B + rollback', 'Design goal']
    ],
    'fw-security': [
      ['h = SHA-256(image)', 'Image digest'],
      ['valid = Verify(PK, h, sig)', 'Signature check at each boot stage'],
      ['brute force ≈ 2<sup>128</sup> operations', 'Why proper key sizes are safe']
    ],
    'fw-fsm': [
      ['s<sub>k+1</sub> = f(s<sub>k</sub>, event)', 'State transition function'],
      ['timeout<sub>state</sub> → fault state', 'No state waits forever'],
      ['transitions ≤ N<sub>states</sub> × N<sub>events</sub>', 'Size of the table to test']
    ],
    'fw-quality': [
      ['escape = Π (1 − d<sub>i</sub>)', 'Bugs escaping all checks (detection d<sub>i</sub>)'],
      ['coverage = lines tested / lines', 'Test coverage'],
      ['defects found ∝ test effort (diminishing)', 'Reliability growth']
    ],
    'fw-pid': [
      ['u = K<sub>p</sub>e + K<sub>i</sub>∫e dt + K<sub>d</sub> de/dt', 'PID law'],
      ['K<sub>p</sub>=0.6K<sub>u</sub>, T<sub>i</sub>=P<sub>u</sub>/2, T<sub>d</sub>=P<sub>u</sub>/8', 'Ziegler–Nichols starting point'],
      ['φ<sub>delay</sub> = −360° · f · t<sub>d</sub>', 'Delay eats phase margin']
    ],
    'fw-poll': [
      ['t<sub>poll</sub> = N × (overhead + bytes) × 9 / f<sub>SCL</sub>', 'I2C sweep time'],
      ['utilisation = t<sub>poll</sub> / T<sub>period</sub>', 'Keep well below 100 %'],
      ['age<sub>max</sub> = T<sub>period</sub> + t<sub>poll</sub>', 'Worst-case staleness of a reading']
    ],
    'apx-swvocab': [
      ['S = 1 / ((1 − p) + p/n)', 'Amdahl\'s law for speed-up'],
      ['L = λ W', 'Little\'s law for queues'],
      ['U = Σ C/T', 'CPU load']
    ],
    'apx-hwsw': [
      ['value = raw × scale + offset', 'Register to physical units'],
      ['field = (reg >> shift) & mask', 'Extracting a bit field'],
      ['signed = raw − 2<sup>n</sup> if raw ≥ 2<sup>n−1</sup>', 'Two\'s complement']
    ]
  },

  reliability: {
    'rel-basics': [
      ['R(t) = e<sup>−λt</sup>,  F = 1 − R', 'Constant failure rate'],
      ['MTBF = 1 / λ', 'Mean time between failures'],
      ['FIT = λ × 10⁹ h', 'Failures per billion hours'],
      ['h(t) = f(t) / R(t)', 'Hazard rate']
    ],
    'rel-weibull': [
      ['R(t) = exp[−(t/η)<sup>β</sup>]', 'Weibull reliability'],
      ['h(t) = (β/η)(t/η)<sup>β−1</sup>', 'β<1 infant, β=1 random, β>1 wear-out'],
      ['B10 = η (−ln 0.9)<sup>1/β</sup>', 'Time when 10 % have failed']
    ],
    'rel-fit': [
      ['FIT<sub>sys</sub> = Σ n<sub>i</sub> × FIT<sub>i</sub>', 'Series roll-up'],
      ['failures/yr = FIT × N<sub>units</sub> × 8,760 / 10⁹', 'Fleet failures'],
      ['MTBF = 10⁹ / FIT hours', 'Per unit']
    ],
    'rel-accel': [
      ['AF = exp[(E<sub>a</sub>/k)(1/T<sub>use</sub> − 1/T<sub>stress</sub>)]', 'Arrhenius, k = 8.617e-5 eV/K'],
      ['AF = (ΔT<sub>test</sub> / ΔT<sub>use</sub>)<sup>n</sup>', 'Coffin–Manson for cycling'],
      ['AF = (RH<sub>s</sub>/RH<sub>u</sub>)<sup>m</sup> × Arrhenius', 'Peck (humidity)']
    ],
    'rel-demo': [
      ['λ<sub>U</sub> = χ²(CL, 2r+2) / (2 N t AF)', 'Upper bound on failure rate'],
      ['λ<sub>U</sub> = −ln(1 − CL) / (N t AF)', 'Zero failures (≈ 3 / device-hours at 95 %)'],
      ['FIT<sub>U</sub> = λ<sub>U</sub> × 10⁹', 'What the test proves']
    ],
    'rel-wfit': [
      ['ln(−ln(1 − F)) = β ln t − β ln η', 'Weibull plot is a straight line'],
      ['F<sub>i</sub> ≈ (i − 0.3) / (n + 0.4)', 'Bernard\'s median rank'],
      ['slope = β, intercept → η', 'Read the parameters off the line']
    ],
    'rel-laser': [
      ['ΔI/I = A · t<sup>m</sup>', 'Drive-current growth model'],
      ['t<sub>EOL</sub> = (ΔI<sub>EOL</sub> / A)<sup>1/m</sup>', 'When current hits the limit'],
      ['t<sub>field</sub> = t<sub>test</sub> × AF', 'Translate test hours to use hours']
    ],
    'rel-system': [
      ['λ<sub>job</sub> = N<sub>links</sub> × λ<sub>link</sub>', 'Any link can interrupt the job'],
      ['MTBI = 1 / λ<sub>job</sub>', 'Mean time between interruptions'],
      ['goodput = 1 − (t<sub>restart</sub> + t<sub>lost</sub>) / MTBI', 'Fraction of useful training time']
    ]
  },

  requirements: {
    'req-good': [
      ['requirement = parameter ≤ value @ conditions', 'Measurable, with conditions'],
      ['margin = capability − requirement', 'How much is left'],
      ['verifiable ⇔ ∃ test with pass/fail limit', 'If you can\'t test it, rewrite it']
    ],
    'req-tree': [
      ['Σ P<sub>child</sub> ≤ P<sub>parent</sub>', 'Power and loss budgets add'],
      ['R<sub>parent</sub> = Π R<sub>child</sub>', 'Reliability multiplies (series)'],
      ['Σ IL<sub>child</sub>(dB) ≤ IL<sub>parent</sub>', 'dB budgets add']
    ],
    'req-n2': [
      ['interfaces ≤ N(N − 1)', 'Directional pairs between N subsystems'],
      ['N = 7 → up to 42', 'This matrix'],
      ['each dot = 1 ICD with an owner', 'Interface control documents']
    ],
    'req-vv': [
      ['coverage = verified reqs / total reqs', 'Verification progress'],
      ['n = −ln(1 − CL) / p', 'Samples to show a defect rate < p with zero failures'],
      ['measured + uncertainty ≤ limit', 'Pass criterion with guardband']
    ],
    'req-fmea': [
      ['RPN = S × O × D', 'Risk priority number (1–1000)'],
      ['act if S ≥ 9 regardless of RPN', 'Safety/critical first'],
      ['ΔRPN after action', 'Proves the mitigation worked']
    ],
    'req-trade': [
      ['Score = Σ w<sub>i</sub> s<sub>i</sub>', 'Weighted sum'],
      ['Σ w<sub>i</sub> = 1', 'Normalised weights'],
      ['robust if winner unchanged for ±Δw', 'Sensitivity check']
    ],
    'req-gates': [
      ['cost of change ≈ 10× per phase', 'Change early'],
      ['impact = Σ affected budgets + schedule + cost', 'Change-request assessment'],
      ['gate pass ⇔ all exit criteria met', 'No partial passes']
    ]
  },

  cases: {
    'case-laser': [
      ['P<sub>rx</sub> = P<sub>laser</sub> − Σ IL', 'All 8 lanes share P<sub>laser</sub>'],
      ['ΔP(dB) = 10 log₁₀(P<sub>now</sub> / P<sub>day1</sub>)', '−2.5 dB ≈ 56 % of the original light'],
      ['ΔI/I = A t<sup>m</sup>', 'Laser aging trend → time to limit']
    ],
    'case-thermal': [
      ['Δλ = 0.08 nm/K × θ<sub>c</sub> ΔP', 'Ring drift from the job\'s power step'],
      ['T(t) = θ ΔP (1 − e<sup>−t/τ</sup>)', 'How fast the ring warms'],
      ['loop BW > 1 / (2π τ)', 'Lock loop must outrun the heat']
    ],
    'case-connector': [
      ['IL<sub>dirty</sub> − IL<sub>clean</sub> = ΔIL', 'Extra loss from contamination'],
      ['RL = −10 log₁₀(P<sub>refl</sub> / P<sub>in</sub>)', 'Dirt also increases reflections'],
      ['margin<sub>new</sub> = margin<sub>old</sub> − ΔIL', 'Why one port went near the FEC limit']
    ],
    'case-lasvar': [
      ['Δλ<sub>tune</sub> ≥ Δλ<sub>fab</sub> + (dλ/dT)·ΔT + Δλ<sub>laser</sub>', 'Heater range needed per ring'],
      ['P<sub>h</sub> = Δλ / η<sub>h</sub>', 'Heater power for that tuning'],
      ['M = M<sub>nom</sub> − (ΔP<sub>laser</sub> − allowance)', 'Margin lost by a laser weaker than the budget allowance']
    ],
    'case-incast': [
      ['dQ/dt = Σ R<sub>in</sub> − R<sub>out</sub>', 'Queue growth'],
      ['t<sub>fill</sub> = B / ((N − 1) R)', 'Time to overflow with N senders to one'],
      ['drops/pauses ≠ BER', 'Congestion, not optics']
    ],
    'case-vrm': [
      ['Δt<sub>jitter</sub> = K<sub>v</sub> · ΔV', 'Supply ripple → timing jitter (ps/mV)'],
      ['TJ = DJ + 2 Q · RJ (Q ≈ 7 at 1e-12)', 'Total jitter'],
      ['f<sub>ripple</sub> = N × f<sub>sw</sub>', 'Phase shedding changes N and the ripple']
    ],
    pareto: [
      ['share<sub>i</sub> = x<sub>i</sub> / Σ x', 'Contribution of each cause'],
      ['cumulative % (sorted)', 'Pick causes until ~80 %'],
      ['ΔKPI = Σ share<sub>i</sub> × reduction<sub>i</sub>', 'Expected improvement']
    ],
    'pareto-power': [
      ['E<sub>bit</sub> = Σ P<sub>i</sub> / R', 'Contributors to energy per bit'],
      ['ΔE/E = Σ share<sub>i</sub> × Δ<sub>i</sub>', '−20 % needs big shares × real cuts'],
      ['P<sub>drive</sub> ∝ C V²', 'Lower swing and capacitance = big lever']
    ],
    'pareto-rel': [
      ['λ<sub>link</sub> = Σ λ<sub>cause</sub>', 'Interruption causes add'],
      ['A = MTBF / (MTBF + MTTR)', 'Faster recovery also helps'],
      ['Δλ/λ = Σ share × reduction', 'Target −20 %']
    ],
    'pareto-margin': [
      ['M = P<sub>rx</sub> − S<sub>rx</sub> − Σ penalties', 'Link margin (dB)'],
      ['ΔM = ΔP<sub>laser</sub> − ΔIL − Δpenalties + ΔS', 'Each lever in dB'],
      ['+20 % of 3 dB = +0.6 dB', 'What the goal means']
    ],
    'pareto-plan': [
      ['Δ<sub>net</sub> = Σ w<sub>k</sub> ΔKPI<sub>k</sub>', 'Weighted effect across KPIs'],
      ['reject if any ΔKPI<sub>k</sub> < −limit', 'No winning one KPI by losing another'],
      ['ROI = benefit / (cost × time)', 'Order the levers']
    ]
  },

  landscape: {
    'ls-why': [
      ['BW(t) = BW₀ · 2<sup>t / 2 yr</sup>', 'Switch bandwidth doubling'],
      ['P<sub>I/O</sub> = E<sub>bit</sub> × BW', 'I/O power grows unless pJ/bit falls'],
      ['shoreline BW = perimeter × density', 'The edge of the chip is the limit']
    ],
    'ls-options': [
      ['E<sub>bit</sub> = E<sub>electrical</sub>(reach) + E<sub>optical</sub>', 'Closer optics = shorter electrical reach'],
      ['P = E<sub>bit</sub> × R', 'Power per port'],
      ['A = MTBF / (MTBF + MTTR)', 'Serviceability side of the trade']
    ],
    'ls-eco': [
      ['Y<sub>total</sub> = Π Y<sub>supplier</sub>', 'Yields multiply across companies'],
      ['cost<sub>good</sub> = Σ cost / Y<sub>total</sub>', 'True unit cost'],
      ['R<sub>port</sub> = lanes × R<sub>lane</sub>', 'What standards fix so parts interoperate']
    ],
    'ls-scaleup': [
      ['BW<sub>domain</sub> = N<sub>GPU</sub> × BW<sub>GPU</sub>', 'Scale-up bandwidth'],
      ['L<sub>copper,max</sub> ≈ IL<sub>budget</sub> / α(f)', 'Copper reach limit'],
      ['t<sub>prop</sub> = 5 ns/m', 'Latency stays small inside a row']
    ],
    'ls-roadmap': [
      ['C = B log₂(1 + SNR)', 'Shannon: faster lanes need more SNR or bandwidth'],
      ['2× lane rate → ~+3 dB SNR needed (same BER)', 'Budgets tighten'],
      ['P = E<sub>bit</sub> × BW', 'pJ/bit must keep falling']
    ],
    'ls-talk': [
      ['TCO = CapEx + OpEx × years', 'Total cost of ownership'],
      ['OpEx<sub>power</sub> = P × PUE × 8,760 × price', 'Energy cost per year'],
      ['goodput = 1 − downtime fraction', 'Reliability in customer terms']
    ]
  }
};
