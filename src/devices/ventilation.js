// -----------------------------------------------------------------------------
// Device type: Blauberg VentoExpert ventilation unit (one unit per
// integration, reached on the local network).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { MANUAL_SPEED, MODES, createClient } from '../vents.js';

const DEVICE_TYPE = 'ventilation';
const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = {
  ON_OFF: 'on-off',
  SPEED: 'speed',
  PERCENT: 'percent',
  MODE: 'mode',
  FILTER_ALERT: 'filter-alert',
  ALARM: 'alarm',
};

export const FILTER_DUE_TRIGGER = 'filter_replacement_due';
export const ALARM_TRIGGER = 'ventilation_alarm';

// Alarm levels reported by the unit.
const ALARM_LEVELS = { 1: 'alarm', 2: 'warning' };

// The unit id is the platform id: it is printed on the unit and never changes,
// unlike its IP address.
const ids = (gladys, config) => gladys.externalIds(DEVICE_TYPE, config.device_id);

const toPercent = (level) => Math.round((level * 100) / MANUAL_SPEED);
const toLevel = (percent) => Math.round((percent * MANUAL_SPEED) / 100);

const feature = (gladysIds, key, name, category, type, extra) => ({
  name,
  external_id: gladysIds.feature(key),
  category,
  type,
  keep_history: true,
  ...extra,
});

// Last alarm and filter alerts seen, to fire a scene event on a rising edge
// only (never on every poll while the alert lasts).
const previous = { filterAlert: undefined, alarm: undefined };

/** Reset the edge detection (tests). */
export function resetEdgeDetection() {
  previous.filterAlert = undefined;
  previous.alarm = undefined;
}

/**
 * Read the unit, publish every state it reported and fire the scene triggers.
 * Resolves the state read.
 */
export async function refresh(gladys, config) {
  const state = await createClient(config).readState();
  const id = ids(gladys, config);
  const states = [];
  const push = (key, value) => {
    if (value !== undefined) {
      states.push({ device_feature_external_id: id.feature(key), state: value });
    }
  };
  push(FEATURE.ON_OFF, state.on === undefined ? undefined : Number(state.on));
  // Presets 1..3 and the manual level are two views of the same register.
  if (state.speed === MANUAL_SPEED) {
    push(
      FEATURE.PERCENT,
      state.manualSpeed === undefined ? undefined : toPercent(state.manualSpeed),
    );
  } else if (state.speed >= 1 && state.speed <= 3) {
    push(FEATURE.SPEED, state.speed);
  }
  push(FEATURE.MODE, state.mode);
  push(
    FEATURE.FILTER_ALERT,
    state.filterAlert === undefined ? undefined : Number(state.filterAlert),
  );
  push(FEATURE.ALARM, state.alarm === undefined ? undefined : Number(state.alarm > 0));
  await gladys.publishStates(states);

  const filterAlert = state.filterAlert;
  if (filterAlert === true && previous.filterAlert === false) {
    await gladys.publishSceneEvent(FILTER_DUE_TRIGGER, {
      device: id.device,
      days_left: state.filterDaysLeft ?? 0,
    });
  }
  if (state.alarm > 0 && previous.alarm === 0) {
    await gladys.publishSceneEvent(ALARM_TRIGGER, {
      device: id.device,
      level: ALARM_LEVELS[state.alarm] ?? 'alarm',
    });
  }
  if (filterAlert !== undefined) {
    previous.filterAlert = filterAlert;
  }
  if (state.alarm !== undefined) {
    previous.alarm = state.alarm;
  }
  return state;
}

