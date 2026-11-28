import csv
import hashlib
import json
import math
import re
from pathlib import Path

def digest(data):
    return hashlib.sha256(data).hexdigest()

def identifier(value):
    if type(value) is not str or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,63}', value):
        raise ValueError('run_id must contain 1–64 letters, digits, underscores or hyphens')
    return value

def integer(mapping, key, least):
    value = mapping[key]
    if type(value) is not int or value < least:
        raise ValueError(f'{key} must be an integer >= {least}')
    return value

def checked_inputs(config_path):
    config = json.loads(config_path.read_text(encoding='utf-8'))
    identifier(config['run_id'])
    integer(config, 'seed', 0)
    if config['schema_version'] != 1 or config['policy'] != 'event' or config['link'] != 'zero-loss':
        raise ValueError('expected schema 1, event policy and zero-loss link')
    manifest_path = config_path.parent / config['manifest']
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    csv_path = manifest_path.parent / manifest['path']
    raw = csv_path.read_bytes()
    if digest(raw) != manifest['sha256']:
        raise ValueError(f'{csv_path.name}: SHA-256 does not match manifest')
    if not isinstance(manifest['source_id'], str) or not manifest['source_id']:
        raise ValueError('source_id is required')
    if manifest['channel'] != 'drive_end' or manifest['units'] != 'g':
        raise ValueError('expected drive_end channel in g')
    integer(manifest, 'sampling_hz', 1)
    declared_count = integer(manifest, 'sample_count', 1)
    rows = csv.DictReader(raw.decode('utf-8').splitlines())
    if rows.fieldnames != ['sample_idx', 'acceleration_g']:
        raise ValueError('CSV header must be sample_idx,acceleration_g')
    samples = []
    for i, row in enumerate(rows):
        value = float(row['acceleration_g'])
        if int(row['sample_idx']) != i or not math.isfinite(value):
            raise ValueError(f'invalid sample at row {i + 2}')
        samples.append(value)
    if len(samples) != declared_count:
        raise ValueError('sample_count differs from CSV length')
    k = integer(config, 'trigger_idx', 0)
    pre, post = integer(config, 'pre_samples', 0), integer(config, 'post_samples', 1)
    integer(config, 'unit_bytes', 1)
    if not (0 <= k-pre <= k < k+post <= declared_count):
        raise ValueError('fixture must contain the complete requested event window')
    if 8 * (pre + post) > integer(config, 'queue_budget_bytes', 1):
        raise ValueError('queue_budget_bytes is smaller than the fixture payload')
    return config, manifest, samples
