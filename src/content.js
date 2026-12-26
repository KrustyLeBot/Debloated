// Hiding is done by debloated-twitch.css; this script publishes which rules are
// active on <html> and adds what Twitch lacks: the streamer in the top bar, then
// the recent broadcasts and the followed channels below the video.
(() => {
  const { parsePage, formatLength, formatAge, formatViewers, watchState } = DebloatLib;
  const root = document.documentElement;

  // Public client id of the Twitch website. Requests carry no account token,
  // except the ones that read the watch progress and the followed channels.
  const CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';
  const MAX_VIDEOS = 24;
  const MAX_FOLLOWED = 400;
  const FOLLOWED_PAGE = 100; // Twitch's limit for one query.
  const REFRESH_MS = 60000;
  const LIST_REFRESH_MS = 10 * 60000;

  const STREAMER = `login displayName profileImageURL(width: 70) primaryColorHex stream { id }
    videos(first: ${MAX_VIDEOS + 1}, type: ARCHIVE, sort: TIME) {
      edges { node { id title status publishedAt lengthSeconds
        previewThumbnailURL(width: 440, height: 248) } } }`;
  const FOLLOWED = `login displayName profileImageURL(width: 70) lastBroadcast { startedAt }
    stream { title viewersCount previewImageURL(width: 640, height: 360) game { displayName } }`;
  const QUERIES = {
    channel: `query($key: String!) { user(login: $key) { ${STREAMER} } }`,
    video: `query($key: ID!) { video(id: $key) { owner { ${STREAMER} } } }`,
    progress: `query($login: String!) { user(login: $login) {
      videos(first: ${MAX_VIDEOS + 1}, type: ARCHIVE, sort: TIME) {
        edges { node { id self { viewingHistory { position } } } } } } }`,
    resume: `query($first: Int!) { currentUser { viewedVideos(first: $first) {
      edges { history { position } node { id title status publishedAt lengthSeconds
        previewThumbnailURL(width: 440, height: 248)
        owner { displayName profileImageURL(width: 70) } } } } } }`,
    live: `query($login: String!) { user(login: $login) { stream { id } } }`,
    followed: `query($logins: [String!]!) { users(logins: $logins) { ${FOLLOWED} } }`,
    follows: `query($after: Cursor) { currentUser { follows(first: ${FOLLOWED_PAGE}, after: $after) {
      pageInfo { hasNextPage } edges { cursor node { login } } } } }`,
    followedLive: `query { currentUser { followedLiveUsers(first: ${FOLLOWED_PAGE}) {
      edges { node { login } } } } }`,
  };

  let settings = { ...DEBLOAT_DEFAULTS };
  let options = settings; // What applies now: nothing when the extension is switched off.
  let pageKey = null;
  let view = null; // Our elements for the current page: { header, body, broadcasts, following }.
  // Followed channels: their logins, then what is shown of them.
  const followed = {
    logins: [], users: [], at: 0, listAt: 0, busy: false, dirty: false, cacheRead: false, saved: '', error: '',
  };
  let expandClicks = 0;

  function publish(page) {
    root.dataset.debloat = Object.keys(options).filter((k) => options[k]).join(' ');
    root.dataset.debloatPage = page ? page.type : 'other';
  }

  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  }

  function link(className, href, ...children) {
    const node = el('a', className, ...children);
    node.href = href;
    return node;
  }

  function image(src) {
    const node = el('img');
    node.src = src;
    node.alt = '';
    node.loading = 'lazy';
    node.addEventListener('error', () => node.remove());
    return node;
  }

  async function query(name, variables, token) {
    const response = await fetch('https://gql.twitch.tv/gql', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Client-Id': CLIENT_ID, ...(token && { Authorization: `OAuth ${token}` }) },
      body: JSON.stringify({ query: QUERIES[name], variables }),
    });
    if (!response.ok) throw new Error(`Twitch a répondu ${response.status}`);
    const { data, errors } = await response.json();
    // Twitch may answer with an error and a result where only a part is missing:
    // the caller decides whether that part matters.
    const problem = errors?.[0]?.message;
    if (!data) throw new Error(problem || 'réponse de Twitch inattendue');
    return problem ? { ...data, problem } : data;
  }

  function thumbnail(src, ...overlays) {
    const node = el('div', 'debloat-thumb');
    if (src) node.append(image(src));
    node.append(el('div', 'debloat-shade'), ...overlays);
    return node;
  }

  // What matters is when it was, how long it is and whether it was started.
  function videoCard(video) {
    const node = link('debloat-card', `/videos/${video.id}`,
      thumbnail(video.previewThumbnailURL,
        el('span', 'debloat-state'),
        el('div', 'debloat-facts',
          el('strong', '', video.status === 'RECORDING' ? 'en cours' : formatAge(video.publishedAt)),
          el('span', '', formatLength(video.lengthSeconds || 0))),
        el('div', 'debloat-bar')),
      el('div', 'debloat-title', video.title || 'Sans titre'));
    node.title = video.title || '';
    return node;
  }

  function carousel(cards) {
    const track = el('div', 'debloat-track', ...cards);
    const arrow = (direction, label, text) => {
      const button = el('button', `debloat-arrow debloat-${direction < 0 ? 'previous' : 'next'}`, text);
      button.type = 'button';
      button.setAttribute('aria-label', label);
      button.addEventListener('click', () => {
        track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
      });
      return button;
    };
    const previous = arrow(-1, 'Diffusions plus récentes', '‹');
    const next = arrow(1, 'Diffusions plus anciennes', '›');
    const update = () => {
      previous.hidden = track.scrollLeft < 5;
      next.hidden = track.scrollLeft + track.clientWidth > track.scrollWidth - 5;
    };
    track.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(track);
    return el('div', 'debloat-carousel', track, previous, next);
  }

  // --- Streamer and recent broadcasts ---

  function showStreamer(header, user) {
    const subscribe = link('debloat-subscribe', `/subs/${user.login}`, "S'abonner");
    subscribe.target = '_blank'; // Keep the video playing.
    const follow = el('button', 'debloat-follow', 'Suivre');
    follow.type = 'button';
    follow.hidden = true;
    follow.addEventListener('click', () => nativeFollowButton()?.click());
    header.replaceChildren(
      el('div', 'debloat-pill',
        link('debloat-name', `/${user.login}`, image(user.profileImageURL), user.displayName,
          el('span', 'debloat-live-label', 'LIVE')),
        subscribe),
      follow,
    );
    header.dataset.login = user.login;
    setLive(header, user);
  }

  function setLive(header, user) {
    header.classList.toggle('debloat-is-live', Boolean(user?.stream));
    header.dataset.checked = Date.now();
  }

  // A stream can start or end while the page stays open.
  async function refreshLive({ header }) {
    const { login, checked } = header.dataset;
    if (!login || document.hidden || Date.now() - checked < REFRESH_MS) return;
    header.dataset.checked = Date.now();
    try {
      setLive(header, (await query('live', { login })).user);
    } catch (error) {
      console.warn('[Debloated Twitch]', error);
    }
  }

  // Twitch only renders this button on channels that are not followed yet.
  function nativeFollowButton() {
    return document.querySelector('.channel-info-content [data-a-target="follow-button"]');
  }

  async function loadStreamer(page, { header, broadcasts }) {
    const title = el('div', 'debloat-heading', el('h2', '', 'Diffusions récentes'));
    const status = el('p', 'debloat-status', 'Chargement…');
    broadcasts.replaceChildren(title, status);
    try {
      const data = await query(page.type, { key: page.login || page.id });
      const user = page.type === 'channel' ? data.user : data.video?.owner;
      if (!user) throw new Error('chaîne introuvable');
      showStreamer(header, user);
      // The streamer's own colour tints the page.
      if (/^[\da-f]{6}$/i.test(user.primaryColorHex || '')) {
        root.style.setProperty('--debloat-accent', `#${user.primaryColorHex}`);
      } else {
        root.style.removeProperty('--debloat-accent');
      }
      const videos = (user.videos?.edges || []).map((e) => e.node)
        .filter((v) => v.id !== page.id).slice(0, MAX_VIDEOS);
      if (videos.length) {
        title.append(link('', `/${user.login}/videos?filter=archives&sort=time`, 'Tout afficher'));
        const cards = videos.map(videoCard);
        status.replaceWith(carousel(cards));
        showProgress(user.login, videos, cards);
      } else {
        status.textContent = 'Aucune diffusion récente.';
      }
    } catch (error) {
      const retry = el('button', 'debloat-retry', 'Réessayer');
      retry.type = 'button';
      retry.addEventListener('click', () => loadStreamer(page, { header, broadcasts }));
      status.replaceChildren(`Impossible de charger les diffusions récentes (${error.message}). `, retry);
    }
  }

  // --- Watch progress ---

  function accountToken() {
    return options.progress && document.cookie.match(/(?:^|; )auth-token=([^;]+)/)?.[1];
  }

  function markWatched(node, video, position) {
    const { state, ratio, text } = watchState(position, video.lengthSeconds);
    node.dataset.state = state;
    node.querySelector('.debloat-state').textContent = text;
    node.querySelector('.debloat-bar').style.width = `${ratio * 100}%`;
  }

  // Positions in seconds by video id. The account knows what was watched on any
  // device; Twitch also keeps the positions of this browser in localStorage.
  async function watchPositions(login, ids) {
    const token = accountToken();
    if (token) {
      try {
        const { user } = await query('progress', { login }, token);
        return Object.fromEntries(user.videos.edges
          .map(({ node }) => [node.id, node.self?.viewingHistory?.position]));
      } catch (error) {
        console.warn('[Debloated Twitch]', error);
      }
    }
    try {
      const local = JSON.parse(localStorage.getItem('vodResumeTimes')) || {};
      return Object.fromEntries(ids.map((id) => [id, local[`v${id}`]]));
    } catch {
      return {};
    }
  }

  async function showProgress(login, videos, cards) {
    const positions = await watchPositions(login, videos.map((v) => v.id));
    videos.forEach((video, i) => {
      markWatched(cards[i], video, positions[video.id]);
    });
  }

  // --- "Regarder la suite" ---

  // Videos started but not finished, last watched first, on any channel.
  async function loadResume(section) {
    const token = accountToken();
    if (!token) return;
    const heading = el('div', 'debloat-heading', el('h2', '', 'Regarder la suite'));
    const status = el('p', 'debloat-status', 'Chargement…');
    section.replaceChildren(heading, status);
    try {
      const { currentUser, problem } = await query('resume', { first: 50 }, token);
      if (!currentUser?.viewedVideos) throw new Error(problem || 'historique indisponible');
      const cards = currentUser.viewedVideos.edges
        .filter(({ node, history }) => node
          && watchState(history?.position, node.lengthSeconds).state === 'started')
        .slice(0, MAX_VIDEOS)
        .map(({ node, history }) => {
          const item = videoCard(node);
          if (node.owner) {
            item.append(el('div', 'debloat-owner', image(node.owner.profileImageURL), node.owner.displayName));
          }
          markWatched(item, node, history.position);
          return item;
        });
      if (cards.length) status.replaceWith(carousel(cards));
      else status.textContent = 'Aucune vidéo en cours.';
    } catch (error) {
      const retry = el('button', 'debloat-retry', 'Réessayer');
      retry.type = 'button';
      retry.addEventListener('click', () => loadResume(section));
      status.replaceChildren(`Impossible de charger tes vidéos en cours (${error.message}). `, retry);
    }
  }

  // --- Followed channels ---

  // The logins come from the account, or else from Twitch's own left column,
  // hidden but still alive; it only marks followed channels when it is unfolded.
  // The last known ones are kept, to show the channels at once on the next visit.
  function followedLinks() {
    return [...document.querySelectorAll('.side-nav a[data-test-selector="followed-channel"]')];
  }

  const loginOf = (a) => new URL(a.href).pathname.split('/')[1].toLowerCase();

  // Followed channels open like a click in Twitch's column: no page reload.
  function openLikeTwitch(event) {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = loginOf(event.currentTarget);
    const native = [...document.querySelectorAll('.side-nav a[href]')].find((a) => loginOf(a) === target);
    if (!native) return;
    event.preventDefault();
    native.click();
    document.querySelector('.root-scrollable')?.scrollTo(0, 0);
  }

  function renderFollowed() {
    if (!view) return;
    const live = followed.users.filter((u) => u.stream);
    const offline = followed.users.filter((u) => !u.stream);
    const cards = live.map(({ login, displayName, profileImageURL, stream }) => link('debloat-card', `/${login}`,
      thumbnail(stream.previewImageURL,
        el('span', 'debloat-viewers', formatViewers(stream.viewersCount || 0)),
        el('div', 'debloat-who', image(profileImageURL),
          el('div', '', el('strong', '', displayName), el('span', '', stream.game?.displayName || ''))))));
    const chips = offline.map((u) => link('debloat-chip', `/${u.login}`, image(u.profileImageURL), u.displayName));
    for (const node of [...cards, ...chips]) node.addEventListener('click', openLikeTwitch);
    const heading = (text) => el('div', 'debloat-heading', el('h2', '', text));
    const liveGrid = el('div', 'debloat-live', ...cards);
    const offlineList = el('div', 'debloat-chips', ...chips);
    // The error stays readable on the page: a phone has no console.
    let note = followed.error && `Liste de tes chaînes suivies incomplète (${followed.error}).`;
    if (!note && !followed.users.length) note = 'Chargement…';
    const notes = note ? [el('p', 'debloat-status', note)] : [];
    if (view.live) { // Home page: "Regarder la suite" sits between the two.
      const nobody = followed.users.length ? 'Aucune de tes chaînes n’est en live.' : note;
      view.live.replaceChildren(heading('En live'),
        cards.length ? liveGrid : el('p', 'debloat-status', nobody));
      view.following.replaceChildren(...(chips.length ? [heading('Chaînes hors ligne'), offlineList] : []),
        ...(followed.users.length ? notes : []));
    } else {
      view.following.replaceChildren(heading('Chaînes suivies'),
        ...(cards.length ? [liveGrid] : []), ...(chips.length ? [offlineList] : []), ...notes);
    }
  }

  async function followsOfAccount(token) {
    const logins = [];
    let after = null;
    while (logins.length < MAX_FOLLOWED) {
      const { currentUser, problem } = await query('follows', { after }, token);
      if (!currentUser?.follows) throw new Error(problem || 'compte non reconnu');
      const { edges, pageInfo } = currentUser.follows;
      logins.push(...edges.map((edge) => edge.node?.login).filter(Boolean));
      if (!pageInfo.hasNextPage || !edges.length) break;
      after = edges[edges.length - 1].cursor;
    }
    return logins;
  }

  async function liveOfAccount(token) {
    const { currentUser } = await query('followedLive', {}, token);
    return (currentUser?.followedLiveUsers?.edges || []).map((edge) => edge.node?.login).filter(Boolean);
  }

  function addLogins(logins) {
    const all = [...new Set([...followed.logins, ...logins])].slice(0, MAX_FOLLOWED);
    if (all.length > followed.logins.length) followed.dirty = true;
    followed.logins = all;
  }

  // Anonymous, and one request per hundred channels.
  async function loadFollowedDetails() {
    const { logins } = followed;
    followed.dirty = false;
    if (!logins.length) return;
    const batches = [];
    for (let i = 0; i < logins.length; i += FOLLOWED_PAGE) {
      batches.push(query('followed', { logins: logins.slice(i, i + FOLLOWED_PAGE) }));
    }
    const users = (await Promise.all(batches)).flatMap((data) => data.users || []).filter(Boolean);
    // Live channels by viewers, then the ones that streamed last.
    const lastSeen = (user) => Date.parse(user.lastBroadcast?.startedAt) || 0;
    followed.users = users.sort((a, b) =>
      (b.stream?.viewersCount ?? -1) - (a.stream?.viewersCount ?? -1) || lastSeen(b) - lastSeen(a));
    renderFollowed();
  }

  async function loadFollowedList(token) {
    const [list, live] = await Promise.allSettled([followsOfAccount(token), liveOfAccount(token)]);
    if (list.status === 'fulfilled') {
      followed.logins = list.value;
      followed.error = '';
    } else {
      followed.error = list.reason.message;
      if (live.status === 'fulfilled') addLogins(live.value);
    }
  }

  // Unfolds the column, then its "Afficher plus", one step at each call.
  function columnLogins() {
    const links = followedLinks();
    const more = links.length
      ? links[0].closest('.side-nav-section')?.querySelector('[data-test-selector="ShowMore"]')
      : document.querySelector('.side-nav--collapsed [data-a-target="side-nav-arrow"]');
    if (more && links.length < MAX_FOLLOWED && expandClicks < 80) {
      expandClicks += 1;
      more.click();
    }
    return [...new Set(links.map(loginOf))].slice(0, MAX_FOLLOWED);
  }

  async function refreshFollowed() {
    const token = accountToken();
    if (!followed.cacheRead) {
      followed.cacheRead = true;
      const { followedLogins } = await browser.storage.local.get({ followedLogins: [] });
      addLogins(followedLogins);
      followed.saved = followedLogins.join();
    }
    const listDue = token && Date.now() - followed.listAt > LIST_REFRESH_MS;
    if (!token) followed.error = followed.logins.length ? '' : 'compte Twitch non détecté';
    if (listDue) followed.listAt = Date.now();
    const known = followed.logins.join();
    // What is known is shown while the account is asked for the current list.
    await Promise.all([loadFollowedDetails(), listDue && loadFollowedList(token)]);
    if (followed.logins.join() !== known) await loadFollowedDetails();
    if (followed.logins.join() !== followed.saved) {
      followed.saved = followed.logins.join();
      await browser.storage.local.set({ followedLogins: followed.logins });
    }
  }

  async function updateFollowed() {
    if (followed.error || !accountToken()) addLogins(columnLogins());
    const stale = Date.now() - followed.at > REFRESH_MS && !(document.hidden && followed.at);
    if (followed.busy || !(followed.dirty || stale)) return;
    followed.busy = true;
    followed.at = Date.now();
    try {
      await refreshFollowed();
    } catch (error) { // Tried again at the next refresh.
      console.warn('[Debloated Twitch]', error);
      followed.error = error.message;
    }
    followed.busy = false;
    renderFollowed();
  }

  // --- Page tracking ---

  function removeView() {
    view?.header?.remove();
    view?.body.remove();
    view = null;
  }

  function createHome() {
    const live = el('section');
    const resume = el('section');
    const following = el('section');
    const body = el('div', '', live, resume, following);
    body.id = 'debloat-page';
    view = { body, live, following };
    root.style.removeProperty('--debloat-accent');
    renderFollowed();
    loadResume(resume);
  }

  function createView(page) {
    if (page.type === 'home') {
      createHome();
      return;
    }
    const header = el('div');
    header.id = 'debloat-streamer';
    const broadcasts = el('section');
    const following = el('section');
    const body = el('div', '', broadcasts, following);
    body.id = 'debloat-page';
    view = { header, body, broadcasts, following };
    loadStreamer(page, view);
    if (options.following) renderFollowed();
  }

  // Twitch may add its own blocks later: ours must stay last.
  function keepLast(parent, node) {
    if (parent && parent.lastElementChild !== node) parent.append(node);
  }

  // Videos that Twitch starts by itself where the CSS hides them: the front page
  // carousel, and the last broadcast of an offline channel, which would then be
  // marked as started.
  function isHiddenPreview(video) {
    const { debloatPage } = root.dataset;
    if (options.home && debloatPage === 'home') return Boolean(video.closest('.front-page-carousel'));
    return Boolean(options.page && debloatPage === 'channel'
      && document.querySelector('.home-offline-hero') && video.closest('.persistent-player'));
  }

  function stopPreviews() {
    for (const video of document.querySelectorAll('video')) {
      if (!video.paused && isHiddenPreview(video)) video.pause();
    }
  }

  function onPlay({ target }) {
    if (isHiddenPreview(target)) target.pause();
  }
  document.addEventListener('play', onPlay, true);

  // --- On/off switch, in Twitch's top bar ---

  const powerSwitch = el('button', '', el('span'));
  powerSwitch.id = 'debloat-switch';
  powerSwitch.type = 'button';
  powerSwitch.setAttribute('role', 'switch');
  powerSwitch.setAttribute('aria-label', 'Debloated Twitch');
  powerSwitch.addEventListener('click', () => browser.storage.local.set({ enabled: !settings.enabled }));

  function applySettings() {
    options = settings.enabled
      ? settings
      : Object.fromEntries(Object.keys(settings).map((key) => [key, false]));
    powerSwitch.setAttribute('aria-checked', settings.enabled);
    powerSwitch.title = `Debloated Twitch : ${settings.enabled ? 'activé' : 'désactivé'}`;
  }

  // Twitch changes page without reloading and rebuilds its DOM at will, so
  // compare the page with what we want at a slow, cheap pace.
  function tick() {
    keepLast(document.querySelector('.top-nav__menu > div:last-child'), powerSwitch);
    const page = parsePage(location.pathname);
    publish(page);
    const key = page && options[page.type === 'home' ? 'home' : 'page']
      ? `${page.type}:${page.login || page.id || ''}` : null;
    if (key !== pageKey) {
      pageKey = key;
      removeView();
      if (key) createView(page);
    }
    if (!view) return;
    stopPreviews();
    if (page.type === 'home') {
      keepLast(document.querySelector('.root-scrollable__wrapper'), view.body);
      updateFollowed();
      return;
    }
    keepLast(document.querySelector('.top-nav__menu > div'), view.header);
    keepLast(document.querySelector('.channel-root .channel-info-content'), view.body);
    const follow = view.header.querySelector('.debloat-follow');
    if (follow) follow.hidden = !nativeFollowButton();
    refreshLive(view);
    if (options.following) updateFollowed();
    else view.following.replaceChildren();
  }

  // When the extension updates, Firefox starts the new version in the tabs that
  // are already open while the old one keeps running there: the old one must
  // leave, or both would draw their page.
  const TAKEOVER = 'debloated-twitch-takeover';
  let timer = null;
  let stopped = false;

  function stop() {
    stopped = true;
    clearInterval(timer);
    removeView();
    powerSwitch.remove();
    document.removeEventListener('play', onPlay, true);
    window.removeEventListener('keydown', blockClipShortcut, true);
  }

  document.dispatchEvent(new Event(TAKEOVER));
  document.addEventListener(TAKEOVER, stop, { once: true });
  for (const leftover of document.querySelectorAll('#debloat-streamer, #debloat-page, #debloat-switch')) leftover.remove();

  // Alt+X opens the clip editor even when its button is hidden.
  function blockClipShortcut(event) {
    if (options.clips && event.altKey && event.code === 'KeyX') event.stopImmediatePropagation();
  }
  window.addEventListener('keydown', blockClipShortcut, true);

  browser.storage.onChanged.addListener((changes) => {
    if (stopped) return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key in DEBLOAT_DEFAULTS) settings[key] = newValue ?? DEBLOAT_DEFAULTS[key];
    }
    applySettings();
    if (options.following || view?.live) renderFollowed();
    tick();
  });

  publish(parsePage(location.pathname)); // Defaults first, so that nothing flashes.
  browser.storage.local.get(DEBLOAT_DEFAULTS).then((stored) => {
    if (stopped) return;
    settings = stored;
    applySettings();
    tick();
    timer = setInterval(tick, 500);
  });
})();
