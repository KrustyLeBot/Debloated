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

  // "aujourd’hui", "hier", "il y a 3 jours", "il y a 2 ans", in calendar days.
  function formatAge(date, now) {
    const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
    const days = Math.max(0, day(now) - day(date));
    const months = (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth()
      - (now.getDate() < date.getDate() ? 1 : 0);
    if (days === 0) return 'aujourd’hui';
    if (days === 1) return 'hier';
    if (months < 1) return `il y a ${days} jours`;
    if (months < 12) return `il y a ${months} mois`;
    const years = Math.floor(months / 12);
    return `il y a ${years} ${years < 2 ? 'an' : 'ans'}`;
  }

  // "Sortie le 30 décembre 2026 (il y a 2 jours) · 96 808 vues", without what is not known.
  function videoFacts(published, views, now = new Date()) {
    const date = new Date(published);
    const day = { day: 'numeric', month: 'long', year: 'numeric' };
    return [
      published && !Number.isNaN(date.getTime())
        && `Sortie le ${date.toLocaleDateString('fr-FR', day).replace(/^1 /, '1er ')} (${formatAge(date, now)})`,
      Number.isFinite(views) && `${views.toLocaleString('fr-FR')} ${views < 2 ? 'vue' : 'vues'}`,
    ].filter(Boolean).join(' · ');
  }

  return { shortsEscape, isShortsLabel, parseCount, videoFacts };
})();

if (typeof module !== 'undefined') module.exports = DebloatYouTube;
