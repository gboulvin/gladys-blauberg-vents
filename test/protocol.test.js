import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FUNCTIONS, HEADER, PARAMS, buildPacket, parsePacket } from '../src/protocol.js';

const credentials = { id: 'DEFAULT_DEVICEID', password: '1111' };

test('a read request has the documented layout and checksum', () => {
  const packet = buildPacket(credentials, FUNCTIONS.READ, [PARAMS.POWER.id]);
  assert.deepEqual([...packet.subarray(0, 2)], HEADER);
  assert.equal(packet[2], 0x02, 'protocol type');
  assert.equal(packet[3], 16, 'id size');
  assert.equal(packet.subarray(4, 20).toString('ascii'), 'DEFAULT_DEVICEID');
  assert.equal(packet[20], 4, 'password size');
  assert.equal(packet.subarray(21, 25).toString('ascii'), '1111');
  assert.equal(packet[25], FUNCTIONS.READ);
  assert.equal(packet[26], PARAMS.POWER.id);
  const sum = [...packet.subarray(2, 27)].reduce((a, b) => a + b, 0);
  assert.equal(packet[27] | (packet[28] << 8), sum);
});

test('an id or a password too long is refused', () => {
  assert.throws(() => buildPacket({ id: 'x'.repeat(17), password: '1' }, 1, []), /too long/);
  assert.throws(() => buildPacket({ id: 'x', password: '1'.repeat(9) }, 1, []), /too long/);
});

function response(data) {
  const body = [0x02, 1, 0x41, 0, FUNCTIONS.RESPONSE, ...data];
  const sum = body.reduce((a, b) => a + b, 0);
  return Buffer.from([...HEADER, ...body, sum & 0xff, sum >> 8]);
}

test('a response is split by parameter size, unsupported ones are skipped', () => {
  const values = parsePacket(
    response([PARAMS.POWER.id, 1, 0xfd, 0x99, PARAMS.FILTER_COUNTDOWN.id, 5, 6, 7]),
  );
  assert.deepEqual([...values.get(PARAMS.POWER.id)], [1]);
  assert.deepEqual([...values.get(PARAMS.FILTER_COUNTDOWN.id)], [5, 6, 7]);
  assert.equal(values.size, 2);
});

test('a corrupted response is refused', () => {
  const good = response([PARAMS.POWER.id, 1]);
  const bad = Buffer.from(good);
  bad[bad.length - 3] ^= 0xff;
  assert.throws(() => parsePacket(bad), /checksum/);
  assert.throws(() => parsePacket(Buffer.from([1, 2, 3])), /header/);
  assert.throws(() => parsePacket(response([0x7f, 1])), /unexpected parameter/);
});
