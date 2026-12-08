# CPO Switch Academy

**New: Systems learning studio.** A focused dashboard and six guided, animated labs connect the signal path, ring tuning, receive margin, power, thermal coupling and fault isolation. Change operating conditions, answer knowledge checks and save engineering notes locally. The full courses and narrated lectures remain available. See [the model boundaries and validation guide](docs/systems-lab.md).

Interactive, browser-based training on NVIDIA-style **co-packaged optics (CPO) switches**: architecture
(power, data, control, optics, thermal, sensing, feedback loops, interfaces), a plain-language
guided **AI factory course** (building → network topology → rack → GPU → transistor, tied to the CPO switches,
plus an appendix on AI factories, topologies and GPUs), a **computer engineering** course for non-EEs (bits, CPU core, ISA,
pipelines, caches, multicore, I/O, operating systems, virtual memory, the network stack, VMs/containers, power and design
trade-offs, the switch as a computer), a detailed **GPUs & inference** course (package, HBM, die, SM,
warps, Tensor Cores, the latency/bandwidth ladder, prompt → tokens → prefill/decode → KV cache → sampling → response, and
how inference traffic crosses the CPO fabric), a guided **CPO switch course** for new system
engineers (network → box → package → ASIC → optical engine → laser → ring modulator → receiver, link/power budgets,
control loops, the SE job, and an appendix), a **silicon photonics & fiber optics** course (waveguides, couplers,
modulators, Ge detectors, lasers, PDK/fab, fiber types, loss and dispersion, connectors and cleaning, cabling, WDM, link
budgets, pluggable/LPO/CPO/OCS, test), and **case studies & Pareto**: six debug cases that open the
simulators with the fault injected, plus a plan to improve energy/bit, link interruptions and link margin by 20 %, and a **networking & protocols**
course (Ethernet, IP, TCP/UDP, RDMA/RoCE, InfiniBand, lossless Ethernet, NVLink, PCIe, I2C/SPI/UART/JTAG/MDIO/PMBus,
CMIS, out-of-band management, and a networking-standards chapter: how standards are made, the IEEE 802.3 roadmap,
802.1/IETF, InfiniBand/RoCE/Ultra Ethernet/UALink, optics and form factors, compliance), an **AI congestion control**
course (incast, queues, PFC, ECN, DCQCN, telemetry-based control, load balancing, incast and DCQCN simulators, PFC headroom
and ECMP calculators, InfiniBand vs Spectrum-X vs Ultra Ethernet, the CPO physical layer, debug playbook), and an **electronics & board design** course for engineers from a
mechanics/optics background (power delivery, PDN, signal integrity, PCB, thermal/mechanics, EMC, design reviews), plus courses on
**thermal & heat transfer**, **optics manufacturing**, **firmware & software**, **reliability statistics**,
**requirements & V&V**, the **industry landscape**, **interview practice** and a personal **first-90-days plan**, KPIs, a real-time data-flow
simulator, a noise & signal-integrity lab, system budgets (link, BER/FEC, power, thermal, accuracy, jitter)
and a 650+ term glossary. Every technical course step has a **simple analogy** and its **key equations**.
Every course can also play as a **lecture**: an animated presenter reads each step aloud (the browser's built-in
text-to-speech, which works offline), highlights what it is explaining, shows captions and moves through the steps.

**Live:** https://sashayoffe-pixel.github.io/cpo-switch-academy/

* Pure HTML/CSS/JS, no build step, no dependencies. Open `index.html` via any static server
  (e.g. `python -m http.server`) or use the live site.
* Built only from public information. Numbers are badged **NVIDIA public** (announced figures),
  **typical** (industry-typical) or **estimate** (model assumptions). Not an official NVIDIA resource.
* `CONTRACT.md` documents the internal API and the architecture-node schema for contributors.

## Offline use (flights, no internet)

* **Laptop:** download the repo (Code → Download ZIP), unzip, and double-click `index.html`. Everything is local; no
  internet is needed.
* **Tablet / phone:** open the live site once while online, then use **Add to Home Screen** (iPad/iPhone: Safari →
  Share → Add to Home Screen; Android: Chrome → ⋮ → Install app / Add to Home screen). Open it from the new icon,
  click through a few sections, and it is cached for offline use. After an update, open it once online to refresh.
