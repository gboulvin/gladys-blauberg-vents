import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { VENT_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { FEATURE, resetEdgeDetection, ventilation } from '../src/devices/ventilation.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeUnit } from './helpers/fakeUnit.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const widget = WIDGETS[VENT_STATUS_WIDGET];

test.beforeEach(resetEdgeDetection);

const configFor = (unit) =>
  normalizeConfig({ host: '1.2.3.4', device_id: 'UNIT', transport: unit.transport });

test('the widget is declared in the manifest', () => {
  assert.ok(manifest.widgets.some((w) => w.key === VENT_STATUS_WIDGET));
});

test('the widget shows the live state of the unit', async () => {
  const gladys = createFakeGladys();
  const content = await widget.get(gladys, {
    config: configFor(createFakeUnit({ FILTER_ALERT: 1 })),
  });
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 5);
  assert.equal(status.items[3].color, 'warning');
  assert.equal(content.components.filter((c) => c.type === 'button').length, 5);
});

test('an unreachable unit shows a clear status instead of failing', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  unit.offline = true;
  const content = await widget.get(gladys, { config: configFor(unit) });
  assert.equal(content.components[0].items[0].color, 'danger');
});

test('the buttons drive the unit and nudge a refresh', async () => {
  const gladys = createFakeGladys();
  const unit = createFakeUnit();
  const config = configFor(unit);
  const last = (key) =>
    gladys.fake.lastState(`${ventilation.deviceExternalId(gladys, config)}:${key}`);

  await widget.action(gladys, { actionKey: 'power_off', params: {}, config });
  assert.equal(last(FEATURE.ON_OFF), 0);
  await widget.action(gladys, { actionKey: 'speed', params: { speed: 3 }, config });
  assert.equal(last(FEATURE.SPEED), 3);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config }),
    /Unknown widget action/,
  );
});
