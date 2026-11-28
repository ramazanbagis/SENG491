import argparse
import json
import os
import sqlite3
import tempfile
from pathlib import Path

from .inputs import checked_inputs
from .store import create_run, deliver, receipt, run_path

def export(location, data):
    target = location/'receipt.json'
    with tempfile.NamedTemporaryFile(mode='w', dir=location, delete=False, encoding='utf-8') as out:
        temporary = Path(out.name)
        try:
            json.dump(data,out,indent=2,sort_keys=True)
            out.write('\n')
        except Exception:
            temporary.unlink(missing_ok=True)
            raise
    try:
        os.replace(temporary,target)
    finally:
        temporary.unlink(missing_ok=True)
    return target

def summary(data):
    return (f"run={data['run_id']}   state={data['state']}   source={data['source_id']}\n"
            f"interval=[{data['start_idx']},{data['end_idx']})   trigger={data['trigger_idx']} "
            f"({data['provenance']})   payload={data['payload_bytes']} B\n"
            f"receiver={data['units_received']} units / {data['unique_bytes']} unique B   "
            f"ACK={'yes' if data['ack'] else 'no'}")

def main():
    parser = argparse.ArgumentParser(description='Replay a synthetic vibration record and verify a local delivery.')
    sub = parser.add_subparsers(dest='command', required=True)
    for name in ['validate','run','resume','export']:
        cmd = sub.add_parser(name)
        if name in ('validate','run'):
            cmd.add_argument('--config',type=Path,required=True)
        else:
            cmd.add_argument('--run-id',required=True)
        if name != 'validate':
            cmd.add_argument('--workspace',type=Path,default=Path('runs'))
        if name == 'run':
            cmd.add_argument('--pause-before-link',action='store_true')
    args = parser.parse_args()
    try:
        if args.command in ('validate','run'):
            cfg, manifest, samples = checked_inputs(args.config)
            print(f"config={args.config}   run={cfg['run_id']}   checksum=OK")
            if args.command == 'validate':
                print(f"source={manifest['source_id']}   samples={len(samples)}   rate={manifest['sampling_hz']} Hz")
                return 0
            location = create_run(args.workspace,cfg,manifest,samples)
            if not args.pause_before_link:
                deliver(location)
        else:
            location = run_path(args.workspace,args.run_id)
            if args.command == 'resume':
                deliver(location)
        data = receipt(location)
        print(summary(data))
        if args.command == 'export':
            export(location,data)
            print('report=' + str(args.workspace/location.name/'receipt.json'))
        print('database=' + str(args.workspace/location.name/'run.sqlite3'))
        return 0
    except (OSError, ValueError, KeyError, TypeError, sqlite3.Error) as err:
        parser.exit(2,f'error: {err}\n')

if __name__ == '__main__':
    raise SystemExit(main())
