// Hiding is done by style.css; this script switches it on, marks what CSS cannot
// recognise and leaves the pages that are made of Shorts.
(() => {
  const { DEFAULTS } = DEBLOAT_SITES.youtube;
  const { shortsEscape, isShortsLabel } = DebloatYouTube;
  const root = document.documentElement;
  const LABELLED = 'yt-chip-cloud-chip-renderer, ytm-chip-cloud-chip-renderer, yt-tab-shape';

  let settings = { ...DEFAULTS };
  let ready = false; // The stored choice is known.
  let leaving = false;
  let scheduled = false;
  let stopped = false;

  function markLabels() {
    for (const node of document.querySelectorAll(LABELLED)) {
      // YouTube reuses these elements for other labels, hence the removal too.
      const marked = isShortsLabel(node.textContent);
      if (marked !== node.hasAttribute('data-debloat-shorts')) node.toggleAttribute('data-debloat-shorts', marked);
    }
  }

  function isPlayer() {
    return /^\/shorts(\/|$)/.test(location.pathname);
  }

  function update() {
    root.dataset.debloat = Object.keys(DEFAULTS).filter((key) => settings[key]).join(' ');
    root.dataset.debloatPage = isPlayer() ? 'shorts' : 'other';
    if (!settings.shorts) return;
    const escape = shortsEscape(location.pathname);
    if (escape && ready && !leaving) {
      leaving = true;
      silence();
      // replace: the back button must not lead to the Short again.
      location.replace(escape);
    } else if (!escape) {
      leaving = false;
    }
    markLabels();
  }

  function silence() {
    for (const video of document.querySelectorAll('video')) video.pause();
  }

  function onPlay({ target }) {
    if (settings.shorts && isPlayer()) target.pause();
  }

  // Links to a Short in a comment or a description: following one would only
  // lose the current video.
  function onClick(event) {
    const link = event.target.closest?.('a[href]');
    if (!settings.shorts || !link || !/(^|\.)youtube\.com$/.test(link.hostname)) return;
    if (!/^\/shorts(\/|$)/.test(link.pathname)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // YouTube changes page without reloading, and always changes its DOM with it.
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      if (!stopped) update();
    }, 100);
  });

  function onNavigate() {
    update();
  }

  // When the extension updates, the old version keeps running in open tabs.
  const TAKEOVER = 'debloated-youtube-takeover';
  document.dispatchEvent(new Event(TAKEOVER));
  document.addEventListener(TAKEOVER, () => {
    stopped = true;
    observer.disconnect();
    document.removeEventListener('play', onPlay, true);
    window.removeEventListener('click', onClick, true);
    document.removeEventListener('yt-navigate-start', onNavigate);
    window.removeEventListener('popstate', onNavigate);
  }, { once: true });

  document.addEventListener('play', onPlay, true);
  window.addEventListener('click', onClick, true);
  document.addEventListener('yt-navigate-start', onNavigate);
  window.addEventListener('popstate', onNavigate);
  observer.observe(root, { childList: true, subtree: true });

  browser.storage.onChanged.addListener((changes) => {
    if (stopped) return;
    for (const key of Object.keys(DEFAULTS)) {
      if (changes[key]) settings[key] = changes[key].newValue ?? DEFAULTS[key];
    }
    update();
  });

  update(); // Defaults first, so that nothing flashes.
  browser.storage.local.get(DEFAULTS).then((stored) => {
    if (stopped) return;
    settings = stored;
    ready = true;
    update();
  });
})();
