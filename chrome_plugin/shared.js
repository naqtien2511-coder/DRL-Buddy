/* Shared URL rules. No cookies, credentials or remote code. */
(function (root) {
  'use strict';
  const isFacebook = host => host === 'facebook.com' || host.endsWith('.facebook.com');
  function facebookUrl(raw, requirePost = false) {
    try {
      let u = new URL(raw, 'https://www.facebook.com/');
      if (['l.facebook.com', 'lm.facebook.com'].includes(u.hostname)) return null;
      if (!isFacebook(u.hostname) || !['https:', 'http:'].includes(u.protocol) || u.username || u.password || (u.port && !['80', '443'].includes(u.port))) return null;
      const fallback = /^post-[a-f0-9]{64}$/.test(u.hash.slice(1));
      const photo = u.searchParams.get('fbid');
      if (requirePost && !(/\/(posts|permalink|videos|photo)\/[^/]+/.test(u.pathname) || photo || (u.searchParams.get('story_fbid') && u.searchParams.get('id')) || fallback)) return null;
      const clean = new URL('https://www.facebook.com' + u.pathname.replace(/\/{2,}/g, '/').replace(/\/$/, ''));
      if (u.searchParams.get('story_fbid') && u.searchParams.get('id')) {
        clean.pathname = '/permalink.php';
        clean.searchParams.set('story_fbid', u.searchParams.get('story_fbid'));
        if (u.searchParams.get('id')) clean.searchParams.set('id', u.searchParams.get('id'));
      }
      if (photo) clean.searchParams.set('fbid', photo);
      if (fallback) clean.hash = u.hash;
      return clean.href;
    } catch (_) { return null; }
  }
  function webUrl(raw) {
    const u = new URL(String(raw).trim());
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw new Error('URL Web phải là http(s), không chứa tài khoản/mật khẩu.');
    if (u.pathname !== '/' || u.search || u.hash) throw new Error('Chỉ nhập địa chỉ gốc của Web, ví dụ https://drl.example.com.');
    return u.origin;
  }
  const api = { isFacebook, facebookUrl, webUrl };
  root.SDRShared = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
