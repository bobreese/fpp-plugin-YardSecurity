# Arming and FPP Commands

[← Back to README](../README.md)

## Arming modes

Set under **Settings → When is it armed**:

| Mode | Armed when |
|---|---|
| **Automatically after the show is over** (default) | The show player is not playing, after a wait you set (default 2 minutes after the show stops). A show starting disarms it. A show player that is off or unreachable counts as not playing. |
| **Only by the FPP Scheduler** | Between a `Yard Security - Arm` and a `Yard Security - Disarm` command. |
| **Always** | All the time. |

**Only between** two times (optional) limits the automatic and always modes to a time window, including one that
crosses midnight (for example 22:00-06:00). Leave both empty for any time.

While Yard Security is switched off, nothing is armed. Disarming, for any reason, sends the exit action for every
lit area.

## Buttons and overrides

**Arm now** and **Disarm now** override the mode until you press **Automatic**. The override survives an fppd
restart. The page shows the current reason, for example "Show is over", "Show is playing", "Show ended, arming in
95 s", "Outside the 22:00-06:00 window" or "Disarmed by command".

## FPP commands

The plugin adds four FPP commands, usable in the Scheduler, playlists, Command Presets and FPP's API:

| Command | Does |
|---|---|
| `Yard Security - Arm` | Arm until Disarm or Automatic |
| `Yard Security - Disarm` | Disarm (lit areas are turned off) |
| `Yard Security - Automatic` | Go back to the arming mode |
| `Yard Security - Test Area` | Send an area's enter or exit action, armed or not |

## Arming by the FPP Scheduler

1. Set the mode to **Only by the FPP Scheduler** and save.
2. On the Yard Security FPP, **Content Setup → Scheduler**, add an entry of type *Command*:
   `Yard Security - Arm` at your start time, and another with `Yard Security - Disarm` at your end time.
