// -----------------------------------------------------------------------------
// Client of one Blauberg / Vents unit, over the local UDP protocol.
// The transport (send a frame, get the answer) is injectable: the tests plug a
// fake unit, the integration uses UDP.
// -----------------------------------------------------------------------------

import dgram from 'node:dgram';
import { FUNCTIONS, PARAMS, buildPacket, parsePacket } from './protocol.js';

export const MODES = { VENTILATION: 0, HEAT_RECOVERY: 1, SUPPLY: 2 };
export const MANUAL_SPEED = 255;

/**
 * UDP transport: one datagram out, the first datagram back, or a timeout.
 * A fresh socket per exchange keeps a late answer from polluting the next one.
 */
export function createUdpTransport({ host, port, timeoutMs = 3000 }) {
  return (packet) =>
    new Promise((resolve, reject) => {
      const socket = dgram.createSocket('udp4');
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error(`No answer from ${host}:${port} after ${timeoutMs} ms`));
      }, timeoutMs);
      const done = (fn, value) => {
        clearTimeout(timer);
        socket.close();
        fn(value);
      };
      socket.once('message', (message) => done(resolve, message));
      socket.once('error', (err) => done(reject, err));
      socket.send(packet, port, host, (err) => {
        if (err) {
          done(reject, err);
        }
      });
    });
}

/**
 * Create a client from the integration config. `config.transport` replaces
 * UDP (tests only).
 */
export function createClient(
  config,
  transport = config.transport ?? createUdpTransport({ host: config.host, port: config.port }),
) {
  const credentials = { id: config.device_id, password: config.password };

  async function exchange(fn, data) {
    return parsePacket(await transport(buildPacket(credentials, fn, data)));
  }

  return {
    /** Read the whole state of the unit. */
    async readState() {
      const values = await exchange(
        FUNCTIONS.READ,
        Object.values(PARAMS).map(({ id }) => id),
      );
      const byte = (param) => values.get(param.id)?.[0];
      const countdown = values.get(PARAMS.FILTER_COUNTDOWN.id);
      return {
        on: byte(PARAMS.POWER) === undefined ? undefined : byte(PARAMS.POWER) === 1,
        speed: byte(PARAMS.SPEED),
        manualSpeed: byte(PARAMS.MANUAL_SPEED),
        mode: byte(PARAMS.MODE),
        alarm: byte(PARAMS.ALARM),
        filterAlert:
          byte(PARAMS.FILTER_ALERT) === undefined ? undefined : byte(PARAMS.FILTER_ALERT) === 1,
        filterDaysLeft: countdown ? countdown[2] : undefined,
      };
    },

    setPower: (on) => exchange(FUNCTIONS.WRITE_READ, [PARAMS.POWER.id, on ? 1 : 0]),
    setSpeed: (speed) => exchange(FUNCTIONS.WRITE_READ, [PARAMS.SPEED.id, speed]),
    setMode: (mode) => exchange(FUNCTIONS.WRITE_READ, [PARAMS.MODE.id, mode]),
    // Manual speed: the preset selector goes to "manual", then the level.
    setManualSpeed: (level) =>
      exchange(FUNCTIONS.WRITE_READ, [
        PARAMS.SPEED.id,
        MANUAL_SPEED,
        PARAMS.MANUAL_SPEED.id,
        level,
      ]),
  };
}
