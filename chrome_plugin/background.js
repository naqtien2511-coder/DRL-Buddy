/* Service worker owns Facebook scan/send, so closing the popup does not cancel it. */
importScripts('shared.js');
const JOB_KEY = 'sdr_facebook_job';
let running = false;
async function saveJob(job) { await chrome.storage.local.set({ [JOB_KEY]: job }); }
async function sendPosts(job) {
  const response = await fetch(job.web_url + '/api/v1/extension/facebook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
    body: JSON.stringify({ source_url: job.source_url, posts: job.posts }), signal: AbortSignal.timeout(60000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok !== true) throw new Error(typeof result.detail === 'string' ? result.detail : result.message || `Máy chủ trả HTTP ${response.status}. Kiểm tra URL Web và thử gửi lại.`);
  return result;
}
async function runJob(msg) {
  if (running) throw new Error('Đang có một lượt quét/gửi Facebook.');
  const webUrl = SDRShared.webUrl(msg.web_url);
  running = true;
  let job = { status: 'scanning', started_at: new Date().toISOString(), web_url: webUrl };
  try {
    if (msg.retry) {
      const stored = (await chrome.storage.local.get(JOB_KEY))[JOB_KEY];
      if (!stored?.posts?.length) throw new Error('Không có bài đã quét để gửi lại.');
      job = { ...stored, started_at: job.started_at, web_url: job.web_url, status: 'sending', error: '' };
    } else {
      const tab = await chrome.tabs.get(msg.tab_id);
      if (!tab.url || !SDRShared.isFacebook(new URL(tab.url).hostname)) throw new Error('Mở tab Facebook trước khi quét.');
      await saveJob(job);
      let result;
      try { result = await chrome.tabs.sendMessage(tab.id, { type: 'SDR_FACEBOOK_SCAN', scrolls: msg.scrolls }); }
      catch (_) {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['shared.js', 'facebook.js'] });
        result = await chrome.tabs.sendMessage(tab.id, { type: 'SDR_FACEBOOK_SCAN', scrolls: msg.scrolls });
      }
      if (!result?.ok) throw new Error(result?.error || 'Không đọc được trang Facebook. Hãy tải lại tab.');
      job = { ...job, source_url: result.source_url, posts: result.posts, status: 'sending' };
    }
    await saveJob(job); // Keep unsent posts for explicit retry, never store Facebook cookies.
    const result = await sendPosts(job);
    await saveJob({ status: 'done', started_at: job.started_at, finished_at: new Date().toISOString(), result });
    // Raw post bodies are deleted from extension storage after successful transfer.
  } catch (error) {
    await saveJob({ ...job, status: 'error', error: error.message, finished_at: new Date().toISOString() });
  } finally { running = false; }
}
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (sender.id !== chrome.runtime.id || msg?.type !== 'SDR_FACEBOOK_START') return;
  if (running) { respond({ ok: false, error: 'Đang có một lượt quét/gửi.' }); return; }
  // Respond after the durable task is complete; runtime messaging keeps the worker alive.
  runJob(msg).then(() => respond({ ok: true }), e => respond({ ok: false, error: e.message }));
  return true;
});
