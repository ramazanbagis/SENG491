
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from vibrec.inputs import checked_inputs

ROOT = Path(__file__).resolve().parents[1]


class EventWindowTests(unittest.TestCase):

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)

        self.examples = Path(temp.name) / "examples"
        shutil.copytree(ROOT / "examples", self.examples)
        self.config = self.examples / "demo.json"

    def configure(self, **changes):
        data = json.loads(self.config.read_text())
        data.update(changes)
        self.config.write_text(json.dumps(data))

    def test_window_at_start_boundary(self):
        self.configure(trigger_idx=16)
        config, _, samples = checked_inputs(self.config)
        start = config["trigger_idx"] - config["pre_samples"]
        end = config["trigger_idx"] + config["post_samples"]

        self.assertEqual(start, 0)
        self.assertEqual(len(samples[start:end]), 32)

    def test_window_at_end_boundary(self):
        self.configure(trigger_idx=80)
        config, _, samples = checked_inputs(self.config)

        end = config["trigger_idx"] + config["post_samples"]
        self.assertEqual(end, len(samples))

    def test_insufficient_pre_trigger_samples(self):
        self.configure(trigger_idx=15)

        with self.assertRaisesRegex(ValueError, "event window"):
            checked_inputs(self.config)

    def test_insufficient_post_trigger_samples(self):
        self.configure(trigger_idx=81)

        with self.assertRaisesRegex(ValueError, "event window"):
            checked_inputs(self.config)

    def test_zero_pre_trigger_samples(self):
        self.configure(trigger_idx=0, pre_samples=0)
        config, _, _ = checked_inputs(self.config)

        self.assertEqual(config["pre_samples"], 0)


if __name__ == "__main__":
    unittest.main()
