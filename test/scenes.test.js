import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { FEATURE, resetEdgeDetection, ventilation } from '../src/devices/ventilation.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeUnit } from './helpers/fakeUnit.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test.beforeEach(resetEdgeDetection);

function setup(initial) {
  const gladys = createFakeGladys();
  const unit = createFakeUnit(initial);
  const config = normalizeConfig({ host: '1.2.3.4', device_id: 'UNIT', transport: unit.transport });
  const last = (key) =>
    gladys.fake.lastState(`${ventilation.deviceExternalId(gladys, config)}:${key}`);
  return { gladys, unit, config, last };
}

test('set_power switches the unit and returns its declared output', async () => {
  const { gladys, config, last } = setup();
  const out = await SCENE_ACTIONS.set_power(gladys, { fields: { power: 'off' }, config });
  assert.deepEqual(out, { done: true });
  assert.equal(last(FEATURE.ON_OFF), 0);
});

test('set_speed and set_mode apply the chosen values', async () => {
  const { gladys, config, last } = setup();
  await SCENE_ACTIONS.set_speed(gladys, { fields: { speed: '3' }, config });
  assert.equal(last(FEATURE.SPEED), 3);
  await SCENE_ACTIONS.set_mode(gladys, { fields: { mode: 'heat_recovery' }, config });
  assert.equal(last(FEATURE.MODE), 1);
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { mode: 'x' }, config }),
    /Unknown mode/,
  );
});

test('refresh_state reads the unit and says whether it is on', async () => {
  const { gladys, config } = setup({ POWER: 0 });
  assert.deepEqual(await SCENE_ACTIONS.refresh_state(gladys, { config }), { powered: false });
});

test('an unreachable unit fails the action', async () => {
  const { gladys, unit, config } = setup();
  unit.offline = true;
  await assert.rejects(
    SCENE_ACTIONS.set_power(gladys, { fields: { power: 'on' }, config }),
    /No answer/,
  );
});

test('outputs and options match the manifest declarations', () => {
  const declared = Object.fromEntries(manifest.scene_actions.map((a) => [a.key, a]));
  const power = declared.set_power.fields[0].options.map((o) => o.value);
  assert.deepEqual(power, ['on', 'off']);
  assert.deepEqual(
    declared.set_speed.fields[0].options.map((o) => o.value),
    ['1', '2', '3'],
  );
  assert.deepEqual(
    declared.set_mode.fields[0].options.map((o) => o.value),
    ['ventilation', 'heat_recovery', 'supply'],
  );
  assert.deepEqual(
    declared.refresh_state.outputs.map((o) => o.key),
    ['powered'],
  );
});

test('trigger data only carries declared keys', async () => {
  const { gladys, unit, config } = setup();
  await ventilation.onPoll(gladys, config);
  unit.registers.set(0x88, [1]);
  unit.registers.set(0x83, [1]);
  await ventilation.onPoll(gladys, config);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const name of Object.keys(data)) {
      assert.ok(declared.includes(name), `${key}.${name} is not declared`);
    }
  }
  assert.equal(gladys.fake.sceneEvents.length, 2);
});
