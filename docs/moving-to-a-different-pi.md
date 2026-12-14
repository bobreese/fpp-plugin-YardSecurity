# Moving to a Different Pi

[← Back to README](../README.md)

The plugin can move to another Pi, with any device name. Nothing in the plugin or the sensors uses the Pi's name:
the sensors find the broker by **IP address** (`mqtt_broker` in `secrets.yaml`), and you reach the page by
whatever name or address the new Pi has. What matters is the IP address and the MQTT user and password.

## 1. On the old Pi
1. On the Yard Security page press **Show** next to the MQTT password, and write down the **user** and
   **password** (also the show player's password, if it has one).
2. **Status/Control → FPP Backup**: back up and download the file. Yard Security's areas and settings, including
   Swap left/right, are in its **Plugin Settings**; the passwords are not in the backup.
3. If you use the auto-start, note the `FPPD_STARTED` preset (**Status/Control → Command Presets**).
4. If the new Pi is to take over the old one's IP address, shut the old Pi down, or give it another address
   first. Two devices cannot share one address.

## 2. On the new Pi
1. Set its name under **Status/Control → Network** (Host Settings; letters, numbers and hyphens only).
2. Give it an IP address:
   - **The old Pi's address** (for example `192.168.1.108`): the sensors need **no changes**. Set it as a static
     IP under **Status/Control → Network**, or move the DHCP reservation in your router to the new Pi (the new Pi
     has a different MAC address, so a reservation made for the old one does not carry over).
   - **A new address**: the sensors must be told; see step 3.
3. Install the plugin ([Install](requirements-install-uninstall.md#install)).
4. **Status/Control → FPP Backup → Restore**: restore only **Plugin Settings** from the old Pi's backup. Do not
   restore **System Settings** or **Network Settings**: they would bring back the old Pi's name and address.
5. On the Yard Security page:
   - enter the **same** MQTT user and password. Type the old password in; do not press **New** (that would mean
     re-flashing every sensor with the new one);
   - enter the show player's password again, if it has one;
   - press **Save settings**, then **Turn on** the built-in broker.
6. If you used the auto-start, upload `YardSecurity-BrokerOn.sh` again and recreate the `FPPD_STARTED` preset
   ([Turning it on automatically](mqtt-broker.md#turning-it-on-automatically-whenever-fpp-starts)).

## 3. The sensors
- **Same IP address:** nothing to do. They keep retrying and show **online** within a few seconds of the broker
  being turned on.
- **New IP address:** set `mqtt_broker` in `secrets.yaml` to the new Pi's address and update each sensor
  [Over The Air](esphome-sensors.md#updating-the-sensors-over-wi-fi-over-the-air). Over The Air finds the sensors by their own
  names (`yard-sensor-1.local`), not the Pi's, so it works before the sensors can reach the new broker.

Then check on the new Pi's Yard Security page that every sensor is **online**, and press **Test enter** on an
area to confirm the show player still answers. Once everything works, you can uninstall the plugin from the old
Pi (it does not affect the sensors or the new Pi).
