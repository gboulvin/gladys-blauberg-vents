// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Each one is
// declared in the manifest `scene_actions` (same `key`) and registered by
// index.js. Fields arrive resolved; the returned object holds the declared
// `outputs`. Throwing fails this action only.
// Scene TRIGGERS are fired by the device (src/devices/ventilation.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { commands, refresh } from './devices/ventilation.js';
import { MODES } from './vents.js';

const logger = createLogger({ name: 'scenes' });

const MODE_VALUES = {
  ventilation: MODES.VENTILATION,
  heat_recovery: MODES.HEAT_RECOVERY,
  supply: MODES.SUPPLY,
};

export const SCENE_ACTIONS = {
  async set_power(gladys, { fields, config }) {
    logger.info(`Scene action set_power <- ${fields.power}`);
    await commands.setPower(gladys, config, fields.power === 'on');
    return { done: true };
  },

  async set_speed(gladys, { fields, config }) {
    logger.info(`Scene action set_speed <- ${fields.speed}`);
    await commands.setSpeed(gladys, config, Number(fields.speed));
    return { done: true };
  },

  async set_mode(gladys, { fields, config }) {
    logger.info(`Scene action set_mode <- ${fields.mode}`);
    const mode = MODE_VALUES[fields.mode];
    if (mode === undefined) {
      throw new Error(`Unknown mode: ${fields.mode}`);
    }
    await commands.setMode(gladys, config, mode);
    return { done: true };
  },

  async refresh_state(gladys, { config }) {
    logger.info('Scene action refresh_state');
    const state = await refresh(gladys, config);
    return { powered: state.on === true };
  },
};
