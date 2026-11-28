import hashlib
import json
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class SkeletonTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.work = self.base/'runs'
        self.example = self.base/'examples'
        shutil.copytree(ROOT/'examples',self.example)
        self.config = self.example/'demo.json'

    def cli(self, cmd, *args, ok=True):
        result = subprocess.run([sys.executable,'-m','vibrec',cmd,*args],cwd=ROOT,
                                capture_output=True,text=True)
        self.assertEqual(result.returncode == 0,ok,result.stderr)
        return result

    def run_fixture(self, *extra):
        return self.cli('run','--config',self.config,'--workspace',self.work,*extra)

    def report(self):
        self.cli('export','--run-id','demo-01','--workspace',self.work)
        return json.loads((self.work/'demo-01'/'receipt.json').read_text())

    def test_pause_reopen_and_verified_delivery(self):
        self.cli('validate','--config',self.config)
        self.run_fixture('--pause-before-link')
        self.assertFalse(self.report()['ack'])
        self.assertEqual(self.report()['units_received'],0)
        self.cli('resume','--run-id','demo-01','--workspace',self.work)
        r=self.report()
        self.assertEqual((r['start_idx'],r['end_idx'],r['unique_bytes'],r['units_received']),(24,56,256,4))
        self.assertEqual(r['sha256'],r['receiver_sha256'])
        self.assertTrue(r['ack'])
        self.cli('resume','--run-id','demo-01','--workspace',self.work)
        self.assertEqual(r,self.report())

    def test_duplicate_run_preserves_completed_result(self):
        self.run_fixture()
        before=self.report()
        self.cli('run','--config',self.config,'--workspace',self.work,ok=False)
        self.assertEqual(before,self.report())

    def test_corruption_rolls_back_receiver(self):
        self.run_fixture('--pause-before-link')
        db=self.work/'demo-01'/'run.sqlite3'
        with sqlite3.connect(db) as cx:
            cx.execute('UPDATE record SET payload=?',(bytes(256),))
        self.cli('resume','--run-id','demo-01','--workspace',self.work,ok=False)
        self.assertEqual(self.report()['units_received'],0)
        self.assertEqual(self.report()['state'],'queued')

    def test_bad_input_creates_no_run(self):
        csv_file=self.example/'fixture.csv'
        csv_file.write_bytes(csv_file.read_bytes()+b'\n')
        self.cli('run','--config',self.config,'--workspace',self.work,ok=False)
        self.assertFalse(self.work.exists())

    def test_payload_matches_original_slice(self):
        import csv,struct
        self.run_fixture()
        with (self.example/'fixture.csv').open() as inp:
            samples=[float(r['acceleration_g']) for r in csv.DictReader(inp)]
        expected=struct.pack('<32d',*samples[24:56])
        self.assertEqual(self.report()['sha256'],hashlib.sha256(expected).hexdigest())

if __name__ == '__main__':
    unittest.main()
