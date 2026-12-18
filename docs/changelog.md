# Changelog

[← Back to README](../README.md)

Notable changes, newest first. The plugin tracks `main` directly rather than tagging releases, so this is a
running list.

## 2026-12-18

- ESPHome 2026.12.18.2: the firmware version is now actually sent. 2026.12.18 tried to send it the instant the broker connected, which ESPHome drops; it now waits until the connection is ready.
- Sensors report their firmware version (`yardsecurity_fw`, now 2026.12.18) when they connect; each sensor card shows it, with **update available** when the plugin ships newer sensor files. Re-flash each sensor once to start reporting.
- Record: files now go in FPP's upload folder (`YardSecurity-<sensor>-<time>.csv`, also in File Manager → Uploads); older ones are moved there. The buttons are greyed out on a sensor that isn't reporting, and a recording with nobody seen is not kept.
- ESPHome: positions now update with every radar reading instead of once a second (ESPHome's default limit removed). Download the new `esphome/common/yardsecurity-ld2450.yaml` and re-flash each sensor over Wi-Fi.
- Page: **Record** on each sensor card saves 2-10 minutes of every position the sensor reports to a CSV file (newest 10 kept, listed for download under the sensor views) and draws a trail on the live view while it runs. The privacy disclosure lists it.
- Page: the ARMED / Disarmed badge now sits next to the Yard Security title.
- Daemon: a lock makes sure only one copy runs, even if a plugin update starts it twice at the same instant.

## 2026-12-17

- Page: the live view now reaches past 22 ft when an area does (the furthest area plus 3 ft, up to 32 ft), with a ring every 5 ft, so the whole area and anyone just outside it stay on screen.
- Trial logging: an ENTER line the moment an area triggers, so you can follow a test walk live
- Page: hover over any button (or tap it on a phone) for a short description of what it does

## 2026-12-16

- Enclosures: printable PETG boxes and lids for the XIAO and the ESP32-POE, with a radar pocket built to
  Hi-Link's cover guidance
- Enclosures: larger USB-C opening (11 x 5 mm) in the XIAO box so the plug fits without filing
- Sensors: Olimex ESP32-POE board option (wired Ethernet, Power over Ethernet), with a wiring diagram
- Docs: arming from the show player with FPP's URL command

## 2026-12-15

- Sensors: each sensor's web page now asks for a login (the MQTT user name and password); re-flash to get it
- Sensors: the radar's Bluetooth is turned off automatically after every start
- Reinstall on FPP 10.3 and older no longer deletes the settings and passwords
- Docs: restoring a File Copy backup, including the FPP 10.3 settings-file gap

## 2026-12-14

- Trial logging for calibrating: VISIT, HEALTH and GHOST lines for 7 days, with a calibration guide
- Documentation split into `docs/` pages, with a short README, troubleshooting and issue templates
- README: document moving the plugin to a different Pi
- README: document updating the sensors Over The Air

## 2026-12-13

- Sensors (live): show each sensor's area names in bold

## 2026-12-12

- Document uninstalling; fix menu paths to match FPP 10.4
- Uninstall: clean up fully on FPP 10.0-10.3, and remove the plugin log
- README: add an Install section
- Fix the FPP plugin-list check findings; broker-on.sh crashed on FPP

## 2026-12-08

- Add the wiring diagram as a PNG

## 2026-12-01

- Name the sensor in Recent activity, the plugin log and each sensor's log

## 2026-11-28

- Wiring docs: use the colours of the cable supplied with the LD2450s
- Add a per-sensor "Swap left/right" switch; add a wiring diagram
- README: mounting, connector and enclosure notes from the LD2450 manual

## 2026-11-13

- Darken each area's box in Areas so areas stand apart
- ESPHome: support the Seeed XIAO ESP32C3 (now the default board)
- Make the distance rings a little stronger on the Medium sensor view
- Show the 5 ft distance rings clearly on the Small sensor view
- Add a Small / Medium / Large size switch to Sensors (live)
- Turn the broker on at FPP start via an FPPD_STARTED Command Preset
- Make Show reveal the saved MQTT password
- Add tools/broker-on.sh to turn on the broker from the command line
- Add a Simulate button: pretend sensors for every area
- Say why the live sensor view is empty; simulator checks its login
- Keep settings in FPP backups; offer to restore broker after OS upgrade

## 2026-11-10

- Use the Yard-Security artwork as the plugin icon
- Fix Walkthrough button doing nothing after an update
- Add first-install walkthrough with replay button
- Add Yard Security plugin: radar-triggered lights for FPP
