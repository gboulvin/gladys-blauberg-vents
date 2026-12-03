import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('an empty config gets the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('values coming from a form are cleaned and typed', () => {
  const config = normalizeConfig({
    host: ' 192.168.1.50 ',
    port: '4001',
    device_id: '  ',
    password: '',
    poll_frequency: '120',
  });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 4001);
  assert.equal(config.device_id, DEFAULT_CONFIG.device_id);
  assert.equal(config.password, DEFAULT_CONFIG.password);
  assert.equal(config.poll_frequency, 120);
});
