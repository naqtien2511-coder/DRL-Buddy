"""Read-only onboarding evidence, isolated temporary SQLite databases only."""
import json
from drl import database


def test_sync_receipts_are_profile_and_semester_scoped(tmp_path):
    path = tmp_path / 'guidance.sqlite'
    database.init_db(path)
    assert database.profile_sync_status(None, None, path) == {'count': 0, 'last_synced_at': None}
    base = {'student_id': 'fixture-student', 'semester': 'HK1_TEST'}
    database.log_action('SYNC_FROM_EXTENSION', {**base, 'is_demo': True}, path)
    database.log_action('SAVE_PROFILE', base, path)
    database.log_action('SYNC_FROM_EXTENSION', {**base, 'student_id': 'other'}, path)
    database.log_action('SYNC_FROM_EXTENSION', {**base, 'semester': 'HK2_TEST'}, path)
    database.log_action('SYNC_FROM_EXTENSION', 'invalid legacy JSON', path)
    database.log_action('SYNC_FROM_EXTENSION', [], path)
    assert database.profile_sync_status('fixture-student', 'HK1_TEST', path)['count'] == 0
    database.log_action('SYNC_FROM_EXTENSION', base, path)
    database.log_action('SYNC_FROM_EXTENSION', {**base, 'n_timetable': 0, 'n_progress': 0}, path)
    before = database.query_df('SELECT * FROM AuditLogs', db_path=path).to_dict('records')
    status = database.profile_sync_status('fixture-student', 'HK1_TEST', path)
    assert status['count'] == 2
    assert status['last_synced_at']
    assert database.profile_sync_status('other', 'HK1_TEST', path)['count'] == 1
    assert database.profile_sync_status('fixture-student', 'HK2_TEST', path)['count'] == 1
    assert database.query_df('SELECT * FROM AuditLogs', db_path=path).to_dict('records') == before
