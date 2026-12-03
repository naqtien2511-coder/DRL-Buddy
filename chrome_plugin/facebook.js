/* Facebook DOM-only reader, invoked only after the user's scan request. */
(() => {
  'use strict';
  if (window.__SDR_FACEBOOK_LOADED__) return;
  window.__SDR_FACEBOOK_LOADED__ = true;
  let scanning = false;
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const visible = el => !!(el && el.getClientRects().length);
  const clean = text => String(text || '').split('\n').map(s => s.replace(/[\t\u00a0 ]+/g, ' ').trim())
    .filter(s => s && !/^(thích|like|bình luận|comment|chia sẻ|share|xem thêm|see more|ẩn bớt|see less|viết bình luận.*|write a comment.*)$/i.test(s)).join('\n').trim();
  const linkSelector = 'a[href*="/posts/"],a[href*="/permalink/"],a[href*="story_fbid="],a[href*="/videos/"],a[href*="/photo/"],a[href*="fbid="]';
  const messageSelector = '[data-ad-comet-preview="message"],[data-ad-preview="message"],[data-ad-rendering-role="story_message"]';
  const unitSelector = '[role="article"],[data-pagelet*="FeedUnit"],[data-testid="fbfeed_story"],[data-ad-rendering-role="story"]';
  const excluded = '[role="navigation"],[role="banner"],[role="complementary"],[role="textbox"],[contenteditable="true"],[data-ad-rendering-role="comment"],[aria-label="Bình luận"],[aria-label="Comments"]';
  const owned = (el, article) => {
    const owner = el.closest('[role="article"]');
    return article.contains(el) && (!owner || owner === article || owner.contains(article));
  };
  const includingRoot = (root, selector) => [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];
  function textCandidate(el) {
    return visible(el) && !el.closest(excluded) && !el.closest('a,button,[role="button"]') && clean(el.innerText || el.textContent).length > 30;
  }
  function articles() {
    const units = Array.from(document.querySelectorAll(unitSelector)).filter(el => visible(el) && !el.closest(excluded) && !el.parentElement?.closest(unitSelector));
    const add = el => { if (!units.some(unit => unit === el || unit.contains(el) || el.contains(unit))) units.push(el); };
    // A message block can itself be a safe post boundary when the new feed has no article role.
    for (const message of document.querySelectorAll(messageSelector)) {
      if (!textCandidate(message) || units.some(unit => unit.contains(message))) continue;
      if (message.parentElement?.closest('[role="article"]')) continue;
      let root = message;
      for (let parent = message.parentElement, depth = 0; parent && depth < 6; parent = parent.parentElement, depth++) {
        if (parent.matches('body,main,[role="main"],[role="feed"]') || parent.closest(excluded)) break;
        if (parent.querySelectorAll(messageSelector).length > 1 || parent.querySelectorAll(unitSelector).length || (parent.innerText || parent.textContent).length > 24000) break;
        root = parent;
        if (parent.querySelector('a,[role="button"],button')) break;
      }
      add(root);
    }
    // Last resort: long text blocks inside the main feed only, never the whole body/sidebar.
    const scope = document.querySelector('[role="feed"],[role="main"],main');
    if (scope) {
      const blocks = Array.from(scope.querySelectorAll('div[dir="auto"]')).filter(el => textCandidate(el) && !el.closest(unitSelector) && !units.some(unit => unit.contains(el)));
      for (const block of blocks.filter(el => !blocks.some(child => child !== el && el.contains(child)))) add(block);
    }
    return units;
  }
  function diagnostics() {
    const count = selector => document.querySelectorAll(selector).length;
    return `v1.1.3 · article=${count('[role="article"]')} · feedUnit=${count('[data-pagelet*="FeedUnit"]')} · message=${count(messageSelector)} · main=${count('[role="main"],main')} · text=${count('div[dir="auto"]')} · candidates=${articles().length}`;
  }
  function textFrom(article) {
    const preferred = includingRoot(article, messageSelector).filter(el => owned(el, article));
    const message = clean(preferred.map(el => el.innerText || el.textContent).join('\n'));
    if (message.length > 30) return message;
    const nodes = includingRoot(article, 'div[dir="auto"]').filter(el =>
      owned(el, article) && !el.closest('[role="button"],a,button,[contenteditable="true"],[role="textbox"]') &&
      clean(el.innerText || el.textContent).length > 25
    );
    // Outermost eligible text blocks only, without nested comment text or repeated child text.
    const selected = nodes.filter(el => !nodes.some(other => other !== el && other.contains(el)));
    return clean(selected.map(el => {
      const clone = el.cloneNode(true);
      clone.querySelectorAll('[role="article"],[contenteditable="true"],[role="textbox"]').forEach(child => child.remove());
      return clone.textContent;
    }).join('\n'));
  }
  async function expand() {
    let clicked = 0;
    for (const article of articles()) {
      for (const button of article.querySelectorAll('[role="button"],button')) {
        if (clicked >= 100) break;
        if (owned(button, article) && visible(button) && /^(xem thêm|see more)$/i.test((button.innerText || button.textContent || '').trim())) {
          button.click(); clicked++;
        }
      }
    }
    if (clicked) await sleep(250);
  }
  async function revealLinks() {
    for (const article of articles()) {
      // Facebook binds lazy permalink hydration to hover, including anchors without href.
      for (const el of article.querySelectorAll('a')) {
        if (owned(el, article) && visible(el) && !el.closest(messageSelector))
          el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      }
    }
    await sleep(200);
  }
  async function digest(text) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  }
  function linkedContent(article) {
    let text = textFrom(article);
    // Preserve actual hrefs when Facebook displays only a label or shortened URL.
    const roots = includingRoot(article, messageSelector);
    const scopes = roots.length ? roots : [article];
    const seen = new Set();
    for (const scope of scopes) for (const anchor of scope.querySelectorAll('a[href]')) {
      if (!owned(anchor, article)) continue;
      try {
        let url = new URL(anchor.getAttribute('href'), location.href);
        if (['l.facebook.com', 'lm.facebook.com'].includes(url.hostname) && url.pathname === '/l.php') url = new URL(url.searchParams.get('u'));
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || SDRShared.isFacebook(url.hostname) || seen.has(url.href)) continue;
        seen.add(url.href);
        const label = clean(anchor.innerText || anchor.textContent);
        const context = clean(anchor.parentElement?.innerText || anchor.parentElement?.textContent).slice(0, 220);
        if (!text.includes(url.href)) text += '\n' + (context || label || 'Liên kết trong bài') + ': ' + url.href;
      } catch (_) { /* Ignore malformed links; never visit or fetch them. */ }
    }
    return text;
  }
  async function collect(found, sourceUrl) {
    for (const article of articles()) {
      const base = textFrom(article);
      if (base.length <= 30) continue;
      const content = linkedContent(article).slice(0, 20000);
      if (content.length <= 30) continue;
      const links = Array.from(article.querySelectorAll(linkSelector)).filter(el => owned(el, article));
      const permalink = links.map(el => SDRShared.facebookUrl(el.getAttribute('href'), true)).find(Boolean);
      const hash = await digest(content);
      const postUrl = permalink || sourceUrl.split('#')[0] + '#post-' + hash;
      // Content key deduplicates fallback -> hydrated permalink across scroll rounds.
      const previous = Array.from(found.entries()).find(([, p]) => p.content === content);
      if (previous && (!permalink || !previous[0].includes('#post-'))) continue;
      if (previous) found.delete(previous[0]);
      const old = found.get(postUrl);
      if (!old || content.length > old.content.length) found.set(postUrl, { post_url: postUrl, content, scraped_at: new Date().toISOString() });
      if (found.size >= 100) break;
    }
  }
  async function scan(scrolls) {
    if (!SDRShared.isFacebook(location.hostname)) throw new Error('Chỉ quét trên Facebook.');
    if (scanning) throw new Error('Tab này đang quét, hãy chờ hoàn tất.');
    scanning = true;
    try {
      const n = Number(scrolls);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error('Số lần cuộn phải từ 1 đến 50.');
      const found = new Map();
      const sourceUrl = SDRShared.facebookUrl(location.href.split('?')[0].split('#')[0]);
      await expand(); await revealLinks(); await collect(found, sourceUrl);
      for (let i = 0; i < n && found.size < 100; i++) {
        window.scrollBy({ top: Math.min(900, Math.max(400, window.innerHeight * .8)), behavior: 'smooth' });
        await sleep(800 + Math.floor(Math.random() * 701));
        await expand(); await revealLinks(); await collect(found, sourceUrl);
      }
      if (!found.size) throw new Error('Chưa nhận diện được nội dung bài. Mở mục Bài viết, giữ tab Facebook ở phía trước rồi thử lại. Chẩn đoán: ' + diagnostics());
      return { source_url: sourceUrl, posts: Array.from(found.values()) };
    } finally { scanning = false; }
  }
  chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
    if (msg?.type !== 'SDR_FACEBOOK_SCAN') return;
    scan(msg.scrolls ?? 10).then(data => respond({ ok: true, ...data }), error => respond({ ok: false, error: error.message }));
    return true;
  });
})();
