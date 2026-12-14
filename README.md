# Yard Security for FPP

Turns on show lights when someone walks into an area of your yard.

Each area is watched by an **ESP32 + HLK-LD2450 radar**. The ESP32 sends what the radar sees over Wi-Fi (MQTT)
to the FPP running this plugin (for example a spare Pi 3 named `Yard-Security`). When a person comes within an
area's trigger distance, the plugin tells your **show player** to run a command, usually a Command Preset such
as "Driveway On", and runs the matching "off" command once the area has been clear for the hold time.

```
ESP32 + LD2450  ──Wi-Fi/MQTT──►  Yard-Security (FPP + this plugin)  ──FPP command API──►  show player ──► lights
```

- Areas with your own names, each with a trigger distance (e.g. 10 or 15 ft), optional "ignore closer than" and
  left/right limits, an enter delay, a hold time and a cooldown.
- Actions are Command Presets from the show player (picked from a list) or any FPP command with arguments.
- Arming: **after the show is over** (automatic), **by the FPP Scheduler** (Arm / Disarm commands), or **always**.
- Live radar view per sensor, with the areas drawn on it, for tuning distances while someone walks the yard.
  A Small / Medium / Large switch sets how big the views are: Small fits up to 6 per row, Large shows one big view
  per row. The choice is remembered in that browser.
