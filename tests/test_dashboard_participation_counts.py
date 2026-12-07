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


def test_allocation_sums_match_totals_including_fifth_and_unknown(tmp_path):
    db = tmp_path / 'allocation.db'
    database.init_db(db)
    ids = []
    for code in ['TC_1', 'TC_5', '', 'NOT_IN_FRAMEWORK']:
        aid = database.insert_activity({'title': f'Fixture {len(ids)}', 'criterion_code': code,
                                        'verification_status': 'NONE',
                                        # Explicit human classification, not a stale AI guess.
                                        **({'score_estimate_source':'ADMIN_SET','expected_score':0}
                                           if code in ('TC_1','TC_5') else {})}, db)
        ids.append(aid)
        database.mark_activity_done(aid, db_path=db)
    prediction = pp.predict_progress(db)
    stats = database.dashboard_stats(db)
    assert sum(r['n_activities'] for r in prediction['rows']) == prediction['totals']['n_activities'] == stats['n_completed'] == len(ids)
    fifth = next(r for r in prediction['rows'] if r['criterion_code'] == 'TC_5')
    assert fifth['n_activities'] == 1
    unknown = [r for r in prediction['rows'] if r['max_score'] is None]
    assert sum(r['n_activities'] for r in unknown) == 2
    # Scores also reconcile across ALL groups, not just the first four visible.
    assert round(sum(r['pred_min'] for r in prediction['rows']), 2) == prediction['totals']['min']
    assert round(sum(r['pred_max'] for r in prediction['rows']), 2) == prediction['totals']['max']


def test_unresolved_ai_part_does_not_misallocate_participation(tmp_path):
    db=tmp_path/'stale-part.db';database.init_db(db)
    aid=database.insert_activity({'title':'Chưa rõ nội dung','criterion_code':'TC_4'},db)
    database.mark_activity_done(aid,db_path=db)
    prediction=pp.predict_progress(db)
    assert prediction['totals']['n_activities']==1
    assert next(r for r in prediction['rows'] if r['criterion_code']=='TC_4')['n_activities']==0
    assert sum(r['n_activities'] for r in prediction['rows'] if r['max_score'] is None)==1
    assert prediction['totals']['max']==0
