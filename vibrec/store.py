import json
import platform
import sqlite3
import struct
import sys
from contextlib import closing
from pathlib import Path

from .inputs import digest, identifier

def run_path(workspace, run_id):
    root = workspace.resolve()
    location = root / identifier(run_id)
    if location.is_symlink() or location.resolve().parent != root:
        raise ValueError('run directory must be inside the workspace')
    return location

def connect(db):
    connection = sqlite3.connect(db, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute('PRAGMA foreign_keys=ON')
    return connection

def create_run(workspace, config, manifest, samples):
    location = run_path(workspace, config['run_id'])
    workspace.mkdir(parents=True, exist_ok=True)
    location.mkdir(exist_ok=False)
    db = location/'run.sqlite3'
    k = config['trigger_idx']
    first, last = k-config['pre_samples'], k+config['post_samples']
    payload = b''.join(struct.pack('<d', x) for x in samples[first:last])
    env = {'python':sys.version.split()[0], 'sqlite':sqlite3.sqlite_version,
           'platform':platform.system(), 'schema_version':1}
    try:
        with closing(connect(db)) as cx:
            cx.executescript(Path(__file__).with_name('schema.sql').read_text(encoding='utf-8'))
            with cx:
                cx.execute('INSERT INTO run VALUES (?,?,?,?)',
                           (config['run_id'], json.dumps(config), json.dumps(env), 'paused'))
                cx.execute('INSERT INTO source VALUES (?,?,?)',
                           (manifest['source_id'], json.dumps(manifest), manifest['sha256']))
                cx.execute('INSERT INTO record VALUES (?,?,?,?,?,?,?,?)',
                           ('rec-001',config['run_id'],manifest['source_id'],first,last,payload,digest(payload),'queued'))
                cx.execute('INSERT INTO event VALUES (?,?,?,?)', ('evt-001','rec-001',k,'scheduled'))
    except Exception:
        # Roll back only the database and directory exclusively created by this call.
        db.unlink(missing_ok=True)
        location.rmdir()
        raise
    return location

def open_existing(location):
    db = location/'run.sqlite3'
    if not db.is_file() or db.is_symlink():
        raise ValueError(f'run database missing in {location.name}')
    return connect(db)

def deliver(location):
    with closing(open_existing(location)) as cx, cx:
        cx.execute('BEGIN IMMEDIATE')
        run = cx.execute('SELECT * FROM run').fetchone()
        if run['status'] == 'complete':
            return
        record = cx.execute('SELECT * FROM record').fetchone()
        payload = record['payload']
        unit_bytes = json.loads(run['config_json'])['unit_bytes']
        chunks = [payload[p:p+unit_bytes] for p in range(0, len(payload), unit_bytes)]
        for sequence, part in enumerate(chunks):
            cx.execute('INSERT INTO transfer VALUES (?,?,?)',(record['record_id'], sequence, part))
        rows = list(cx.execute('SELECT unit_no,received FROM transfer WHERE record_id=? ORDER BY unit_no',
                               (record['record_id'],)))
        rebuilt = b''.join(r['received'] for r in rows)
        if [r['unit_no'] for r in rows] != list(range(len(chunks))) or digest(rebuilt) != record['sha256']:
            raise ValueError('receiver verification failed; queued record is preserved')
        cx.execute("UPDATE record SET state='delivered' WHERE record_id=?", (record['record_id'],))
        cx.execute("UPDATE run SET status='complete' WHERE run_id=?", (run['run_id'],))

def receipt(location):
    with closing(open_existing(location)) as cx:
        cx.execute('BEGIN')
        row = cx.execute('''SELECT run.run_id,run.status,record.record_id,record.start_idx,record.end_idx,
                            record.sha256,record.state,event.trigger_idx,event.provenance,
                            length(record.payload) AS payload_bytes,source.source_id,source.manifest_json
                            FROM event JOIN record USING(record_id)
                            JOIN run USING(run_id) JOIN source USING(source_id)''').fetchone()
        parts = list(cx.execute('SELECT received FROM transfer WHERE record_id=? ORDER BY unit_no',
                                (row['record_id'],)))
        values = dict(row)
        values['sampling_hz'] = json.loads(values.pop('manifest_json'))['sampling_hz']
        values['schema_version'] = 1
        values['units_received'] = len(parts)
        values['unique_bytes'] = sum(len(r['received']) for r in parts)
        values['receiver_sha256'] = digest(b''.join(r['received'] for r in parts)) if parts else None
        values['ack'] = values['receiver_sha256'] == values['sha256'] and values['state']=='delivered'
        return values
