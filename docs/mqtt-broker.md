# The MQTT Broker

[← Back to README](../README.md)

## The built-in broker

The sensors report to an MQTT broker. The simplest is the **built-in broker**: FPP's preinstalled Mosquitto,
which the plugin configures and turns on when you press **Turn on** on the page.

- Port 1883 on your network, **password required** (user `yardsecurity` and the password from **New**).
- **Show** next to the password displays the saved password, to copy into `secrets.yaml`.
- **Turn off** removes the plugin's Mosquitto files and puts Mosquitto back the way it was.
- Changing the password and saving updates the broker's password file; the sensors then need the new password
  ([Over The Air](esphome-sensors.md#updating-the-sensors-over-wi-fi-over-the-air)).
- To use a broker you already run instead, choose **A broker I already run** and enter its address, port, user
  and password.

FPP's plugin rules do not allow a plugin to open a network port on its own, so the broker is only ever turned on
by you: the button, the script below, or the start-up preset.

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

## Turning it on automatically whenever FPP starts

FPP runs any Command Preset named **FPPD_STARTED** each time fppd starts. To have the broker turned on then (for
example after an FPP OS upgrade removed it), all in FPP's web pages:

1. Download [`tools/YardSecurity-BrokerOn.sh`](../tools/YardSecurity-BrokerOn.sh) and upload it in
   **Content Setup → File Manager → Scripts**.
2. **Status/Control → Command Presets**: add a preset named **FPPD_STARTED** with the command **Run Script**,
   Script Name `YardSecurity-BrokerOn.sh`, no arguments. Save.

The uploaded file only starts the plugin's own `tools/broker-on.sh --boot`, so plugin updates keep it current.
At start-up that turns the broker on only if it is off, a sensor password is saved on the Yard Security page, the
page uses the built-in broker, and you have not turned the broker off on the page (**Turn off** is respected
until you press **Turn on** again). It never makes, changes or prints a password and never restarts a running
broker; what it did is in the plugin log.
