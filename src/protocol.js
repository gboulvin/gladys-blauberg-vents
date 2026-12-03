// -----------------------------------------------------------------------------
// Blauberg / Vents local protocol (UDP, port 4000, binary frames).
//
// Frame: FD FD | type 02 | id size | id | password size | password | function |
// data | checksum (16-bit sum of every byte after FD FD, little endian).
// Data is a list of parameter numbers (read) or `parameter value` pairs
// (write). Two escapes exist in the data: FD <param> = parameter not
// supported by this unit, FF <page> = switch of parameter page (unused here).
// -----------------------------------------------------------------------------

export const HEADER = [0xfd, 0xfd];
const PROTOCOL_TYPE = 0x02;

export const FUNCTIONS = { READ: 0x01, WRITE_READ: 0x03, RESPONSE: 0x06 };

// Parameters this integration uses, with their size in bytes. The size is
// needed to split a response, which carries no length per parameter.
// Kept in ONE table: a unit answering differently only needs a fix here.
export const PARAMS = {
  POWER: { id: 0x01, size: 1 }, // 0 off, 1 on
  SPEED: { id: 0x02, size: 1 }, // 1..3 presets, 255 manual
  MANUAL_SPEED: { id: 0x44, size: 1 }, // 0..255, used when SPEED is 255
  FILTER_COUNTDOWN: { id: 0x64, size: 3 }, // minutes, hours, days left
  ALARM: { id: 0x83, size: 1 }, // 0 none, 1 alarm, 2 warning
  FILTER_ALERT: { id: 0x88, size: 1 }, // 1 when the filter must be replaced
  MODE: { id: 0xb7, size: 1 }, // 0 ventilation, 1 heat recovery, 2 supply
};

const SIZE_BY_ID = new Map(Object.values(PARAMS).map(({ id, size }) => [id, size]));
const UNSUPPORTED_MARKER = 0xfd;

const checksum = (bytes) => bytes.reduce((sum, byte) => sum + byte, 0) & 0xffff;

/**
 * Build a request frame.
 * @param {{ id: string, password: string }} credentials unit id and password
 * @param {number} fn FUNCTIONS.READ or FUNCTIONS.WRITE_READ
 * @param {number[]} data parameters (read) or parameter/value pairs (write)
 */
export function buildPacket({ id, password }, fn, data) {
  const idBytes = Buffer.from(id, 'ascii');
  const pwdBytes = Buffer.from(password, 'ascii');
  if (idBytes.length > 16 || pwdBytes.length > 8) {
    throw new Error('Device id (16 characters max) or password (8 characters max) too long');
  }
  const body = [
    PROTOCOL_TYPE,
    idBytes.length,
    ...idBytes,
    pwdBytes.length,
    ...pwdBytes,
    fn,
    ...data,
  ];
  const sum = checksum(body);
  return Buffer.from([...HEADER, ...body, sum & 0xff, sum >> 8]);
}

/**
 * Parse a response frame into a Map of parameter id -> Buffer of its value.
 * Unsupported parameters are left out. Throws on a malformed frame.
 */
export function parsePacket(packet) {
  if (packet.length < 8 || packet[0] !== HEADER[0] || packet[1] !== HEADER[1]) {
    throw new Error('Invalid response: bad header');
  }
  const body = [...packet.subarray(2, packet.length - 2)];
  const sum = packet[packet.length - 2] | (packet[packet.length - 1] << 8);
  if (checksum(body) !== sum) {
    throw new Error('Invalid response: bad checksum');
  }
  let cursor = 1; // skip the protocol type
  cursor += 1 + body[cursor]; // device id
  cursor += 1 + body[cursor]; // password
  const fn = body[cursor];
  cursor += 1;
  if (fn !== FUNCTIONS.RESPONSE) {
    throw new Error(`Invalid response: unexpected function ${fn}`);
  }
  const values = new Map();
  while (cursor < body.length) {
    const param = body[cursor];
    cursor += 1;
    if (param === UNSUPPORTED_MARKER) {
      cursor += 1;
      continue;
    }
    const size = SIZE_BY_ID.get(param);
    if (size === undefined || cursor + size > body.length) {
      throw new Error(`Invalid response: unexpected parameter 0x${param.toString(16)}`);
    }
    values.set(param, Buffer.from(body.slice(cursor, cursor + size)));
    cursor += size;
  }
  return values;
}
