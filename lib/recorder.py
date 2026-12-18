"""Short, timed recordings of every position a sensor reports.

Each sensor sends up to 3 people's positions 4 times a second. While a
recording runs, every reading is written to a CSV file (one row per person
per reading) so a test walk can be plotted or matched against camera video.

Recordings go in FPP's upload folder (File Manager -> Uploads) as
YardSecurity-<sensor>-<time>.csv. They always stop by themselves (at most
MAX_MINUTES), a recording with no readings is deleted, and only the newest
KEEP of this plugin's files are kept, so they cannot fill the SD card.
"""

import math
import os
import re
import time

MAX_MINUTES = 10
KEEP = 10
MM_PER_FT = 304.8
HEADER = "time,sensor,target,x_ft,y_ft,distance_ft\n"
PREFIX = "YardSecurity-"
NAME_RE = re.compile(r"^YardSecurity-[A-Za-z0-9_.-]+\.csv$")


def _give_to_fpp(path):
    # The daemon runs as root; let FPP's File Manager (the fpp user) manage the file.
    try:
        import pwd
        pw = pwd.getpwnam("fpp")
        os.chown(path, pw.pw_uid, pw.pw_gid)
    except (ImportError, KeyError, OSError):
        pass


class Recorder:
    def __init__(self, folder, log=None):
        self.folder = folder
        self.log = log
        self.active = {}  # sensor -> {"until", "fh", "file", "rows", "started"}

    def start(self, sensor, minutes, now):
        minutes = max(1, min(MAX_MINUTES, int(minutes)))
        if sensor in self.active:
            self.stop(sensor, "restarted")
        os.makedirs(self.folder, exist_ok=True)
        stamp = time.strftime("%Y%m%d-%H%M%S")
        safe = re.sub(r"[^A-Za-z0-9_.-]", "_", sensor) or "sensor"
        name = "%s%s-%s.csv" % (PREFIX, safe, stamp)
        path = os.path.join(self.folder, name)
        fh = open(path, "w", encoding="utf-8")
        fh.write(HEADER)
        fh.flush()
        _give_to_fpp(path)
        self.active[sensor] = {"until": now + minutes * 60, "fh": fh, "file": name, "rows": 0,
                               "started": now}
        if self.log:
            self.log.info("Recording %s for %d min to %s", sensor, minutes, name)
        self._prune()
        return name

    def stop(self, sensor, why="stopped"):
        r = self.active.pop(sensor, None)
        if not r:
            return None
        try:
            r["fh"].close()
        except OSError:
            pass
        if r["rows"] == 0:
            # Nobody was seen (or the sensor never reported): don't let an
            # empty file push a real recording out of the newest KEEP.
            try:
                os.unlink(os.path.join(self.folder, r["file"]))
            except OSError:
                pass
            if self.log:
                self.log.info("Recording of %s %s: nothing seen, no file kept", sensor, why)
            return None
        if self.log:
            self.log.info("Recording of %s %s: %s, %d rows", sensor, why, r["file"], r["rows"])
        return r["file"]

    def stop_all(self, why="stopped"):
        for sensor in list(self.active):
            self.stop(sensor, why)

    def targets(self, sensor, targets, wall=None):
        """targets: [(x_mm, y_mm), ...] as shown on the page (after any left/right swap)."""
        r = self.active.get(sensor)
        if not r or not targets:
            return
        wall = time.time() if wall is None else wall
        t = time.strftime("%H:%M:%S", time.localtime(wall)) + ".%02d" % int((wall % 1) * 100)
        try:
            for i, (x, y) in enumerate(targets, 1):
                r["fh"].write("%s,%s,%d,%.2f,%.2f,%.2f\n" % (
                    t, sensor, i, x / MM_PER_FT, y / MM_PER_FT, math.hypot(x, y) / MM_PER_FT))
                r["rows"] += 1
            r["fh"].flush()
        except OSError:
            self.stop(sensor, "failed to write")

    def tick(self, now):
        for sensor, r in list(self.active.items()):
            if now >= r["until"]:
                self.stop(sensor, "finished")

    def status(self, now):
        return {s: {"secondsLeft": int(max(0, r["until"] - now)), "rows": r["rows"], "file": r["file"]}
                for s, r in self.active.items()}

    def files(self):
        try:
            names = [n for n in os.listdir(self.folder) if NAME_RE.match(n)]
        except OSError:
            return []
        out = []
        for n in names:
            try:
                st = os.stat(os.path.join(self.folder, n))
            except OSError:
                continue
            out.append({"name": n, "size": st.st_size, "mtime": int(st.st_mtime)})
        out.sort(key=lambda f: f["mtime"], reverse=True)
        return out

    def adopt(self, old_folder):
        """Move recordings an earlier version kept in plugindata into this folder."""
        try:
            names = [n for n in os.listdir(old_folder) if n.endswith(".csv")]
        except OSError:
            return
        try:
            os.makedirs(self.folder, exist_ok=True)
            for n in names:
                new = n if n.startswith(PREFIX) else PREFIX + n
                dst = os.path.join(self.folder, new)
                if not os.path.exists(dst):
                    os.replace(os.path.join(old_folder, n), dst)
                    _give_to_fpp(dst)
            if not os.listdir(old_folder):
                os.rmdir(old_folder)
        except OSError:
            pass

    def _prune(self):
        busy = {r["file"] for r in self.active.values()}
        for f in self.files()[KEEP:]:
            if f["name"] not in busy:
                try:
                    os.unlink(os.path.join(self.folder, f["name"]))
                except OSError:
                    pass
