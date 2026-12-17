"""Trial logging for Yard Security: VISIT, HEALTH and GHOST lines in the plugin log.

Turned on from the page for a limited time (config "trialUntil", seconds since
the epoch). Meant for judging sensors in the yard:

  ENTER   one line the moment an area triggers: where the person is, where they
          were first seen, and what the lights are doing. Its VISIT line follows
          once the area is clear again.
  VISIT   one line per visit to an area, written when the area is clear again:
          where the person was first seen, where the area triggered, how close
          they came, how long they stayed and what happened to the lights.
  HEALTH  once a minute per sensor: updates per second, longest gap between
          updates, radar state, MQTT reconnects.
  GHOST   something held in one spot for 5 minutes or more (a fixed object or a
          reflection, or someone standing still), again every 30 minutes while
          it stays, and once when it goes.

These lines record where people walked, so they are only written while trial
logging is on. Nothing here sends anything anywhere.
"""

import math
import re

MM_PER_FT = 304.8

GHOST_RADIUS_MM = 500.0     # a target within this of where it was counts as "the same spot"
GHOST_AFTER_SEC = 300.0     # report after this long in one spot
GHOST_REPEAT_SEC = 1800.0   # then again this often while it stays
GHOST_LOST_SEC = 3.0        # gone this long = gone
ARRIVAL_GAP_SEC = 2.0       # nobody seen this long before = a new arrival
BLIP_END_SEC = 1.0          # a visit that never triggered ends this long after it left the area


def sensor_label(name):
    """'#1 yard-sensor-1', the number taken from the end of the name."""
    m = re.search(r"(\d+)$", name or "")
    return ("#%s %s" % (m.group(1), name)) if m else (name or "no sensor")


def dist_ft(pos):
    return math.hypot(pos[0], pos[1]) / MM_PER_FT


def fmt_pos(pos):
    """(x_mm, y_mm) -> '14.8 ft, 1.2 ft left' (left = your left behind the sensor)."""
    side_ft = pos[0] / MM_PER_FT
    side = "straight ahead" if abs(side_ft) < 0.5 else "%.1f ft %s" % (abs(side_ft), "left" if side_ft < 0 else "right")
    return "%.1f ft, %s" % (dist_ft(pos), side)


def nearest(targets):
    return min(targets, key=dist_ft) if targets else None


class Visit:
    def __init__(self, now, first_seen):
        self.start = now
        self.last = now
        self.first_seen = first_seen   # position when the sensor first saw this person, or None
        self.trigger = None            # position when the area triggered
        self.closest = None            # closest distance in feet while in the area
        self.occupied = False          # stayed long enough to count ("Must be there for")
        self.lights = ""               # what happened to the ON command
        self.off = False               # an OFF command was sent

    def see(self, now, inzone):
        self.last = now
        d = min(dist_ft(t) for t in inzone)
        self.closest = d if self.closest is None else min(self.closest, d)

    def enter_line(self, area, sensor, lights):
        parts = ["at %s" % fmt_pos(self.trigger) if self.trigger else "in the area"]
        parts.append("first seen %s" % fmt_pos(self.first_seen) if self.first_seen
                     else "already in view (no new arrival since the last visit)")
        parts.append("lights: " + (lights or "none"))
        return "ENTER %s (%s): %s" % (area["name"], sensor_label(sensor), "; ".join(parts))

    def line(self, area, sensor):
        parts = []
        parts.append("first seen %s" % fmt_pos(self.first_seen) if self.first_seen
                     else "already in view (no new arrival since the last visit)")
        if self.trigger:
            parts.append("triggered at %s" % fmt_pos(self.trigger))
        if self.closest is not None:
            parts.append("closest %.1f ft" % self.closest)
        stay = max(0.0, self.last - self.start)
        if not self.occupied:
            parts.append("in area %.1f s - too short to count (Must be there for %d ms)" % (stay, area["enterMs"]))
        else:
            parts.append("in area %.1f s" % stay)
            parts.append("lights: " + (self.lights or "none"))
            if self.off:
                parts.append("OFF sent after the %g s hold" % area["holdSec"])
        return "VISIT %s (%s): %s" % (area["name"], sensor_label(sensor), "; ".join(parts))


