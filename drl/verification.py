"""One display/filter definition for legacy labels and explicit verification states."""
VERIFIED_STATES = ('VERIFIED', 'ADMIN_APPROVED', 'RULE_CITED')


def is_verified(activity):
    status = str(activity.get('verification_status') or activity.get('status') or '').upper()
    label = str(activity.get('relevance_label') or activity.get('label') or '').upper()
    return status != 'REJECTED' and (status in VERIFIED_STATES or label == 'VERIFIED_DRL')


def verified_sql(alias=''):
    # Only internal, fixed table aliases are allowed.
    if alias not in ('', 'a'):
        raise ValueError('Unsupported alias')
    prefix = alias + '.' if alias else ''
    return (f"COALESCE({prefix}verification_status,'') != 'REJECTED' AND "
            f"({prefix}verification_status IN ('VERIFIED','ADMIN_APPROVED','RULE_CITED') OR {prefix}relevance_label='VERIFIED_DRL')")
