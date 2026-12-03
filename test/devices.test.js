import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  ALARM_TRIGGER,
  FEATURE,
  FILTER_DUE_TRIGGER,
  resetEdgeDetection,
  ventilation,
} from '../src/devices/ventilation.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeUnit } from './helpers/fakeUnit.js';

const baseConfig = { host: '192.168.1.50', device_id: '002A00123456789A' };
const configFor = (unit) => normalizeConfig({ ...baseConfig, transport: unit.transport });
const featureId = (gladys, config, key) => `${ventilation.deviceExternalId(gladys, config)}:${key}`;

test.beforeEach(resetEdgeDetection);

test('nothing is published until the host is configured', () => {
  const gladys = createFakeGladys();
  assert.deepEqual(buildDiscoveredDevices(gladys, normalizeConfig()), []);
});

test('the external id is built from the unit id, not from the address', () => {
  const gladys = createFakeGladys();
  const a = ventilation.deviceExternalId(gladys, normalizeConfig(baseConfig));
  const b = ventilation.deviceExternalId(
    gladys,
    normalizeConfig({ ...baseConfig, host: '10.0.0.9' }),
  );
  assert.equal(a, b);
  assert.ok(a.endsWith(':002A00123456789A'));
});

test('Gladys accepts the discovery payload and every feature is complete', async () => {
  const gladys = createFakeGladys();
  const config = normalizeConfig(baseConfig);
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the polled device declares a valid poll frequency', () => {
  const gladys = createFakeGladys();
  const device = ventilation.buildDevice(gladys, normalizeConfig(baseConfig));
  assert.equal(device.should_poll, true);
  assert.ok(Object.values(DEVICE_POLL_FREQUENCIES).includes(device.poll_frequency));
  assert.ok(device.features.some((f) => f.category === DEVICE_FEATURE_CATEGORIES.FAN));
});

test('findBlueprintByDevice routes an external_id to its blueprint', () => {
  const gladys = createFakeGladys();
  const config = normalizeConfig(baseConfig);
  const external_id = ventilation.deviceExternalId(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, { external_id }, config), DEVICE_BLUEPRINTS[0]);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }, config), undefined);
});

test('a poll publishes the unit state', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit({ SPEED: 3, MODE: 1 });
  const config = configFor(unit);
  await ventilation.onPoll(gladys, config);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.ON_OFF)), 1);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.SPEED)), 3);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.MODE)), 1);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.ALARM)), 0);
});

test('in manual speed the percentage is published instead of the preset', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit({ SPEED: 255, MANUAL_SPEED: 255 });
  const config = configFor(unit);
  await ventilation.onPoll(gladys, config);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.PERCENT)), 100);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.SPEED)), undefined);
});

test('commands reach the unit and the confirmed state is published', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  const config = configFor(unit);
  const set = (key, value) =>
    ventilation.onSetValue(gladys, {
      feature: { external_id: featureId(gladys, config, key) },
      value,
      config,
    });

  await set(FEATURE.ON_OFF, 0);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.ON_OFF)), 0);
  await set(FEATURE.SPEED, 3);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.SPEED)), 3);
  await set(FEATURE.PERCENT, 50);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.PERCENT)), 50);
  await set(FEATURE.MODE, 2);
  assert.equal(gladys.fake.lastState(featureId(gladys, config, FEATURE.MODE)), 2);

  await assert.rejects(set(FEATURE.SPEED, 4), /Invalid speed/);
  await assert.rejects(set(FEATURE.PERCENT, 101), /Invalid percentage/);
  await assert.rejects(set(FEATURE.MODE, 9), /Invalid mode/);
  await assert.rejects(set(FEATURE.ALARM, 1), /read-only/);
});

test('an unreachable unit makes the command fail', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  unit.offline = true;
  await assert.rejects(
    ventilation.onSetValue(gladys, {
      feature: { external_id: featureId(gladys, configFor(unit), FEATURE.ON_OFF) },
      value: 1,
      config: configFor(unit),
    }),
    /No answer/,
  );
});

test('the filter and alarm triggers fire once, on the rising edge', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  const config = configFor(unit);
  await ventilation.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);

  unit.registers.set(0x88, [1]);
  unit.registers.set(0x83, [2]);
  await ventilation.onPoll(gladys, config);
  await ventilation.onPoll(gladys, config);
  const keys = gladys.fake.sceneEvents.map((event) => event.key);
  assert.deepEqual(keys, [FILTER_DUE_TRIGGER, ALARM_TRIGGER]);
  assert.equal(gladys.fake.sceneEvents[1].data.level, 'warning');

  unit.registers.set(0x88, [0]);
  await ventilation.onPoll(gladys, config);
  unit.registers.set(0x88, [1]);
  await ventilation.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 3, 'fires again after a clear');
});

test('an alert already active at startup does not fire', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit({ FILTER_ALERT: 1 });
  await ventilation.onPoll(gladys, configFor(unit));
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  const config = normalizeConfig({ ...baseConfig, transport: unit.transport, poll_frequency: 300 });
  const device = { external_id: ventilation.deviceExternalId(gladys, config) };
  const pollDevice = createPoller();

  assert.equal(await pollDevice(gladys, device, config), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, config), false, `skipped at ${minute} min`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(gladys, device, config), true);
  assert.equal(await pollDevice(gladys, { external_id: 'nope' }, config), false);
});

test('the poller retries a failed read at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  const config = configFor(unit);
  const device = { external_id: ventilation.deviceExternalId(gladys, config) };
  const pollDevice = createPoller();
  unit.offline = true;
  await assert.rejects(pollDevice(gladys, device, config), /No answer/);
  unit.offline = false;
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, config), true);
});

test('the test_connection action reports the unit state in four languages', async () => {
  const gladys = createFakeGladys();
  const message = await ventilation.actions.test_connection(gladys, {
    config: configFor(createFakeUnit()),
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang], lang);
  }
});