class VisitBook:
    """One open Visit per area; returns finished VISIT lines."""

    def __init__(self):
        self.visits = {}     # area id -> Visit
        self.arrivals = {}   # sensor -> (time, position) of the latest arrival
        self._seen = {}      # sensor -> time it last had any target
        self._used = {}      # area id -> arrival time its last visit already reported
        self.entered = []    # ENTER lines from the latest step(), for the caller to log

    def sensor_update(self, sensor, now, targets):
        """Note when someone arrives in a sensor's view (none seen for a while, then someone)."""
        if targets:
            last = self._seen.get(sensor)
            if last is None or now - last > ARRIVAL_GAP_SEC:
                self.arrivals[sensor] = (now, nearest(targets))
            self._seen[sensor] = now

    def step(self, area, now, inzone, events, actions, why_no_lights):
        """Feed one tick for one area. why_no_lights() explains a trigger that sent nothing.
        Returns (finished VISIT line or None, the Visit an ON command was just queued for or None)."""
        aid = area["id"]
        self.entered = []
        v = self.visits.get(aid)
        if inzone:
            if v is None:
                arr = self.arrivals.get(area["sensor"])
                # Report an arrival once per area: someone who never left the
                # sensor's view and re-enters the area has no new "first seen".
                fresh = arr and now - arr[0] <= 120 and self._used.get(aid) != arr[0]
                first = arr[1] if fresh else None
                if fresh:
                    self._used[aid] = arr[0]
                v = self.visits[aid] = Visit(now, first)
            v.see(now, inzone)
        queued_for = None
        if v is not None:
            if "occupied" in events:
                v.occupied = True
                v.trigger = nearest(inzone) if inzone else v.trigger
                if "enter" not in actions:
                    v.lights = why_no_lights()
                self.entered.append(v.enter_line(area, area["sensor"],
                                                 "ON being sent" if "enter" in actions else v.lights))
            if "enter" in actions:
                late = "" if "occupied" in events else " (late: %.1f s after it triggered)" % (now - v.start)
                v.lights = "ON queued" + late
                queued_for = v
            if "exit" in actions:
                v.off = True
            done = ("clear" in events
                    or (not v.occupied and not inzone and now - v.last >= BLIP_END_SEC)
                    or (not inzone and now - v.last > area["holdSec"] + 10))
            if done:
                del self.visits[aid]
                return v.line(area, area["sensor"]), queued_for
        return None, queued_for

    def forget(self, area_ids):
        for k in [k for k in self.visits if k not in area_ids]:
            del self.visits[k]


class Health:
    """Per-sensor counters between HEALTH lines."""

    def __init__(self):
        self.stats = {}  # sensor -> dict

    def message(self, sensor, now):
        s = self.stats.setdefault(sensor, {"n": 0, "last": None, "gap": 0.0})
        if s["last"] is not None:
            s["gap"] = max(s["gap"], now - s["last"])
        s["n"] += 1
        s["last"] = now

    def lines(self, sensors, now, window, reconnects, online):
        """sensors: names to report. online(name) -> (online, radar_ok) or None if never heard."""
        out = []
        for name in sorted(sensors):
            s = self.stats.get(name, {"n": 0, "last": None, "gap": 0.0})
            state = online(name)
            if state is None:
                out.append("HEALTH %s: never heard from" % sensor_label(name))
                continue
            is_online, radar_ok = state
            since_last = (now - s["last"]) if s["last"] is not None else None
            gap = max(s["gap"], since_last or 0.0)
            rate = s["n"] / window if window > 0 else 0.0
            out.append("HEALTH %s: %s, %.1f updates/s, longest gap %.1f s, radar %s, MQTT reconnects %d" % (
                sensor_label(name), "online" if is_online else "OFFLINE", rate, gap,
                "OK" if radar_ok else "NOT ANSWERING", reconnects))
            s["n"] = 0
            s["gap"] = 0.0
        return out


class GhostTracker:
    """Things that stay in one spot. One tracker per sensor."""

    def __init__(self):
        self.anchors = []  # dicts: pos, since, last, reported

    def update(self, sensor, now, targets):
        out = []
        used = set()
        for t in targets:
            best = None
            for i, a in enumerate(self.anchors):
                if i in used:
                    continue
                if math.hypot(t[0] - a["pos"][0], t[1] - a["pos"][1]) <= GHOST_RADIUS_MM:
                    best = i
                    break
            if best is None:
                self.anchors.append({"pos": t, "since": now, "last": now, "reported": None})
                used.add(len(self.anchors) - 1)
            else:
                self.anchors[best]["last"] = now
                used.add(best)
        keep = []
        for a in self.anchors:
            held = now - a["since"]
            if now - a["last"] > GHOST_LOST_SEC:
                if a["reported"] is not None:
                    out.append("GHOST %s: the target at %s is gone after %d min" % (
                        sensor_label(sensor), fmt_pos(a["pos"]), int(held // 60)))
                continue
            if held >= GHOST_AFTER_SEC and (a["reported"] is None or now - a["reported"] >= GHOST_REPEAT_SEC):
                out.append("GHOST %s: target held at %s for %d min (nobody moving?) - a fixed object "
                           "or reflection; consider a side limit, Ignore closer than, or re-aiming" % (
                               sensor_label(sensor), fmt_pos(a["pos"]), int(held // 60)))
                a["reported"] = now
            keep.append(a)
        self.anchors = keep
        return out
