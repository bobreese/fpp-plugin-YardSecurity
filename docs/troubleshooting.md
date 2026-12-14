# Troubleshooting

[← Back to README](../README.md)

- [The Plugin Manager does nothing with the GitHub link](#the-plugin-manager-does-nothing-with-the-github-link)
- [Sensors (live) is empty, or says "never heard from"](#sensors-live-is-empty-or-says-never-heard-from)
- [A sensor says "radar not answering"](#a-sensor-says-radar-not-answering)
- [The dot is on the wrong side](#the-dot-is-on-the-wrong-side)
- [Something shows up where nobody is](#something-shows-up-where-nobody-is)
- [Animals turn the lights on](#animals-turn-the-lights-on)
- [Someone walked in but the lights did not come on](#someone-walked-in-but-the-lights-did-not-come-on)
- [The sensors stopped connecting after an FPP OS upgrade](#the-sensors-stopped-connecting-after-an-fpp-os-upgrade)
- [ESPHome build or flash problems](#esphome-build-or-flash-problems)
- [The ESP32 log shows MQTT timeouts](#the-esp32-log-shows-mqtt-timeouts)
- [The page looks old after an update, or a button does nothing](#the-page-looks-old-after-an-update-or-a-button-does-nothing)
- [Reporting a problem](#reporting-a-problem)

## The Plugin Manager does nothing with the GitHub link

FPP only accepts a pasted link when **User Interface Level** is **Developer** (**Status/Control → FPP Settings →
UI**). Below that, the box is a search box. See [Install](requirements-install-uninstall.md#install).

[↑ Back to top](#troubleshooting)

## Sensors (live) is empty, or says "never heard from"

The page says what is wrong under **Sensors (live)**. In order:

1. **Yard Security is on** must be switched on and saved; while off, the plugin does not listen to the sensors.
2. **Built-in broker** must say **on** (press **Turn on**). After an FPP OS upgrade it is off; see below.
3. **Sensor broker: not connected (...)**: the reason is in brackets, for example a refused password.
4. The sensors must use the same MQTT user and password as the page (**Show**), and `mqtt_broker` must be this
   FPP's IP address. Check a sensor's log for `[mqtt] Connected`.
5. "Never heard from" means nothing has arrived since fppd started: is the sensor powered and on Wi-Fi?

[↑ Back to top](#troubleshooting)

## A sensor says "radar not answering"

The ESP32 is reporting but hears nothing from the LD2450. Check the wiring: radar **TX to D7**, radar **RX to
D6**, 5V and GND (on the supplied cable, red is TX and black is +5V). See
[Hardware, Wiring and Mounting](hardware-and-wiring.md#wiring).

[↑ Back to top](#troubleshooting)

## The dot is on the wrong side

"Left" on the page is your left when you stand behind the sensor looking out. If you walk to your left and the
dot moves right, turn on that sensor's **Swap left/right** and press **Save settings**.

[↑ Back to top](#troubleshooting)

## Something shows up where nobody is

The radar only reports things that move. A fixed target is usually something moving slightly (a fan, a hanging
cord, a branch, an inflatable) or a reflection off metal. Leave the area and watch from your phone: a dot that
stays in one spot with nobody there is an object. Exclude it with **Trigger distance**, **Ignore closer than** or
the side limits, or aim the sensor slightly away. Indoor testing (a garage full of metal) shows far more of these
than an open yard.

[↑ Back to top](#troubleshooting)

## Animals turn the lights on

See [Animals and other false triggers](hardware-and-wiring.md#animals-and-other-false-triggers): mount at
5-6.5 ft, raise **Must be there for** to about 1000-1500 ms, and use the area limits.

[↑ Back to top](#troubleshooting)

## Someone walked in but the lights did not come on

Look at **Recent activity** and the top of the page:

- **Not armed:** the reason is shown (show playing, waiting for the Arm command, outside the time window,
  disarmed by command).
- **Cooldown:** after lighting, an area does not light again until **Then wait before relighting** has passed.
- **No enter action** set for the area, or the area's **On** switch is off.
- **error** rows: the show player did not answer or refused the command (an `HTTP 401` means it wants a
  password). Press **Test enter** to check the preset and the connection.

[↑ Back to top](#troubleshooting)

## The sensors stopped connecting after an FPP OS upgrade

An OS upgrade removes the built-in broker's files. Press **Reinstall All** when FPP asks, then **Turn it back on**
in the banner on the Yard Security page (or run `tools/broker-on.sh`). See
[Updates, OS Upgrades and Backups](updates-upgrades-backups.md).

[↑ Back to top](#troubleshooting)

## ESPHome build or flash problems

- **`bits/c++config.h: No such file or directory`** or other strange build errors on Windows: the path is too
  long. Run `setx ESPHOME_ESP_IDF_PREFIX C:\idf`, open a new PowerShell, delete the `.esphome\build` folder and
  build again.
- **"No such file or directory: 'yard-sensor-1.yaml'"** or **"Error including file 'common/...'"**: run the
  command inside the `esphome` folder, and keep its `common` subfolder next to the sensor files.
- **No COM port / "Failed to connect":** hold the XIAO's **B** button, tap **R**, release **B**, try again; try
  another USB-C cable (many only charge).
- **The flash went to the wrong board:** check the MAC address in the flash output and the build path
  (`...\build\yard-sensor-2`). Label each board as you flash it.
- **The `PS` prompt does not come back:** it is showing the sensor's live log; press **Ctrl+C**.
- **Over The Air fails:** see [Over The Air - If it fails](esphome-sensors.md#updating-the-sensors-over-wi-fi-over-the-air).

[↑ Back to top](#troubleshooting)

## The ESP32 log shows MQTT timeouts

`esp-tls ... select() timeout` / `Error transport connect` means the ESP32 cannot reach the broker at all:
`mqtt_broker` is wrong, the broker is off, or the ESP32 is on a different network from the FPP (check its IP
address in its start-up log). From a PC on the same network, `Test-NetConnection <FPP IP> -Port 1883` should say
`TcpTestSucceeded : True`.

[↑ Back to top](#troubleshooting)

## The page looks old after an update, or a button does nothing

Reload the page with **Ctrl+F5** (Cmd+Shift+R on a Mac).

[↑ Back to top](#troubleshooting)

## Reporting a problem

Open an issue at https://github.com/bobreese/fpp-plugin-YardSecurity/issues with what happened, a screenshot of
the Yard Security page, and the plugin log (**Help → Logs**, `plugin-fpp-plugin-YardSecurity.log`). Turn on
**Debug logging** first if you can reproduce the problem. Never post `secrets.yaml` or your passwords.

[↑ Back to top](#troubleshooting)
