"""Whole-application SQLite lifecycle and consistent, private local backups.

The same file stores auth/avatars and academic data. No demo records are seeded.
No HTTP endpoint exposes backups, database paths, passwords or session tokens.
"""
from __future__ import annotations

import os
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path

from . import auth, config, database


def initialize_storage(db_path: Path | str | None = None) -> Path:
    """Create/migrate both schemas in one file without replacing existing rows."""
    path = Path(db_path) if db_path is not None else config.DB_PATH
    database.init_db(path)
    database.ensure_rule_framework(path)
    auth.init_auth(path)
    from .rss_crawler import retire_removed_sources
    retire_removed_sources(path)
    return path


def _readonly(path: Path) -> sqlite3.Connection:
    # mode=ro refuses a missing source instead of silently creating an empty DB.
    return sqlite3.connect(path.resolve().as_uri() + '?mode=ro', uri=True, timeout=30)


def storage_status(db_path: Path | str | None = None) -> dict:
    """Local diagnostics: counts only, never row contents or secret settings."""
    path = Path(db_path) if db_path is not None else config.DB_PATH
    with closing(_readonly(path)) as conn:
        integrity = [row[0] for row in conn.execute('PRAGMA quick_check')]
        tables = {}
        for (name,) in conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
            quoted = '"' + name.replace('"', '""') + '"'
            tables[name] = conn.execute(f'SELECT COUNT(*) FROM {quoted}').fetchone()[0]
        return {'path': str(path.resolve()), 'integrity': integrity,
                'journal_mode': conn.execute('PRAGMA journal_mode').fetchone()[0],
                'tables': tables}


def backup_storage(destination: Path | str, db_path: Path | str | None = None) -> Path:
    """Snapshot all tables, including committed WAL pages. Never overwrite.

    Publish only a complete, integrity-checked backup, with mode 0600. Unlike
    copying a live .db file, SQLite's backup API includes committed WAL changes.
    """
    source = (Path(db_path) if db_path is not None else config.DB_PATH).resolve()
    target = Path(destination).absolute()
    forbidden = {source, *(Path(str(source) + suffix) for suffix in ('-wal', '-shm', '-journal'))}
    if target.resolve() in forbidden:
        raise ValueError('Backup destination must not be the database or its sidecars.')
    if target.exists() or target.is_symlink():
        raise FileExistsError(f'Backup already exists: {target}')
    with closing(_readonly(source)) as incoming:
        target.parent.mkdir(parents=True, exist_ok=True)
        fd, temporary = tempfile.mkstemp(prefix='.drl-backup-', suffix='.sqlite', dir=target.parent)
        os.close(fd)
        try:
            with closing(sqlite3.connect(temporary)) as outgoing:
                incoming.backup(outgoing, pages=256, sleep=.05)
                outgoing.execute('PRAGMA journal_mode=DELETE')
                if [row[0] for row in outgoing.execute('PRAGMA quick_check')] != ['ok']:
                    raise ValueError('Backup integrity check failed; no backup was published.')
            # Atomic no-clobber publication. Both files are on the same filesystem.
            os.link(temporary, target)
        finally:
            for suffix in ('', '-wal', '-shm', '-journal'):
                Path(temporary + suffix).unlink(missing_ok=True)
    return target
