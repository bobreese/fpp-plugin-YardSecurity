"""Tests for trial logging (lib/trial.py). Run: python3 -m unittest discover tests"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lib"))
import trial as T  # noqa: E402
import ys_common as C  # noqa: E402
import yardsecd as Y  # noqa: E402

FT = C.MM_PER_FT


def area(**kw):
    a = C.normalize_area(dict(kw, id="a1", name="Driveway", sensor="yard-sensor-1"), 0)
    return a


class FormatTests(unittest.TestCase):
    def test_pos(self):
        self.assertEqual(T.fmt_pos((-3.1 * FT, 18.6 * FT)), "18.9 ft, 3.1 ft left")
        self.assertEqual(T.fmt_pos((0.2 * FT, 10 * FT)), "10.0 ft, straight ahead")
        self.assertEqual(T.sensor_label("yard-sensor-12"), "#12 yard-sensor-12")
        self.assertEqual(T.sensor_label("garage"), "garage")


class VisitTests(unittest.TestCase):
    def run_walk(self, a, path, armed=True, step=0.1):
        """path(t) -> (x_mm, y_mm) or None. Drives AreaTracker + VisitBook like the daemon does."""
        book, tr = T.VisitBook(), Y.AreaTracker()
        lines, queued = [], []
        self.entered = []
        t = 0.0
        while t < 60:
            pos = path(t)
            targets = [pos] if pos else []
            book.sensor_update(a["sensor"], t, targets)
            inzone = [p for p in targets if Y.target_in_area(a, p[0], p[1])]
            events, actions = tr.update(a, t, bool(inzone), armed)
            line, v = book.step(a, t, inzone, events, actions,
                                lambda: "none - not armed (test)" if not armed else "none")
            self.entered.extend(book.entered)
            if v is not None:
                v.lights = "ON sent in 0.05 s (HTTP 200)"   # what the sender reports
                queued.append(t)
            if line:
                lines.append(line)
            t = round(t + step, 3)
        return lines, queued

    def walk_in_and_out(self, t):
        # in from 25 ft at 2 ft/s, stand at 8 ft for 4 s, back out, then gone
        if t < 8.5:
            return (-2 * FT, (25 - 2 * t) * FT)
        if t < 12.5:
            return (-2 * FT, 8 * FT)
        if t < 21:
            return (-2 * FT, (8 + 2 * (t - 12.5)) * FT)
        return None

    def test_full_visit(self):
        a = area(maxFt=15, holdSec=5, cooldownSec=0)
        lines, queued = self.run_walk(a, self.walk_in_and_out)
        self.assertEqual(len(lines), 1, lines)
        line = lines[0]
        self.assertTrue(line.startswith("VISIT Driveway (#1 yard-sensor-1): first seen 25."), line)
        self.assertIn("triggered at 14.", line)
        self.assertIn("closest 8.2 ft", line)
        self.assertIn("lights: ON sent in 0.05 s (HTTP 200)", line)
        self.assertIn("OFF sent after the 5 s hold", line)
        self.assertEqual(len(queued), 1)
        self.assertEqual(len(self.entered), 1, self.entered)
        self.assertTrue(self.entered[0].startswith("ENTER Driveway (#1 yard-sensor-1): at 14."), self.entered[0])
        self.assertIn("first seen 25.", self.entered[0])
        self.assertIn("lights: ON being sent", self.entered[0])

    def test_blip_too_short(self):
        a = area(maxFt=15, enterMs=1000)
        lines, _ = self.run_walk(a, lambda t: (0, 10 * FT) if 2 <= t < 2.4 else None)
        self.assertEqual(len(lines), 1, lines)
        self.assertIn("too short to count (Must be there for 1000 ms)", lines[0])
        self.assertNotIn("lights:", lines[0])
        self.assertEqual(self.entered, [])   # never triggered, so no ENTER line

    def test_not_armed(self):
        a = area(maxFt=15, holdSec=2)
        lines, queued = self.run_walk(a, self.walk_in_and_out, armed=False)
        self.assertEqual(len(lines), 1, lines)
        self.assertIn("lights: none - not armed (test)", lines[0])
        self.assertEqual(queued, [])
        self.assertEqual(len(self.entered), 1, self.entered)
        self.assertIn("lights: none - not armed (test)", self.entered[0])


    def test_second_visit_without_leaving_view_has_no_new_first_seen(self):
        # In the area, out past it for longer than the hold (still in the
        # sensor's view), then back in: the second VISIT must not repeat the
        # first visit's "first seen".
        a = area(maxFt=12, holdSec=2, cooldownSec=0)
        def path(t):
            if t < 5:
                return (0, 8 * FT)
            if t < 12:
                return (0, 18 * FT)
            if t < 16:
                return (0, 8 * FT)
            return None
        lines, _ = self.run_walk(a, path)
        self.assertEqual(len(lines), 2, lines)
        self.assertIn("first seen 8.0 ft", lines[0])
        self.assertIn("already in view (no new arrival since the last visit)", lines[1])

class HealthTests(unittest.TestCase):
    def test_lines(self):
        h = T.Health()
        for i in range(40):            # 4 updates a second for 10 s, with one 3 s gap
            h.message("yard-sensor-1", i * 0.25 + (3 if i >= 20 else 0))
        state = {"yard-sensor-1": (True, True), "yard-sensor-2": None}
        lines = h.lines(["yard-sensor-1", "yard-sensor-2"], 13.0, 10.0, 1, lambda n: state[n])
        self.assertEqual(lines[0], "HEALTH #1 yard-sensor-1: online, 4.0 updates/s, longest gap 3.2 s, "
                                   "radar OK, MQTT reconnects 1")
        self.assertEqual(lines[1], "HEALTH #2 yard-sensor-2: never heard from")


class GhostTests(unittest.TestCase):
    def test_fixed_object_reported_then_gone(self):
        g = T.GhostTracker()
        out = []
        t = 0.0
        while t < 400:                 # a target that jitters a little in one spot for 400 s
            jitter = 100 if int(t) % 2 else -100
            out += g.update("yard-sensor-2", t, [(4 * FT + jitter, 11 * FT)])
            t += 0.5
        out += g.update("yard-sensor-2", 405, [])   # then it goes
        self.assertEqual(len(out), 2, out)
        self.assertIn("GHOST #2 yard-sensor-2: target held at 11.", out[0])
        self.assertIn("for 5 min", out[0])
        self.assertIn("is gone after 6 min", out[1])

    def test_walking_person_is_not_a_ghost(self):
        g = T.GhostTracker()
        out = []
        t = 0.0
        while t < 600:                 # someone pacing back and forth across the yard
            x = ((t * 1.5) % 20 - 10) * FT
            out += g.update("yard-sensor-1", t, [(x, 12 * FT)])
            t += 0.25
        self.assertEqual(out, [])


if __name__ == "__main__":
    unittest.main()
