# Log Files

[← Back to README](../README.md)

The plugin writes to one log file, `/home/fpp/media/logs/plugin-fpp-plugin-YardSecurity.log`. Read it in FPP
under **Help → Logs**. FPP rotates it: once it passes 10 MB the old file is compressed, and the last 7 are kept.
Uninstalling deletes it.

Logging has two levels, set by **Debug logging** on the plugin page. Debug is off by default.

## Always logged

- **Service:** starting, started, stopped, and any crash with its error.
- **Settings:** Yard Security switched on or off, "Settings reloaded" after each save, an area removed while lit.
- **Arming:** each change to armed or disarmed with the reason; Arm, Disarm and Automatic from a button or an FPP
  command; each Test enter / Test exit / Test Area.
- **Sensors and broker:** connecting to the broker (address, port and user, never the password), connected,
  disconnected or refused with the reason; a sensor going online or offline; a sensor's radar stopping or coming
  back; the built-in broker turned on or off, and what the start-up script did.
- **Show player:** not answering (logged once, not on every check); a command refused (HTTP error) or not
  delivered, with the area and command; a command not sent because no show player is set.

## Debug only

- Each time someone enters an area, and each time it is clear again, with the sensor's name, for example
  `NeighborYard (yard-sensor-1): someone entered`.
- Every command sent to the show player: area, command, arguments, address and result.

These lines amount to a record of when people were in your yard, which is why they are off by default. Turn Debug
on to chase a specific problem, then off again.

## Never logged

- Passwords (the show player's or the MQTT one).
- Radar positions (where people were standing).

## Recent activity

The **Recent activity** list on the page shows the last 40 events with time, area, sensor (`#1 yard-sensor-1`),
event and details. It is kept in memory only, cleared when fppd restarts, and never written to the SD card.

| Event | Details shows |
|---|---|
| sent | The command sent, for example `Trigger Command Preset ["YardLightsOn"]` |
| error | Why it failed, for example `could not reach 192.168.1.100` or `HTTP 401` |
| ARMED / disarmed | The reason, for example `Show is over` |
| test | What was tested, or a simulation starting or stopping |
| simulated | `not sent: simulation without commands` |
| someone entered / clear | nothing |

## Sensor logs

Each ESP32 has its own log, read with `python -m esphome logs yard-sensor-1.yaml` (by USB or over Wi-Fi). It
names the sensor on start-up, on connecting to the broker and once a minute, with whether its radar is answering
and how many people it sees.
