# Blauberg / Vents

VMC Blauberg VentoExpert

Control your Blauberg VentoExpert ventilation unit (also sold under the Vents brand) from Gladys, **locally**: Gladys talks to the unit over UDP on your home network, without any cloud account.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Blauberg / Vents** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **IP address**: the local address of the unit (reserve a fixed one in your router).
- **Unit id** and **Password**: factory values are `DEFAULT_DEVICEID` and `1111`; use yours if you changed them in the Vents app.
- **UDP port**: 4000 unless changed.
- **Refresh interval**: how often the unit is read (one minute minimum).

Use **Test the connection** to check that the unit answers.

## Devices

One device, **Blauberg VentoExpert**, appears in the discovery list once the IP address is set. It has: On/Off, Speed (1-3), Manual speed (%), Mode (ventilation, heat recovery, supply), and two read-only sensors: Filter to replace and Alarm.

## Scenes and dashboards

- **Triggers**: _Filter must be replaced_ and _Ventilation alarm_ (alarm or warning, filterable by level). They fire when the alert appears, not on every read.
- **Actions**: turn on/off, set the speed, set the mode, refresh the state.
- **Widget** _Ventilation_: power, speed, mode, filter and alarm, with On/Off and speed 1-3 buttons.

## Notes

- The unit must be reachable from the Gladys host on UDP port 4000 (same network, no isolation between Wi-Fi clients).
- Parameter numbers follow the public Blauberg protocol; some models may not support every parameter, and unsupported ones are simply left out.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-blauberg-vents/issues).
