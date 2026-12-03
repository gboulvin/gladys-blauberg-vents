// A fake ventilation unit speaking the local protocol: plugged as the client
// transport, it keeps registers, answers reads and applies writes. No network.

import { FUNCTIONS, HEADER, PARAMS } from '../../src/protocol.js';

const SIZES = new Map(Object.values(PARAMS).map(({ id, size }) => [id, size]));

export function createFakeUnit(initial = {}) {
  const registers = new Map([
    [PARAMS.POWER.id, [1]],
    [PARAMS.SPEED.id, [2]],
    [PARAMS.MANUAL_SPEED.id, [128]],
    [PARAMS.FILTER_COUNTDOWN.id, [0, 0, 42]],
    [PARAMS.ALARM.id, [0]],
    [PARAMS.FILTER_ALERT.id, [0]],
    [PARAMS.MODE.id, [0]],
  ]);
  for (const [param, value] of Object.entries(initial)) {
    registers.set(PARAMS[param].id, Array.isArray(value) ? value : [value]);
  }
  const unit = { registers, requests: 0, offline: false };

  unit.transport = async (packet) => {
    unit.requests += 1;
    if (unit.offline) {
      throw new Error('No answer');
    }
    const body = [...packet.subarray(2, packet.length - 2)];
    let cursor = 2 + body[1]; // type, id size, id
    cursor += 1 + body[cursor]; // password
    const fn = body[cursor];
    cursor += 1;
    const answer = [];
    while (cursor < body.length) {
      const param = body[cursor];
      cursor += 1;
      if (fn === FUNCTIONS.WRITE_READ) {
        const size = SIZES.get(param);
        registers.set(param, body.slice(cursor, cursor + size));
        cursor += size;
      }
      answer.push(param, ...registers.get(param));
    }
    const id = [...Buffer.from('UNIT')];
    const reply = [0x02, id.length, ...id, 0, FUNCTIONS.RESPONSE, ...answer];
    const sum = reply.reduce((a, b) => a + b, 0) & 0xffff;
    return Buffer.from([...HEADER, ...reply, sum & 0xff, sum >> 8]);
  };
  return unit;
}
