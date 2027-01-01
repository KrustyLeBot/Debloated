// Pure helpers, shared by the content script and the Node tests.
const DebloatYouTube = (() => {
  // Where to go instead of a page made of Shorts, or null for any other page.
  // The player leads to the front page, the Shorts tab of a channel to the channel.
  function shortsEscape(pathname) {
    if (/^\/shorts(\/|$)/.test(pathname)) return '/';
    const tab = pathname.match(/^(\/(?:@[^/]+|(?:channel|c|user)\/[^/]+))\/shorts\/?$/);
    return tab ? tab[1] : null;
  }

  // Filter chips and channel tabs carry nothing but their name.
  const isShortsLabel = (text) => /^shorts$/i.test((text || '').trim());

  // "8,039 watching now" or "8 039 spectateurs": 8039. Null for a rounded number.
  function parseCount(label) {
    const number = (label || '').trim().match(/^(\d{1,3}(?:[\s.,]\d{3})+|\d+)(?=\s+(?!(?:k|m|md)\s)\S)/i);
    return number ? Number(number[1].replace(/\D/g, '')) : null;
  }

  return { shortsEscape, isShortsLabel, parseCount };
})();

if (typeof module !== 'undefined') module.exports = DebloatYouTube;
