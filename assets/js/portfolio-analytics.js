/* Cookieless, production-only analytics. Never send custom personal data. */
(() => {
  'use strict';
  const domains = new Set(['seanmadanu.com', 'www.seanmadanu.com']);
  const selfTest = new URLSearchParams(location.search).get('screen_test') === '1';
  if (domains.has(location.hostname) && !window.__screenClock &&
      (selfTest || !document.querySelector('script[src^="https://srm-stats.vercel.app/t.js"]'))) {
    const clock = document.createElement('script');
    clock.src = 'https://srm-stats.vercel.app/t.js?v=screen2';
    clock.referrerPolicy = 'no-referrer';
    document.head.append(clock);
  }
  const campaigns = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']);
  function cleanUrl(value, referrer = false) {
    if (!value || typeof value !== 'string') return value;
    try {
      const url = new URL(value, location.origin);
      if (referrer) return url.origin;
      const safe = new URLSearchParams();
      for (const [key, val] of url.searchParams) {
        if (campaigns.has(key) && /^[a-zA-Z0-9_.-]{1,80}$/.test(val)) safe.append(key, val);
      }
      url.search = safe.toString();
      url.hash = '';
      return /^[a-z]+:\/\//i.test(value) ? url.href : url.pathname + url.search;
    } catch { return ''; }
  }
  window.portfolioAnalyticsBeforeSend = (type, payload) => {
    if (selfTest || !domains.has(location.hostname)) return false;
    return { ...payload, url: cleanUrl(payload.url), referrer: cleanUrl(payload.referrer, true) };
  };
  function track(name) {
    if (selfTest || !domains.has(location.hostname)) return;
    try {
      const result = window.umami?.track(name);
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch { /* Analytics must never interrupt navigation. */ }
  }
  window.portfolioAnalytics = { track };
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link) return;
    const href = link.getAttribute('href') || '';
    const download = link.getAttribute('download') || '';
    const label = download || href.slice(0, 250);
    if (/resume|r[eé]sum[eé]/i.test(label) && /\.pdf(?:$|[?#])/i.test(label)) {
      track(link.hasAttribute('download') ? 'resume_download' : 'resume_view');
    } else if (/cover[ _-]*letter/i.test(label) && /\.pdf(?:$|[?#])/i.test(label)) {
      track(link.hasAttribute('download') ? 'cover_letter_download' : 'cover_letter_view');
    } else {
      try {
        const host = new URL(href, location.href).hostname;
        if (host === 'github.com') track('github_click');
        else if (host === 'linkedin.com' || host === 'www.linkedin.com') track('linkedin_click');
      } catch { /* Non-web links do not need tracking. */ }
    }
  }, true);
})();
