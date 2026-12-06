"""Initialize, inspect or safely snapshot the application's single SQLite file.

    python scripts/manage_database.py init --db /var/data/drl-buddy.db
    python scripts/manage_database.py status --db /var/data/drl-buddy.db
    python scripts/manage_database.py backup backups/buddy-2026-11-30.sqlite --db /var/data/drl-buddy.db

No demo data, destructive reset, or database download endpoint is provided.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from drl import config
from drl.storage import backup_storage, initialize_storage, storage_status


def main(argv=None):
    parser = argparse.ArgumentParser(description='Whole-application SQLite storage (local administrator CLI only).')
    commands = parser.add_subparsers(dest='command', required=True)
    for command in ('init', 'status', 'backup'):
        sub = commands.add_parser(command)
        sub.add_argument('--db', type=Path, default=config.DB_PATH,
                         help='SQLite path; default SMART_DRL_DB or data/smart_drl_mvp.db')
        if command == 'backup':
            sub.add_argument('destination', type=Path, help='New private backup file; existing files are never replaced')
    args = parser.parse_args(argv)
    try:
        if args.command == 'init':
            initialize_storage(args.db)
            result = storage_status(args.db)
        elif args.command == 'status':
            result = storage_status(args.db)
        else:
            result = {'backup': str(backup_storage(args.destination, args.db)), 'integrity': ['ok']}
    except (OSError, ValueError, sqlite3.Error) as exc:
        parser.exit(1, f'Database operation failed: {exc}\n')
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result.get('integrity') == ['ok'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
