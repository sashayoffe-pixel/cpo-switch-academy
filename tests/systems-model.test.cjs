const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const CPO = { addGlossary() {}, registerSection() {} };
const filename = path.join(__dirname, '../js/sections/kpis.js');
vm.runInNewContext(fs.readFileSync(filename, 'utf8'), { CPO }, { filename });

const { calculate } = CPO.systemsLab;
const baseline = calculate();

function assertNear(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `Expected ${expected}, got ${actual}`);
}

test('extra path loss reduces average receive power and margin by the same dB', () => {
  const moreLoss = calculate({ lossDb: 11 });
  assert.equal(baseline.rxDbm, 2);
  assert.equal(baseline.marginDb, 10);
  assert.equal(moreLoss.rxDbm, baseline.rxDbm - 3);
  assert.equal(moreLoss.marginDb, baseline.marginDb - 3);
  assertNear(moreLoss.photocurrentMa / baseline.photocurrentMa, 10 ** (-3 / 10));
});

test('auto-lock compensates shift within range and saturates at both heater rails', () => {
  const warm = calculate({ tempC: 50 });
  const hot = calculate({ tempC: 65 });
  const cold = calculate({ tempC: 25 });
  assertNear(warm.heaterMw, 6);
  assertNear(warm.residualNm, 0);
  assert.equal(warm.heaterLimited, false);
  assert.equal(hot.heaterMw, 0);
  assert.equal(hot.heaterLimited, true);
  assert.equal(hot.heaterAtLimit, 'minimum');
  assert.equal(cold.heaterMw, 20);
  assert.equal(cold.heaterLimited, true);
  assert.equal(cold.heaterAtLimit, 'maximum');
  assertNear(hot.residualNm, -cold.residualNm);
  assertNear(hot.penaltyDb, cold.penaltyDb);
});

test('detuning costs modulation margin at fixed average receive power', () => {
  const detuned = calculate({ tempC: 50, heaterMw: 10, autoLock: false });
  assertNear(detuned.residualNm, 0.4);
  assertNear(detuned.marginDb, baseline.marginDb - detuned.penaltyDb);
  assert.ok(detuned.penaltyDb > 0);
  assert.equal(detuned.rxDbm, baseline.rxDbm);
});

test('load and warmer coolant heat the ring and consume warm-side heater headroom', () => {
  const warmer = calculate({ loadPct: 85, coolantC: 35 });
  assertNear(warmer.ringTempC, baseline.ringTempC + 4.5);
  assert.ok(warmer.heaterMw < baseline.heaterMw);
  assertNear(warmer.junctionC - 35, warmer.heatW * 0.045);

  const impairedCooling = calculate({ fault: 'cooling' });
  assertNear(impairedCooling.ringTempC - baseline.ringTempC, 15);
  assertNear(impairedCooling.junctionC - baseline.junctionC, 15);
  assert.ok(impairedCooling.penaltyDb > 0);
});

test('faults distinguish source output, path loss and receiver sensitivity', () => {
  const laser = calculate({ fault: 'laser' });
  const connector = calculate({ fault: 'connector' });
  const receiver = calculate({ fault: 'receiver' });
  assert.equal(laser.laserDbm, baseline.laserDbm - 5);
  assert.equal(laser.lossDb, baseline.lossDb);
  assert.equal(connector.laserDbm, baseline.laserDbm);
  assert.equal(connector.lossDb, baseline.lossDb + 6);
  assert.equal(receiver.rxDbm, baseline.rxDbm);
  assert.equal(receiver.sensitivityDbm, baseline.sensitivityDbm + 6);
  assert.equal(receiver.marginDb, baseline.marginDb - 6);
});

test('aggregate traffic times energy per bit yields watts above fixed optics power', () => {
  const idle = calculate({ loadPct: 0 });
  const full = calculate({ loadPct: 100 });
  assert.equal(idle.trafficTbps, 0);
  assert.equal(idle.optDynamicW, 0);
  assert.equal(idle.opticsW, 100);
  assertNear(baseline.trafficTbps, 30.72);
  assertNear(baseline.optDynamicW, 153.6);
  assertNear(baseline.powerW, 733.6);
  assertNear(full.optDynamicW, 256);
  assertNear(full.powerW, 1156);
  assert.equal(full.heatW, full.powerW);
});
