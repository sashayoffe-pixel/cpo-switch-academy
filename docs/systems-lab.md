# Systems learning studio

A guided experimentation layer over the existing academy. The existing courses, architecture, simulators and narrated lectures are retained. The old home content is accessible at `#overview`; the new learning dashboard is `#home`.

## How to learn

1. Open an experiment from the dashboard or **Systems lab** in the sidebar.
2. Read the prompt and predict which measured quantity should change.
3. Change an operating condition; compare the diagram, numerical outputs and evidence.
4. Answer the conceptual question. Both an interaction and a correct answer are required before marking the lab complete.
5. Save a note and open the linked full course for deeper study.

The six experiments cover the signal path, microring tuning, optical budget, power accounting, thermal coupling and fault isolation. Progress and notes are saved in this browser under `cpo-systems-studio-v1`; they are separate from the original course resume keys. Moving to another browser or origin does not transfer them.

## Model boundaries

All experiment values are illustrative teaching assumptions. They are not NVIDIA product limits or a prediction of a particular optical engine.

- Average receive power is source power minus path loss at a common reference plane.
- Ring drift changes a calibrated modulation-response proxy. Its equivalent penalty debits link margin without changing the average-power reading in this simplified model. Zero residual denotes the intended bias point, not the center of a through-port resonance notch.
- A bounded 0–20 mW heater can red-shift the resonance. Starting at 10 mW gives warm-side tuning headroom by reducing heat. It cannot actively cool the ring.
- Average-power sensitivity is an assumed reference-waveform requirement. It must not be interchanged with an OMA or stressed-sensitivity specification. Receiver overload and nonlinear behavior are not modeled.
- A linear activity model distinguishes fixed optics overhead from variable optics and ASIC power. It excludes ASIC idle power, board conversion losses and facility cooling. Real links can continue transmitting idle symbols at full baud rate.
- Thermal calculations are steady-state, with separate assumed die and ring couplings. No controller dynamics, time constants, overshoot or CFD are modeled.
- Motion is explanatory and slowed. No FEC decoder or quantitative post-FEC BER estimator runs in this lab. The existing noise simulator retains its approximate Gaussian eye-Q calculation with a more prominent limitation label.

Source references are included in each lab's expandable equations/limits panel. Links to NVIDIA public architecture, an experimental ring paper, detector guidance, IEEE working material and thermal-resistance documentation explain mechanisms; they do not validate the teaching coefficients.

## Implementation and checks

The repository contract prohibits changing `index.html`, `js/core.js` and `css/base.css`. The additions therefore use existing loaded bundles: UI in `js/sections/home.js`, scoped styles in `css/kpis.css`, and an independent `CPO.systemsLab` content/model IIFE appended to `js/sections/kpis.js`. All content is present before the router starts. No dependency, CDN or build step is added. New animation loops are stopped on route exit and initialize paused when reduced motion is requested.

Run model checks with:

```
node --test tests/systems-model.test.cjs
```

The tests cover loss accounting, both heater rails, separation of average power and modulation margin, thermal coupling, distinguishable fault signatures and power units. Browser checks should cover all six experiment routes, slider/reset behavior, answer gating, progress and note persistence, and existing course navigation.

The development baseline is Claude's `61d3949` (2026-12-08), including the lecture feature. The changes are prepared on a separate branch for comparison before merging into the existing GitHub Pages site.

## Equation parameter keys

Every shared **Key equations** course section and every systems-lab equation section has a local symbol table with meanings and units. A green **★ CPO SE priority** label identifies selected equations and parameters especially relevant to system budgets, interfaces, verification or debugging. This is an educational prioritization, not an NVIDIA requirements classification.

The editable source is split by domain in `docs/equation-keys-*.json`. Each entry is keyed by course and step; it defines parameter tuples `[symbol, meaning, units, important]`, zero-based `important` equation indices, a short relevance explanation and any model/unit caveats. Symbols are local to the equation section, rather than inferred from a universal letter-to-unit dictionary.

After editing the metadata, run:

```
node scripts/build-equation-keys.cjs
node --test tests/equation-keys.test.cjs tests/systems-model.test.cjs
```

The builder embeds the keys in the existing `js/equations.js` bundle, keeping direct-from-disk use and offline caching intact. The shared course renderer and systems-lab equation panel use the same escaped table renderer.
