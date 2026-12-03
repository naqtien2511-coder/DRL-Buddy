from drl import database, progress_predict as pp


def test_orphans_not_reported_as_existing_participation(tmp_path):
    db = tmp_path / 'participation.db'
    database.init_db(db)
    aid = database.insert_activity({'title': 'Hoạt động hợp lệ', 'criterion_code': 'TC_1', 'verification_status': 'VERIFIED'}, db)
    with database.transaction(db) as conn:
        for student, activity in [('UNKNOWN', aid), ('two', aid), ('UNKNOWN', 999999)]:
            conn.execute('INSERT INTO StudentActivityDone(student_id,activity_id,completed_at) VALUES (?,?,?)', (student, activity, '2026-11-30'))
    stats = database.dashboard_stats(db)
    prediction = pp.predict_progress(db)
    assert stats['n_completed'] == prediction['totals']['n_activities'] == 1
    assert stats['n_completed_unavailable'] == 1
    assert stats['n_completed_verified'] == 1
    with database.get_connection(db) as conn:
        assert conn.execute('SELECT COUNT(*) FROM StudentActivityDone').fetchone()[0] == 3


def test_unverified_unknown_criterion_still_estimated(tmp_path):
    db = tmp_path / 'unknown.db'
    database.init_db(db)
    aid = database.insert_activity({'title': 'Workshop đang chờ đối chiếu', 'criterion_code': '', 'verification_status': 'NONE'}, db)
    database.mark_activity_done(aid, db_path=db)
    stats = database.dashboard_stats(db)
    prediction = pp.predict_progress(db)
    assert stats['n_completed'] == prediction['totals']['n_activities'] == 1
    assert stats['n_completed_verified'] == 0
    assert prediction['completed'][0]['activity_id'] == aid
