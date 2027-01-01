// Hiding is done by style.css; this script switches it on, marks what CSS cannot
// recognise and leaves the pages that are made of Shorts.
(() => {
  const { DEFAULTS } = DEBLOAT_SITES.youtube;
  const { shortsEscape, isShortsLabel, parseCount } = DebloatYouTube;
  const { liveFacts } = DebloatLive;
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

  // --- Left bar ---
  // YouTube has several (narrow, wide, old and new) with different elements, so they
  // are recognised by their links: a bar is what holds both "You" and the front page.
  const YOU = ['[href="/feed/you"]', '[aria-label="Vous"]', '[aria-label="You"]', '[title="Vous"]', '[title="You"]']
    .map((mark) => `a${mark}`).join();
  const HOME = 'a[href="/"]';
  const KEPT = `${HOME}, a[href="/feed/subscriptions"]`;
  const NOT_A_BAR = 'body, ytd-app, ytd-masthead, ytd-page-manager, ytd-popup-container';

  // The entry of the bar that holds this "You" link, or null if it is elsewhere.
  function barEntry(link) {
    for (let entry = link; entry.parentElement; entry = entry.parentElement) {
      if (entry.parentElement.matches(NOT_A_BAR)) return null;
      if (entry.parentElement.querySelector(HOME)) return entry;
    }
    return null;
  }

  function historyLink() {
    const link = document.createElement('a');
    link.className = 'debloat-history';
    link.href = '/feed/history';
    link.title = 'Historique';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', 'M3.5 4v5h5M4 8.7A9 9 0 1 1 3 12M12 7v5.3l3.5 2');
    svg.append(path);
    const label = document.createElement('span');
    label.textContent = 'Historique';
    const row = document.createElement('div');
    row.append(svg, label);
    link.append(row);
    // YouTube's own link changes page without reloading. Ours reloads.
    link.addEventListener('click', (event) => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const own = document.querySelector('ytd-guide-renderer a[href="/feed/history"]:not(.debloat-history)');
      if (!own) return;
      event.preventDefault();
      own.click();
    });
    return link;
  }

  function tidyBars() {
    for (const you of document.querySelectorAll(YOU)) {
      const entry = barEntry(you);
      if (!entry) continue;
      const bar = entry.parentElement;
      let history = bar.querySelector(':scope > .debloat-history');
      if (!history) history = historyLink();
      if (history.nextElementSibling !== entry) entry.before(history);
      history.toggleAttribute('data-active', location.pathname === '/feed/history');
      // The older narrow bar has its labels under the icons.
      const home = [...bar.children].find((child) => child.querySelector(HOME));
      history.toggleAttribute('data-tall', home.offsetHeight > 60 && home.offsetWidth < 120);
      for (const child of bar.children) {
        if (child === history) continue;
        const extra = !child.querySelector(KEPT) && !child.matches('tp-yt-iron-dropdown')
          && Boolean(child.querySelector('a, button, tp-yt-paper-item, [role="button"]'));
        if (extra !== child.hasAttribute('data-debloat-extra')) child.toggleAttribute('data-debloat-extra', extra);
      }
    }
  }

  // --- Viewers and duration of a live stream ---
  // YouTube shows them in the description, which is hidden. The start comes from the
  // player, as the page only gives a day or a rounded age, in the user's language.
  let liveStart = { id: null, at: '' };

  // { id, startedAt } of the stream being played, or null for anything else.
  function currentLive() {
    try {
      const player = document.querySelector('#movie_player')?.wrappedJSObject;
      const { video_id: id, isLive } = player.getVideoData();
      if (!id || !isLive) return null;
      if (liveStart.id !== id || !liveStart.at) {
        const response = player.getPlayerResponse();
        const same = response?.videoDetails?.videoId === id;
        const details = same && response.microformat?.playerMicroformatRenderer?.liveBroadcastDetails;
        liveStart = { id, at: String(details?.startTimestamp || '') };
      }
      return { id, startedAt: liveStart.at };
    } catch { // No player yet, or YouTube changed it.
      return null;
    }
  }

  function showLiveFacts() {
    const page = document.querySelector('ytd-watch-metadata');
    let line = document.querySelector('.debloat-live-facts');
    const live = page && settings['yt-description'] ? currentLive() : null;
    // After a change of video, the page shows the previous one for a moment.
    const shown = page?.getAttribute('video-id');
    const count = live && (!shown || shown === live.id)
      ? parseCount(page.querySelector('ytd-watch-info-text #view-count')?.getAttribute('aria-label')) : null;
    const text = live ? liveFacts(count, live.startedAt) : '';
    const above = page?.querySelector('#top-row');
    if (!text || !above) {
      line?.remove();
      return;
    }
    if (!line) {
      line = document.createElement('div');
      line.className = 'debloat-live-facts';
    }
    if (line.textContent !== text) line.textContent = text;
    if (above.nextElementSibling !== line) above.after(line);
  }

  function isPlayer() {
    return /^\/shorts(\/|$)/.test(location.pathname);
  }

  function update() {
    root.dataset.debloat = Object.keys(DEFAULTS).filter((key) => settings[key]).join(' ');
    root.dataset.debloatPage = isPlayer() ? 'shorts' : 'other';
    if (settings['yt-sidebar']) tidyBars();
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
    clearInterval(liveTimer);
    document.querySelector('.debloat-live-facts')?.remove();
    observer.disconnect();
    document.removeEventListener('play', onPlay, true);
    window.removeEventListener('click', onClick, true);
    document.removeEventListener('yt-navigate-start', onNavigate);
    window.removeEventListener('popstate', onNavigate);
  }, { once: true });

  const liveTimer = setInterval(showLiveFacts, 1000);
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
