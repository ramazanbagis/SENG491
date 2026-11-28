# SENG491
Graduation Project 
# Event-Triggered Vibration Record Retention and Prioritized Data Transmission for Industrial Condition Monitoring

This running skeleton connects a command-line operator, a synthetic vibration recording, a SQLite queue, a zero-loss local receiver and a JSON export. One scheduled event passes through the complete path. The experiment runs offline on one workstation.

## Installation

Use Python 3.11 or later with its standard sqlite3 module. No package download, service, secret or dataset account is needed. Extract the ZIP, open the Group08_Skeleton folder in a terminal, then check Python and SQLite:

```sh
python3 --version
python3 -c "import sqlite3; print(sqlite3.sqlite_version)"
```

## Run the demonstration

```sh
python3 -m vibrec validate --config examples/demo.json
python3 -m vibrec run --config examples/demo.json --pause-before-link
python3 -m vibrec resume --run-id demo-01
python3 -m vibrec export --run-id demo-01
```

The first command checks the fixture against its SHA-256 manifest. The second command commits the event and stops with a queued record. The third reopens the database in a fresh process, delivers four 64-byte units, reassembles the record and checks its digest. The last writes `runs/demo-01/receipt.json`. Read `ack`, `sha256`, `receiver_sha256` and `unique_bytes` to verify the result. A successful receipt has `ack: true`, 256 unique bytes and equal sender and receiver digests.

Omit `--pause-before-link` to complete the run in one command. A duplicate run ID exits with status 2 and preserves the existing record. Use a fresh directory to repeat the demo. Append `--workspace another-run` to each of the run, resume and export commands to keep their outputs together. Validation does not create a workspace. Resuming a completed run leaves the result unchanged.

## What the fixture demonstrates

The source contains 96 synthetic samples at 128 Hz. A scheduled trigger at index 40 retains 16 samples on each side. The end index is exclusive, so the captured interval [24, 56) has 32 samples. Little-endian binary64 serialization uses 256 bytes. The input is a deterministic integration fixture. Research performance, model accuracy, CWRU generalization and comparative policy results require the full system in the SDD.

The executable slice implements one CSV source, one scheduled trigger, sufficient storage, a local zero-loss link and one JSON result. Trained models, MAT import, full eviction logic, stochastic loss and comparative experiments belong to the subsequent implementation.

## Verify

```sh
python3 -m unittest discover -s tests -v
```

The tests cover a fresh-process resume, idempotent delivery, duplicate run protection, rollback on corruption, invalid input and agreement between the captured payload and the source slice.

## Files

- `vibrec/inputs.py` validates the configuration, manifest and sample stream.
- `vibrec/store.py` stores the capture in SQLite and verifies a reconstructed payload on receipt.
- `vibrec/__main__.py` exposes the four commands and exports the receipt.
- `vibrec/schema.sql` contains the five tables used by this slice.
- `examples/` supplies the source, metadata and configuration.
- `evidence/` contains the recorded terminal output and the actual run receipt.

Group 08: Halil ALAN, Ramazan BAĞIŞ, Muhammet Taha YILDIRIM, Orkun Yiğit TEKİN. Academic advisor: Asst. Prof. Dr. Niayesh GHARAEI.
