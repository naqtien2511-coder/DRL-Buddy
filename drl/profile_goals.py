"""Owner-scoped context for the saved-score + self-declaration goal scenario."""
from . import database
from .regulation import profile_goal_forecast


def goal_forecast(profile, db_path=None):
    group4=None
    if profile and profile.get('has_detailed_criteria'):
        df=database.get_criterion_progress(profile['student_id'],profile.get('semester'),db_path)
        if df is not None and not df.empty:
            rows=df[df['criterion_code']=='TC_4']
            if not rows.empty: group4=float(rows.iloc[0]['current_score'])
    return profile_goal_forecast(profile,group4)
