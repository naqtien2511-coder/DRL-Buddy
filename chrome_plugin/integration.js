/* Additional controls; original Portal/DRL draft, scanner and JSON export stay in popup.js. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  let activeTab, busy = false;
  function status(id, message, kind = 'idle') { const node = el(id); node.textContent = message; node.className = 'status status-' + kind; }
  window.SDRIntegration = {
    renderTab(tab) {
      activeTab = tab;
      let host = ''; try { host = new URL(tab?.url).hostname; } catch (_) { /* Unsupported browser page. */ }
      const facebook = SDRShared.isFacebook(host);
      const school = !!SUPPORTED_HOSTS[host];
      el('facebookPanel').hidden = !facebook;
      el('schoolScanPanel').hidden = !school;
      // Keep export of previously scanned school draft available on all tabs.
      el('quickLinks').hidden = school || facebook;
      el('scanBtn').textContent = SUPPORTED_HOSTS[host] === 'DRL' ? 'Quét điểm & tiêu chí ĐRL' : 'Quét thời khóa biểu';
    }
  };
  async function loadConfig() {
    const stored = await chrome.storage.local.get('smart_drl_web_url');
    let value = stored.smart_drl_web_url || 'http://localhost:3000';
    if (!stored.smart_drl_web_url) {
      try { const r = await fetch(chrome.runtime.getURL('install-config.json')); const config = await r.json(); value = SDRShared.webUrl(config.web_url); } catch (_) { /* Source checkout uses localhost by default. */ }
    }
    el('webUrl').value = value;
    status('webStatus', 'Chỉ dữ liệu được bạn chọn gửi mới rời trình duyệt.');
  }
  async function authorizeWeb() {
    const origin = SDRShared.webUrl(el('webUrl').value);
    // Called directly from a click so Chrome can show an optional host permission prompt.
    const allowed = await chrome.permissions.request({ origins: [origin + '/*'] });
    if (!allowed) throw new Error('Bạn chưa cấp quyền kết nối tới Web này.');
    await chrome.storage.local.set({ smart_drl_web_url: origin });
    el('webUrl').value = origin;
    return origin;
  }
  function renderJob(job) {
    const recent = job && Date.now() - new Date(job.started_at).getTime() < 300000;
    busy = !!(recent && ['scanning', 'sending'].includes(job.status));
    el('facebookScan').disabled = busy;
    el('facebookClear').disabled = busy;
    el('facebookRetry').hidden = busy || !job?.posts?.length;
    el('facebookRetry').disabled = busy;
    if (!job) { status('facebookResult', 'Chưa quét Facebook.'); return; }
    if (busy) { status('facebookResult', job.status === 'scanning' ? 'Đang mở rộng nội dung và cuộn trang…' : `Đang gửi ${job.posts?.length || 0} bài về Smart DRL…`); return; }
    if (job.status === 'done') {
      const r = job.result;
      status('facebookResult', `Đã thêm ${r.inserted} bài · ${r.duplicates} trùng · ${r.activities} hoạt động.${r.errors?.length ? ' Một số bài chưa phân tích được, hãy kiểm tra trong kho.' : ''}`, r.errors?.length ? 'warn' : 'ok');
    } else status('facebookResult', job.error || 'Lượt trước bị gián đoạn. Bạn có thể quét lại hoặc gửi lại dữ liệu đã lưu.', 'err');
  }
  async function startFacebook(retry = false) {
    if (busy) return;
    const button = el(retry ? 'facebookRetry' : 'facebookScan');
    button.disabled = true;
    try {
      const web = await authorizeWeb();
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      busy = true; el('facebookScan').disabled = true;
      status('facebookResult', retry ? 'Đang gửi lại bài đã quét…' : 'Đang bắt đầu quét…');
      const response = await chrome.runtime.sendMessage({ type: 'SDR_FACEBOOK_START', tab_id: tab?.id, web_url: web, scrolls: Number(el('facebookScrolls').value), retry });
      if (!response?.ok) throw new Error(response?.error || 'Không khởi động được extension.');
      renderJob((await chrome.storage.local.get('sdr_facebook_job')).sdr_facebook_job);
    } catch (e) { busy = false; el('facebookScan').disabled = false; status('facebookResult', e.message, 'err'); }
    finally { button.disabled = busy; }
  }
  document.addEventListener('DOMContentLoaded', async () => {
    await loadConfig();
    renderJob((await chrome.storage.local.get('sdr_facebook_job')).sdr_facebook_job);
    chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.sdr_facebook_job) renderJob(changes.sdr_facebook_job.newValue); });
    el('saveWebUrl').addEventListener('click', async () => {
      try { const url = await authorizeWeb(); status('webStatus', 'Đã lưu: ' + url, 'ok'); }
      catch (e) { status('webStatus', e.message, 'err'); }
    });
    el('facebookScan').addEventListener('click', () => startFacebook());
    el('facebookRetry').addEventListener('click', () => startFacebook(true));
    el('facebookClear').addEventListener('click', async () => { if (!busy) { await chrome.storage.local.remove('sdr_facebook_job'); renderJob(null); } });
    el('sendSchool').addEventListener('click', async () => {
      const button = el('sendSchool');
      try {
        const payload = buildPayload(), errors = validatePayload(payload);
        if (errors.length) throw new Error(errors.slice(0, 3).join(' '));
        const web = await authorizeWeb();
        button.disabled = true;
        setStatus(els.exportMsg, 'Đang gửi gói đồng bộ…');
        const r = await fetch(web + '/api/v1/extension/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', body: JSON.stringify({ payload }), signal: AbortSignal.timeout(30000) });
        const result = await r.json();
        if (!r.ok || !result.ok) throw new Error(result.errors?.join(' ') || (typeof result.detail === 'string' ? result.detail : 'Không đồng bộ được. Hãy kiểm tra URL Web.'));
        setStatus(els.exportMsg, 'Đã gửi gói về Smart DRL. Tải lại trang Web để xem dữ liệu mới.', 'ok');
      } catch (e) { setStatus(els.exportMsg, e.message, 'err'); }
      finally { button.disabled = false; }
    });
  });
})();