// Commands, shared by the Gladys features, the scene actions and the widget:
// write to the unit, then read it back so Gladys shows what the unit did.
export const commands = {
  async setPower(gladys, config, on) {
    await createClient(config).setPower(on);
    await refresh(gladys, config);
  },
  async setSpeed(gladys, config, speed) {
    if (![1, 2, 3].includes(speed)) {
      throw new Error(`Invalid speed: ${speed} (1, 2 or 3 expected)`);
    }
    await createClient(config).setSpeed(speed);
    await refresh(gladys, config);
  },
  async setPercent(gladys, config, percent) {
    if (!(percent >= 0 && percent <= 100)) {
      throw new Error(`Invalid percentage: ${percent}`);
    }
    await createClient(config).setManualSpeed(toLevel(percent));
    await refresh(gladys, config);
  },
  async setMode(gladys, config, mode) {
    if (!Object.values(MODES).includes(mode)) {
      throw new Error(`Invalid mode: ${mode}`);
    }
    await createClient(config).setMode(mode);
    await refresh(gladys, config);
  },
};

export const ventilation = {
  key: DEVICE_TYPE,
  sceneTriggers: [FILTER_DUE_TRIGGER, ALARM_TRIGGER],

  deviceExternalId(gladys, config) {
    return ids(gladys, config).device;
  },

  buildDevice(gladys, config) {
    const id = ids(gladys, config);
    const { FAN, SWITCH } = DEVICE_FEATURE_TYPES;
    const { FAN: FAN_CATEGORY, SWITCH: SWITCH_CATEGORY } = DEVICE_FEATURE_CATEGORIES;
    const control = { read_only: false, has_feedback: true };
    const sensor = { min: 0, max: 1, read_only: true, has_feedback: false };
    return {
      name: 'Blauberg VentoExpert',
      external_id: id.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        feature(id, FEATURE.ON_OFF, 'On/Off', SWITCH_CATEGORY, SWITCH.BINARY, {
          min: 0,
          max: 1,
          ...control,
        }),
        feature(id, FEATURE.SPEED, 'Speed (1-3)', FAN_CATEGORY, FAN.SPEED, {
          min: 1,
          max: 3,
          ...control,
        }),
        feature(id, FEATURE.PERCENT, 'Manual speed', FAN_CATEGORY, FAN.PERCENT, {
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          ...control,
        }),
        feature(id, FEATURE.MODE, 'Mode', FAN_CATEGORY, FAN.MODE, {
          min: MODES.VENTILATION,
          max: MODES.SUPPLY,
          ...control,
        }),
        feature(
          id,
          FEATURE.FILTER_ALERT,
          'Filter to replace',
          SWITCH_CATEGORY,
          SWITCH.BINARY,
          sensor,
        ),
        feature(id, FEATURE.ALARM, 'Alarm', SWITCH_CATEGORY, SWITCH.BINARY, sensor),
      ],
    };
  },

  async onPoll(gladys, config) {
    logger.info('Polling the ventilation unit...');
    await refresh(gladys, config);
  },

  async onSetValue(gladys, { feature: target, value, config }) {
    const key = target.external_id.split(':').pop();
    logger.info(`Command ${key} = ${value}`);
    switch (key) {
      case FEATURE.ON_OFF:
        return commands.setPower(gladys, config, value === 1);
      case FEATURE.SPEED:
        return commands.setSpeed(gladys, config, value);
      case FEATURE.PERCENT:
        return commands.setPercent(gladys, config, value);
      case FEATURE.MODE:
        return commands.setMode(gladys, config, value);
      default:
        throw new Error(`Feature ${key} is read-only`);
    }
  },

  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection');
      const state = await createClient(config).readState();
      const speed =
        state.speed === MANUAL_SPEED ? `${toPercent(state.manualSpeed ?? 0)} %` : state.speed;
      return {
        en: `Unit reached: ${state.on ? 'on' : 'off'}, speed ${speed}.`,
        fr: `Unité joignable : ${state.on ? 'allumée' : 'éteinte'}, vitesse ${speed}.`,
        de: `Gerät erreichbar: ${state.on ? 'an' : 'aus'}, Stufe ${speed}.`,
        es: `Unidad accesible: ${state.on ? 'encendida' : 'apagada'}, velocidad ${speed}.`,
      };
    },
  },
};
