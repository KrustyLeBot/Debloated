// Hiding is done by twoins.css; this script publishes which rules are active on
// <html>, and adds the "Diffusions récentes" shelf below the video.
(() => {
  const { parsePage, formatDuration, formatAge, formatViews } = TwoinsLib;
  const root = document.documentElement;

  // Public client id of the Twitch website. Requests carry no account token.
  const CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';
  const MAX_VIDEOS = 12;
  const VIDEO_FIELDS = `login displayName videos(first: ${MAX_VIDEOS + 1}, type: ARCHIVE, sort: TIME) {
    edges { node { id title status publishedAt lengthSeconds viewCount
      previewThumbnailURL(width: 640, height: 360) game { displayName } } } }`;
  const QUERIES = {
    channel: `query($key: String!) { user(login: $key) { ${VIDEO_FIELDS} } }`,
    video: `query($key: ID!) { video(id: $key) { owner { ${VIDEO_FIELDS} } } }`,
  };

  let options = { ...TWOINS_DEFAULTS };
  let pageKey = null;
  let shelf = null;

  function publish() {
    const page = parsePage(location.pathname);
    root.dataset.twoins = Object.keys(options).filter((k) => options[k]).join(' ');
    root.dataset.twoinsPage = page ? page.type : 'other';
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  async function fetchVideos(page) {
    const response = await fetch('https://gql.twitch.tv/gql', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Client-Id': CLIENT_ID },
      body: JSON.stringify({ query: QUERIES[page.type], variables: { key: page.login || page.id } }),
    });
    if (!response.ok) throw new Error(`Twitch answered ${response.status}`);
    const { data } = await response.json();
    const user = page.type === 'channel' ? data?.user : data?.video?.owner;
    if (!user?.videos) throw new Error('Unexpected answer from Twitch');
    return {
      login: user.login,
      videos: user.videos.edges.map((e) => e.node).filter((v) => v.id !== page.id).slice(0, MAX_VIDEOS),
    };
  }

  function card(video) {
    const link = el('a', 'twoins-card');
    link.href = `/videos/${video.id}`;
    link.title = video.title || '';
    const thumb = el('div', 'twoins-thumb');
    if (video.previewThumbnailURL) {
      const img = el('img');
      img.src = video.previewThumbnailURL;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => img.remove());
      thumb.append(img);
    }
    thumb.append(
      el('span', 'twoins-badge twoins-duration', formatDuration(video.lengthSeconds || 0)),
      el('span', 'twoins-badge twoins-views', formatViews(video.viewCount || 0)),
      el('span', 'twoins-badge twoins-age', video.status === 'RECORDING' ? 'en cours' : formatAge(video.publishedAt)),
    );
    link.append(thumb, el('div', 'twoins-title', video.title || 'Sans titre'));
    if (video.game) link.append(el('div', 'twoins-game', video.game.displayName));
    return link;
  }

  async function loadShelf(page) {
    const section = el('section');
    section.id = 'twoins-shelf';
    shelf = section;
    const header = el('div', 'twoins-header');
    header.append(el('h2', '', 'Diffusions récentes'));
    const status = el('p', 'twoins-status', 'Chargement…');
    section.append(header, status);
    try {
      const { login, videos } = await fetchVideos(page);
      if (shelf !== section) return; // The user moved to another page meanwhile.
      if (videos.length) {
        const all = el('a', '', 'Tout afficher');
        all.href = `/${login}/videos?filter=archives&sort=time`;
        header.append(all);
        const grid = el('div', 'twoins-grid');
        grid.append(...videos.map(card));
        status.replaceWith(grid);
      } else {
        status.textContent = 'Aucune diffusion récente.';
      }
      // Only now may the CSS hide Twitch's own shelves: if loading fails they stay.
      root.dataset.twoinsShelf = 'ready';
    } catch (error) {
      if (shelf !== section) return;
      console.warn('[Twoins]', error);
      const retry = el('button', 'twoins-retry', 'Réessayer');
      retry.type = 'button';
      retry.addEventListener('click', () => { pageKey = null; tick(); });
      status.textContent = 'Impossible de charger les diffusions récentes. ';
      status.append(retry);
    }
  }

  // Twitch changes page without reloading and rebuilds its DOM at will, so
  // compare the page with what we want at a slow, cheap pace.
  function tick() {
    publish();
    const page = options.shelf ? parsePage(location.pathname) : null;
    const key = page && `${page.type}:${page.login || page.id}`;
    if (key !== pageKey) {
      pageKey = key;
      shelf?.remove();
      shelf = null;
      delete root.dataset.twoinsShelf;
      if (page) loadShelf(page);
    }
    if (!shelf) return;
    const parent = document.querySelector('.channel-root .channel-info-content');
    // Twitch may add its own blocks later: ours must stay last, below the name.
    if (parent && parent.lastElementChild !== shelf) parent.append(shelf);
  }

  // Alt+X opens the clip editor even when its button is hidden.
  window.addEventListener('keydown', (event) => {
    if (options.clips && event.altKey && event.code === 'KeyX') event.stopImmediatePropagation();
  }, true);

  browser.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key in TWOINS_DEFAULTS) options[key] = newValue ?? TWOINS_DEFAULTS[key];
    }
    tick();
  });

  publish(); // Defaults first, so that nothing flashes while settings load.
  browser.storage.local.get(TWOINS_DEFAULTS).then((stored) => {
    options = stored;
    tick();
    setInterval(tick, 500);
  });
})();
