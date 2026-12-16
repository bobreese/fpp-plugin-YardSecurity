# Directory Layout

[← Back to README](../README.md)

## On the Yard Security FPP

- Settings (areas, arming, show player address, MQTT user): `/home/fpp/media/config/plugin.fpp-plugin-YardSecurity.json`.
  Being in FPP's config folder, it is included in FPP's settings backup (**Status/Control → FPP Backup**, Plugin Settings) and comes back
  with a restore.
- Passwords (show player and MQTT): `/home/fpp/media/plugindata/fpp-plugin-YardSecurity/secrets.json`, mode 0600.
  Not in FPP's backup, as FPP's plugin rules require; after restoring onto a new card, enter them again.
- Also in that `plugindata` folder: `walkthrough.json` (walkthrough finished), `broker-wanted` (you turned the
  built-in broker on), `state.json` (Arm/Disarm override).
- Log: `/home/fpp/media/logs/plugin-fpp-plugin-YardSecurity.log` (FPP rotates it). Debug logging is off by default.
- Built-in broker (only while turned on): `/etc/mosquitto/conf.d/fpp-plugin-YardSecurity.conf` and
  `/etc/mosquitto/fpp-plugin-YardSecurity.passwd`. Turning it off, or uninstalling, removes both and puts
  Mosquitto back the way it was.

Versions before the move kept settings in `plugindata/fpp-plugin-YardSecurity/config.json`; updating the plugin
moves them to the config folder automatically.

## In this repository

| Path | What it is |
|---|---|
| `pluginInfo.json` | FPP plugin description, versions, dependency and privacy declaration |
| `status.php`, `assets/` | The Yard Security page, its script, walkthrough and styles |
| `about.php`, `menu.inc` | Help page and FPP menu entries |
| `api.php` | The page's API endpoints on FPP's web server |
| `callbacks.sh`, `commands/` | Start/stop hooks and the four FPP commands |
| `lib/yardsecd.py`, `lib/ys_common.py` | The background service and shared settings code |
| `lib/trial.py` | Trial logging: the VISIT, HEALTH and GHOST lines |
| `scripts/` | Install/uninstall, service control (`daemon.sh`) and broker control (`broker.sh`) |
| `tools/` | `broker-on.sh`, `YardSecurity-BrokerOn.sh` (start-up launcher), `simulate.py` |
| `esphome/` | ESPHome configs for the sensors |
| `enclosures/` | 3D-printable sensor boxes and lids (STL) |
| `docs/` | This documentation and the wiring diagrams |
| `tests/` | Unit tests and an end-to-end test |
