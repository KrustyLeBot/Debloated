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

  return { shortsEscape, isShortsLabel };
})();

if (typeof module !== 'undefined') module.exports = DebloatYouTube;
