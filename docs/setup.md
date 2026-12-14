# Setup

[← Back to README](../README.md)

The first time you open **Status/Control → Yard Security**, a step-by-step **walkthrough** opens at the bottom of
the page. It points at each part of the page in turn and shows a live check (✓) as each step is done: show player
reached, password saved, broker on, sensors reporting, areas saved, test command accepted. Replay it any time with
the **Walkthrough** button at the top of the page, or from **Help → Yard Security - Help**. The steps below are the
same, for reference.

## 1. Show player
Make two Command Presets per area (Status/Control → Command Presets), for example:

- `Driveway On`: `Overlay Model Fill` → model `Driveway Arch`, state `Enabled`, a colour
- `Driveway Off`: `Overlay Model State` → model `Driveway Arch`, `Disabled`

(Or a preset that starts a short playlist.) Test them from the show player first.

## 2. Yard-Security FPP
1. Set the hostname to `Yard-Security` (FPP only allows letters, numbers and hyphens; an underscore is removed).
2. Install this plugin (see [Install](requirements-install-uninstall.md#install)).
3. Open **Status/Control → Yard Security**:
   - Settings: the show player's address; MQTT password (press **New**), **Save settings**.
   - Built-in broker: **Turn on**.

## 3. ESP32 sensors (ESPHome)
Flash each sensor and turn its Radar Bluetooth off: see [ESP32 Sensors (ESPHome)](esphome-sensors.md).
The sensors appear on the plugin page within a few seconds, with a live radar view.

## 4. Areas
**Add area** for each sensor: name, sensor, trigger distance, and the On / Off presets. **Save settings**, then
**Test enter** / **Test exit**. Walk the area and adjust the distance and side limits on the live view.

## 5. Turn it on
Switch **Yard Security is on**, choose when it is armed ([Arming and FPP Commands](arming-and-fpp-commands.md)), and save.

For **FPP Scheduler** mode, add schedule entries on the Yard-Security FPP (Content Setup → Scheduler, type
*Command*): `Yard Security - Arm` at your start time and `Yard Security - Disarm` at your end time.

## 6. Tune it in the yard
- Walk to your left as seen from behind each sensor: the dot should move left. If it moves right, turn on that
  sensor's **Swap left/right** and save.
- Use the **Large** view while someone walks the area, and adjust **Trigger distance**, **Ignore closer than** and
  the side limits until it lights where you want.
- Switch **On** off for any area whose sensor is not in place yet.
- Turn on **Trial logging for 7 days** (Settings → Logging) and read the VISIT, HEALTH and GHOST lines after a few
  nights. [Calibrating with Trial Logging](calibrating.md) explains them and what to change.
