"""Tests for the Record button's recorder (lib/recorder.py). Run: python3 -m unittest discover tests"""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "lib"))
import recorder as R  # noqa: E402

FT = R.MM_PER_FT


class RecorderTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = os.path.join(self.tmp.name, "recordings")

    def tearDown(self):
        self.tmp.cleanup()

    def test_rows_and_stop(self):
        r = R.Recorder(self.dir)
        name = r.start("yard-sensor-3", 5, now=100.0)
        r.targets("yard-sensor-3", [(3 * FT, 4 * FT), (-1 * FT, 10 * FT)], wall=0)
        r.targets("yard-sensor-3", [])                 # nobody: no rows
        r.targets("yard-sensor-1", [(0, 5 * FT)])      # not recording: ignored
        self.assertEqual(r.status(100.0)["yard-sensor-3"]["rows"], 2)
        r.tick(100.0 + 299)
        self.assertIn("yard-sensor-3", r.active)
        r.tick(100.0 + 300)
        self.assertNotIn("yard-sensor-3", r.active)
        lines = open(os.path.join(self.dir, name)).read().splitlines()
        self.assertEqual(lines[0], R.HEADER.strip())
        self.assertTrue(lines[1].endswith(",yard-sensor-3,1,3.00,4.00,5.00"))
        self.assertTrue(lines[2].endswith(",yard-sensor-3,2,-1.00,10.00,10.05"))

    def test_minutes_clamped(self):
        r = R.Recorder(self.dir)
        r.start("s", 99, now=0)
        self.assertEqual(r.status(0)["s"]["secondsLeft"], R.MAX_MINUTES * 60)
        r.stop("s")

    def test_keeps_newest(self):
        r = R.Recorder(self.dir)
        os.makedirs(self.dir)
        for i in range(R.KEEP + 3):
            p = os.path.join(self.dir, "YardSecurity-old-%02d.csv" % i)
            open(p, "w").write(R.HEADER)
            os.utime(p, (1000 + i, 1000 + i))
        other = os.path.join(self.dir, "someone-elses.csv")   # FPP's other uploads are never touched
        open(other, "w").write("x")
        os.utime(other, (1, 1))
        r.start("s", 1, now=0)
        r.targets("s", [(0, 5 * FT)])
        r.stop("s")
        names = [f["name"] for f in r.files()]
        self.assertEqual(len(names), R.KEEP)
        self.assertNotIn("YardSecurity-old-00.csv", names)
        self.assertTrue(os.path.exists(other))

    def test_empty_recording_not_kept(self):
        r = R.Recorder(self.dir)
        name = r.start("yard-sensor-1", 2, now=0)
        self.assertTrue(name.startswith("YardSecurity-yard-sensor-1-"))
        self.assertIsNone(r.stop("yard-sensor-1"))
        self.assertEqual(r.files(), [])

    def test_adopt_old_folder(self):
        old = os.path.join(self.tmp.name, "plugindata-recordings")
        os.makedirs(old)
        open(os.path.join(old, "yard-sensor-3-20261218-152309.csv"), "w").write(R.HEADER)
        r = R.Recorder(self.dir)
        r.adopt(old)
        self.assertEqual([f["name"] for f in r.files()], ["YardSecurity-yard-sensor-3-20261218-152309.csv"])
        self.assertFalse(os.path.exists(old))


if __name__ == "__main__":
    unittest.main()
