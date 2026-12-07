"""Read-only explanations of existing solver output; does not change selection or costs."""


def explain_activity(activity, result):
    aid = activity.get('id')
    enriched = next((c for c in result.get('candidates_enriched', []) if c.get('id') == aid), {})
    if not enriched:
        return None
    p = result.get('params', {})
    net = result.get('net_selection', {})
    chosen = any(c.get('id') == aid for c in net.get('activities', []))
    rejection = next((c for c in net.get('rejected_due_to_cost', []) if c.get('id') == aid), {})
    return {
        'basis': 'gross',
        'reason': 'Hoạt động nằm trong lộ trình ưu tiên tổng điểm dự kiến (GROSS), sau các bước lọc và sắp lịch của thuật toán. Lộ trình này khác tập lựa chọn tối ưu chi phí (NET).',
        'net_selected': chosen,
        'net_rejection_reasons': rejection.get('reasons', []),
        'gross_score': enriched.get('gross_score'),
        'duration_minutes': enriched.get('duration_minutes'),
        'duration_basis': 'calendar_span' if enriched.get('_start') and enriched.get('_end') else 'declared_duration',
        'duration_needs_review': bool((enriched.get('duration_minutes') or 0)>=1440),
        'buffer_minutes': p.get('buffer_minutes'),
        'travel_minutes': enriched.get('travel_from_home'),
        'time_cost_minutes': enriched.get('time_cost'),
        'difficulty': enriched.get('difficulty'),
        'time_points': enriched.get('time_points'),
        'distance_points': enriched.get('distance_points'),
        'difficulty_points': enriched.get('difficulty_points'),
        'cost_points': enriched.get('cost_points'),
        'net_value': enriched.get('net_value'),
        'lambda_time': p.get('lambda_time'),
        'lambda_distance': p.get('lambda_distance'),
        'lambda_difficulty': p.get('lambda_difficulty'),
        'time_budget_minutes': p.get('time_budget_minutes'),
        'effort_budget': p.get('effort_budget'),
    }
