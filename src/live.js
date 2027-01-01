// Viewers and duration of a live stream, shared by the content scripts and the Node tests.
const DebloatLive = (() => {
  const pad = (n) => String(n).padStart(2, '0');

  // "12 min", "2 h 05", "3 jours"; nothing when the date is missing or unreadable.
  function formatElapsed(iso, now = Date.now()) {
    const minutes = Math.floor((now - Date.parse(iso)) / 60000);
    if (Number.isNaN(minutes)) return '';
    if (minutes < 60) return `${Math.max(1, minutes)} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 48) return `${hours} h ${pad(minutes % 60)}`;
    return `${Math.floor(hours / 24)} jours`;
  }

  // "8 039 spectateurs · En live depuis 2 h 05", without what is not known.
  function liveFacts(viewers, startedAt, now) {
    const elapsed = formatElapsed(startedAt, now);
    return [
      Number.isFinite(viewers) && `${viewers.toLocaleString('fr-FR')} ${viewers < 2 ? 'spectateur' : 'spectateurs'}`,
      elapsed && `En live depuis ${elapsed}`,
    ].filter(Boolean).join(' · ');
  }

  return { formatElapsed, liveFacts };
})();

if (typeof module !== 'undefined') module.exports = DebloatLive;
