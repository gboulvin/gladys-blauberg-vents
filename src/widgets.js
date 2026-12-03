// -----------------------------------------------------------------------------
// Dashboard widgets: Gladys pulls the content (ack awaited under 15 s) and
// relays the taps on the `button` components. Declared in the manifest
// `widgets`, registered by index.js.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { commands } from './devices/ventilation.js';
import { MANUAL_SPEED, MODES, createClient } from './vents.js';

const logger = createLogger({ name: 'widgets' });

export const VENT_STATUS_WIDGET = 'vent_status';

const ACTIONS = { POWER_ON: 'power_on', POWER_OFF: 'power_off', SPEED: 'speed' };

const t = (en, fr, de, es) => ({ en, fr, de, es });

const MODE_LABELS = {
  [MODES.VENTILATION]: t('Ventilation', 'Ventilation', 'Lüftung', 'Ventilación'),
  [MODES.HEAT_RECOVERY]: t(
    'Heat recovery',
    'Récupération de chaleur',
    'Wärmerückgewinnung',
    'Recuperación de calor',
  ),
  [MODES.SUPPLY]: t('Supply', 'Insufflation', 'Zuluft', 'Impulsión'),
};

const buttons = [
  {
    type: 'button',
    label: t('On', 'Marche', 'Ein', 'Encender'),
    icon: 'power',
    style: 'primary',
    action: { key: ACTIONS.POWER_ON },
  },
  {
    type: 'button',
    label: t('Off', 'Arrêt', 'Aus', 'Apagar'),
    icon: 'power',
    style: 'secondary',
    action: { key: ACTIONS.POWER_OFF },
  },
  ...[1, 2, 3].map((speed) => ({
    type: 'button',
    label: t(`Speed ${speed}`, `Vitesse ${speed}`, `Stufe ${speed}`, `Velocidad ${speed}`),
    icon: 'wind',
    style: 'secondary',
    action: { key: ACTIONS.SPEED, params: { speed } },
  })),
];

function statusItems(state) {
  const speed =
    state.speed === MANUAL_SPEED
      ? `${Math.round(((state.manualSpeed ?? 0) * 100) / MANUAL_SPEED)} %`
      : String(state.speed ?? '?');
  return [
    {
      label: t('Power', 'Alimentation', 'Betrieb', 'Estado'),
      icon: 'power',
      value: state.on ? t('On', 'Marche', 'Ein', 'Encendido') : t('Off', 'Arrêt', 'Aus', 'Apagado'),
      color: state.on ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
    },
    {
      label: t('Speed', 'Vitesse', 'Stufe', 'Velocidad'),
      icon: 'wind',
      value: speed,
      color: WIDGET_COLORS.PRIMARY,
    },
    {
      label: t('Mode', 'Mode', 'Modus', 'Modo'),
      icon: 'sliders',
      value: MODE_LABELS[state.mode] ?? '?',
      color: WIDGET_COLORS.NEUTRAL,
    },
    {
      label: t('Filter', 'Filtre', 'Filter', 'Filtro'),
      icon: 'filter',
      value: state.filterAlert
        ? t('Replace', 'À remplacer', 'Wechseln', 'Cambiar')
        : t('OK', 'OK', 'OK', 'OK'),
      color: state.filterAlert ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
    },
    {
      label: t('Alarm', 'Alarme', 'Alarm', 'Alarma'),
      icon: 'alert-triangle',
      value:
        state.alarm > 0
          ? t('Active', 'Active', 'Aktiv', 'Activa')
          : t('None', 'Aucune', 'Keiner', 'Ninguna'),
      color: state.alarm > 0 ? WIDGET_COLORS.DANGER : WIDGET_COLORS.SUCCESS,
    },
  ];
}

export const WIDGETS = {
  [VENT_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${VENT_STATUS_WIDGET}`);
      let items;
      try {
        items = statusItems(await createClient(config).readState());
      } catch (err) {
        logger.warn(`Unit unreachable: ${err.message}`);
        items = [
          {
            label: t('Connection', 'Connexion', 'Verbindung', 'Conexión'),
            icon: 'wifi-off',
            value: t('Unreachable', 'Injoignable', 'Nicht erreichbar', 'Inaccesible'),
            color: WIDGET_COLORS.DANGER,
          },
        ];
      }
      return {
        ttl_seconds: 60,
        components: [{ type: 'status', items }, ...buttons],
      };
    },

    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${VENT_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.POWER_ON || actionKey === ACTIONS.POWER_OFF) {
        await commands.setPower(gladys, config, actionKey === ACTIONS.POWER_ON);
      } else if (actionKey === ACTIONS.SPEED) {
        await commands.setSpeed(gladys, config, Number(params.speed));
      } else {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      gladys.requestWidgetRefresh(VENT_STATUS_WIDGET);
      return t('Done.', 'Fait.', 'Erledigt.', 'Hecho.');
    },
  },
};

/** Ask the core to re-pull every widget now (config changed, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
