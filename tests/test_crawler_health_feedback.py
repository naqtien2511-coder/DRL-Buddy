from unittest.mock import Mock, patch
from drl import crawler


def test_health_distinguishes_http_from_json_readability():
    good = Mock(status_code=200)
    good.json.return_value = {'total': 0, 'meta': None}
    invalid = Mock(status_code=200)
    invalid.json.side_effect = ValueError('not JSON')
    error = Mock(status_code=503)
    html = Mock(status_code=200, text='<html>No matching articles</html>')
    rss = Mock(status_code=200, content=b'<rss><channel/></rss>')
    session = Mock()
    session.get.side_effect = [good, invalid, error, html, RuntimeError('offline'), html, html, rss]
    with patch.object(crawler, '_session', return_value=session):
        rows = crawler.health_check()
    assert len(rows) == 8
    assert rows[0]['json_readable'] is True
    assert rows[0]['Chi tiết'] == 'total=0'
    assert rows[1]['connection_ok'] is True
    assert rows[1]['json_readable'] is False
    assert rows[2]['connection_ok'] is False
    assert rows[3]['json_readable'] is None
    assert rows[4]['HTTP'] == 0
    assert rows[4]['connection_ok'] is False

    assert rows[7]['rss_readable'] is True
