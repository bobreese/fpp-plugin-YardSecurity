# How Yard Security Works

[← Back to README](../README.md)

```
ESP32 + LD2450  ──Wi-Fi/MQTT──►  Yard Security FPP (this plugin)  ──FPP command API──►  show player ──► lights
```

1. **Each sensor** (an ESP32 running ESPHome with an HLK-LD2450 radar) reports the positions of up to 3 moving
   people, 4 times a second, to an MQTT broker: `yardsecurity/<sensor>/targets`, plus an online/offline status.
2. **The plugin's background service** on the Yard Security FPP listens to the broker. For each area it checks
   whether anyone is inside that area's distance and side limits.
3. **When someone enters** and stays for **Must be there for**, and Yard Security is armed, it sends the area's
   **enter** action to the show player, usually a Command Preset such as "Driveway On", through the show player's
   `/api/command` interface.
4. **When the area is clear** for **Stay lit after they leave**, it sends the **exit** action.
5. **Arming** decides whether anything is sent at all: after the show is over, by the FPP Scheduler, or always.
   See [Arming and FPP Commands](arming-and-fpp-commands.md).

Nothing leaves your network. The plugin does not store radar readings; it uses them as they arrive.

## Timing

- **Must be there for** (default 300 ms): a person has to be inside the area this long before it triggers.
- **Stay lit after they leave** (default 5 s): the exit command is sent once the area has been empty this long.
- **Then wait before relighting** (cooldown, default 30 s): after an area lights, it won't light again until this
  has passed. If someone enters during the cooldown, nothing is sent for them.
- Disarming (button, command, schedule, or a show starting) sends the exit command for every lit area.
- When fppd stops, the plugin sends the exit command for every lit area.

## The page

**Status/Control → Yard Security** shows the armed state and its reason, the **Sensors (live)** radar views with
each area drawn on them, the **Areas**, the settings, and **Recent activity** (time, area, sensor, event and
details, kept in memory only). A walkthrough opens the first time; replay it with **Walkthrough**.
