# Requirements, Install, and Uninstall

[← Back to README](../README.md)

## Requirements

- **The Yard Security FPP:** FPP 10 or newer (tested on 10.4 and 10.5) on a Raspberry Pi, BeagleBone or another
  FPP platform. A spare Pi 3 is plenty; it does not have to run a show. Use Ethernet if you can.
- **The show player:** any FPP with the command API, reachable over the network from the Yard Security FPP.
- **Sensors:** one Seeed XIAO ESP32C3 (or ESP32 DevKit) and one HLK-LD2450 radar per sensor, on 2.4 GHz Wi-Fi.
  See [Hardware, Wiring and Mounting](hardware-and-wiring.md).
- **MQTT broker:** the built-in one (FPP's preinstalled Mosquitto, turned on from the plugin page) or one you
  already run.
- **A computer with ESPHome** to flash the sensors once by USB; later updates go over Wi-Fi. See
  [ESP32 Sensors (ESPHome)](esphome-sensors.md).
- **Python library:** `python3-paho-mqtt`, declared in `pluginInfo.json` and installed by FPP with the plugin.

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

**FPP 10.3 and older** cannot tell the plugin whether it is being reinstalled or uninstalled, so on those versions
the plugin always keeps its settings, passwords, log and broker files (a Reinstall then keeps everything, as it
should). After a real uninstall there, delete them by hand: `/home/fpp/media/config/plugin.fpp-plugin-YardSecurity.json`,
`/home/fpp/media/plugindata/fpp-plugin-YardSecurity/`, and `/etc/mosquitto/conf.d/fpp-plugin-YardSecurity.conf` with
`/etc/mosquitto/fpp-plugin-YardSecurity.passwd`. Or upgrade FPP to 10.4 or newer first.
