// Pure helpers, shared by the content script and the Node tests.
const DebloatLib = (() => {
  // First path segments that look like a channel name but are Twitch pages.
  const RESERVED = new Set([
    'directory', 'videos', 'settings', 'search', 'subscriptions', 'inventory', 'drops', 'wallet',
    'turbo', 'jobs', 'downloads', 'store', 'prime', 'login', 'signup', 'friends', 'payments',
    'privacy', 'team', 'popout', 'moderator', 'following', 'bits', 'collections', 'user', 'broadcast',
  ]);

  // Returns { type: 'home' }, { type: 'channel', login }, { type: 'video', id } or null.
  function parsePage(pathname) {
    const parts = pathname.split('/').filter(Boolean);
    if (!parts.length) return { type: 'home' };
    if (parts.length === 2 && parts[0] === 'directory' && parts[1] === 'following') return { type: 'home' };
    if (parts[0] === 'videos' && /^\d+$/.test(parts[1] || '')) return { type: 'video', id: parts[1] };
    // Older links: /<login>/video/<id> and /<login>/v/<id>.
    if (parts.length === 3 && /^(v|video)$/.test(parts[1]) && /^\d+$/.test(parts[2])) {
      return { type: 'video', id: parts[2] };
    }
    if (parts.length === 1 && /^\w{2,25}$/.test(parts[0]) && !RESERVED.has(parts[0].toLowerCase())) {
      return { type: 'channel', login: parts[0].toLowerCase() };
    }
    return null;
  }

  const pad = (n) => String(n).padStart(2, '0');

  // "3 h 30", "45 min"
  function formatLength(seconds) {
    const minutes = Math.max(1, Math.round(seconds / 60));
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)} h ${pad(minutes % 60)}`;
  }

  // Counts calendar days, so that "hier" always means yesterday.
  function formatAge(iso, now = new Date()) {
    const date = new Date(iso);
    const minutes = Math.max(0, Math.floor((now - date) / 60000));
    const midnight = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const days = Math.round((midnight(now) - midnight(date)) / 86400000);
    if (minutes < 60) return `il y a ${Math.max(1, minutes)} min`;
    if (days < 1) return `il y a ${Math.floor(minutes / 60)} h`;
    if (days === 1) return 'hier';
    if (days < 7) return `il y a ${days} jours`;
    const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric';
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year });
  }

  const compact = (n) => new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const formatViewers = (n) => `${compact(n)} ${n < 2 ? 'spectateur' : 'spectateurs'}`;

  // How far a broadcast was watched. Less than a minute is not "started", and
  // the last 5 % are usually the end screen.
  function watchState(position, length) {
    if (!(position >= 60) || !length) return { state: 'new', ratio: 0, text: 'Pas commencé' };
    const ratio = Math.min(1, position / length);
    if (ratio >= 0.95) return { state: 'done', ratio: 1, text: 'Déjà vu' };
    return { state: 'started', ratio, text: `Commencé, reste ${formatLength(length - position)}` };
  }

  return { parsePage, formatLength, formatAge, formatViewers, watchState };
})();

if (typeof module !== 'undefined') module.exports = DebloatLib;
