/* Parameter explanations for every equation in js/equations.js, in the same order.
   CPO_EQ_PARAMS[courseId][stepId] = [spec, spec, ...]   (one spec per equation)
   spec: optional leading '★ ' = especially important for a system engineer,
         then 'symbol = meaning [unit]' items separated by ' ; '.
         In a symbol, X_ab is shown as X with subscript ab and X^2 as a superscript.
         Units: [—] = dimensionless (a ratio, a count or a number). */
window.CPO_EQ_PARAMS = {
  'cc-course': {
    'cc-why': [
      '★ Oversubscription = how many times more traffic arrives than the output can carry [—, ratio] ; ΣR_in = sum of the rates of all inputs sending to one output [Gb/s] ; C_out = capacity of that output port [Gb/s]',
      'dQ/dt = how fast the queue grows [Gb/s, or bytes/s] ; ΣR_in = total arriving rate [Gb/s] ; C = output link capacity [Gb/s]',
      '★ T_step = time of one training step [s] ; T_compute = time the GPUs spend calculating [s] ; T_comm,i = time for communication flow i to finish [s] ; max_i = the slowest of all flows'
    ],
    'cc-queue': [
      't_queue = waiting time in the queue [s] ; Q = bytes waiting in the queue [B] ; C = link drain rate [B/s]',
      '★ BDP = bandwidth-delay product: data "in flight" on the path [bit or B] ; C = link capacity [b/s] ; RTT = round-trip time [s]',
      'L = average number of packets in the queue [—, count] ; λ = arrival rate [packets/s] ; W = average time a packet waits [s]'
    ],
    'cc-loss': [
      'T_loss = extra completion time caused by one lost packet [s] ; RTO = retransmission timeout before the sender notices [s] ; resend = time to send the data again [s]',
      'Go-back-N resend = data re-sent after a loss [B] ; window = data in flight when the loss happened [B] ; C = link capacity [B/s] ; RTT = round-trip time [s]',
      'Throughput_TCP = achievable TCP rate [b/s] ; MSS = maximum segment size, payload per packet [B] ; RTT = round-trip time [s] ; p = packet-loss probability [—]'
    ],
    'cc-pfc': [
      'Xon = queue level at which "resume" is sent [B] ; Xoff = queue level at which "pause" is sent [B] ; Buffer = buffer assigned to the queue [B] ; headroom = space kept for data still arriving after the pause [B]',
      'Pause quantum = unit of pause time in a PFC frame [bit times] ; bit time = time to send one bit, 1/C [s]',
      'Victim throughput = rate left for innocent flows sharing the paused link [Gb/s] ; f_paused = fraction of time the link is paused [—] ; C = link capacity [Gb/s]'
    ],
    'cc-ecn': [
      'p(Q) = probability that a packet gets an ECN mark [—] ; Q = queue depth [B] ; K_min = queue depth where marking starts [B]',
      'p(Q) = marking probability [—] ; P_max = marking probability at K_max [—] ; Q = queue depth [B] ; K_min, K_max = start and end of the marking ramp [B]',
      'p(Q) = marking probability [—] ; Q = queue depth [B] ; K_max = queue depth above which every packet is marked [B]',
      '★ K_min, K_max = ECN marking thresholds [B] ; X_off = PFC pause threshold [B] (ECN must start long before PFC)'
    ],
    'cc-dcqcn': [
      'R_T = target rate remembered before the cut [Gb/s] ; R_C = current sending rate [Gb/s] ; α = congestion estimate, 0…1 [—]',
      'α = congestion estimate [—] ; g = gain: how fast α reacts, e.g. 1/16 [—]',
      'R_C = current rate [Gb/s] ; R_T = target rate [Gb/s]',
      'R_T = target rate [Gb/s] ; R_AI = additive-increase step [Gb/s]'
    ],
    'cc-delay': [
      't_queue = queueing delay [s] ; RTT = measured round-trip time [s] ; RTT_base = round-trip time with empty queues [s]',
      'U = normalised link utilisation, 1 = full [—] ; q = queue length reported by INT [B] ; C = link capacity [B/s] ; T = base RTT [s] ; txRate = measured transmit rate [B/s]',
      'W = sender window [B] ; η = target utilisation, ≈ 0.95 [—] ; U_max = highest utilisation along the path [—] ; W_AI = small additive-increase step [B]'
    ],
    'cc-lb': [
      'path = index of the chosen equal-cost path [—] ; hash(5-tuple) = number computed from source/destination address and port and protocol [—] ; N = number of equal-cost paths [—]',
      '★ E[paths used] = expected number of paths that carry at least one flow [—] ; N = number of paths [—] ; F = number of flows [—]',
      'gap = idle time between two bursts of the same flow [s] ; ΔRTT_paths = largest delay difference between the paths [s]'
    ],
    'cc-incast': [
      'T_ideal = best possible completion time [s] ; N = number of senders [—] ; S = data per sender [B] ; C = receiver link capacity [B/s]',
      '★ Q_peak = largest queue reached [B] ; N = number of senders [—] ; C = link capacity [B/s] ; t_react = time until senders slow down [s]',
      't_react = reaction time of congestion control [s] ; k = number of CNP rounds needed [—] ; T_CNP = interval between congestion notifications [s]'
    ],
    'cc-fair': [
      'J = Jain fairness index, 1/n … 1 [—] ; x_i = throughput of flow i [Gb/s] ; n = number of flows [—]',
      'R_fair = fair share per flow [Gb/s] ; C = link capacity [Gb/s] ; n = number of flows [—]',
      'Utilisation = how full the link is [—, %] ; R_i = rate of flow i [Gb/s] ; C = link capacity [Gb/s]'
    ],
    'cc-buffer': [
      '★ H = PFC headroom per port per priority [B] ; d_cable = one-way propagation delay of the cable [s] ; C = link rate [B/s] ; MTU = largest frame [B] ; t_resp = time the peer needs to react to a pause [s] ; 64 B = pause-frame size [B]',
      'd_cable = propagation delay per metre of fiber [ns/m]',
      '★ H_total = buffer reserved for PFC in the whole switch [B] ; H = headroom per port per priority [B] ; ports = number of ports [—] ; lossless priorities = number of lossless traffic classes [—]'
    ],
    'cc-ecmp': [
      'P(no collision) = probability that no two flows share a path [—] ; N = number of paths [—] ; F = number of flows [—] ; ! = factorial',
      'E[max load] = expected number of flows on the busiest path [—] ; N = number of paths (= number of flows) [—]',
      '★ Efficiency = achieved speed vs perfect spreading [—] ; F = number of flows [—] ; N = number of paths [—] ; E[max load] = flows on the busiest path [—]'
    ],
    'cc-collectives': [
      'T_ring AR = time of a ring all-reduce [s] ; N = number of GPUs [—] ; S = data per GPU [B] ; B = link bandwidth per GPU [B/s] ; α = fixed latency per step [s]',
      '★ T_step = training-step time [s] ; T_comp = compute time [s] ; k = slow-down of communication caused by congestion [—] ; T_comm = communication time without congestion [s] ; overlap = communication hidden behind compute [s]',
      '★ Waste = fraction of cluster time lost [—] ; T_ideal = step time with a perfect network [s] ; T_actual = measured step time [s]'
    ],
    'cc-ib': [
      'credits = buffer space the receiver has advertised [B, or blocks of 64 B] ; packet size = size of the next packet [B]',
      'IRD = inter-packet delay a congested sender must insert [s] ; CCT = congestion control table set by the operator ; index = position in the table, raised on each congestion notice [—]',
      'Data_SHARP = traffic per GPU with in-network reduction [B] ; Data_AR = traffic per GPU for a normal all-reduce [B]'
    ],
    'cc-eth': [
      'path_pkt = path chosen for each packet ; queue = current queue depth on each candidate path [B]',
      'Reorder buffer = memory the NIC needs to put packets back in order [B] ; ΔRTT = largest delay difference between paths [s] ; C = link rate [B/s]',
      'Trimmed size = size of a packet after trimming its payload [B] ; header = packet headers kept [B]'
    ],
    'cc-cpo': [
      '★ P_drop = probability a packet is lost [—] ; FER_uncorrectable = probability a FEC codeword cannot be corrected [—] ; codewords per packet = FEC codewords a packet spans [—]',
      '★ Rehash impact = share of traffic disturbed by a link flap [—] ; flows moved = flows re-hashed to other links [—] ; total flows = all flows on the switch [—]',
      'RTT = round-trip time [s] ; t_prop = propagation delay of each hop [s] ; t_switch = switch latency per hop [s] ; t_FEC = FEC encode and decode latency per hop [s]'
    ],
    'cc-debug': [
      '★ marks = ECN-marked packets counter [packets/s] ; pauses = PFC pause frames counter [frames/s]',
      '★ pauses = PFC pause frames [frames/s] ; marks = ECN marks [packets/s]',
      '★ drops on lossless = drops in lossless traffic classes [packets/s] ; CRC = frames received with a CRC error [frames/s]'
    ],
    'apx-knobs': [
      'K_min = ECN marking start threshold [B] ; BDP = bandwidth-delay product [B]',
      'g = DCQCN gain for the α estimate [—]',
      'H = PFC headroom [B] ; C = link rate [b/s] ; cable length = length of the link [m]'
    ],
    'apx-algos': [
      'cwnd = congestion window: data allowed in flight [B]',
      'cwnd = congestion window [B] ; α = fraction of packets that came back ECN-marked [—]',
      'R = sending rate [Gb/s] ; α = congestion estimate [—]'
    ],
    'apx-counters': [
      '★ rate = events per second [1/s] ; Δcounter = difference between two counter readings [—, count] ; Δt = time between the two readings [s]',
      'pause time = time a pause frame stops the link [s] ; quanta = pause value in the frame [—] ; 512 = bit times per quantum [bits] ; C = link rate [b/s]',
      'mark fraction = share of packets carrying ECN marks [—] ; ECN marks = marked packets [—] ; packets = all packets in the same interval [—]'
    ],
    'apx-ccstd': [
      'ECN codepoint = 2-bit field in the IP header [bits]: 00 not ECN-capable, 01/10 ECN-capable, 11 congestion experienced',
      'priorities = 802.1p traffic classes [—, 0…7] ; pause time = per-priority pause value [quanta]',
      'CNP rate = congestion notification packets per flow [1/s] ; T_CNP = minimum interval between CNPs [s]'
    ]
  },
  'comp-course': {
    'ce-blocks': [
      'Instructions/s = work rate of the processor [1/s] ; N_cores = number of cores [—] ; f = clock frequency [Hz] ; IPC = instructions completed per clock cycle [—]',
      't_cycle = duration of one clock cycle [s] ; f = clock frequency [Hz]',
      't_mem = memory access time [ns] ; t_cycle = clock period [ns]'
    ],
    'ce-bits': [
      'N_values = number of different values [—] ; n = number of bits [—]',
      'value = number represented [—] ; b_i = bit i, 0 or 1 [—] ; i = bit position, 0 = rightmost [—]',
      'x = represented number [—] ; s = sign bit [—] ; f = fraction (mantissa) bits [—] ; e = stored exponent [—] ; bias = exponent offset, 127 for FP32 [—]',
      'GB/s = gigabytes per second [GB/s] ; Gb/s = gigabits per second [Gb/s] ; 8 = bits per byte'
    ],
    'ce-cpu': [
      't = run time [s] ; N_instr = instructions executed [—] ; CPI = average clock cycles per instruction [—] ; f = clock frequency [Hz]',
      'PC = program counter: address of the current instruction [address] ; 4 = instruction length [B]',
      'Data width = bits processed per operation [bits]'
    ],
    'ce-isa': [
      'funct7, funct3 = operation-select fields [bits] ; rs1, rs2 = source register numbers [bits] ; rd = destination register number [bits] ; opcode = instruction type [bits]',
      'x1, x2, x3 = registers ; 0x002081B3 = the 32-bit machine word in hexadecimal',
      'N_registers = number of addressable registers [—] ; field bits = width of the register field [bits]'
    ],
    'ce-pipeline': [
      'Speed-up_ideal = best-case gain from pipelining [—] ; N_stages = number of pipeline stages [—]',
      'CPI = cycles per instruction [—] ; stalls = wasted cycles per instruction [—]',
      'CPI_branch = cycles lost to branches per instruction [—] ; f_branch = fraction of instructions that are branches [—] ; miss rate = fraction of branches mispredicted [—] ; penalty = cycles lost per misprediction [cycles]'
    ],
    'ce-cache': [
      'AMAT = average memory access time [ns] ; t_hit = time when the data is in the cache [ns] ; miss rate = fraction of accesses that miss [—] ; t_miss = extra time to fetch from the next level [ns]',
      'AMAT = average access time [ns] ; t_L1, t_L2, t_L3, t_DRAM = access time of each level [ns] ; m_1, m_2, m_3 = miss rate of L1, L2, L3 [—]',
      'Hit rate = fraction of accesses served by the cache [—] ; element size = size of one data item [B] ; line size = cache line, typically 64 [B]'
    ],
    'ce-multicore': [
      'S(N) = speed-up on N cores [—] ; p = fraction of the work that can run in parallel [—] ; N = number of cores [—]',
      'S_max = speed-up with infinitely many cores [—] ; p = parallel fraction [—]',
      'Efficiency = useful share of the cores [—] ; S(N) = speed-up [—] ; N = number of cores [—]'
    ],
    'ce-io': [
      't_transfer = time to move a block of data [s] ; latency = fixed start-up delay [s] ; size = amount of data [B] ; BW = bandwidth [B/s]',
      'BW_PCIe = usable PCIe bandwidth per direction [GB/s] ; lanes = number of lanes [—] ; rate = transfer rate per lane [GT/s] ; encoding = payload efficiency, 128/130 [—]',
      'CPU load = fraction of a core used [—] ; interrupt rate = interrupts per second [1/s] ; cost per interrupt = CPU time per interrupt [s]'
    ],
    'ce-os': [
      't_syscall = time of one system call [µs]',
      'Overhead = fraction of a CPU core consumed [—, cores] ; calls/s = system calls per second [1/s] ; t_syscall = time per call [s]',
      'Privilege = CPU mode: user (restricted) or kernel (full access)'
    ],
    'ce-process': [
      'Turnaround = total time from arrival to completion [s] ; t_finish = completion time [s] ; t_arrival = arrival time [s]',
      'Overhead = fraction of time spent switching [—] ; t_cs = time of one context switch [s] ; q = time slice (quantum) [s]',
      'Wait_max = longest wait for the CPU [s] ; N = number of runnable processes [—] ; q = time slice [s]'
    ],
    'ce-vm': [
      'EAT = effective memory access time [ns] ; h = TLB hit rate [—] ; t_TLB = TLB lookup time [ns] ; t_m = one memory access [ns] ; L = page-table levels [—]',
      'TLB reach = memory covered by the TLB [B] ; entries = TLB entries [—] ; page size = bytes per page [B]',
      'address = physical byte address [B] ; page number = which page [—] ; page size = bytes per page [B] ; offset = position inside the page [B]'
    ],
    'ce-files': [
      't_read = time to read a block [s] ; latency = access latency [s] ; size = amount read [B] ; BW = storage bandwidth [B/s]',
      'IOPS = I/O operations per second [1/s] ; queue depth = requests outstanding [—] ; latency = time per request [s]',
      'Life = expected drive lifetime [years] ; endurance (TBW) = terabytes that may be written [TB] ; write rate = data written per year [TB/year]'
    ],
    'ce-netstack': [
      'CPU cores needed = cores busy with networking [—] ; BW = network throughput [B/s] ; cycles per byte = CPU work per byte [cycles/B] ; f = clock frequency [Hz]',
      'packets/s = packet rate [1/s] ; BW = line rate [b/s] ; packet size = bytes per packet [B] ; 8 = bits per byte',
      't_budget = time available per packet [s] ; packets/s = packet rate [1/s]'
    ],
    'ce-virt': [
      'Overhead_VM = performance lost to virtualisation [—, %]',
      'Density = instances per host [—] ; host resources = cores / memory of the server ; per-instance resources = what one VM or container needs',
      'N_VF = virtual functions a NIC offers [—]'
    ],
    'ce-perf': [
      't = run time [s] ; N_instr = instructions executed [—] ; CPI = cycles per instruction [—] ; f = clock frequency [Hz]',
      'S(N) = speed-up [—] ; p = parallel fraction [—] ; N = number of cores [—]',
      'Perf = performance [1/s] ; t = run time [s]'
    ],
    'ce-power': [
      '★ P_dyn = switching power [W] ; α = activity factor: share of the capacitance switching each cycle [—] ; C = switched capacitance [F] ; V = supply voltage [V] ; f = clock frequency [Hz]',
      '★ P = total chip power [W] ; P_dyn = dynamic power [W] ; P_leak = leakage power, grows with temperature [W]',
      'f_max = highest stable clock [Hz] ; V = supply voltage [V] ; V_th = transistor threshold voltage [V] ; a = velocity-saturation exponent ≈ 1.3 [—]',
      '★ E_op = energy per operation [J] ; P = power [W] ; ops/s = operation rate [1/s]'
    ],
    'ce-tradeoffs': [
      'E/op = energy per operation [J]',
      'Throughput = work completed per second [1/s] ; parallelism = operations in flight [—] ; latency = time per operation [s]',
      'Cost/unit = cost per chip [$] ; NRE = one-time design and mask cost [$] ; volume = units built [—] ; unit cost = manufacturing cost per chip [$]'
    ],
    'ce-switch': [
      '★ packets/s = forwarding rate [1/s] ; BW_total = switch capacity [b/s] ; size = packet size [B]',
      'events/s = control-plane events per second [1/s] ; packets/s = data-plane packets per second [1/s]',
      'CoPP rate = packets allowed to reach the switch CPU [packets/s] ; CPU capacity = what the CPU can process [packets/s]'
    ],
    'apx-units': [
      'hex digit = one digit 0…F, holds 4 bits [—]',
      'GiB = gibibyte, 2^30 bytes [B] ; GB = gigabyte, 10^9 bytes [B]',
      'n = number of bits [—] ; range = smallest … largest signed value [—]'
    ],
    'apx-latency': [
      'cycles = clock cycles spent [—] ; t = time [s] ; f = clock frequency [Hz]',
      't_light = propagation delay per metre of fiber [ns/m]',
      'level = step of the memory/storage hierarchy'
    ],
    'apx-osvocab': [
      'Process = running program ; address space = its private memory ; threads = its execution streams',
      'Context switch = time to change threads [µs]',
      'Page = unit of virtual memory [B]'
    ],
    'apx-linux': [
      'Link BW = PCIe bandwidth [GB/s] ; lanes = number of PCIe lanes [—] ; GT/s = transfers per second per lane [GT/s] ; encoding = payload efficiency [—]',
      '★ Error rate = errors per second [1/s] ; Δerrors = counter difference [—] ; Δt = time between readings [s]',
      'T = temperature [°C] ; raw = register value from the sensor [—] ; 256 = scale factor of the fixed-point format [—]'
    ]
  },
  'sipho-course': {
    'sp-why': [
      'Loss_Cu = copper channel loss [dB] ; f = signal frequency [Hz] ; √f term = skin effect, f term = dielectric loss',
      '★ Loss_fiber = fiber attenuation [dB] ; α = attenuation coefficient [dB/km] ; L = fiber length [km]',
      'dB = power ratio on a log scale [dB] ; P_in = input power [W] ; P_out = output power [W]'
    ],
    'sp-wg': [
      'θ_c = critical angle for total internal reflection [°] ; n_clad = cladding refractive index [—] ; n_core = core refractive index [—]',
      'λ_eff = wavelength inside the waveguide [nm] ; λ = free-space wavelength [nm] ; n_eff = effective index of the guided mode [—]',
      '★ Δλ_res = shift of a resonance [nm] ; λ = wavelength [nm] ; dn/dT = thermo-optic coefficient [1/K] ; ΔT = temperature change [K] ; n_g = group index [—]'
    ],
    'sp-passive': [
      'φ = optical phase [rad] ; n_eff = effective index [—] ; L = path length [m] ; λ = wavelength [m]',
      'P_out = output power [W] ; P_in = input power [W] ; Δφ = phase difference between the two arms [rad]',
      'm = resonance order, an integer [—] ; λ = resonant wavelength [m] ; n_eff = effective index [—] ; L_ring = ring circumference [m]',
      'FSR = free spectral range: spacing of resonances [nm] ; λ = wavelength [nm] ; n_g = group index [—] ; L = ring circumference [nm]'
    ],
    'sp-coupling': [
      '★ η = coupling efficiency, 0…1 [—] ; w_1, w_2 = mode-field radii of the two modes [µm] ; d = lateral offset between them [µm]',
      '★ Loss = coupling loss [dB] ; η = coupling efficiency [—]',
      'θ = fiber angle from vertical [°] ; n_eff = effective index of the grating region [—] ; λ = wavelength [µm] ; Λ = grating period [µm]'
    ],
    'sp-mod': [
      'Δφ = phase shift [rad] ; Δn = change of refractive index [—] ; L = modulator length [m] ; λ = wavelength [m]',
      'V_π = voltage for a π (half-wave) phase shift [V] ; V_πL = modulation efficiency figure [V·cm] ; L = phase-shifter length [cm]',
      '★ ER = extinction ratio [dB] ; P_1 = optical power of a "1" [W] ; P_0 = optical power of a "0" [W]',
      '★ E_bit = drive energy per bit [J, usually fJ] ; C = modulator capacitance [F] ; V = drive voltage swing [V]'
    ],
    'sp-det': [
      'I_ph = photocurrent [A] ; R = responsivity [A/W] ; P_opt = received optical power [W]',
      'R = responsivity [A/W] ; η = quantum efficiency [—] ; q = electron charge, 1.6·10⁻¹⁹ [C] ; λ = wavelength [m, or µm in the short form] ; h = Planck constant [J·s] ; c = speed of light [m/s]',
      'f_3dB = bandwidth [Hz] ; R_L = load / TIA input resistance [Ω] ; C = photodiode plus pad capacitance [F]',
      '★ SNR = signal-to-noise ratio [—] ; I_sig = signal current [A] ; i_th = thermal (TIA) noise current [A rms] ; i_shot = shot noise [A rms] ; i_RIN = laser intensity noise [A rms]'
    ],
    'sp-laser': [
      '★ P_out = optical output power [W] ; η_d = differential quantum efficiency [—] ; hν = photon energy [J] ; q = electron charge [C] ; I = drive current [A] ; I_th = threshold current [A]',
      '★ I_th(T) = threshold current at temperature T [A] ; I_0 = reference threshold [A] ; T = temperature [K] ; T_0 = characteristic temperature of the laser [K]',
      'λ_B = Bragg (lasing) wavelength [nm] ; n_eff = effective index [—] ; Λ = grating period [nm]',
      '★ η_WPE = wall-plug efficiency [—] ; P_opt = optical output [W] ; I = drive current [A] ; V = forward voltage [V]'
    ],
    'sp-pdk': [
      'Δλ = resonance shift [nm] ; ∂λ/∂w = sensitivity to waveguide width [nm/nm] ; Δw = width error [nm]',
      '★ P_tune = heater power needed [mW] ; Δλ = shift to correct [nm] ; tuning efficiency = shift per heater power [nm/mW]',
      '★ Yield = fraction of good parts [—] ; yield_i = yield of step i [—] ; Π = product over all steps'
    ],
    'fo-fiber': [
      'NA = numerical aperture [—] ; n_core, n_clad = refractive indices of core and cladding [—]',
      'V = normalised frequency [—] ; a = core radius [µm] ; NA = numerical aperture [—] ; λ = wavelength [µm]',
      'λ_c = cut-off wavelength: above it the fiber is single-mode [nm] ; a = core radius [nm] ; NA = numerical aperture [—]'
    ],
    'fo-loss': [
      'α_R = Rayleigh scattering loss [dB/km] ; λ = wavelength [µm]',
      'D(λ) = chromatic dispersion [ps/(nm·km)] ; S_0 = dispersion slope at λ_0 [ps/(nm²·km)] ; λ = wavelength [nm] ; λ_0 = zero-dispersion wavelength [nm]',
      '★ Δτ = pulse spreading [ps] ; D = dispersion [ps/(nm·km)] ; L = fiber length [km] ; Δλ = source spectral width [nm]',
      'UI = unit interval: duration of one symbol [s] ; baud rate = symbols per second [Bd]'
    ],
    'fo-connect': [
      'RL = return loss [dB] ; P_refl = reflected power [W] ; P_in = incident power [W]',
      'R = reflectance [—] ; n_1, n_2 = refractive indices on each side of the interface [—]',
      '★ IL_total = total insertion loss of the connectors [dB] ; IL_connector = loss of each mated pair [dB]'
    ],
    'fo-cabling': [
      '★ N_links = number of links [—] ; N_GPU = number of GPUs [—] ; BW_GPU = network bandwidth per GPU [Gb/s] ; BW_lane = bandwidth per link [Gb/s]',
      'N_fibers = number of fibers [—] ; N_links = links per tier [—] ; tiers = number of switch tiers above the leaf [—] ; 2 = transmit + receive',
      'Bend radius = minimum bend radius [mm] ; cable diameter = outer diameter of the cable [mm]'
    ],
    'fo-iface': [
      'Δf = frequency offset [Hz] ; c = speed of light [m/s] ; Δλ = wavelength offset [m] ; λ = wavelength [m]',
      'bit rate = line rate [b/s] ; baud = symbol rate [Bd] ; bits/symbol = 2 for PAM4 [—]',
      '★ N_fiber = fibers per engine [—] ; N_lanes = lanes per engine [—]',
      '★ Δλ_worst = expected worst laser offset [nm] ; μ = mean offset of the lot [nm] ; σ = standard deviation of the spread [nm] ; N = number of lasers [—]'
    ],
    'sp-budget': [
      '★ Budget = allowed loss [dB] ; P_tx = minimum transmitter power [dBm] ; S_rx = receiver sensitivity [dBm]',
      '★ Loss = total channel loss [dB] ; α = fiber loss [dB/km] ; L = length [km] ; N_c = number of connectors [—] ; L_c = loss per connector [dB] ; penalties = dispersion, reflection, crosstalk penalties [dB]',
      '★ Margin = spare budget [dB] ; Budget = allowed loss [dB] ; Loss = channel loss [dB]',
      'P[dBm] = power in decibels relative to 1 mW [dBm] ; P = power [mW]'
    ],
    'sp-system': [
      '★ E_bit = energy per bit [pJ/bit] ; P = power [W] ; data rate = throughput [Tb/s]',
      '★ Shoreline density = bandwidth per millimetre of chip edge [Tb/s/mm] ; BW = I/O bandwidth [Tb/s] ; edge length = usable chip perimeter [mm]',
      '★ P_switch optics = optics power of the whole switch [W] ; E_bit = energy per bit [pJ/bit] ; total BW = switch bandwidth [Tb/s]'
    ],
    'sp-test': [
      '★ BER = bit error ratio [—] ; errors = bits received wrong [—] ; bits = bits received [—]',
      'OMA = optical modulation amplitude [mW] ; P_1, P_0 = power of a "1" and a "0" [mW]',
      'z = distance to the event [m] ; c = speed of light [m/s] ; t = round-trip time [s] ; n_g = group index of the fiber [—]'
    ],
    'apx-formulas': [
      'E = photon energy [J] ; h = Planck constant [J·s] ; c = speed of light [m/s] ; λ = wavelength [m]',
      'dBm = power relative to 1 mW [dBm] ; P = power [mW]',
      '★ Margin = link margin [dB] ; P_tx = transmit power [dBm] ; S_rx = receiver sensitivity [dBm] ; losses = all channel losses [dB]'
    ],
    'apx-standards': [
      'IL_max = maximum channel insertion loss allowed by the standard [dB] ; DR = 500 m reach class ; FR = 2 km reach class',
      'RL_APC = return loss of an angled (APC) connector [dB]',
      '★ FIT = failure rate [failures per 10⁹ device-hours] ; failures = failures observed [—] ; device-hours = devices × operating hours [h]'
    ],
    'apx-bands': [
      'f = optical frequency [Hz] ; c = speed of light [m/s] ; λ = wavelength [m]',
      'E = photon energy [eV] ; h = Planck constant [J·s] ; c = speed of light [m/s] ; λ = wavelength [m]',
      'λ_laser = actual laser wavelength [nm] ; λ_nom = nominal system wavelength [nm] ; Δλ_spec = allowed unit-to-unit deviation [nm]'
    ],
    'apx-materials': [
      'n_Si, n_SiO₂ = refractive indices of silicon and silica [—]',
      'λ_g = longest wavelength the material absorbs [µm] ; E_g = band-gap energy [eV]',
      'Δn = index change [—] ; dn/dT = thermo-optic coefficient [1/K] ; ΔT = temperature change [K]'
    ]
  },
  'gpu-course': {
    'gp-server': [
      'BW_NVLink = GPU-to-GPU bandwidth [TB/s] ; BW_C2C = GPU-to-CPU link [TB/s] ; BW_NIC = network bandwidth per GPU [TB/s]',
      't = transfer time [s] ; size = data moved [B] ; BW = link bandwidth [B/s] ; latency = fixed delay [s]',
      '★ P_tray = tray power [W] ; P_GPU, P_CPU, P_NIC = power of each part [W] ; P_misc = fans, memory, conversion losses [W]'
    ],
    'gp-package': [
      'BW_HBM = total memory bandwidth [TB/s] ; N_stacks = number of HBM stacks [—] ; BW_stack = bandwidth per stack [TB/s]',
      '★ E_move = energy to move a bit [pJ/bit] ; distance = how far the bit travels [mm]',
      '★ Y = die yield [—] ; D₀ = defect density [defects/cm²] ; A = die area [cm²]'
    ],
    'gp-hbm': [
      'BW_stack = stack bandwidth [B/s] ; width = interface width [bits] ; rate_pin = data rate per pin [b/s] ; 8 = bits per byte',
      't_access = memory latency [ns] ; t_RCD = row-to-column delay [ns] ; t_CL = column (CAS) latency [ns] ; t_on-chip = travel time across the die [ns]',
      'efficiency = useful share of the bandwidth [—] ; useful bytes = bytes the program needed [B] ; bytes transferred = bytes actually moved [B]'
    ],
    'gp-die': [
      't_avg = average access time [ns] ; h_L1, h_L2 = hit rates [—] ; t_L1, t_L2, t_HBM = access times of each level [ns]',
      'cycles = clock cycles [—] ; t = time [s] ; f_clk = clock frequency [Hz]',
      'FLOPS = peak operations per second [FLOP/s] ; N_SM = number of SMs [—] ; FLOP/clk/SM = operations per clock per SM [—] ; f = clock [Hz]'
    ],
    'gp-sm': [
      'issue rate = instructions started per clock [instr/clk]',
      'threads_max = resident threads per SM [—] ; 64 = warps per SM [—] ; 32 = threads per warp [—]',
      'occupancy = share of warp slots in use [—] ; active warps = warps resident on the SM [—]'
    ],
    'gp-warp': [
      'bytes in flight = data that must be requested ahead [B] ; latency = memory latency [s] ; bandwidth = memory bandwidth [B/s]',
      'warps needed = warps per scheduler to hide latency [—] ; latency = load latency [cycles] ; work per warp = cycles of useful work between loads [cycles]',
      '★ 5 µs = network round-trip latency [s] ; 100 GB/s = port bandwidth [B/s] ; result = data in flight per port [B]'
    ],
    'gp-tensor': [
      'FLOPs = floating-point operations [—] ; M, N, K = matrix dimensions [—]',
      'AI = arithmetic intensity [FLOP/B] ; bytes(A), bytes(B), bytes(C) = sizes of the three matrices [B]',
      'ridge = intensity where compute and memory limits meet [FLOP/B] ; FLOPS_peak = peak compute [FLOP/s] ; BW_HBM = memory bandwidth [B/s]'
    ],
    'gp-ladder': [
      't = transfer time [s] ; latency = fixed delay of that rung [s] ; size = data [B] ; BW = bandwidth [B/s]',
      '★ size_½ = message size where latency and bandwidth cost the same [B] ; latency = time per item or fixed delay [s] ; BW = bandwidth [B/s]',
      '5 µs = fabric latency [s] ; 100 GB/s = port bandwidth [B/s]'
    ],
    'gp-journey': [
      '★ T_answer = total response time [s] ; RTT = user network round trip [s] ; queue = waiting time in the server queue [s] ; T_prefill = prompt processing [s] ; T_KV = KV-cache transfer [s] ; n_out = output tokens [—] ; TPOT = time per output token [s]',
      '★ TTFT = time to first token [s] ; RTT = network round-trip time [s] ; queue = waiting time before the request is served [s] ; T_prefill = prompt-processing time [s] ; T_KV = KV-cache transfer time [s]',
      '★ T_KV = KV-cache hand-off time [s] ; bytes_KV = KV-cache size [B] ; BW_link = network bandwidth [B/s]'
    ],
    'gp-tokens': [
      'n_tokens = number of tokens [—] ; characters = text length [—]',
      'x = embedding vector [—, d numbers] ; E = embedding table ; token_id = token number [—] ; d = model width [—]',
      'bytes_embed = table size [B] ; V = vocabulary size [—] ; d = model width [—] ; bytes = bytes per number [B]'
    ],
    'gp-layer': [
      'Attn = attention output ; Q, K, V = query, key and value matrices ; d_k = key dimension [—]',
      'FLOPs/token = operations per generated token [FLOP] ; params = model parameters [—]',
      '★ all-reduces per step = collectives per forward pass [—] ; layers = transformer layers [—]'
    ],
    'gp-prefill': [
      'T_prefill = prompt processing time [s] ; N_params = parameters [—] ; n_prompt = prompt tokens [—] ; FLOPS = peak compute [FLOP/s] ; MFU = achieved share of peak [—]',
      'T_decode step = time per output token [s] ; bytes_weights = model weights read [B] ; bytes_KV = KV cache read [B] ; BW_HBM = memory bandwidth [B/s]',
      'AI_prefill, AI_decode = arithmetic intensity [FLOP/B] ; n_prompt = prompt tokens [—] ; batch = users served together [—]'
    ],
    'gp-kv': [
      'KV/token = cache per token [B] ; L = layers [—] ; h_kv = key/value heads [—] ; d_head = head dimension [—] ; bytes = bytes per number [B]',
      'KV/seq = cache per conversation [B] ; context = tokens in the conversation [—]',
      'users_max = concurrent users that fit [—] ; HBM = GPU memory [B] ; weights = model size [B] ; KV/seq = cache per user [B]'
    ],
    'gp-decode': [
      'TPOT = time per output token [s] ; W = weight bytes [B] ; KV = KV-cache bytes [B] ; BW_eff = effective memory bandwidth [B/s] ; N_act = active parameters [—] ; B = batch size [—] ; FLOPS_eff = effective compute [FLOP/s]',
      'tokens/s per user = speed one user sees [1/s] ; TPOT = time per output token [s]',
      'tokens/s total = GPU-group throughput [1/s] ; B = batch size [—] ; TPOT = time per output token [s]'
    ],
    'gp-sample': [
      'p_i = probability of token i [—] ; z_i = logit (score) of token i [—] ; T = temperature [—]',
      'top-p = probability mass kept [—] ; p_i = token probabilities [—]',
      'logits = scores for each token [—] ; h = final hidden state ; W_out = output projection matrix ; V = vocabulary size [—]'
    ],
    'gp-batch': [
      'throughput = tokens per second [1/s] ; B = batch size [—] ; TPOT(B) = time per token at batch B [s]',
      'TPOT(B) = time per output token at batch size B [s] ; W = weight bytes [B] ; KV = cache bytes per user [B] ; BW = memory bandwidth [B/s]',
      '★ tokens/s/W = energy efficiency [tokens/J] ; throughput = tokens generated per second [tokens/s] ; P_GPU = GPU power [W]'
    ],
    'gp-parallel': [
      'T_all-reduce = collective time [s] ; N = GPUs [—] ; S = data per GPU [B] ; BW = link bandwidth [B/s] ; α = per-step latency [s]',
      'bytes_a2a = all-to-all traffic [B] ; tokens = tokens routed in the batch [—] ; d = model width [—] ; top-k = experts per token [—] ; bytes = bytes per number [B]',
      'bubble = idle fraction of a pipeline [—] ; stages = pipeline stages [—] ; microbatches = micro-batches per step [—]'
    ],
    'gp-net': [
      '★ T_KV = KV transfer time [s] ; n_prompt = prompt tokens [—] ; KV/token = cache per token [B] ; BW = link bandwidth [B/s] ; η = achieved efficiency [—] ; hops = switches crossed [—] ; t_hop = latency per hop [s]',
      'T_a2a = one all-to-all leg [s] ; bytes_a2a = data [B] ; BW = bandwidth [B/s] ; α = latency [s]',
      '800 Gb/s = port line rate [Gb/s] ; 100 GB/s = the same in bytes [GB/s]'
    ],
    'gp-budget': [
      '★ TPOT = time per output token [s] ; T_compute = GPU work per token [s] ; L = layers [—] ; n_coll = collectives per layer [—] ; α = network latency per collective [s] ; Δ_slow = extra delay from congestion or slow links [s]',
      '80 layers × 2 collectives × 6 µs = network time per token [s]',
      'T_answer = total time [s] ; TTFT = time to first token [s] ; n_out = output tokens [—] ; TPOT = time per output token [s]'
    ],
    'gp-impact': [
      '★ tokens/s/MW = output per megawatt [tokens/s/MW] ; P_GPU, P_network = power of GPUs and network [MW]',
      '★ P_optics = optics power [W] ; E_bit = energy per bit [pJ/bit] ; BW = bandwidth [Tb/s]',
      '★ p99 TPOT = 99th-percentile time per token [s] ; TPOT = typical time per token [s]'
    ],
    'apx-gpunum': [
      'cycles = clock cycles [—] ; ns = time [ns] ; GHz = clock frequency [GHz]',
      'B = byte, b = bit ; 800 Gb/s = line rate ; 100 GB/s = byte rate',
      'BDP = bytes in flight [B] ; BW = bandwidth [B/s] ; RTT = round-trip time [s]'
    ],
    'apx-infmath': [
      'W = weight memory [B] ; params = parameters [—] ; bytes = bytes per parameter [B]',
      'FLOPs_prefill = prefill work [FLOP] ; N = parameters [—] ; n_prompt = prompt tokens [—]',
      'TPOT = time per token [s] ; W = weight bytes [B] ; N_GPU = GPUs sharing the model [—] ; BW = memory bandwidth per GPU [B/s] ; η = efficiency [—] ; L = layers [—] ; α = collective latency [s]'
    ],
    'apx-train': [
      'FLOPs_train = training work [FLOP] ; N = parameters [—] ; D = training tokens [—]',
      'T_step = step time [s] ; T_comp = compute [s] ; T_comm = communication [s] ; T_overlap = communication hidden behind compute [s]',
      'bytes_grad AR = gradient traffic per GPU per step [B] ; N = parameters [—] ; bytes = bytes per gradient [B]'
    ],
    'apx-cuda': [
      'blocks = thread blocks launched [—] ; work = total threads needed [—] ; block size = threads per block [—]',
      'T_launch = time to launch one kernel [s] ; kernels per step = kernel launches per step [—]',
      'T_visible = communication time that is not hidden [s] ; T_comm = communication time [s] ; T_overlap = communication hidden behind compute [s]'
    ]
  },
  factory: {
    factory: [
      '★ P_IT = IT power [W] ; N_GPU = number of GPUs [—] ; P_GPU = power per GPU [W] ; k_overhead = factor for CPUs, memory, network, fans [—]',
      '★ PUE = power usage effectiveness [—] ; P_facility = total site power [W] ; P_IT = power reaching the IT equipment [W]',
      'E_year = energy per year [Wh] ; P = average power [W] ; 8,760 = hours per year [h]',
      '★ efficiency = output per energy [tokens/J] ; tokens/s = throughput [1/s] ; W = power [W]'
    ],
    fabric: [
      'N_hosts,2-tier = maximum hosts [—] ; k = switch radix: ports per switch [—]',
      'N_hosts,3-tier = maximum hosts [—] ; k = switch radix [—]',
      '★ oversubscription = blocking ratio [—] ; BW_down = bandwidth toward servers [Tb/s] ; BW_up = bandwidth toward the spine [Tb/s]',
      'hops = switches a packet crosses [—]'
    ],
    rack: [
      'BW_NVLink,rack = total NVLink bandwidth [TB/s] ; 72 = GPUs [—] ; 1.8 TB/s = NVLink per GPU [TB/s]',
      '★ P_rack = rack power [W] ; P_trays = compute trays [W] ; P_NVSwitch = switch trays [W] ; P_aux = fans, power shelves, management [W]',
      'IL_copper = copper insertion loss [dB] ; α(f) = loss per metre at frequency f [dB/m] ; L = length [m]'
    ],
    tray: [
      'BW_scale-up = NVLink bandwidth per GPU [Tb/s] ; BW_scale-out = network bandwidth per GPU [Tb/s]',
      '★ P_tray = tray power [W] ; P_superchip = one CPU + GPU module [W] ; P_NICs = network cards [W] ; P_misc = other parts [W]',
      'I = current [A] ; P = power [W] ; V = busbar voltage [V]'
    ],
    gpu: [
      'BW_HBM = memory bandwidth [B/s] ; stacks = number of HBM stacks [—] ; bus width = bits per stack [bits] ; data rate = per pin [b/s]',
      'AI = arithmetic intensity [FLOP/B] ; FLOPs = operations [—] ; bytes moved = data read and written [B]',
      'Perf = achieved performance [FLOP/s] ; Peak_FLOPS = compute limit [FLOP/s] ; BW_mem = memory bandwidth [B/s] ; AI = arithmetic intensity [FLOP/B]'
    ],
    die: [
      '★ Y = yield [—] ; D₀ = defect density [defects/cm²] ; A = die area [cm²]',
      'DPW = dies per wafer [—] ; d = wafer diameter [mm] ; A = die area [mm²]',
      'cost per good die = manufacturing cost of one working die [$] ; wafer cost = cost of one processed wafer [$] ; DPW = dies per wafer [—] ; Y = yield [—]'
    ],
    sm: [
      'FLOPS_peak = peak compute [FLOP/s] ; N_SM = SMs [—] ; ops/clk/SM = operations per clock per SM [—] ; f_clk = clock [Hz]',
      'FMA = fused multiply-add instruction ; FLOPs = operations [—]',
      'occupancy = share of warp slots used [—] ; active warps = warps resident on the SM [—] ; max warps = hardware limit [—]'
    ],
    tensor: [
      'C_ij = output element [—] ; A_ik, B_kj = input elements [—] ; k = summation index',
      'FLOPs_GEMM = operations [—] ; M, N, K = matrix dimensions [—]',
      'FLOPs_train = training work [FLOP] ; N_params = parameters [—] ; N_tokens = training tokens [—]'
    ],
    gates: [
      'S = sum bit [—] ; A, B = input bits [—] ; C_in = carry in [—] ; ⊕ = exclusive OR',
      'C_out = carry out [—] ; A, B = input bits [—] ; C_in = carry in [—]',
      't_ripple = adder delay [s] ; n = word width [bits] ; t_carry = delay per bit [s]'
    ],
    cmos: [
      '★ P_dyn = dynamic power [W] ; α = activity factor [—] ; C = switched capacitance [F] ; V = supply voltage [V] ; f = clock [Hz]',
      'P_leak = leakage power [W] ; V = supply voltage [V] ; I_leak = leakage current [A]',
      't_d = gate delay [s] ; C = load capacitance [F] ; V = supply voltage [V] ; I_on = transistor on-current [A]'
    ],
    transistor: [
      'I_D,sat = drain current in saturation [A] ; μ = carrier mobility [cm²/(V·s)] ; C_ox = gate capacitance per area [F/cm²] ; W, L = channel width and length [m] ; V_GS = gate voltage [V] ; V_th = threshold voltage [V]',
      'SS = sub-threshold swing [mV/decade] ; k = Boltzmann constant [J/K] ; T = temperature [K] ; q = electron charge [C]',
      'I_on = current when on [A] ; I_off = leakage when off [A]'
    ],
    networks: [
      '★ N_links = optical links [—] ; N_GPU = GPUs [—] ; tiers = switch tiers [—]',
      '★ N_optics = transceivers [—] ; N_links = links [—]',
      'BW_bisection = bandwidth across the middle [Tb/s] ; N = endpoints [—] ; R_link = rate per link [Tb/s]'
    ],
    journey: [
      't = end-to-end latency [s] ; t_ser = serialisation [s] ; t_prop = propagation [s] ; t_switch = switch latency [s] ; t_queue = queueing [s]',
      't_ser = time to clock the bits out [s] ; bits = message size [bits] ; rate = line rate [b/s]',
      't_prop = propagation delay [s] ; L = fiber length [m] ; n = group index ≈ 1.47 [—] ; c = speed of light [m/s]'
    ],
    savings: [
      '★ E_bit = energy per bit [pJ/bit] ; P = power [W] ; R = data rate [Tb/s]',
      '★ ΔP = power saved [W] ; N_ports = optical ports [—] ; P_pluggable = power per pluggable port [W] ; P_CPO = power per CPO port [W]',
      '★ ΔE_year = facility energy saved per year [Wh] ; ΔP = power saved [W] ; PUE = facility overhead factor [—] ; 8,760 = hours per year [h]'
    ],
    scale: [
      'E_bit = energy per bit [pJ/bit] ; distance = how far data travels [m]',
      't_prop = propagation delay [s] ; L = length [m] ; v = signal speed [m/s]',
      'size ratio = largest scale ÷ smallest scale [—]'
    ],
    'apx-factory': [
      '★ PUE = power usage effectiveness [—] ; P_facility = site power [W] ; P_IT = IT power [W]',
      '★ Q = heat removed [W] ; ṁ = coolant mass flow [kg/s] ; c_p = specific heat [J/(kg·K)] ; ΔT = coolant temperature rise [K]',
      '★ λ_sys = system failure rate [1/h] ; λ_i = failure rate of part i [1/h] ; MTBF = mean time between failures [h]',
      'cost_energy = electricity cost [$] ; P = IT power [kW] ; PUE = facility overhead factor [—] ; hours = operating hours [h] ; price = electricity price [$/kWh]'
    ],
    'apx-topology': [
      'k = switch radix [—]',
      'N_switch,2-tier = switches [—] ; k = radix [—]',
      'BW_bisection = bisection bandwidth [Tb/s] ; N = endpoints [—] ; R = link rate [Tb/s]',
      '★ oversub = blocking ratio [—] ; BW_down, BW_up = downlink and uplink bandwidth [Tb/s]'
    ],
    'apx-gpu': [
      'Perf = achieved performance [FLOP/s] ; Peak = compute limit [FLOP/s] ; BW = memory bandwidth [B/s] ; AI = arithmetic intensity [FLOP/B]',
      'concurrency = work items in flight [—] ; latency = time per item or fixed delay [s] ; throughput = items completed per second [items/s]',
      'mem_train = training memory [B] ; 16 B = bytes per parameter [B] ; N_params = parameters [—]'
    ],
    'apx-traffic': [
      'T_ring AR = all-reduce time [s] ; N = GPUs [—] ; S = data per GPU [B] ; B = link bandwidth [B/s] ; α = per-step latency [s]',
      '★ T_step = step time [s] ; T_comp = compute [s] ; T_comm = communication [s] ; T_overlap = hidden communication [s]',
      '★ T_job = synchronous step time [s] ; max over all GPUs = the slowest GPU or link sets it'
    ]
  },
  'cpo-course': {
    'cs-fabric': [
      '★ BW_switch = total switching capacity [Tb/s] ; N_ports = number of ports [—] ; R_port = rate per port [Gb/s]',
      'pps = packets per second [1/s] ; R = port rate [b/s] ; L = packet length [B] ; 20 B = preamble plus inter-frame gap [B] ; 8 = bits per byte',
      'k = switch radix: ports per switch [—] ; k²/2 = maximum hosts [—]'
    ],
    'cs-why': [
      '★ IL_trace = trace insertion loss [dB] ; α(f) = loss per unit length at frequency f [dB/mm] ; L = trace length [mm]',
      '★ E_bit = energy per bit [pJ/bit] ; P = power [W] ; R = data rate [Tb/s]',
      '★ P_pluggable = power of one pluggable port [W] ; P_long SerDes = host SerDes driving the long trace [W] ; P_DSP = module DSP retimer [W] ; P_optics = lasers, drivers, receivers [W]'
    ],
    'cs-chassis': [
      '★ P_box = switch power [W] ; P_ASIC = switch chip [W] ; P_OE = optical engines [W] ; P_ELS = external laser sources [W] ; P_fans/pumps = cooling [W] ; P_conv loss = power-conversion losses [W]',
      '★ P_conv loss = conversion loss [W] ; P_out = power delivered to the loads [W] ; η = converter efficiency [—]',
      '★ Q = heat removed [W] ; ṁ = coolant mass flow [kg/s] ; c_p = coolant specific heat [J/(kg·K)] ; ΔT = coolant temperature rise [K]'
    ],
    'cs-package': [
      '★ BW density = shoreline density [Tb/s/mm] ; lanes = lanes along the edge [—] ; R_lane = rate per lane [Tb/s] ; edge length = usable die edge [mm]',
      'N_OE = number of optical engines [—] ; BW_total = switch bandwidth [Tb/s] ; BW_per OE = bandwidth per engine [Tb/s]',
      '★ Y_pkg = package yield [—] ; Y_OE = yield of one optical engine [—] ; N = engines per package [—] ; Y_ASIC = switch-die yield [—] ; Y_assy = assembly yield [—]'
    ],
    'cs-asic': [
      'B = buffer size [B] ; RTT = round-trip time [s] ; C = port rate [B/s]',
      't_queue = queueing delay [s] ; Q = queue size [B] ; C = output rate [B/s]',
      'ρ = utilisation, 0…1 [—] ; λ = arrival rate [packets/s] ; μ = service rate [packets/s]'
    ],
    'cs-serdes': [
      'R_b = bit rate [b/s] ; R_s = symbol (baud) rate [Bd] ; M = number of signal levels, 4 for PAM4 [—]',
      'R_s = symbol rate [GBd] ; 212.5 Gb/s = lane bit rate incl. FEC overhead [Gb/s] ; 2 = bits per PAM4 symbol',
      '★ f_Nyquist = Nyquist frequency that sets the channel-loss spec [GHz] ; R_s = symbol rate [GBd]',
      'eye_PAM4, eye_NRZ = vertical eye opening [V] ; −9.5 dB = SNR penalty of PAM4 [dB]'
    ],
    'cs-oe': [
      '★ P_OE = optical-engine power [W] ; P_drivers = modulator drivers [W] ; P_TIAs = receiver amplifiers [W] ; P_heaters = ring heaters [W] ; P_ctrl = control and monitoring [W]',
      'P_drive = modulator drive power [W] ; C = modulator capacitance [F] ; V = drive swing [V] ; R_b = bit rate [b/s]',
      '★ E_bit,OE = engine energy per bit [pJ/bit] ; P_OE = engine power [W] ; BW_OE = engine bandwidth [Tb/s]'
    ],
    'cs-laser': [
      'P_out = optical output [mW] ; η_slope = slope efficiency [W/A] ; I = drive current [mA] ; I_th = threshold current [mA]',
      '★ WPE = wall-plug efficiency [—] ; P_opt = optical output [W] ; I = current [A] ; V = forward voltage [V]',
      '★ P_lane = optical power per lane [dBm] ; P_laser = laser output [dBm] ; N = lanes fed by one laser [—] ; IL_split = excess loss of the splitter [dB]'
    ],
    'cs-mrm': [
      'FSR = free spectral range [nm] ; λ = wavelength [nm] ; n_g = group index [—] ; L = ring circumference [nm]',
      'Q = quality factor [—] ; λ = resonance wavelength [nm] ; Δλ_FWHM = resonance width at half maximum [nm]',
      'Δλ = resonance shift [nm] ; λ = wavelength [nm] ; Δn_eff = effective-index change from the voltage [—] ; n_g = group index [—]',
      '★ ER = extinction ratio [dB] ; P₁, P₀ = power of a "1" and a "0" [mW]'
    ],
    'cs-ringlock': [
      '★ Δλ/ΔT = thermal drift of the ring [nm/K]',
      '★ P_heater = heater power needed [mW] ; Δλ = shift to correct [nm] ; η_tune = tuning efficiency [nm/mW]',
      'f_loop = lock-loop bandwidth [Hz] ; f_disturbance = fastest thermal disturbance [Hz]'
    ],
    'cs-fiber': [
      '★ P_lane = optical power per lane [dBm] ; P_laser = laser output [dBm] ; N_split = lanes sharing one laser [—] ; IL_split = splitter excess loss [dB]',
      '★ Δλ_tune = ring heater tuning range [nm] ; Δλ_fab = ring fab spread [nm] ; dλ/dT = ring drift [nm/K] ; ΔT = temperature range [K] ; Δλ_laser = laser-to-laser wavelength spread [nm]',
      '★ P_lane,min = worst-case lane power [dBm] ; P_lane,nom = nominal lane power [dBm] ; ΔP_laser = weakest laser below nominal [dB] ; ΔP_imbalance = worst splitter port [dB]'
    ],
    'cs-rx': [
      'I_ph = photocurrent [A] ; ℜ = responsivity [A/W] ; P_in = received optical power [W]',
      'V_out = TIA output voltage [V] ; I_ph = photocurrent [A] ; Z_TIA = transimpedance gain [Ω]',
      'i²_n,th = thermal-noise current, squared [A²] ; k = Boltzmann constant [J/K] ; T = temperature [K] ; B = bandwidth [Hz] ; R = resistance [Ω]',
      '★ SNR = signal-to-noise ratio [—] ; I_ph = signal current [A] ; Σi²_n = sum of all noise powers [A²]'
    ],
    'cs-lane': [
      '★ P_rx = power at the detector [dBm] ; P_laser = laser power [dBm] ; ΣIL_i = sum of all losses on the way [dB]',
      '★ E_bit,link = energy per bit of the whole link [pJ/bit] ; P_i = power of each block [W] ; R = data rate [Tb/s]',
      '★ BER_post = bit error ratio after FEC [—] ; BER_pre = before FEC [—] ; FEC = the error-correction code used'
    ],
    'cs-budget': [
      'P(dBm) = power in dBm [dBm] ; P = power [mW]',
      '★ P_rx = received power [dBm] ; P_laser = laser power [dBm] ; ΣIL_i = all losses [dB]',
      '★ Margin = link margin [dB] ; P_rx = received power [dBm] ; S_rx = receiver sensitivity [dBm] ; Σpenalties = dispersion, crosstalk, ageing penalties [dB]'
    ],
    'cs-power': [
      '★ E_bit = energy per bit [pJ/bit] ; P = power [W] ; R = data rate [Tb/s]',
      '★ P_optics = optics power of the switch [W] ; N_ports = ports [—] ; R_port = rate per port [Tb/s] ; E_bit = energy per bit [pJ/bit]',
      '★ ratio = CPO improvement factor [—] ; E_pluggable, E_CPO = energy per bit of each solution [pJ/bit]'
    ],
    'cs-loops': [
      'u = controller output, e.g. heater power [mW] ; K_p = proportional gain [mW per unit error] ; K_i = integral gain [mW per unit error per s] ; e = error: target − measured [—, e.g. pm or µA]',
      'f_s = sample rate [Hz] ; f_BW = loop bandwidth [Hz]',
      '★ headroom = actuator range left [—, %] ; u_max = actuator maximum [mW] ; u = present actuator value [mW]'
    ],
    'cs-job': [
      '★ σ_total = combined spread [unit of the budget] ; σ_i = standard deviation of each independent contributor [same unit]',
      '★ worst case = worst-case total [unit of the budget] ; Δ_i = worst-case deviation of each contributor [same unit]',
      '★ A = availability [—] ; MTBF = mean time between failures [h] ; MTTR = mean time to repair [h]',
      '★ margin = spare capability [unit of the budget] ; capability = what the design delivers ; requirement = what is needed'
    ],
    'apx-photonics': [
      'f = optical frequency [Hz] ; c = speed of light [m/s] ; λ = wavelength [m]',
      'E_ph = photon energy [J or eV] ; h = Planck constant [J·s] ; c = speed of light [m/s] ; λ = wavelength [m]',
      'dB = power ratio [dB] ; P₂, P₁ = the two powers [W]',
      'n = refractive index [—] ; c = speed of light in vacuum [m/s] ; v = speed in the material [m/s]'
    ],
    'apx-si': [
      '★ BER_NRZ = bit error ratio [—] ; Q = Q-factor: eye opening over noise [—] ; erfc = complementary error function',
      'Q = Q-factor [—] ; μ₁, μ₀ = mean levels of "1" and "0" [V] ; σ₁, σ₀ = noise on each level [V rms]',
      '★ RS(544,514) = Reed-Solomon code: 544 symbols per codeword, 514 carry data [—] ; 15 = correctable symbols per codeword [—]'
    ],
    'apx-ppt': [
      '★ I = current [A] ; P = power [W] ; V = supply voltage [V]',
      '★ V_drop = voltage drop [V] ; I = current [A] ; R = path resistance [Ω]',
      '★ T_j = junction temperature [°C] ; T_coolant = coolant temperature [°C] ; P = power [W] ; Σθ = sum of thermal resistances [K/W]',
      'ε = thermal mismatch strain [—] ; Δα = difference in expansion coefficients [1/K] ; ΔT = temperature change [K]'
    ],
    'apx-rel': [
      '★ FIT = failure rate [failures per 10⁹ device-hours]',
      '★ R(t) = probability of surviving to time t [—] ; λ = failure rate [1/h] ; t = time [h]',
      '★ AF = acceleration factor [—] ; E_a = activation energy [eV] ; k = Boltzmann constant, 8.617·10⁻⁵ [eV/K] ; T_use, T_stress = use and stress temperatures [K]'
    ],
    'apx-cheat': [
      'P(dBm) = optical power [dBm] ; P = power [mW]',
      '★ E_bit = energy per bit [pJ/bit] ; P = power [W] ; R = data rate [Tb/s]',
      '★ T_j = junction temperature [°C] ; T_c = coolant or case temperature [°C] ; P = power [W] ; θ = thermal resistance [K/W]',
      'R_b = bit rate [b/s] ; R_s = symbol rate [Bd] ; M = signal levels [—]'
    ]
  },
  'thermal-course': {
    'th-map': [
      '★ q″ = heat flux [W/cm²] ; P = power [W] ; A = area [cm²]',
      'P_total = total heat [W] ; P_i = power of each component [W]',
      'P = power [W] ; V = voltage [V] ; I = current [A]'
    ],
    'th-modes': [
      'q = heat flow [W] ; k = thermal conductivity [W/(m·K)] ; A = area [m²] ; ΔT = temperature difference [K] ; L = thickness [m]',
      'q = heat flow [W] ; h = heat-transfer coefficient [W/(m²·K)] ; A = wetted area [m²] ; ΔT = surface-to-fluid difference [K]',
      'q = radiated heat [W] ; ε = emissivity, 0…1 [—] ; σ = Stefan–Boltzmann constant [W/(m²·K⁴)] ; A = area [m²] ; T₁, T₂ = surface and surroundings temperature [K]'
    ],
    'th-network': [
      '★ ΔT = temperature rise [K] ; P = heat flow [W] ; θ = thermal resistance [K/W]',
      'θ_cond = conduction resistance [K/W] ; L = layer thickness [m] ; k = conductivity [W/(m·K)] ; A = area [m²]',
      '★ T_j = junction temperature [°C] ; T_coolant = coolant temperature [°C] ; P = power [W] ; θ_i = each resistance in series [K/W]',
      'θ_tot = combined resistance [K/W] ; θ_i = each parallel path [K/W]'
    ],
    'th-tim': [
      'R″_TIM = area-specific TIM resistance [K·cm²/W] ; BLT = bond-line thickness [cm] ; k = TIM conductivity [W/(cm·K)] ; R″_c1, R″_c2 = contact resistances at both surfaces [K·cm²/W]',
      'θ_TIM = TIM resistance [K/W] ; R″_TIM = area-specific resistance [K·cm²/W] ; A = area [cm²]',
      '★ ΔT_TIM = temperature drop across the TIM [K] ; q″ = heat flux [W/cm²] ; R″_TIM = area-specific resistance [K·cm²/W]'
    ],
    'th-spread': [
      'θ_sp = spreading resistance [K/W] ; k = conductivity [W/(m·K)] ; a = heat-source radius [m]',
      '★ ΔT_hot spot = extra temperature at a hot spot [K] ; q″_local = local heat flux [W/cm²] ; R″ = area-specific resistance [K·cm²/W]',
      'k_eff,VC = effective conductivity of a vapor chamber [W/(m·K)] ; k_Cu = copper conductivity ≈ 400 [W/(m·K)]'
    ],
    'th-coldplate': [
      'θ_conv = convection resistance [K/W] ; h = heat-transfer coefficient [W/(m²·K)] ; A_eff = effective wetted area [m²]',
      'A_eff = effective area [m²] ; A_base = base area [m²] ; η_fin = fin efficiency [—] ; A_fins = fin surface [m²]',
      'η_fin = fin efficiency [—] ; m = fin parameter [1/m] ; L = fin height [m] ; h = heat-transfer coefficient [W/(m²·K)] ; P = fin perimeter [m] ; k = fin conductivity [W/(m·K)] ; A_c = fin cross-section [m²]',
      'h = heat-transfer coefficient [W/(m²·K)] ; Nu = Nusselt number [—] ; k = fluid conductivity [W/(m·K)] ; D_h = hydraulic diameter of the channel [m]'
    ],
    'th-loop': [
      '★ Q = heat carried [W] ; ṁ = mass flow [kg/s] ; c_p = specific heat [J/(kg·K)] ; ΔT = temperature rise [K]',
      'ṁ = mass flow [kg/s] ; ρ = density [kg/m³] ; V̇ = volume flow [m³/s]',
      'P_pump = pump electrical power [W] ; ΔP = pressure drop of the loop [Pa] ; V̇ = volume flow [m³/s] ; η = pump efficiency [—]'
    ],
    'th-crosstalk': [
      '★ ΔT_ring = ring temperature change [K] ; θ_c = coupling resistance from ASIC power to ring temperature [K/W] ; ΔP_ASIC = ASIC power change [W]',
      '★ Δλ = resonance drift [nm] ; dλ/dT = thermal drift coefficient [nm/K] ; ΔT = temperature change [K]',
      '★ P_heater,max = heater power available [mW] ; Δλ_worst = worst-case drift to correct [nm] ; η_tune = tuning efficiency [nm/mW]'
    ],
    'th-transient': [
      'τ = thermal time constant [s] ; R_th = thermal resistance [K/W] ; C_th = heat capacity [J/K]',
      'C_th = heat capacity [J/K] ; m = mass [kg] ; c_p = specific heat [J/(kg·K)]',
      'T(t) = temperature over time [°C] ; T₀ = start temperature [°C] ; P = power step [W] ; R = thermal resistance [K/W] ; t = time [s] ; τ = time constant [s]'
    ],
    'th-laser': [
      '★ I_th(T) = threshold current [mA] ; I₀ = reference threshold [mA] ; T = temperature [K] ; T₀ = characteristic temperature [K]',
      'Δλ = laser wavelength drift per kelvin [nm/K]',
      '★ AF = ageing acceleration factor [—] ; E_a = activation energy [eV] ; k = Boltzmann constant [eV/K] ; T_use = use temperature [K] ; T_op = higher operating temperature [K]'
    ],
    'th-mech': [
      'δ = expansion [m] ; α = CTE: coefficient of thermal expansion [1/K] ; L = length [m] ; ΔT = temperature change [K]',
      'ε = mismatch strain [—] ; Δα = CTE difference [1/K] ; ΔT = temperature change [K]',
      '★ η = coupling efficiency [—] ; d = lateral offset [µm] ; w = mode-field radius [µm]'
    ],
    'th-test': [
      '★ θ = measured thermal resistance [K/W] ; T_j = junction temperature [°C] ; T_ref = reference (coolant or case) temperature [°C] ; P = power [W]',
      'ΔV_f = forward-voltage change of the diode [mV] ; K = temperature coefficient [mV/K] ; ΔT = temperature change [K]',
      'error = model error [K] ; T_model = predicted temperature [°C] ; T_measured = measured temperature [°C]'
    ],
    'th-calc-stack': [
      '★ T_j = junction temperature [°C] ; T_coolant = coolant temperature [°C] ; P = power [W] ; θ_die, θ_TIM1, θ_lid, θ_TIM2, θ_CP = resistance of each layer [K/W]',
      'θ = layer resistance [K/W] ; L = thickness [m] ; k = conductivity [W/(m·K)] ; A = area [m²]',
      'θ_conv = cold-plate convection resistance [K/W] ; h = heat-transfer coefficient [W/(m²·K)] ; A = wetted area [m²]'
    ],
    'th-calc-flow': [
      '★ ΔT_coolant = coolant temperature rise [K] ; Q = heat [W] ; ṁ = mass flow [kg/s] ; c_p = specific heat [J/(kg·K)]',
      '1 L/min of water = flow [L/min] ; 70 W/K = heat carried per kelvin of rise [W/K]',
      'T_out = outlet temperature [°C] ; T_in = inlet temperature [°C] ; ΔT = rise [K]'
    ],
    'th-calc-step': [
      'ΔT_ring(t) = ring temperature change over time [K] ; θ_c = coupling resistance [K/W] ; ΔP = power step [W] ; t = time [s] ; τ = time constant [s]',
      '★ (dλ/dt)_max = fastest resonance drift [nm/s] ; dλ/dT = drift coefficient [nm/K] ; θ_c = coupling [K/W] ; ΔP = power step [W] ; τ = time constant [s]',
      '★ τ_loop = lock-loop response time [s] ; τ_thermal = thermal time constant [s]'
    ],
    'apx-thermo': [
      'ΔU = change of internal energy [J] ; Q = heat added [J] ; W = work done by the system [J]',
      'COP = coefficient of performance [—] ; Q_cold = heat removed [W] ; W = compressor work [W]',
      'COP_Carnot = ideal limit [—] ; T_c, T_h = cold and hot temperatures [K]',
      '★ PUE = power usage effectiveness [—] ; P_facility = site power [W] ; P_IT = IT power [W]'
    ],
    'apx-props': [
      'α_th = thermal diffusivity [m²/s] ; k = conductivity [W/(m·K)] ; ρ = density [kg/m³] ; c_p = specific heat [J/(kg·K)]',
      'Bi = Biot number [—] ; h = heat-transfer coefficient [W/(m²·K)] ; L = characteristic length [m] ; k = conductivity [W/(m·K)]',
      'δ = expansion [m] ; α_CTE = expansion coefficient [1/K] ; L = length [m] ; ΔT = temperature change [K]'
    ],
    'apx-fluids': [
      'Re = Reynolds number [—] ; ρ = density [kg/m³] ; v = velocity [m/s] ; D = channel diameter [m] ; μ = dynamic viscosity [Pa·s]',
      'Nu = Nusselt number [—] ; Re = Reynolds number [—] ; Pr = Prandtl number [—]',
      '★ ΔP = pressure drop [Pa] ; f = Darcy friction factor [—] ; L = channel length [m] ; D = diameter [m] ; ρ = density [kg/m³] ; v = velocity [m/s]',
      'Pr = Prandtl number [—] ; μ = viscosity [Pa·s] ; c_p = specific heat [J/(kg·K)] ; k = conductivity [W/(m·K)]'
    ],
    'apx-thform': [
      'q = heat flow [W] ; k = conductivity [W/(m·K)] ; A = area [m²] ; ΔT = temperature difference [K] ; L = thickness [m] ; h = heat-transfer coefficient [W/(m²·K)]',
      '★ T_j = junction temperature [°C] ; T_coolant = coolant temperature [°C] ; P = power [W] ; Σθ = thermal resistances [K/W]',
      '★ Q = heat [W] ; ṁ = mass flow [kg/s] ; c_p = specific heat [J/(kg·K)] ; ΔT = rise [K]',
      'τ = time constant [s] ; R = thermal resistance [K/W] ; C = heat capacity [J/K]'
    ]
  },
  'optics-mfg': {
    'om-flow': [
      '★ Y_line = rolled yield of the whole line [—] ; Y_step = yield of each step [—]',
      'WIP = work in progress: units inside the line [—] ; throughput = units finished per day [1/day] ; cycle time = time a unit spends in the line [days]',
      '★ cost per good unit = cost of one working unit [$] ; Σcost = all costs spent [$] ; Y_line = rolled yield [—]'
    ],
    'om-fab': [
      'Y = die yield [—] ; D₀ = defect density [defects/cm²] ; A = die area [cm²]',
      'IL_wg = waveguide loss [dB] ; α = loss per length [dB/cm] ; L = length [cm]',
      'Δn_eff = effective-index change [—] ; Δw, Δh = waveguide width and thickness errors [nm]'
    ],
    'om-wtest': [
      'Y_wafer = wafer yield [—] ; good dies, tested dies = counts [—]',
      '★ escapes = fraction of shipped parts that are bad [—] ; Y = true yield [—] ; coverage = share of defects the test catches [—]',
      'value of test = money saved [$] ; escapes avoided = bad parts caught [—] ; downstream cost = cost of finding them later [$ per part]'
    ],
    'om-bond': [
      'density = connections per area [1/mm²] ; p = bond pitch [mm]',
      'C_pad = pad capacitance [F] ; P = drive power [W] ; C = capacitance [F] ; V = swing [V] ; R_b = bit rate [b/s]',
      'overlay error = alignment error between bonded parts [µm] ; p = bond pitch [µm]'
    ],
    'om-fa': [
      '★ η = coupling efficiency [—] ; d = lateral offset [µm] ; w = mode-field radius [µm]',
      '★ IL = coupling loss [dB] ; d = offset [µm] ; w = mode radius [µm]',
      'η = coupling efficiency [—] ; n = refractive index of the gap medium [—] ; w = mode radius [µm] ; θ = tilt angle [rad] ; λ = wavelength [µm]'
    ],
    'om-laser': [
      'P = optical power [mW] ; η_d = slope efficiency [mW/mA] ; I = current [mA] ; I_th = threshold [mA]',
      '★ ΔI_op/I_op = relative change of operating current during burn-in [—, %]',
      'λ(T) = wavelength at temperature T [nm] ; λ₀ = wavelength at reference temperature [nm] ; ΔT = temperature change [K]'
    ],
    'om-pkg': [
      '★ Y_pkg = package yield [—] ; Y_OE = engine yield [—] ; N = engines [—] ; Y_ASIC = switch-die yield [—] ; Y_assy = assembly yield [—]',
      '0.98 = yield of one engine [—] ; 16 = engines per package [—]',
      '★ cost_good = cost per good package [$] ; cost_pkg = cost of building one package [$] ; Y_pkg = package yield [—]'
    ],
    'om-final': [
      't_test = test time per switch [s] ; N_lanes = optical lanes [—] ; t_lane = test time per lane [s] ; parallelism = lanes tested at once [—]',
      'cost_test = test cost per switch [$] ; t_test = test time [h] ; tester rate = cost of tester time [$/h]',
      '★ margin = spare performance [dB, or the parameter\'s unit] ; measured = test result ; limit = test limit'
    ],
    'om-yield': [
      '★ Y_pkg = package yield [—] ; Y_OE = engine yield [—] ; c = test coverage of engines before assembly [—] ; N = engines [—] ; Y_assy = assembly yield [—]',
      '★ cost per good = cost of a good package [$] ; Σ part costs = sum of all part costs [$] ; assembly = assembly cost [$] ; Y_pkg = yield [—]'
    ],
    'om-align': [
      'η_lat = efficiency from lateral offset [—] ; d = offset [µm] ; w = mode radius [µm]',
      'η_ang = efficiency from tilt [—] ; n = index [—] ; w = mode radius [µm] ; θ = tilt [rad] ; λ = wavelength [µm]',
      'η_gap = efficiency from a longitudinal gap [—] ; λ = wavelength [µm] ; z = gap [µm] ; w = mode radius [µm]',
      '★ IL = total coupling loss [dB] ; η_lat, η_ang, η_gap = the three efficiencies [—]'
    ],
    'om-role': [
      '★ Cpk = process capability index [—] ; USL, LSL = upper and lower spec limits [parameter unit] ; μ = process mean [parameter unit] ; σ = process standard deviation [parameter unit]',
      '★ σ_stack = combined spread [parameter unit] ; σ_i = spread of each contributor [parameter unit]',
      '★ DPPM = defective parts per million [ppm] ; Φ = standard normal distribution function ; Cpk = capability [—]'
    ],
    'apx-spc': [
      'Cp = process potential [—] ; USL, LSL = spec limits [parameter unit] ; σ = standard deviation [parameter unit]',
      '★ Cpk = capability including centring [—] ; USL, LSL = spec limits ; μ = mean ; σ = standard deviation [all in the parameter unit]',
      '★ test limit = guard-banded pass limit [parameter unit] ; spec = specification limit [parameter unit] ; k = guardband multiplier [—] ; σ_meas = measurement uncertainty [parameter unit]',
      'UCL, LCL = upper and lower control limits [parameter unit] ; μ = process mean ; σ = standard deviation ; n = subgroup size [—]'
    ],
    'apx-eco': [
      'Y_total = combined yield [—] ; Y_supplier = yield of each supplier [—]',
      '★ lead time = total supply time [weeks] ; t_stage = time of each stage on the critical path [weeks]',
      'landed cost = real cost of a component [$] ; part = purchase price [$] ; logistics = shipping, duties [$] ; test = incoming test [$] ; yield loss = scrap cost [$]'
    ]
  },
  'elec-course': {
    'el-basics': [
      'V = voltage [V] ; I = current [A] ; R = resistance [Ω]',
      '★ P = power [W] ; V = voltage [V] ; I = current [A] ; R = resistance [Ω]',
      'E = energy [J] ; P = power [W] ; t = time [s]',
      'ΣI_node = sum of currents into a node, zero [A] ; ΣV_loop = sum of voltages around a loop, zero [V]'
    ],
    'el-rlc': [
      'I = current [A] ; C = capacitance [F] ; dV/dt = rate of voltage change [V/s] ; V = voltage [V] ; L = inductance [H] ; dI/dt = rate of current change [A/s]',
      'Z_C, Z_L = impedance of capacitor and inductor [Ω] ; j = imaginary unit ; ω = angular frequency 2πf [rad/s] ; C = capacitance [F] ; L = inductance [H]',
      'f_0 = resonant frequency [Hz] ; L = inductance [H] ; C = capacitance [F]',
      'τ = time constant [s] ; R = resistance [Ω] ; C = capacitance [F] ; L = inductance [H]'
    ],
    'el-semis': [
      'I = diode current [A] ; I_s = saturation current [A] ; V = diode voltage [V] ; n = ideality factor ≈ 1–2 [—] ; V_T = thermal voltage kT/q ≈ 26 mV [V]',
      '★ P_cond = conduction loss [W] ; I = current [A] ; R_DS(on) = on-resistance of the MOSFET [Ω]',
      'P_sw = switching loss [W] ; V = switched voltage [V] ; I = switched current [A] ; t_r, t_f = rise and fall times [s] ; f_sw = switching frequency [Hz]'
    ],
    'el-pcb': [
      'R = trace resistance [Ω] ; ρ = copper resistivity [Ω·m] ; L = length [m] ; w = width [m] ; t = thickness [m]',
      'Z₀ = trace impedance [Ω] ; ε_r = dielectric constant [—] ; h = height above the plane [mm] ; w = trace width [mm] ; t = copper thickness [mm]',
      't_pd = propagation delay per length [ps/mm] ; ε_eff = effective dielectric constant [—] ; c = speed of light [mm/ps]'
    ],
    'el-power': [
      'V_out = output voltage [V] ; D = duty cycle [—] ; V_in = input voltage [V]',
      '★ η = efficiency [—] ; P_out = output power [W] ; P_in = input power [W]',
      '★ η_chain = efficiency of the whole power tree [—] ; η_i = efficiency of each stage [—]',
      'I_in = input current [A] ; P_out = output power [W] ; η = efficiency [—] ; V_in = input voltage [V]'
    ],
    'el-pdn': [
      '★ Z_target = maximum allowed PDN impedance [Ω] ; V = rail voltage [V] ; ripple% = allowed ripple [—] ; ΔI = load-current step [A]',
      'ΔV = voltage droop [V] ; L_loop = loop inductance [H] ; dI/dt = current slew rate [A/s]',
      'C = capacitance needed [F] ; ΔI = load step [A] ; Δt = time until the regulator responds [s] ; ΔV = allowed droop [V]'
    ],
    'el-si': [
      'Z₀ = characteristic impedance [Ω] ; L′ = inductance per length [H/m] ; C′ = capacitance per length [F/m]',
      'v = signal speed [m/s] ; c = speed of light [m/s] ; ε_eff = effective dielectric constant [—]',
      'UI = unit interval [s] ; R_s = symbol rate [Bd]',
      'length of one symbol = distance a symbol occupies on the trace [mm] ; v = signal speed [mm/ps] ; UI = unit interval [ps]'
    ],
    'el-diff': [
      'V_diff = differential voltage [V] ; V₊, V₋ = voltages on the two wires [V]',
      'V_cm = common-mode voltage [V] ; V₊, V₋ = the two wires [V]',
      'Z_diff = differential impedance [Ω] ; Z_odd = odd-mode impedance of each line [Ω]',
      'Δt_skew = timing skew [ps] ; ΔL = length mismatch [mm] ; t_pd = delay per length [ps/mm]'
    ],
    'el-channel': [
      '★ IL(f) = insertion loss at frequency f [dB] ; a = conductor (skin) loss coefficient [dB/(m·√Hz)] ; b = dielectric loss coefficient [dB/(m·Hz)] ; f = frequency [Hz] ; L = length [m]',
      'α_d = dielectric loss [dB/inch] ; f_GHz = frequency [GHz] ; tanδ = loss tangent [—] ; ε_r = dielectric constant [—]',
      '★ COM = channel operating margin [dB]'
    ],
    'el-thermo': [
      'Δγ = solder shear strain [—] ; Δα = CTE mismatch [1/K] ; ΔT = temperature swing [K] ; DNP = distance from the package centre [mm] ; h = solder joint height [mm]',
      '★ N_f = cycles to failure [—] ; Δγ = strain per cycle [—] ; n = fatigue exponent ≈ 2 [—]',
      'δ = expansion [m] ; α = CTE [1/K] ; L = length [m] ; ΔT = temperature change [K]'
    ],
    'el-emc': [
      'E = radiated field [V/m] ; f = frequency [Hz] ; A = loop area [m²] ; I = loop current [A] ; r = distance [m]',
      'I_ESD,peak = discharge peak current [A] ; V = charge voltage [V] ; 1.5 kΩ = human-body-model resistance [Ω]',
      'SE = shielding effectiveness [dB] ; E_without, E_with = field without and with the shield [V/m]'
    ],
    'el-flow': [
      '★ cost to fix = relative cost of fixing an error [—] ; stage = project phase where it is found [—, 0, 1, 2…]',
      'schedule = project duration [weeks] ; critical-path tasks = tasks that cannot overlap [weeks]',
      '★ N_spins = number of board re-designs [—] ; cost_spin = cost of one spin [$]'
    ],
    'el-ir': [
      '★ V_drop = IR drop [V] ; I = current [A] ; R = path resistance [Ω]',
      '★ P_loss = resistive loss [W] ; I = current [A] ; R = resistance [Ω]',
      'R = resistance [Ω] ; ρ = resistivity [Ω·m] ; L = length [m] ; A = cross-section [m²] ; R₀ = resistance at reference temperature [Ω] ; ΔT = temperature rise [K] ; 0.0039 = copper temperature coefficient [1/K]'
    ],
    'el-buck': [
      'ΔI_L = inductor ripple current [A] ; V_in, V_out = input and output voltage [V] ; D = duty cycle [—] ; L = inductance [H] ; f_sw = switching frequency [Hz]',
      'ΔV_out = output ripple [V] ; ΔI_L = inductor ripple [A] ; f_sw = switching frequency [Hz] ; C = output capacitance [F]',
      'I_phase = current per phase [A] ; I_out = load current [A] ; N = number of phases [—]',
      'f_ripple = output ripple frequency [Hz] ; N = phases [—] ; f_sw = switching frequency [Hz]'
    ],
    'el-refl': [
      'Γ = reflection coefficient [—] ; Z_L = load impedance [Ω] ; Z₀ = line impedance [Ω]',
      'RL = return loss [dB] ; Γ = reflection coefficient [—]',
      'r = optical reflection amplitude [—] ; n₁, n₂ = refractive indices [—]'
    ],
    'el-review': [
      '★ V_min = worst-case rail voltage [V] ; V_nom = nominal voltage [V] ; tol = regulator tolerance [V] ; ripple = ripple [V] ; droop = load-step droop [V] ; IR = resistive drop [V]',
      'C_bulk = bulk capacitance needed [F] ; I = load step [A] ; Δt = hold-up time [s] ; ΔV = allowed droop [V]',
      '★ P_op = operating stress [W, or V, A, °C] ; P_rated = component rating [same unit]'
    ],
    'apx-dict': [
      'F = force [N] ; m = mass [kg] ; a = acceleration [m/s²] ; V = voltage [V] ; L = inductance [H] ; dI/dt = current change [A/s]',
      'F = force [N] ; k = spring stiffness [N/m] ; x = displacement [m] ; V = voltage [V] ; q = charge [C] ; C = capacitance [F]',
      'F = force [N] ; c = damping [N·s/m] ; v = velocity [m/s] ; V = voltage [V] ; R = resistance [Ω] ; I = current [A]',
      'ΔT = temperature difference [K] ; P = heat flow [W] ; θ = thermal resistance [K/W] ; V, I, R = electrical twins [V, A, Ω]'
    ],
    'apx-schem': [
      'V_out = divided voltage [V] ; V_in = input voltage [V] ; R₁, R₂ = resistors [Ω]',
      'R_series, R_par = combined resistance [Ω] ; R = each resistor [Ω]',
      'R = series resistor [Ω] ; V_s = supply [V] ; V_f = LED forward voltage [V] ; I = desired current [A]'
    ],
    'apx-mfg': [
      'v = signal speed [m/s] ; c = speed of light [m/s] ; D_k = dielectric constant [—]',
      'α_d = dielectric loss [dB/m] ; f = frequency [Hz] ; D_k = dielectric constant [—] ; D_f = dissipation factor [—]',
      'δ_z = through-thickness expansion [m] ; α_z = z-axis CTE [1/K] ; t = board thickness [m] ; ΔT = temperature change [K]'
    ],
    'apx-lab': [
      'BW_scope = needed scope bandwidth [Hz] ; t_r = signal rise time [s]',
      'f_sample = sampling rate [Sa/s] ; BW = scope bandwidth [Hz]',
      'P = power [W] ; V_rms = RMS voltage [V] ; 50 Ω = instrument impedance [Ω]',
      '★ BER = bit error ratio [—] ; errors = bit errors counted [—] ; bits = bits tested [—]'
    ]
  },
  'net-course': {
    'nw-std-how': [
      'CFI = call for interest ; SG = study group ; TF = task force ; WG = working group ; SA = standards association (steps of the IEEE process)',
      'duration = time from start to published standard [years]',
      '★ "shall" = mandatory requirement ; PICS = protocol implementation conformance statement: the checklist of requirements'
    ],
    'nw-std-8023': [
      '★ Port rate = port speed [Gb/s] ; lanes = electrical/optical lanes [—] ; lane rate = rate per lane [Gb/s]',
      'Line rate = lane bit rate [Gb/s] ; baud = symbol rate [GBd] ; bits/symbol = 2 for PAM4 [—]',
      'overhead = FEC rate increase [—] ; 544 = symbols per codeword [—] ; 514 = data symbols [—]',
      '256b/257b = 256 data bits carried in 257 line bits [—]'
    ],
    'nw-std-8021': [
      'PCP = priority code point in the VLAN tag [bits]',
      'ETS share_i = bandwidth share of class i [—] ; w_i = weight of class i [—] ; Σw = sum of all weights [—]',
      'ECN = 2-bit congestion field in the IP header [bits]'
    ],
    'nw-std-ai': [
      'IB port = InfiniBand port rate [Gb/s] ; lanes = 4 ; lane rate = per-lane rate [Gb/s]',
      'RoCEv2 = header stack: Ethernet + IP + UDP (port 4791) + InfiniBand base transport header (BTH)',
      'UALink lane = lane rate of the scale-up link [Gb/s]'
    ],
    'nw-std-optics': [
      'P[dBm] = power [dBm] ; P = power [mW]',
      'T = module temperature [°C] ; raw = signed 16-bit register value [—]',
      '★ Channel IL = insertion loss of the fiber channel [dB] ; spec = allowed maximum [dB]'
    ],
    'nw-std-comply': [
      '★ Coverage = share of requirements verified [—] ; verified shalls = requirements with a passing test [—] ; total shalls = all requirements [—]',
      '★ BER = bit error ratio [—] ; target = required BER [—] ; P_rx,min = minimum received power [dBm]',
      '★ TDECQ = transmitter and dispersion eye closure for PAM4 [dB] ; limit = allowed maximum [dB]'
    ],
    'nw-map': [
      't = transfer time [s] ; bits = data [bits] ; rate = bus rate [b/s]',
      '800 Gb/s = data-port rate ; 400 kb/s = I2C fast-mode rate ; result = speed ratio [—]',
      'utilisation = how busy the link is [—] ; offered load = traffic sent [b/s] ; capacity = link rate [b/s]'
    ],
    'nw-layers': [
      'η = efficiency [—] ; payload = useful data [B] ; Σheaders = all protocol headers [B]',
      'frame = frame size [B] ; Eth, IP, UDP = header sizes [B] ; payload = useful data per packet [B] ; FCS = frame check sequence [B]',
      'MTU = maximum transmission unit [B] ; payload = useful data per packet [B] ; upper headers = IP and transport headers [B]'
    ],
    'nw-phy': [
      '★ R_port = port rate [Gb/s] ; N_lanes = lanes [—] ; R_lane = rate per lane [Gb/s]',
      'FEC overhead = rate increase from FEC [—]',
      'R_s = symbol rate [GBd] ; R_line = line bit rate [Gb/s] ; M = levels, 4 for PAM4 [—]'
    ],
    'nw-cabling': [
      '★ IL_fiber = fiber loss [dB] ; α = attenuation [dB/km] ; L = length [km]',
      't_prop = fiber delay per metre [ns/m]',
      '★ reach = maximum length [km] ; budget = allowed channel loss [dB] ; IL_connectors = connector losses [dB] ; α = fiber attenuation [dB/km]',
      'BW × L = modal bandwidth-distance product [MHz·km]'
    ],
    'nw-ethernet': [
      'wire bytes = bytes occupied on the wire [B] ; frame = frame size [B] ; 8 = preamble [B] ; 12 = inter-frame gap [B]',
      '★ pps_max = maximum packet rate [packets/s] ; R = port rate [b/s] ; L = frame length [B] ; 20 = preamble + gap [B]',
      'CRC-32 FCS = 32-bit check value per frame [bits]'
    ],
    'nw-ip': [
      'hosts = usable addresses [—] ; n = prefix length [bits]',
      'path = chosen path [—] ; hash(5-tuple) = number from addresses, ports, protocol [—] ; N_paths = equal-cost paths [—]',
      'P(collision) = probability a flow shares its path [—] ; N = paths [—] ; k = flows [—]'
    ],
    'nw-tcp': [
      'throughput = rate [b/s] ; window = data in flight [bits] ; RTT = round-trip time [s]',
      'rate = TCP throughput [b/s] ; MSS = segment size [bits] ; RTT = round-trip time [s] ; p = loss probability [—]',
      'RTO = retransmission timeout [s] ; SRTT = smoothed RTT [s] ; RTTVAR = RTT variation [s]'
    ],
    'nw-rdma': [
      't = transfer time [s] ; latency = fixed start-up delay [s] ; size = data [B] ; BW = bandwidth [B/s]',
      '★ BDP = bytes in flight [B] ; BW = bandwidth [B/s] ; RTT = round-trip time [s]',
      'CPU load = host CPU time used by the data transfer [—]'
    ],
    'nw-ib': [
      'buffer = receive buffer [B] ; BW = link rate [B/s] ; RTT = round-trip time [s]',
      'XDR port = port rate [Gb/s] ; 4 = lanes ; 200 Gb/s = per lane',
      'LID = local identifier, 16 bits ; result = unicast addresses in a subnet [—]'
    ],
    'nw-lossless': [
      '★ headroom = PFC buffer headroom [B] ; BW = link rate [B/s] ; t_cable = one-way cable delay [s] ; MTU = largest frame [B] ; t_response = peer reaction time [s]',
      'p_mark = marking probability [—] ; P_max = probability at K_max [—] ; Q = queue [B] ; K_min, K_max = ramp thresholds [B]',
      'R = sending rate [Gb/s] ; α = congestion estimate [—]'
    ],
    'nw-nvlink': [
      'BW_GPU = NVLink bandwidth per GPU [TB/s] ; 18 = links ; 100 GB/s = per link',
      'BW_domain = total in the NVLink domain [TB/s] ; 72 = GPUs',
      'ratio = scale-up vs scale-out bandwidth [—]'
    ],
    'nw-pcie': [
      'BW = bandwidth per direction [GB/s] ; GT/s = transfers per second per lane [GT/s] ; lanes = number of lanes [—] ; encoding = 128/130 [—] ; 8 = bits per byte',
      'Gen6 = PCIe generation 6: 64 GT/s, PAM4 signalling, FLIT mode',
      'latency = delay per PCIe hop [ns]'
    ],
    'nw-mgmt': [
      't_byte = time per I2C byte [s] ; 9 = 8 data bits + 1 ACK ; f_SCL = I2C clock [Hz]',
      't_r = bus rise time [s] ; R_p = pull-up resistor [Ω] ; C_bus = bus capacitance [F]',
      'R_p,max = largest pull-up allowed [Ω] ; t_r,max = maximum rise time in the spec [s] ; C_bus = bus capacitance [F]'
    ],
    'nw-cmis': [
      'P = optical power [mW] ; raw = register value [—] ; 0.1 µW = value of one count [µW]',
      'P = optical power [dBm] ; raw = register value [—]',
      'T = temperature [°C] ; raw_s16 = signed 16-bit register value [—] ; 256 = counts per °C'
    ],
    'nw-oob': [
      '★ T_rollout = fleet upgrade time [h] ; N = devices [—] ; batch = devices per wave [—] ; t_batch = time per wave [h]',
      '★ A = availability [—] ; MTBF = mean time between failures [h] ; MTTR = mean time to repair [h]',
      '★ exposure = devices hit by a bad update [—] ; batch size = devices upgraded at once [—] ; P(bad update) = probability the update is faulty [—]'
    ],
    'nw-trace': [
      't_total = end-to-end latency [s] ; t_ser = serialisation per hop [s] ; t_switch = switch latency [s] ; t_queue = queueing [s] ; t_prop = total cable delay [s]',
      't_ser = serialisation time [s] ; L = packet length [B] ; R = link rate [b/s]',
      't_prop = cable delay [s] ; L = cable length [m] ; 5 ns/m = delay per metre'
    ],
    'nw-names': [
      'R_port = port rate [Gb/s] ; lanes = number of lanes [—] ; R_lane = per lane [Gb/s]',
      'SR, DR, FR, LR = reach classes [m or km]',
      'lanes = fiber pairs used by a DRn module [—] ; n = number in the name [—]'
    ],
    'nw-eff': [
      '★ η = wire efficiency [—] ; payload = useful data per packet [B] ; headers = protocol headers [B] ; 20 B = preamble + gap [B]',
      '★ goodput = useful data rate [Gb/s] ; η = efficiency [—] ; R_port = port rate [Gb/s]',
      'RoCEv2 headers = per-packet overhead [B]: Ethernet 14, IP 20, UDP 8, BTH 12, ICRC 4, FCS 4'
    ],
    'nw-standards': [
      'R_port = port rate [Gb/s] ; lanes = number of lanes [—] ; R_lane = per lane [Gb/s]',
      '★ BER_pre-FEC = bit error ratio before FEC [—]',
      '★ COM = channel operating margin [dB]'
    ],
    'nw-debug': [
      '★ BER = measured bit error ratio [—] ; errors = bit errors counted [—] ; R = bit rate [b/s] ; t = measurement time [s]',
      '★ n_bits = bits that must pass error-free [—] ; CL = confidence level, e.g. 0.95 [—] ; BER = target bit error ratio [—]',
      '★ margin = power margin [dB] ; P_rx = received power [dBm] ; S_rx = receiver sensitivity [dBm]'
    ],
    'apx-numbers': [
      'B = byte, b = bit',
      'BDP = bytes in flight [B] ; BW = bandwidth [b/s] ; RTT = round-trip time [s]',
      'L = items in the system [—] ; λ = arrival rate [1/s] ; W = time each item spends [s]',
      't_ser = serialisation time [s] ; L = packet length [B] ; R = rate [b/s]'
    ],
    'apx-ethip': [
      'hosts = usable addresses [—] ; n = prefix length [bits]',
      'payload_max = largest RoCEv2 payload [B] ; MTU = maximum transmission unit [B] ; 20, 8, 12, 4 = IP, UDP, BTH, ICRC header sizes [B]',
      'path = chosen path [—] ; src, dst = addresses ; sport, dport = ports ; proto = protocol ; N = paths [—]'
    ],
    'apx-ibnv': [
      't_msg = RDMA message time [s] ; t_post = time to post the request [s] ; size = message size [B] ; BW = link bandwidth [B/s] ; t_wire = network latency [s] ; t_CQE = completion notification [s]',
      'data per GPU = traffic per GPU [B] ; N = GPUs [—] ; S = data size [B]',
      'msg rate = messages per second [1/s] ; t_per message = time per message [s]'
    ],
    'apx-buses': [
      't = transaction time [s] ; bits = bits transferred [bits] ; rate = bus rate [b/s]',
      'utilisation = bus load [—] ; t_txn = time of each transaction [s] ; period = polling period [s]',
      'f_SPI, f_I2C = bus clock frequencies [Hz]'
    ]
  },
  firmware: {
    'fw-stack': [
      '★ U = CPU utilisation [—] ; C_i = execution time of task i [s] ; T_i = period of task i [s]',
      'U = utilisation [—] ; n = number of periodic tasks [—]',
      'latency = end-to-end delay [s] ; layer latencies = delay added by each layer [s]'
    ],
    'fw-boot': [
      '★ T_boot = total boot time [s] ; t_stage = time of each boot stage [s]',
      'I_inrush = inrush current [A] ; C = rail capacitance [F] ; dV/dt = rail ramp rate [V/s]',
      't_seq,i = start time of rail i [s] ; t_PG,i−1 = time the previous rail reported power-good [s] ; delay = required wait [s]'
    ],
    'fw-loops': [
      'u = controller output [actuator unit, e.g. mW or %] ; K_p, K_i, K_d = proportional, integral, derivative gains ; e = error: target − measured [sensor unit] ; t = time [s]',
      'u[k] = output at sample k ; e[k] = error at sample k ; K_p, K_i = gains ; T_s = sample period [s]',
      '★ PM = phase margin [°]'
    ],
    'fw-telemetry': [
      'data rate = telemetry per switch [B/s] ; N_sensors = sensors read [—] ; bytes = bytes per reading [B] ; f_sample = readings per second [Hz]',
      'storage/day = fleet data per day [B] ; rate = per-switch data rate [B/s] ; 86,400 = seconds per day ; N_switches = switches [—]',
      '★ x = measured value [sensor unit] ; baseline = normal value [sensor unit] ; k = alarm multiplier [—] ; σ = normal spread [sensor unit] ; slope = drift rate [unit/day] ; limit = allowed drift [unit/day]'
    ],
    'fw-update': [
      't_xfer = transfer and flash time [s] ; image size = firmware size [B] ; link rate = management link speed [B/s]',
      '★ risk = expected share of the fleet hit by a bad update [—] ; batch fraction = share updated at once [—] ; P(failure) = probability the update is bad [—]',
      '★ P(brick) = probability a device can no longer boot [—] ; A/B = two firmware banks ; rollback = automatic return to the old image'
    ],
    'fw-security': [
      'h = hash (digest) of the image [256 bits] ; SHA-256 = the hash function',
      'valid = signature result, true/false ; PK = public key ; h = digest ; sig = signature',
      'brute force = operations to guess a 128-bit key [—]'
    ],
    'fw-fsm': [
      's_k = current state ; s_k+1 = next state ; f = transition function ; event = input that happened',
      '★ timeout_state = maximum time allowed in a state [s]',
      'transitions = state-event combinations to test [—] ; N_states = states [—] ; N_events = event types [—]'
    ],
    'fw-quality': [
      '★ escape = probability a bug gets past every check [—] ; d_i = detection probability of check i [—]',
      'coverage = share of code exercised by tests [—] ; lines tested, lines = counts [—]',
      'defects found = bugs found [—] ; test effort = hours of testing [h]'
    ],
    'fw-pid': [
      'u = controller output [actuator unit] ; K_p, K_i, K_d = gains ; e = error [sensor unit] ; t = time [s]',
      'K_p = proportional gain ; K_u = ultimate gain where the loop oscillates ; T_i = integral time [s] ; T_d = derivative time [s] ; P_u = oscillation period at K_u [s]',
      '★ φ_delay = phase lost to a delay [°] ; f = frequency [Hz] ; t_d = loop delay [s]'
    ],
    'fw-poll': [
      't_poll = time to read all devices [s] ; N = devices [—] ; overhead = address and control bytes per read [B] ; bytes = data bytes [B] ; 9 = bit clocks per byte ; f_SCL = I2C clock [Hz]',
      'utilisation = bus load [—] ; t_poll = sweep time [s] ; T_period = polling period [s]',
      '★ age_max = oldest a reading can be [s] ; T_period = polling period [s] ; t_poll = sweep time [s]'
    ],
    'apx-swvocab': [
      'S = speed-up [—] ; p = parallel fraction [—] ; n = cores [—]',
      'L = items in the queue [—] ; λ = arrival rate [1/s] ; W = time in the system [s]',
      'U = CPU load [—] ; C = execution time [s] ; T = period [s]'
    ],
    'apx-hwsw': [
      '★ value = physical value [°C, V, mW…] ; raw = register value [—] ; scale = unit per count ; offset = zero offset [physical unit]',
      'field = extracted bits [—] ; reg = register [—] ; shift = bit position [—] ; mask = field mask [—]',
      'signed = signed value [—] ; raw = unsigned register value [—] ; n = register width [bits]'
    ]
  },
  reliability: {
    'rel-basics': [
      '★ R(t) = probability of surviving to time t [—] ; λ = failure rate [1/h] ; t = time [h] ; F = probability of failure by t [—]',
      '★ MTBF = mean time between failures [h] ; λ = failure rate [1/h]',
      '★ FIT = failures per 10⁹ hours [FIT] ; λ = failure rate [1/h]',
      'h(t) = hazard rate [1/h] ; f(t) = failure density [1/h] ; R(t) = reliability [—]'
    ],
    'rel-weibull': [
      '★ R(t) = reliability [—] ; t = time [h] ; η = characteristic life: 63 % failed [h] ; β = shape parameter [—]',
      'h(t) = hazard rate [1/h] ; β = shape [—] ; η = characteristic life [h] ; t = time [h]',
      '★ B10 = time when 10 % have failed [h] ; η = characteristic life [h] ; β = shape [—]'
    ],
    'rel-fit': [
      '★ FIT_sys = system failure rate [FIT] ; n_i = quantity of part i [—] ; FIT_i = failure rate of part i [FIT]',
      '★ failures/yr = expected fleet failures per year [1/yr] ; FIT = failure rate per unit [FIT] ; N_units = units in the field [—] ; 8,760 = hours per year [h]',
      'MTBF = mean time between failures per unit [h] ; FIT = failure rate [FIT]'
    ],
    'rel-accel': [
      '★ AF = acceleration factor [—] ; E_a = activation energy [eV] ; k = Boltzmann constant [eV/K] ; T_use, T_stress = use and stress temperatures [K]',
      'AF = acceleration factor [—] ; ΔT_test, ΔT_use = temperature swings in test and use [K] ; n = Coffin–Manson exponent [—]',
      'AF = acceleration factor [—] ; RH_s, RH_u = relative humidity in stress and use [%] ; m = humidity exponent [—]'
    ],
    'rel-demo': [
      '★ λ_U = upper confidence bound on the failure rate [1/h] ; χ² = chi-square value ; CL = confidence level [—] ; r = failures seen [—] ; N = units tested [—] ; t = test time [h] ; AF = acceleration factor [—]',
      '★ λ_U = upper bound with zero failures [1/h] ; CL = confidence level [—] ; N = units [—] ; t = test hours [h] ; AF = acceleration factor [—]',
      'FIT_U = demonstrated failure rate [FIT] ; λ_U = upper bound [1/h]'
    ],
    'rel-wfit': [
      'F = cumulative fraction failed [—] ; β = shape [—] ; t = time [h] ; η = characteristic life [h]',
      'F_i = estimated fraction failed at the i-th failure [—] ; i = failure rank [—] ; n = sample size [—]',
      'slope = β [—] ; intercept = gives η [h]'
    ],
    'rel-laser': [
      'ΔI/I = relative increase of laser drive current [—] ; A = degradation rate constant [1/h^m] ; t = time [h] ; m = time exponent [—]',
      '★ t_EOL = time to end of life [h] ; ΔI_EOL = allowed current increase [—] ; A = rate constant ; m = exponent [—]',
      't_field = equivalent field time [h] ; t_test = test hours [h] ; AF = acceleration factor [—]'
    ],
    'rel-system': [
      '★ λ_job = rate of training-job interruptions [1/h] ; N_links = links the job uses [—] ; λ_link = interruption rate per link [1/h]',
      '★ MTBI = mean time between interruptions [h] ; λ_job = interruption rate [1/h]',
      '★ goodput = fraction of time doing useful training [—] ; t_restart = time to restart the job [h] ; t_lost = work lost since the last checkpoint [h] ; MTBI = mean time between interruptions [h]'
    ]
  },
  requirements: {
    'req-good': [
      '★ parameter = the quantity specified ; value = the limit [parameter unit] ; conditions = temperature, load, time, etc. under which it must hold',
      '★ margin = spare performance [parameter unit] ; capability = what the design achieves ; requirement = what is required',
      '★ verifiable = a test exists ; pass/fail limit = the number the test compares against'
    ],
    'req-tree': [
      '★ P_child = budget of each sub-system [W] ; P_parent = system budget [W]',
      '★ R_parent = system reliability [—] ; R_child = reliability of each part in series [—]',
      '★ IL_child = loss of each element [dB] ; IL_parent = allowed total loss [dB]'
    ],
    'req-n2': [
      '★ interfaces = directional interfaces to manage [—] ; N = sub-systems [—]',
      'N = sub-systems in this matrix [—]',
      'ICD = interface control document ; owner = the person responsible for it'
    ],
    'req-vv': [
      '★ coverage = verification progress [—] ; verified reqs = requirements with evidence [—] ; total reqs = all requirements [—]',
      '★ n = samples to test [—] ; CL = confidence level [—] ; p = defect rate to demonstrate [—]',
      '★ measured = test result [parameter unit] ; uncertainty = measurement uncertainty [parameter unit] ; limit = requirement limit [parameter unit]'
    ],
    'req-fmea': [
      '★ RPN = risk priority number [—] ; S = severity, 1–10 [—] ; O = occurrence, 1–10 [—] ; D = detection, 1–10 (10 = hard to detect) [—]',
      'S = severity score [—]',
      'ΔRPN = change of RPN after a mitigation [—]'
    ],
    'req-trade': [
      'Score = weighted score of an option [—] ; w_i = weight of criterion i [—] ; s_i = score on criterion i [—]',
      'w_i = weights, summing to 1 [—]',
      'Δw = change of the weights tested [—]'
    ],
    'req-gates': [
      '★ cost of change = relative cost of changing a decision [—] ; phase = project phase',
      '★ impact = consequence of a change [budgets, weeks, $] ; affected budgets = power, loss, thermal budgets touched ; schedule = delay [weeks] ; cost = extra cost [$]',
      'gate pass = phase gate approved ; exit criteria = conditions to leave the phase'
    ]
  },
  cases: {
    'case-laser': [
      '★ P_rx = received power [dBm] ; P_laser = shared laser power [dBm] ; ΣIL = path losses [dB]',
      'ΔP = power change [dB] ; P_now = power today [mW] ; P_day1 = power at installation [mW]',
      '★ ΔI/I = relative drive-current increase [—] ; A = rate constant ; t = time [h] ; m = exponent [—]'
    ],
    'case-thermal': [
      '★ Δλ = ring drift [nm] ; 0.08 nm/K = drift coefficient [nm/K] ; θ_c = coupling resistance [K/W] ; ΔP = power step [W]',
      'T(t) = ring temperature rise [K] ; θ = coupling resistance [K/W] ; ΔP = power step [W] ; t = time [s] ; τ = time constant [s]',
      '★ loop BW = lock-loop bandwidth [Hz] ; τ = thermal time constant [s]'
    ],
    'case-connector': [
      'IL_dirty, IL_clean = loss with and without contamination [dB] ; ΔIL = extra loss [dB]',
      'RL = return loss [dB] ; P_refl = reflected power [W] ; P_in = incident power [W]',
      '★ margin_new, margin_old = link margin after and before [dB] ; ΔIL = extra loss [dB]'
    ],
    'case-lasvar': [
      '★ Δλ_tune = required heater tuning range [nm] ; Δλ_fab = ring fab spread [nm] ; dλ/dT = ring drift [nm/K] ; ΔT = temperature range [K] ; Δλ_laser = laser-to-laser wavelength spread [nm]',
      'P_h = heater power [mW] ; Δλ = tuning needed [nm] ; η_h = heater efficiency [nm/mW]',
      '★ M = link margin [dB] ; M_nom = margin with the budget allowance [dB] ; ΔP_laser = how far the laser is below nominal [dB] ; allowance = weakest-laser allowance in the budget [dB]'
    ],
    'case-incast': [
      'dQ/dt = queue growth rate [B/s] ; ΣR_in = arriving rate [B/s] ; R_out = drain rate [B/s]',
      't_fill = time to fill the buffer [s] ; B = buffer [B] ; N = senders [—] ; R = rate per sender [B/s]',
      '★ drops, pauses = congestion counters ; BER = bit error ratio (an optics counter)'
    ],
    'case-vrm': [
      'Δt_jitter = timing jitter added [ps] ; K_v = supply sensitivity [ps/mV] ; ΔV = supply ripple [mV]',
      '★ TJ = total jitter [ps] ; DJ = deterministic jitter [ps] ; Q = BER multiplier, ≈ 7 at 10⁻¹² [—] ; RJ = random jitter rms [ps]',
      'f_ripple = ripple frequency [Hz] ; N = active phases [—] ; f_sw = switching frequency [Hz]'
    ],
    pareto: [
      'share_i = contribution of cause i [—] ; x_i = its count or size ; Σx = total',
      'cumulative % = running total of sorted shares [%]',
      '★ ΔKPI = expected improvement [KPI unit] ; share_i = contribution of cause i [—] ; reduction_i = how much the fix reduces it [—]'
    ],
    'pareto-power': [
      '★ E_bit = energy per bit [pJ/bit] ; P_i = power of each contributor [W] ; R = data rate [Tb/s]',
      '★ ΔE/E = relative energy saving [—] ; share_i = contributor share [—] ; Δ_i = relative cut of that contributor [—]',
      'P_drive = driver power [W] ; C = capacitance [F] ; V = voltage swing [V]'
    ],
    'pareto-rel': [
      '★ λ_link = link interruption rate [1/h] ; λ_cause = rate of each cause [1/h]',
      '★ A = availability [—] ; MTBF = mean time between failures [h] ; MTTR = mean time to repair [h]',
      'Δλ/λ = relative reduction [—] ; share = contribution of each cause [—] ; reduction = effect of the fix [—]'
    ],
    'pareto-margin': [
      '★ M = link margin [dB] ; P_rx = received power [dBm] ; S_rx = sensitivity [dBm] ; penalties = impairment penalties [dB]',
      '★ ΔM = margin change [dB] ; ΔP_laser = laser power change [dB] ; ΔIL = loss change [dB] ; Δpenalties = change of penalties [dB] ; ΔS = sensitivity improvement [dB]',
      'target = 20 % of a 3 dB margin [dB]'
    ],
    'pareto-plan': [
      'Δ_net = net weighted improvement [—] ; w_k = weight of KPI k [—] ; ΔKPI_k = change of KPI k [—, normalised]',
      '★ ΔKPI_k = change of each KPI [—] ; limit = largest acceptable loss on any KPI [—]',
      'ROI = return on investment [—] ; benefit = value gained [$] ; cost = implementation cost [$] ; time = time to implement [months]'
    ]
  },
  landscape: {
    'ls-why': [
      'BW(t) = switch bandwidth at time t [Tb/s] ; BW₀ = today\'s bandwidth [Tb/s] ; t = years from now [yr] ; 2 yr = doubling period [yr]',
      '★ P_I/O = I/O power [W] ; E_bit = energy per bit [pJ/bit] ; BW = bandwidth [Tb/s]',
      'shoreline BW = I/O bandwidth limited by the edge [Tb/s] ; perimeter = usable die edge [mm] ; density = bandwidth per mm [Tb/s/mm]'
    ],
    'ls-options': [
      '★ E_bit = energy per bit [pJ/bit] ; E_electrical(reach) = electrical part, grows with distance [pJ/bit] ; E_optical = optical part [pJ/bit]',
      'P = power per port [W] ; E_bit = energy per bit [pJ/bit] ; R = port rate [Tb/s]',
      '★ A = availability [—] ; MTBF = mean time between failures [h] ; MTTR = mean time to repair [h]'
    ],
    'ls-eco': [
      'Y_total = combined yield [—] ; Y_supplier = each supplier\'s yield [—]',
      'cost_good = cost per good unit [$] ; Σcost = all costs [$] ; Y_total = combined yield [—]',
      'R_port = port rate [Gb/s] ; lanes = lanes per port [—] ; R_lane = per lane [Gb/s]'
    ],
    'ls-scaleup': [
      'BW_domain = scale-up bandwidth [TB/s] ; N_GPU = GPUs [—] ; BW_GPU = per GPU [TB/s]',
      'L_copper,max = copper reach [m] ; IL_budget = allowed loss [dB] ; α(f) = copper loss at the Nyquist frequency [dB/m]',
      't_prop = cable delay per metre [ns/m]'
    ],
    'ls-roadmap': [
      'C = channel capacity [b/s] ; B = bandwidth [Hz] ; SNR = signal-to-noise ratio [—, linear]',
      '★ SNR needed = extra signal-to-noise ratio for doubled lane rate [dB]',
      '★ P = power [W] ; E_bit = energy per bit [pJ/bit] ; BW = bandwidth [Tb/s]'
    ],
    'ls-talk': [
      '★ TCO = total cost of ownership [$] ; CapEx = purchase cost [$] ; OpEx = running cost per year [$/yr] ; years = service life [yr]',
      '★ OpEx_power = energy cost per year [$/yr] ; P = power [kW] ; PUE = facility overhead [—] ; 8,760 = hours per year [h] ; price = electricity price [$/kWh]',
      '★ goodput = useful share of time [—] ; downtime fraction = share of time unavailable [—]'
    ]
  }
};
