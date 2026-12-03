// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  port: 4000, // UDP port of the Blauberg protocol
  // Factory id: units that were never renamed answer to it.
  device_id: 'DEFAULT_DEVICEID',
  // Factory password. Not a manifest default: a secret field has none.
  password: '1111',
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

const text = (value, fallback) => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed === '' ? fallback : trimmed;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: text(raw.host, DEFAULT_CONFIG.host),
    port: Number(raw.port ?? DEFAULT_CONFIG.port),
    device_id: text(raw.device_id, DEFAULT_CONFIG.device_id),
    password: text(raw.password, DEFAULT_CONFIG.password),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
