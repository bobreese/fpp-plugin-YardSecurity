# Yard Security (fpp-plugin-YardSecurity)

An FPP plugin that turns on show lights when someone walks into an area of your yard.

Each area is watched by an **ESP32 + HLK-LD2450 radar**. The ESP32 sends what the radar sees over Wi-Fi (MQTT)
to the FPP running this plugin (for example a spare Pi 3 named `Yard-Security`). When a person comes within an
area's trigger distance, the plugin tells your **show player** to run a command, usually a Command Preset such
as "Driveway On", and runs the matching "off" command once the area has been clear for the hold time.

```
ESP32 + LD2450  ──Wi-Fi/MQTT──►  Yard Security FPP (this plugin)  ──FPP command API──►  show player ──► lights
```

- Named areas, each with a trigger distance (for example 10 or 15 ft), optional "ignore closer than" and
  left/right limits, an enter delay, a hold time and a cooldown.
- Enter and exit actions are Command Presets picked from the show player, or any FPP command.
- Armed after the show is over, by the FPP Scheduler, or always, with an optional time window.
- A live radar view of each sensor with its areas drawn on it, for tuning while someone walks the yard.
- Optional built-in MQTT broker (FPP's preinstalled Mosquitto), password protected, turned on from the page.
- A first-install walkthrough with live checks, and a **Simulate** button to try it without any hardware.
- Ready-made ESPHome configs for the sensors, updatable over Wi-Fi.

Requires FPP 10 or newer. The show player can be any FPP version with the command API.

## Privacy & Data Handling

- **What it sends:** light on/off commands and show-status checks to the show player you set, nothing else.
  Nothing leaves your network.
- **What it collects:** nothing is stored about people unless you turn on **Trial logging** (off by default, for
  calibrating). Then, for 7 days, the plugin log records when people were seen in your yard and where they stood,
  including passers-by on the sidewalk; the lines stay until FPP's log rotation removes them, and uninstalling
  deletes the log. Otherwise radar readings are used as they arrive and thrown away. The page's Recent activity
  list is kept in memory only. With **Debug logging** on (off by default), the plugin log records when each area
  is entered.
- **What it changes:** only if you turn on the built-in broker: it enables FPP's preinstalled Mosquitto with a
  config file and password file under `/etc/mosquitto`, listening on port 1883 with a password. Turning it off or
  uninstalling removes them and puts Mosquitto back the way it was.
- **Passwords:** the show player and MQTT passwords are stored on the device in a file only FPP can read, never
  logged and not in FPP backups. **Show** on the page can display the MQTT password so you can copy it into the
  sensors' settings; the show player's password is never shown.
- **Network exposure:** the plugin's API on FPP's web server (no password by default) can arm, disarm and test
  areas, which sends light commands to your show player.
- **Source code:** fully open, nothing closed-source.

This mirrors the formal privacy declaration in [`pluginInfo.json`](pluginInfo.json), which is the authoritative,
machine-readable version (used by FPP's plugin listing).

## Documentation

- [Notes / Assumptions and License](docs/notes-and-license.md)
- [How Yard Security Works](docs/how-it-works.md)
- [Features & Safe Guards](docs/features.md)
- [Hardware, Wiring and Mounting (with the wiring diagram)](docs/hardware-and-wiring.md)
- [Sensor Enclosures (3D-printable boxes and lids)](enclosures/README.md)
- [Requirements, Install, and Uninstall](docs/requirements-install-uninstall.md)
- [ESP32 Sensors (ESPHome): flashing, Windows setup, Over The Air updates](docs/esphome-sensors.md)
- [Setup](docs/setup.md)
- [Arming and FPP Commands](docs/arming-and-fpp-commands.md)
- [The MQTT Broker (built-in broker, command line, start-up)](docs/mqtt-broker.md)
- [Testing Without Hardware](docs/testing-without-hardware.md)
- [Updates, OS Upgrades and Backups](docs/updates-upgrades-backups.md)
- [Moving to a Different Pi](docs/moving-to-a-different-pi.md)
- [Calibrating with Trial Logging](docs/calibrating.md)
- [Log Files](docs/log-files.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Directory Layout](docs/directory-layout.md)
- [Changelog](docs/changelog.md)
