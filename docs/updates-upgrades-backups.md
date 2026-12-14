# Updates, OS Upgrades and Backups

[← Back to README](../README.md)

| | Settings | Passwords | Built-in broker |
|---|---|---|---|
| FPP update | kept | kept | kept |
| Plugin update | kept | kept | kept |
| FPP OS upgrade | kept | kept | **off**: the page shows a banner with **Turn it back on** |
| New SD card + FPP backup restore | **restored** | re-enter | turn on again |

After an FPP OS upgrade, press **Reinstall All** when FPP asks (it reinstalls the MQTT library the plugin uses),
then **Turn it back on** on the Yard Security page (or run `tools/broker-on.sh`). The sensors reconnect with the same password, so the ESP32s
need no changes. FPP's plugin rules do not let a plugin reopen a network port on its own, so this takes a click.

## What an FPP backup includes

**Status/Control → FPP Backup**: Yard Security's areas and settings (arming, show player address, MQTT user,
Swap left/right) are in **Plugin Settings**. The two passwords are not included, as FPP's plugin rules require;
after restoring, enter them again on the Yard Security page.

See also [Moving to a Different Pi](moving-to-a-different-pi.md).
