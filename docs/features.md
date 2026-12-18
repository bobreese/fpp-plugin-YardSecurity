# Features & Safe Guards

[← Back to README](../README.md)

[↓ Jump to Safe Guards](#safe-guards)

## Features

- **Named areas.** Each area has its own name, sensor, trigger distance (for example 10 or 15 ft), optional
  "ignore closer than" distance and left/right limits, an enter delay (**Must be there for**), a hold time
  (**Stay lit after they leave**) and a cooldown (**Then wait before relighting**). Each area has its own **On**
  switch.
- **Actions on the show player.** Each area's enter and exit actions are Command Presets picked from the show
  player's own list, or any FPP command with arguments. **Test enter** / **Test exit** send them right away.
- **Arming.** After the show is over (with a wait you set), by the FPP Scheduler, or always, with an optional
  time window; **Arm now**, **Disarm now** and **Automatic** override it. See
  [Arming and FPP Commands](arming-and-fpp-commands.md).
- **FPP commands.** `Yard Security - Arm`, `- Disarm`, `- Automatic` and `- Test Area`, usable in the Scheduler,
  playlists and Command Presets.
- **Live radar view.** Each sensor is drawn from above with its areas shaded and a dot for each person it sees,
  for tuning distances while someone walks the yard. **Small / Medium / Large** sets the size (Small fits up to 6
  per row with 5 ft rings labelled; Large shows one big view); the choice is remembered in that browser.
- **Swap left/right** per sensor, for a radar mounted the other way round.
- **Record.** 2, 5 or 10 minutes of every position a sensor reports, saved as a CSV file to download, with a trail
  on the live view while it runs. See [Calibrating](calibrating.md#recording-a-test-walk).
- **Built-in MQTT broker.** FPP's preinstalled Mosquitto, password protected, turned on from the page, from
  `tools/broker-on.sh`, or at every fppd start with an `FPPD_STARTED` preset. **New** makes a password and
  **Show** reveals the saved one for `secrets.yaml`. See [The MQTT Broker](mqtt-broker.md).
- **First-install walkthrough.** A step-by-step tour of the page with a live check (✓) for each step: show player
  reached, password saved, broker on, sensors reporting, areas saved, test command accepted. Replay it with
  **Walkthrough** or from the Help page.
- **Simulate.** Pretend sensors and a person walking into every area, for 2-30 minutes, with or without sending
  real commands; no hardware needed. See [Testing Without Hardware](testing-without-hardware.md).
- **Recent activity.** The last 40 events with the area, the sensor (`#1 yard-sensor-1`) and details, in memory
  only.
- **ESPHome configs** for the Seeed XIAO ESP32C3 (default) or ESP32 DevKit with the HLK-LD2450, updatable over
  Wi-Fi. Each sensor names itself in its own log. See [ESP32 Sensors (ESPHome)](esphome-sensors.md).
- **Settings in FPP backups.** Areas and settings are in FPP's config folder, so FPP's backup includes them.

## Safe Guards

- **Lights are never left on.** Disarming (button, command, schedule, or a show starting), turning the plugin off,
  removing a lit area, stopping fppd, ending a simulation and uninstalling all send the exit action for every lit
  area.
- **Shows come first.** In the default mode, nothing is sent while the show player is playing, and arming waits a
  few minutes after the show stops.
- **Flicker and repeat protection.** The enter delay ignores quick blips, the hold time keeps an area lit while
  someone stands at its edge, and the cooldown stops an area relighting every few seconds.
- **Passwords kept private.** Passwords are stored in a file only FPP can read (mode 0600), never logged, never in
  FPP backups. The show player's password is never sent to the page; the MQTT password only when you press
  **Show**, uncached.
- **The broker is password protected** and only ever turned on when you ask; **Turn off** is respected across
  restarts. After an FPP OS upgrade removes it, the page shows a banner with **Turn it back on**.
- **No surprises in the log.** When each area is entered is only logged with Debug on; where people stood is only
  logged with Trial logging on, which turns itself off after 7 days. See [Log Files](log-files.md).
- **Clean uninstall.** Removes the broker's files and puts Mosquitto back the way it was, and deletes the
  settings, passwords and log, on every FPP 10 version. **Reinstall** keeps them.
- **Clear status.** The page says why it is or is not armed, why the live view is empty, and when the show player
  or broker cannot be reached.
