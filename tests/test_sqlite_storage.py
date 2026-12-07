"""Whole-app persistence uses temporary synthetic SQLite databases only."""
import json
import os
import sqlite3
import stat
import subprocess
import sys
from contextlib import closing
from pathlib import Path

import pytest

from drl import auth, config, database
from drl.characters import DEFAULT_CHARACTER
from drl.storage import backup_storage, initialize_storage, storage_status

ROOT = Path(__file__).resolve().parents[1]


def test_initialize_one_file_no_personal_data_and_idempotent(tmp_path):
    path = tmp_path / 'nested' / 'buddy.sqlite'
    initialize_storage(path)
    status = storage_status(path)
    assert status['integrity'] == ['ok']
    expected = {'users', 'sessions', 'app_settings', 'Sources', 'SourcePosts', 'Activities',
                'StudentProfile', 'StudentCriterionProgress', 'StudentSchedule',
                'StudentActivityDone', 'DRLCriteria', 'AIAnalyses', 'AuditLogs'}
    assert set(status['tables']) == expected
    assert status['tables']['DRLCriteria'] == 5  # Official reference, not demo/personal data.
    assert all(value == 0 for table,value in status['tables'].items() if table != 'DRLCriteria')
    initialize_storage(path)
    assert storage_status(path) == status


def test_complete_app_survives_process_restart_and_backup(tmp_path, monkeypatch):
    path = tmp_path / 'app.sqlite'
    monkeypatch.setattr(config, 'DB_PATH', path)
    initialize_storage()
    user = auth.create_user('synthetic_user', 'fixture-password', 'Tên minh họa')
    auth.update_character(user['id'], DEFAULT_CHARACTER)
    token = auth.create_session(user['id'])
    auth.set_setting('fixture_setting', 'synthetic-value')
    source = database.ensure_default_source()
    post = database.insert_source_post(source, 'Bài đăng minh họa', 'https://example.test/post', 'MANUAL')
    activity = database.insert_activity({'source_post_id': post, 'title': 'Hoạt động minh họa'})
    database.upsert_profile({'student_id': '12345678', 'semester': 'HK1_2026', 'full_name': 'Tên học tập', 'faculty': 'Khoa minh họa', 'target_score': 90, 'current_total_score': 30})
    database.mark_activity_done(activity, '12345678')
    database.upsert_criterion({'code': '1.1', 'name': 'Tiêu chí minh họa', 'max_score': 10})
    database.replace_criterion_progress('12345678', 'HK1_2026', [{'criterion_code': '1.1', 'current_score': 3, 'max_score': 10}])
    database.replace_schedule('12345678', 'HK1_2026', [{'course_code': 'FIXTURE', 'course_name': 'Môn minh họa', 'day_of_week': '2', 'start_time': '08:00', 'end_time': '09:00'}])
    database.save_ai_analysis(post, 'LOCAL', {'fixture': True})
    database.log_action('FIXTURE_SYNC', {'count': 1})
    before = storage_status()
    assert all(before['tables'][name] > 0 for name in before['tables'])
    # A genuinely new process boots the same DB, without seeding or losing rows.
    env = {**os.environ, 'SMART_DRL_DB': str(path)}
    code = "from drl.storage import initialize_storage,storage_status; import json; initialize_storage(); print(json.dumps(storage_status()))"
    result = subprocess.run([sys.executable, '-c', code], cwd=ROOT, env=env, capture_output=True, text=True, check=True)
    assert json.loads(result.stdout) == before
    assert auth.authenticate('synthetic_user', 'fixture-password')['id'] == user['id']
    assert auth.user_by_token(token)['character'] == DEFAULT_CHARACTER
    assert database.latest_profile()['full_name'] == 'Tên học tập'
    # Keep a live WAL connection with autocheckpoint disabled. The backup must
    # include a committed WAL write but exclude a subsequently uncommitted write.
    with closing(database.get_connection()) as conn:
        conn.execute('PRAGMA wal_autocheckpoint=0')
        conn.execute("INSERT INTO app_settings VALUES ('wal_fixture','committed')")
        conn.commit()
        conn.execute("INSERT INTO app_settings VALUES ('pending_fixture','not committed')")
        backup = backup_storage(tmp_path / 'backups' / 'snapshot.sqlite')
        conn.rollback()
    assert storage_status(backup)['integrity'] == ['ok']
    with closing(sqlite3.connect(backup)) as conn:
        assert conn.execute("SELECT value FROM app_settings WHERE key='wal_fixture'").fetchone()[0] == 'committed'
        assert conn.execute("SELECT value FROM app_settings WHERE key='pending_fixture'").fetchone() is None
        assert conn.execute('SELECT avatar_config FROM users').fetchone()[0] == json.dumps(DEFAULT_CHARACTER, ensure_ascii=False, separators=(',', ':'))
    if os.name == 'posix':
        assert stat.S_IMODE(backup.stat().st_mode) == 0o600
    assert 'fixture-password' not in json.dumps(storage_status())
    assert token not in json.dumps(storage_status())


def test_backup_never_overwrites_and_missing_source_never_creates_db(tmp_path):
    source = initialize_storage(tmp_path / 'source.sqlite')
    existing = tmp_path / 'existing.sqlite'
    existing.write_bytes(b'do not replace')
    with pytest.raises(FileExistsError):
        backup_storage(existing, source)
    assert existing.read_bytes() == b'do not replace'
    for target in [source, Path(str(source) + '-wal'), Path(str(source) + '-shm')]:
        with pytest.raises(ValueError):
            backup_storage(target, source)
    missing = tmp_path / 'missing.sqlite'
    with pytest.raises(sqlite3.OperationalError):
        backup_storage(tmp_path / 'should-not-exist.sqlite', missing)
    with pytest.raises(sqlite3.OperationalError):
        storage_status(missing)
    assert not missing.exists()
    assert not (tmp_path / 'should-not-exist.sqlite').exists()
    assert not list(tmp_path.glob('.drl-backup-*'))


def test_cli_works_outside_project_and_keeps_sensitive_data_local(tmp_path):
    path = tmp_path / 'cli.sqlite'
    cli = ROOT / 'scripts' / 'manage_database.py'
    def run(*args):
        return subprocess.run([sys.executable, str(cli), *args, '--db', str(path)], cwd=tmp_path, capture_output=True, text=True)
    missing = run('status')
    assert missing.returncode == 1 and not path.exists()
    result = run('init')
    assert result.returncode == 0
    assert json.loads(result.stdout)['integrity'] == ['ok']
    target = tmp_path / 'backups' / 'cli.sqlite'
    result = run('backup', str(target))
    assert result.returncode == 0
    assert json.loads(result.stdout)['backup'] == str(target)
    assert run('backup', str(target)).returncode == 1
