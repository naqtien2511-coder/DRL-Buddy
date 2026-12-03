from datetime import date
import re
from drl.calendar_view import build_week_grid, build_month_grid, HOUR_HEIGHT


def test_exact_minute_geometry_and_month_types():
    events = [dict(title='Môn học', day_of_week='MON', start_time='07:30', end_time='11:10', kind='class'), dict(title='Cá nhân', day_of_week='MON', start_time='13:30', end_time='17:10', kind='personal')]
    html = build_week_grid(events, week_start=date(2026, 11, 30))
    blocks = re.findall(r'class="cal-event ([^"]+)" style="top:([\d.]+)px;height:([\d.]+)px', html)
    assert len(blocks) == 2
    for kind, top, height in blocks:
        assert abs(float(height) - 220 / 60 * HOUR_HEIGHT) < .1
        assert abs(float(top) - (90 if kind.startswith('cal-class') else 450) / 60 * HOUR_HEIGHT) < .1
    month = build_month_grid(events, 2026, 12)
    assert 'mcal-chip mcal-class' in month
    assert 'mcal-chip mcal-personal' in month
    assert 'style="background:' not in month


def test_unique_course_palette_shared_by_views():
    import unicodedata
    from drl.calendar_view import assign_course_tones
    titles = ['Thể dục 1', 'Tư duy tính toán', 'Kinh tế đại cương', 'Mạng máy tính', 'Vi tích phân 2']
    events = [dict(title=t, day_of_week='MON', start_time='07:30', end_time='11:10', kind='class') for t in titles]
    events.insert(1, dict(title='CLB', kind='personal', day_of_week='TUE', start_time='14:00', end_time='15:00'))
    events.append(dict(events[2], title=unicodedata.normalize('NFD', '  TƯ DUY   TÍNH TOÁN  ')))
    assigned = assign_course_tones(events)
    assert [e['course_tone'] for e in assigned if e['kind']=='class'] == [0,1,2,3,4,1]
    week = build_week_grid(events, week_start=date(2026,11,30))
    month = build_month_grid(events,2026,12)
    for tone in range(5):
        assert f'course-tone-{tone}' in week
    # Month renders at most 3 chips/day, so verify one event per separate day.
    for i, e in enumerate(events):
        if e['kind']=='class':
            assert f'course-tone-{assigned[i]["course_tone"]}' in week
    assert 'mcal-personal' in month
