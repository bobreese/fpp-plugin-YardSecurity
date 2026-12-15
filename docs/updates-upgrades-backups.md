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

## Restoring a File Copy backup (new SD card)

Yard Security's files live under `/home/fpp/media`:

| File | Holds |
|---|---|
| `config/plugin.fpp-plugin-YardSecurity.json` | Areas, arming, show player address, MQTT user, Swap left/right, trial logging |
| `plugindata/fpp-plugin-YardSecurity/` | The passwords (`secrets.json`), walkthrough and broker state |

The built-in broker's files are in `/etc/mosquitto` and are never in a backup: press **Turn on** afterwards.

On **Content Setup → File Copy Backup/Restore**, tick **Plugins** to restore them; **Configuration** on its own
skips every plugin file. **FPP 10.3 and older** restore `plugindata/` but not `config/plugin.*`, even with Plugins
ticked. Upgrade FPP to 10.4 or newer and restore again, or copy the settings file from the backup by hand, for
example from a backup kept on another FPP:

```bash
scp fpp@BACKUP-HOST:/home/fpp/media/backups/Yard-Security-YYYYMMDD/config/plugin.fpp-plugin-YardSecurity.json /home/fpp/media/config/
```

Then restart fppd and reload the Yard Security page.

See also [Moving to a Different Pi](moving-to-a-different-pi.md).
