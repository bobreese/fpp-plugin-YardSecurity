# Calibrating with Trial Logging

[← Back to README](../README.md)

Trial logging writes a short, readable line for each visit, a health line for each sensor every minute, and a
warning when something sits in one spot. A few nights of it tell you whether each area lights where and when you
want, whether animals or reflections set it off, and whether each sensor's Wi-Fi and power hold up where it is
mounted.

## Turning it on

1. Mount the sensors where they will stay, and switch **On** off for any area whose sensor is not in place yet.
2. On the Yard Security page, open **Settings → Logging**, tick **Trial logging for 7 days** and press
   **Save settings**. The note under it shows when it ends.
3. Leave **Debug logging** off. Trial logging does not need it, and Debug's extra lines bury the ones you want.

Trial logging switches itself off after 7 days. Turn it on again for another week whenever you move a sensor or
change an area. Read the lines in FPP under **Help → Logs** (the `plugin-fpp-plugin-YardSecurity.log` file).

## ENTER: one line the moment an area triggers

```
ENTER Neighbor Yard (#3 yard-sensor-3): at 18.1 ft, 6.5 ft left; first seen 25.2 ft, 7.4 ft left; lights: ON being sent
```

Written as soon as someone has been in the area for **Must be there for**, so you can watch the log while you walk
a test path. **at** is where they were when it triggered; **lights** is `ON being sent`, or why not (`not armed (…)`,
`in cooldown, 12 s left`, `no enter action set`). The full story of the visit follows in its VISIT line once the
area is clear again, which with a long **Stay lit after they leave** can be a minute or more later.

## VISIT: one line per visit to an area

```
VISIT Neighbor Yard (#3 yard-sensor-3): first seen 25.2 ft, 7.4 ft left; triggered at 18.1 ft, 6.5 ft left;
closest 13.2 ft; in area 4.1 s; lights: ON sent in 0.05 s (HTTP 200); OFF sent after the 10 s hold
```

| Part | What it tells you |
|---|---|
| **first seen** | Where the sensor first picked the person up. Shows how far out it really detects people at that spot. "already in view" means they never left the sensor's view since the last visit. |
| **triggered at** | Where they were when the area lit (after **Must be there for**). Compare it with the area's **Trigger distance** and side limits. |
| **closest** | How close they came while in the area. |
| **in area** | How long they stayed. |
| **lights** | What happened: `ON sent in 0.05 s (HTTP 200)`, or why nothing was sent: `not armed (…)`, `in cooldown, 12 s left`, `no enter action set`, `ON FAILED: …`. |
| **OFF sent** | The exit command went out after the hold time. |
| **too short to count** | Something entered the area but left before **Must be there for**, so nothing was sent. |

Distances are from the sensor; left and right are as seen from behind it.

## HEALTH: one line per sensor each minute

```
HEALTH #3 yard-sensor-3: online, 4.0 updates/s, longest gap 0.4 s, radar OK, MQTT reconnects 0
```

A healthy sensor shows about **4 updates/s**, a longest gap under about 1 s, **radar OK** and **0 reconnects**.
Fewer updates, long gaps or reconnects mean weak Wi-Fi or power where it is mounted. **never heard from** means an
area that is switched on uses a sensor that has not reported since fppd started.

## GHOST: something held in one spot

```
GHOST #2 yard-sensor-2: target held at 11.2 ft, 4.0 ft right for 5 min (nobody moving?) - a fixed object or
reflection; consider a side limit, Ignore closer than, or re-aiming
```

Logged when a target stays within about 1.5 ft of one spot for 5 minutes, then every 30 minutes while it stays, and
once when it is gone. People rarely stand still that long, so it is usually a swaying bush, an inflatable, a flag,
or a reflection off metal.

## Recording a test walk

Each sensor card on the page has **Record: 2 min / 5 min / 10 min**. While it runs:

- every position the sensor reports (4 times a second, up to 3 people) is saved to a CSV file;
- the live view draws a red trail of where the dots have been, so you can see your path as you walk;
- the card shows **REC**, the time left and how many readings so far, with a **Stop** button.

It stops by itself when the time is up. The files are saved in FPP's upload folder as
`YardSecurity-<sensor>-<date>-<time>.csv`. Download one from the **Recordings** list under the sensor views, or from
**Content Setup → File Manager → Uploads**, and open it in Excel. Only the newest 10 are kept, and a recording in which
nobody was seen is not kept at all. The buttons are greyed out on a sensor that isn't reporting.

```
time,sensor,target,x_ft,y_ft,distance_ft
06:41:12.25,yard-sensor-3,1,5.80,16.40,17.40
06:41:12.50,yard-sensor-3,1,5.60,16.00,16.95
```

`x_ft` is left (-) or right (+) of the sensor's centre line, as on the page (after **Swap left/right**), and `y_ft`
is the distance straight out. Rows appear only while someone is in view.

Good uses:

- walk to things you have measured (a tree, a bush) and check where they plot;
- walk the edge of an area to check the side limits;
- record during a windy spell to see whether a false target moves (an animal) or jitters in one place (branches or a
  reflection);
- record while the camera runs, then match the two by time.

Recording works whether trial logging is on or off, and whether Yard Security is armed or not.

## Reading the results

| What you see | Likely cause | What to change |
|---|---|---|
| **first seen** often beyond 20 ft, or visits that come and go out there | The edge of the radar's reliable range | Keep **Trigger distance** at about 18 ft or less |
| **triggered at** further out than you want | Trigger distance too far | Lower **Trigger distance** |
| People on the public sidewalk light the area | The sidewalk is inside the area | Lower **Trigger distance** to stop short of it, or set a side limit |
| Lights come on late | **Must be there for** too long, or the person enters at an angle | Shorten **Must be there for**, or widen the side limits |
| Many **too short to count** visits, often at night along fences or beds | Animals (cats, squirrels) | Raise **Must be there for** to about 1000 ms; mount at 5-6.5 ft; side limits away from fences |
| **closest** of 1-3 ft with nobody that close | Reflections near the radar | Set **Ignore closer than** to 2-3 ft |
| Lights don't come on: **in cooldown** | Cooldown longer than the gap between visitors | Lower **Then wait before relighting** |
| Lights don't come on: **not armed** | Arming mode | Press **Automatic** or **Arm now**, or check the schedule |
| `ON FAILED` | The show player didn't answer or refused | Check its address and password, and that it is on |
| The same **GHOST** spot every night | A fixed object or reflection | Use a side limit or **Ignore closer than** to leave it out, or re-aim the sensor |
| HEALTH gaps or reconnects | Weak Wi-Fi or power | Aim the XIAO's antenna toward the house, move the access point, check the charger |

A good check is to walk the area yourself while someone watches the page, or with a camera recording, then match
the VISIT lines to what happened. Make one change at a time and give it a night.

## Privacy

ENTER, VISIT and GHOST lines record when people were in your yard and where they stood, including passers-by on the
sidewalk. They stay in the plugin log until FPP's log rotation removes them, or until the plugin is uninstalled.
Only turn trial logging on while you are calibrating. See [Log Files](log-files.md).

Recordings are the same kind of information in more detail: every position the sensor reported for up to 10 minutes,
including anyone walking past. They are kept in FPP's upload folder (the newest 10), where File Manager can delete them,
and uninstalling the plugin deletes them (a Reinstall keeps them).
