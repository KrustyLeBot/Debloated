// Pure helpers, shared by the content script and the Node tests.
const DebloatLib = (() => {
  // First path segments that look like a channel name but are Twitch pages.
  const RESERVED = new Set([
    'directory', 'videos', 'settings', 'search', 'subscriptions', 'inventory', 'drops', 'wallet',
    'turbo', 'jobs', 'downloads', 'store', 'prime', 'login', 'signup', 'friends', 'payments',
    'privacy', 'team', 'popout', 'moderator', 'following', 'bits', 'collections', 'user', 'broadcast',
  ]);

  // Returns { type: 'channel', login }, { type: 'video', id } or null.
  function parsePage(pathname) {
    const parts = pathname.split('/').filter(Boolean);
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

  function formatDuration(seconds) {
    const pad = (n) => String(n).padStart(2, '0');
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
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
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  const compact = (n) => new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const formatViews = (n) => `${compact(n)} ${n < 2 ? 'vue' : 'vues'}`;
  const formatViewers = (n) => `${compact(n)} ${n < 2 ? 'spectateur' : 'spectateurs'}`;

  return { parsePage, formatDuration, formatAge, formatViews, formatViewers };
})();

if (typeof module !== 'undefined') module.exports = DebloatLib;
