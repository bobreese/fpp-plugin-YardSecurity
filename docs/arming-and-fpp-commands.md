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

## Arming from the show player

The show player can arm Yard Security the moment the show ends, using FPP's built-in **URL** command to run
`Yard Security - Arm` on the Yard Security FPP. Disarming stays on the Yard Security FPP's own Scheduler.

1. On the Yard Security FPP, set the mode to **Only by the FPP Scheduler** and save. Add a Scheduler entry of type
   *Command* with `Yard Security - Disarm` for the morning (for example 7:30 AM, every day).
2. On the show player, add a *Command* item with:

   | Field | Value |
   |---|---|
   | Command | `URL` |
   | URL | `http://<Yard Security FPP's IP>/api/command/Yard%20Security%20-%20Arm` (for example `http://192.168.1.108/api/command/Yard%20Security%20-%20Arm`) |
   | Method | `GET` |

   Put it in either place:
   - **The show playlist's Lead Out section** (Content Setup → Playlists): arms the moment the show actually
     ends, even if it is stopped early or the times change. Recommended.
   - **A Scheduler entry** of type *Command* at the show's end time.
3. Test it: open the URL in a browser. The Yard Security page's badge changes to **ARMED**.

**Backup for nights the show does not run** (rain, show player off, playlist not started): the Arm never arrives,
so also add a `Yard Security - Arm` Scheduler entry on the Yard Security FPP itself, about an hour after the show
normally ends. Arming twice is harmless.

The same URL form works for the other commands: `Yard%20Security%20-%20Disarm` and `Yard%20Security%20-%20Automatic`.
If the Yard Security FPP has a UI password set, the request may be refused; test the URL from the show player's
network after setting one.

**Automatically after the show is over** does the same job without any of this: it watches the show player and
arms once the show stops.