- **Swap left/right** per sensor: which side a radar calls left depends on how it is mounted. Walk to your left in
  front of it; if the dot moves right, turn the switch on (on that sensor's card) and press **Save settings**. Side
  limits, the live view and the "ft left/right" text all follow it.
- FPP commands: `Yard Security - Arm`, `- Disarm`, `- Automatic`, `- Test Area` (usable in the Scheduler and playlists).
- Optional built-in MQTT broker (FPP's preinstalled Mosquitto, password protected) turned on from the page.
- A first-install walkthrough with live checks, replayable from a button.

Requires FPP 10 or newer on the sensor box. The show player can be any FPP version with the command API.

## Hardware (per area)

| Part | Notes |
|---|---|
| Seeed Studio XIAO ESP32C3 | USB-C. Plug in the small antenna that comes with it (U.FL socket) |
| HLK-LD2450 radar | Ideally with its cable: the socket is 4-pin, 1.5 mm pitch; the pin header is 2.0 mm pitch (not 2.54 mm) |
| Plastic weatherproof box | The radar sees through plastic, never metal or metallic paint |
| 5V 1A USB-C power supply | A data-capable USB-C cable for flashing |

Wiring, XIAO ESP32C3 (pin names as printed on the board; the radar's data pins are 3.3V, so they connect directly):

![Wiring: XIAO ESP32C3 to HLK-LD2450](docs/wiring-xiao-ld2450.svg)

Printable copy: [docs/wiring-xiao-ld2450.png](docs/wiring-xiao-ld2450.png) (2000 x 1200).

| LD2450 | Wire colour (supplied cable) | XIAO ESP32C3 |
|---|---|---|
| 5V (+) | **Black** | 5V |
| GND | **Yellow** | GND |
| TX | **Red** | D7 (GPIO20) |
| RX | **White** | D6 (GPIO21) |

The colours are those of the 4-wire cable supplied with the JMT HLK-LD2450 5-pack: **black is +5V and red is TX**,
not the usual red for power. Another cable may use other colours, so if yours differs go by the LD2450's socket
order: 5V, RX, TX, GND.

An ESP32-WROOM-32 / 32U DevKit works too: radar TX to GPIO16, RX to GPIO17, 5V to VIN, and in each
`esphome/yard-sensor-N.yaml` switch the `board:` line to `common/board-esp32dev.yaml` (the line is there, commented).

Mounting, from Hi-Link's LD2450 manual:

- 1.5-2 m (about 5-6.5 ft) high, the board upright (antenna patches at the top), facing straight out across the
  area. Reliable tracking reaches about 6 m (20 ft).
- Mount it firmly: a sensor that moves in the wind sees false movement. It also senses a little behind itself, so
  keep moving things behind it away, or put a small metal plate behind (never in front of) the board.
- Keep swaying branches, inflatables and flags out of its view, and never aim two radars at each other (all are
  24 GHz).
- Enclosure front: plain plastic, either thin (1 mm or less) or about 3.9 mm thick ABS, ideally with about
  12 mm between the radar and the cover.

## Install

You install two things: this plugin on the Yard-Security FPP, and ESPHome on a computer to flash the sensors.

### The plugin (on the Yard-Security FPP)
Yard Security is not in FPP's built-in plugin list yet, so it is installed from its GitHub link. FPP only accepts
a pasted link when the user interface level is **Developer**.

1. **Status/Control → FPP Settings → UI** tab: set **User Interface Level** to **Developer**. (The "Change to
   Advanced UI" button only goes up to Advanced, which is not enough.)
2. **Content Setup → Plugin Manager**: paste either link into the box at the top:
   - `https://github.com/bobreese/fpp-plugin-YardSecurity`
   - `https://raw.githubusercontent.com/bobreese/fpp-plugin-YardSecurity/main/pluginInfo.json`
3. Yard Security appears with a **Manual URL** badge and a note that URL installs are meant for developers; this
   is normal for any plugin not in FPP's list. Press **Install anyway**.
4. Restart fppd if FPP asks. The page is under **Status/Control → Yard Security**, and the setup walkthrough
   opens there the first time.
5. Optional: set the User Interface Level back to what it was. The plugin stays installed and keeps working.

The install also adds the MQTT library the plugin needs (`python3-paho-mqtt`).

### Updating
Plugin Manager → **Check for updates**, then **Update** on Yard Security. Reload the Yard Security page
afterwards (Ctrl+F5 if it still looks old). Settings, passwords and the broker are kept.

### Uninstalling
1. If you may install it again later, make an FPP settings backup first (**Status/Control → FPP Backup**). It
   includes the areas and settings, not the passwords.
2. **Content Setup → Plugin Manager**, find Yard Security under the installed plugins, and press **Uninstall**.
   Confirm when FPP asks.

**What it removes:**
- the plugin and its background service (any area it lit is turned off first);
- the built-in MQTT broker: its config and password files under `/etc/mosquitto`, and Mosquitto is put back the
  way it was (switched off again if the plugin turned it on);
- the plugin's settings, its saved passwords, the walkthrough state, and the plugin log with its rotated copies.

FPP removes the MQTT library (`python3-paho-mqtt`) itself once no other plugin needs it.

**What stays, because you made it yourself** (delete them by hand if you like):
- the `FPPD_STARTED` Command Preset and `YardSecurity-BrokerOn.sh` in **File Manager → Scripts** (the script does
  nothing once the plugin is gone);
- Scheduler entries or playlist items that use the Yard Security commands;
- the On/Off presets on the show player;
- the ESP32 sensors, which keep trying to reach the broker until you unplug them.

**Reinstall** (Plugin Manager's Reinstall, or the one FPP asks for after an OS upgrade) is different: it keeps
the settings, passwords and broker.

### ESPHome on Windows (to flash the sensors)
Only needed on the computer you flash the ESP32s from; the sensors and the Pi do not need it.

1. Install **Python 3.13** from https://www.python.org/downloads/windows/. On the first screen tick
   **Add python.exe to PATH**, then **Install Now**.
2. In PowerShell, install ESPHome and check it:
   ```
   python -m pip install esphome
   python -m esphome version
   ```
3. Give ESPHome's build tools a short folder. Windows limits path length, and without this the first build
   fails with errors such as `bits/c++config.h: No such file or directory`:
   ```
   setx ESPHOME_ESP_IDF_PREFIX C:\idf
   ```
   Then **close PowerShell and open a new one** so the setting takes effect.
4. Download this repo (**Code → Download ZIP**) and extract the whole `esphome` folder, including its `common`
   subfolder, to a short path such as `C:\yardsec\esphome`.
5. In that folder, copy `secrets.yaml.example` to `secrets.yaml` and fill it in (keep the quotes; see
   [ESP32 sensors](#3-esp32-sensors-esphome) below). Never upload `secrets.yaml` anywhere; it holds your passwords.
6. Plug in a sensor by USB-C (use a data cable, not a charge-only one), open PowerShell in that folder, and run:
   ```
   python -m esphome run yard-sensor-1.yaml
   ```
   - The first build takes 5–15 minutes and downloads about 1 GB of tools, once. Later builds take about a minute.
   - When asked how to upload, pick the **COM** port the first time. After that, **Over The Air** works with no cable.
   - After flashing it shows the sensor's live log, so the `PS` prompt does not come back. Look for
     `[mqtt] Connected`, then press **Ctrl+C**. The sensor keeps running.
   - **No COM port, or "Failed to connect":** hold the XIAO's **B** (Boot) button, tap **R** (Reset), release
     **B**, and run the command again. Also try another USB-C cable.
   - **`python` not recognised:** use `py` instead, or rerun the Python installer, choose **Modify**, and add
     Python to the PATH.

On macOS or Linux the steps are the same, without step 3, using `python3` in a terminal.

### Updating the sensors over Wi-Fi (Over The Air)
After a sensor's first flash by USB, every later change can be sent over Wi-Fi, with the sensor still mounted.
It takes about a minute per sensor.

**When you need it** (the sensors only read their settings when they are flashed):
- you changed `secrets.yaml`: a new MQTT password, broker address (for example a different Pi), Wi-Fi network;
- the files in `esphome/` were updated in this repo;
- you want a newer ESPHome.

**Steps**, on the computer you flash from (sensor powered and on Wi-Fi):
1. If this repo's `esphome/` files changed, download them again (**Code → Download ZIP**) and replace your
   `common` folder and `yard-sensor-*.yaml` files. Keep your own `secrets.yaml`.
2. Edit `secrets.yaml` if needed (keep the quotes).
3. Open PowerShell in the `esphome` folder and run, for each sensor:
   ```
   python -m esphome run yard-sensor-1.yaml
   ```
4. When asked how to upload, pick **Over The Air (yard-sensor-1.local)**. (The "MQTT IP lookup" choice also works
   while the sensor is connected to the broker.)
5. It builds (about a minute), uploads, and the sensor restarts. Watch the log for `[mqtt] Connected`, then press
   **Ctrl+C**. On the Yard Security page the sensor goes offline for a few seconds and comes back **online**.
6. Repeat with `yard-sensor-2.yaml` and `yard-sensor-3.yaml`.

**Changing the MQTT password:** press **New** on the plugin page and **Save settings** last of all, or update
all the sensors right after it: once the broker has the new password, sensors still on the old one cannot log in
until they are updated. Over The Air does not use MQTT, so updating them still works.

**Keep `ota_password` the same.** The sensor checks the upload against the password it already has. If it was
changed, put the old one back for the upload.

**If it fails**
- **"Error resolving IP address" / cannot find `yard-sensor-1.local`:** Windows sometimes cannot look up `.local`
  names. Find the sensor's IP address in your router's list of devices (named `yard-sensor-1`) and run
  `python -m esphome run yard-sensor-1.yaml --device 192.168.1.xx`.
- **"Connecting to … failed" or timeouts:** the sensor is off, out of Wi-Fi range, or a firewall on the computer is
  blocking it. Check that `http://yard-sensor-1.local` (or its IP) opens in a browser.
- **"Authentication invalid":** `ota_password` differs from the one the sensor was flashed with (see above).
- **After a Wi-Fi change it never comes back:** the Wi-Fi name or password in `secrets.yaml` was wrong. After
  about a minute the sensor opens its own hotspot, `yard-sensor-1-setup` (password: `fallback_ap_password`).
  Join it with a phone, enter the right Wi-Fi details on the page that opens, and fix `secrets.yaml` too. Or bring
  the sensor in and flash it by USB (pick the **COM** port).

## Setup

The first time you open **Status/Control → Yard Security**, a step-by-step **walkthrough** opens at the bottom of
the page. It points at each part of the page in turn and shows a live check (✓) as each step is done: show player
reached, password saved, broker on, sensors reporting, areas saved, test command accepted. Replay it any time with
the **Walkthrough** button at the top of the page, or from **Help → Yard Security - Help**. The steps below are the
same, for reference.

### 1. Show player
Make two Command Presets per area (Status/Control → Command Presets), for example:

- `Driveway On`: `Overlay Model Fill` → model `Driveway Arch`, state `Enabled`, a colour
- `Driveway Off`: `Overlay Model State` → model `Driveway Arch`, `Disabled`

(Or a preset that starts a short playlist.) Test them from the show player first.

### 2. Yard-Security FPP
1. Set the hostname to `Yard-Security` (FPP only allows letters, numbers and hyphens; an underscore is removed).
2. Install this plugin (see [Install](#install)).
3. Open **Status/Control → Yard Security**:
   - Settings: the show player's address; MQTT password (press **New**), **Save settings**.
   - Built-in broker: **Turn on**.

### 3. ESP32 sensors (ESPHome)
The files are in [`esphome/`](esphome/): `yard-sensor-1.yaml`, `-2`, `-3`, the shared
`common/yardsecurity-ld2450.yaml`, and one board file each sensor picks (`common/board-xiao-esp32c3.yaml`, the
default, or `common/board-esp32dev.yaml`). Needs a current ESPHome (2026.10 or newer).

1. Copy `secrets.yaml.example` to `secrets.yaml` and fill in Wi-Fi, and the same MQTT user and password as the
   plugin page. `mqtt_broker` is the Yard-Security FPP's IP address.
2. Plug an ESP32 into your computer by USB and run `python -m esphome run yard-sensor-1.yaml` (first time: see
   [ESPHome on Windows](#esphome-on-windows-to-flash-the-sensors); later updates go over Wi-Fi).
3. Open `http://yard-sensor-1.local` and turn **Radar Bluetooth** off.
4. Repeat for 2 and 3.

The sensors appear on the plugin page within a few seconds, with a live radar view.

### 4. Areas
**Add area** for each sensor: name, sensor, trigger distance, and the On / Off presets. **Save settings**, then
**Test enter** / **Test exit**. Walk the area and adjust the distance and side limits on the live view.

### 5. Turn it on
Switch **Yard Security is on**, choose when it is armed, and save.

For **FPP Scheduler** mode, add schedule entries on the Yard-Security FPP (Content Setup → Scheduler, type
*Command*): `Yard Security - Arm` at your start time and `Yard Security - Disarm` at your end time.

## How the timing works

- **Must be there for** (default 300 ms): a person has to be inside the area this long before it triggers.
- **Stay lit after they leave** (default 5 s): the exit command is sent once the area has been empty this long.
- **Then wait before relighting** (cooldown, default 30 s): after an area lights, it won't light again until this
  has passed. If someone enters during the cooldown, nothing is sent for them.
- Disarming (button, command, schedule, or a show starting) sends the exit command for every lit area.
- When fppd stops, the plugin sends the exit command for every lit area.

## Testing without hardware

### Simulate button (easiest)
Press **Simulate** on the Yard Security page, choose how long (2-30 minutes), and **Start simulation**. A pretend
person walks into every area and back out, again and again: one pretend sensor for each sensor your areas use,
shown as **simulated** in the live view.

- Nothing else is needed: no ESP32s, MQTT broker, password or arming, and it works while Yard Security is
  switched off. The arming mode is ignored while it runs.
- An area with an empty **Sensor** box is given the next free name (`yard-sensor-1`, `-2`, ...), the names the
  ESPHome files use, and saved.
- The walk is sized to each area: it crosses the trigger distance, stops inside the area (and its side limits),
  and stays away long enough for the hold time and cooldown, so every walk-in lights the area.
- **Send the areas' commands to the show player** (on by default) turns your real lights on and off. Untick it to
  watch the areas go LIT on the page only; then nothing at all is sent, not even an "off" at the end.
- It stops by itself when the time is up, with **Stop simulation**, or when fppd stops; lit areas are turned off.
  Real sensor data for the same names is ignored while it runs.

### Simulator script (tests the MQTT path too)

`tools/simulate.py` pretends to be sensors (a person walking in and out every 24 s):

```bash
YS_MQTT_PASSWORD='the-password' python3 tools/simulate.py --host Yard-Security.local yard-sensor-1 yard-sensor-2
```

It waits for the broker to accept its login: a wrong password or a broker that is off stops it with a message
saying which. While it runs, the sensors appear under **Sensors (live)** once Yard Security is switched on (the
page says so if it is off or not connected to the broker).

Developers: `python3 -m unittest discover tests` (logic) and `tests/e2e.sh` (Mosquitto + fake show player +
daemon + simulator; needs `mosquitto` and `python3-paho-mqtt`).

## Files on the device

- Settings (areas, arming, show player address, MQTT user): `/home/fpp/media/config/plugin.fpp-plugin-YardSecurity.json`.
  Being in FPP's config folder, it is included in FPP's settings backup (Content Setup → File Manager → Backup /
  JSON backups) and comes back with a restore.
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

## Turning the broker on from the command line

`tools/broker-on.sh` does the same as **Turn on** on the page, over SSH (user `fpp`):

```bash
sudo /home/fpp/media/plugins/fpp-plugin-YardSecurity/tools/broker-on.sh
```

It makes and saves an MQTT password if none is saved yet, turns on the built-in broker (port 1883, password
required), checks the broker accepts that user and password, and prints the `mqtt_broker`, `mqtt_username` and
`mqtt_password` lines for the ESPHome `secrets.yaml`. A password that was already saved is left unchanged and only
printed with `--show-password`. If the page is set to "A broker I already run", it stops; `--builtin` switches it
to the built-in broker. Safe to run again at any time, for example after an FPP OS upgrade.

### Turning it on automatically whenever FPP starts

FPP runs any Command Preset named **FPPD_STARTED** each time fppd starts. To have the broker turned on then (for
example after an FPP OS upgrade removed it), all in FPP's web pages:

1. Download [`tools/YardSecurity-BrokerOn.sh`](tools/YardSecurity-BrokerOn.sh) and upload it in
   **Content Setup → File Manager → Scripts**.
2. **Status/Control → Command Presets**: add a preset named **FPPD_STARTED** with the command **Run Script**,
   Script Name `YardSecurity-BrokerOn.sh`, no arguments. Save.

The uploaded file only starts the plugin's own `tools/broker-on.sh --boot`, so plugin updates keep it current.
At start-up that turns the broker on only if it is off, a sensor password is saved on the Yard Security page, the
page uses the built-in broker, and you have not turned the broker off on the page (**Turn off** is respected
until you press **Turn on** again). It never makes, changes or prints a password and never restarts a running
broker; what it did is in the plugin log.

## Updates, OS upgrades and backups

| | Settings | Passwords | Built-in broker |
|---|---|---|---|
| FPP update | kept | kept | kept |
| Plugin update | kept | kept | kept |
| FPP OS upgrade | kept | kept | **off**: the page shows a banner with **Turn it back on** |
| New SD card + FPP backup restore | **restored** | re-enter | turn on again |

After an FPP OS upgrade, press **Reinstall All** when FPP asks (it reinstalls the MQTT library the plugin uses),
then **Turn it back on** on the Yard Security page (or run `tools/broker-on.sh`). The sensors reconnect with the same password, so the ESP32s
need no changes. FPP's plugin rules do not let a plugin reopen a network port on its own, so this takes a click.

## Moving to a different Pi
The plugin can move to another Pi, with any device name. Nothing in the plugin or the sensors uses the Pi's name:
the sensors find the broker by **IP address** (`mqtt_broker` in `secrets.yaml`), and you reach the page by
whatever name or address the new Pi has. What matters is the IP address and the MQTT user and password.

### 1. On the old Pi
1. On the Yard Security page press **Show** next to the MQTT password, and write down the **user** and
   **password** (also the show player's password, if it has one).
2. **Status/Control → FPP Backup**: back up and download the file. Yard Security's areas and settings, including
   Swap left/right, are in its **Plugin Settings**; the passwords are not in the backup.
3. If you use the auto-start, note the `FPPD_STARTED` preset (**Status/Control → Command Presets**).
4. If the new Pi is to take over the old one's IP address, shut the old Pi down, or give it another address
   first. Two devices cannot share one address.

### 2. On the new Pi
1. Set its name under **Status/Control → Network** (Host Settings; letters, numbers and hyphens only).
2. Give it an IP address:
   - **The old Pi's address** (for example `192.168.1.108`): the sensors need **no changes**. Set it as a static
     IP under **Status/Control → Network**, or move the DHCP reservation in your router to the new Pi (the new Pi
     has a different MAC address, so a reservation made for the old one does not carry over).
   - **A new address**: the sensors must be told; see step 3.
3. Install the plugin ([Install](#install)).
4. **Status/Control → FPP Backup → Restore**: restore only **Plugin Settings** from the old Pi's backup. Do not
   restore **System Settings** or **Network Settings**: they would bring back the old Pi's name and address.
5. On the Yard Security page:
   - enter the **same** MQTT user and password. Type the old password in; do not press **New** (that would mean
     re-flashing every sensor with the new one);
   - enter the show player's password again, if it has one;
   - press **Save settings**, then **Turn on** the built-in broker.
6. If you used the auto-start, upload `YardSecurity-BrokerOn.sh` again and recreate the `FPPD_STARTED` preset
   ([Turning it on automatically](#turning-it-on-automatically-whenever-fpp-starts)).

### 3. The sensors
- **Same IP address:** nothing to do. They keep retrying and show **online** within a few seconds of the broker
  being turned on.
- **New IP address:** set `mqtt_broker` in `secrets.yaml` to the new Pi's address and update each sensor
  [Over The Air](#updating-the-sensors-over-wi-fi-over-the-air). Over The Air finds the sensors by their own
  names (`yard-sensor-1.local`), not the Pi's, so it works before the sensors can reach the new broker.

Then check on the new Pi's Yard Security page that every sensor is **online**, and press **Test enter** on an
area to confirm the show player still answers. Once everything works, you can uninstall the plugin from the old
Pi (it does not affect the sensors or the new Pi).

## Privacy

Radar readings are used as they arrive and are not stored. The page's recent-activity list is kept in memory
only. With debug logging on, the plugin log records when each area is entered. The plugin sends nothing except
commands and status checks to the show player you set.

## License

GPL-2.0, see [LICENSE](LICENSE).
