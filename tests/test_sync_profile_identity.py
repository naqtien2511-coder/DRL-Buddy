"""HCMUS identity fields survive the sync contract; use only a temporary DB."""
from backend.schemas import SyncRequest
from drl import database, ui_common


def test_imported_name_and_faculty_are_preserved_when_later_json_omits_them(tmp_path):
    db = tmp_path / 'identity.sqlite'
    database.init_db(db)
    raw = {'sync_source': 'HCMUS_CHROME_EXTENSION_V1', 'student_profile': {
        'student_id': 'fixture-id', 'semester': 'fixture-semester',
        'full_name': 'Họ tên từ JSON', 'faculty': 'Khoa từ JSON',
        'current_total_score': 42, 'score_type': 'OFFICIAL_SYNCED',
    }, 'drl_progress': [], 'timetable': []}
    payload = SyncRequest(payload=raw).payload.model_dump()
    ui_common.apply_sync_payload(payload, db)
    profile = database.get_profile('fixture-id', 'fixture-semester', db)
    assert profile['full_name'] == 'Họ tên từ JSON'
    assert profile['faculty'] == 'Khoa từ JSON'
    for fields in [{}, {'full_name': '', 'faculty': ''}]:
        incoming = {**raw, 'student_profile': {'student_id': 'fixture-id', 'semester': 'fixture-semester', **fields}}
        ui_common.apply_sync_payload(SyncRequest(payload=incoming).payload.model_dump(), db)
        current = database.get_profile('fixture-id', 'fixture-semester', db)
        assert current['full_name'] == profile['full_name']
        assert current['faculty'] == profile['faculty']
