# ESP32 Sensors (ESPHome)

[← Back to README](../README.md)

## The files

The files are in [`esphome/`](../esphome/): `yard-sensor-1.yaml`, `-2`, `-3`, the shared
`common/yardsecurity-ld2450.yaml`, and one board file each sensor picks (`common/board-xiao-esp32c3.yaml`, the
default, `common/board-esp32dev.yaml`, or `common/board-olimex-esp32-poe.yaml` for wired Ethernet; see
[Hardware and Wiring](hardware-and-wiring.md)). Needs a current ESPHome (2026.10 or newer).

1. Copy `secrets.yaml.example` to `secrets.yaml` and fill in Wi-Fi, and the same MQTT user and password as the
   plugin page. `mqtt_broker` is the Yard-Security FPP's IP address.
2. Plug an ESP32 into your computer by USB and run `python -m esphome run yard-sensor-1.yaml` (first time: see
   [ESPHome on Windows](#esphome-on-windows-to-flash-the-sensors); later updates go over Wi-Fi).
3. Repeat for 2 and 3.

The radar's Bluetooth is turned off automatically about 15 seconds after each start (see below).

The sensors appear on the plugin page within a few seconds, with a live radar view.

## ESPHome on Windows (to flash the sensors)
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
   [The files](#the-files) above). Never upload `secrets.yaml` anywhere; it holds your passwords.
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

## Updating the sensors over Wi-Fi (Over The Air)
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

### Which sensors need updating

Each sensor reports its Yard Security firmware version when it connects, and its card on the plugin page shows it:

- **Firmware: 2026.12.18.2** - up to date with the files in this plugin's `esphome` folder.
- **update available** - the plugin has newer sensor files than the sensor is running. Hover over the badge for the
  versions. **Firmware: older** means the sensor is from before version reporting (December 18, 2026).

To update, download the current `esphome` folder (at least `common/yardsecurity-ld2450.yaml`) and flash the sensor over
Wi-Fi as above. The version is `yardsecurity_fw` near the top of `common/yardsecurity-ld2450.yaml`; if you change that
file yourself, raise it so the page can tell.

## secrets.yaml

```yaml
wifi_ssid: "YourWiFi"
wifi_password: "your-wifi-password"
fallback_ap_password: "pick-8-or-more-chars"
ota_password: "pick-a-password"
mqtt_broker: "192.168.1.50"        # the Yard Security FPP's IP address
mqtt_username: "yardsecurity"       # same as the plugin page
mqtt_password: "the password shown by Show on the plugin page"
```

Keep the quotes and the space after each colon, and do not use tabs. Never upload `secrets.yaml` anywhere; the
repository is public and the file holds your passwords.

## Each sensor's own page

`http://yard-sensor-1.local` (or the sensor's IP address) shows the radar's targets, the **Radar Bluetooth**
switch, the live log and an **OTA Update** box.

- **Login:** the page asks for a user name and password: the same as MQTT (`mqtt_username` and `mqtt_password`
  in `secrets.yaml`, shown with **Show** on the plugin page). It uses digest login, so the password is not sent
  in plain text. If you change the MQTT password with **New**, update `secrets.yaml` and re-flash each sensor
  over the air; the page login changes with it.
- **Radar Bluetooth:** off is what you want. With it on, anyone nearby with Hi-Link's phone app can watch the
  radar and change its settings. About 15 seconds after every start (power-up, flashing, an update) each
  sensor checks, and if Bluetooth is on it turns it off and logs `Radar Bluetooth was on: turning it off`. The
  radar restarts for a moment when that happens, so it is only switched when needed. Switching it on by hand
  lasts until the sensor next restarts.

On start-up, on connecting to the broker
and once a minute, each sensor writes a log line naming itself (for example `This is Yard Sensor 1
(yard-sensor-1), MAC ...`), so `python -m esphome logs yard-sensor-1.yaml` shows which board you are talking to.
