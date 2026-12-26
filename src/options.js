// Every feature is a switch. The key is also the token that debloated-twitch.css
// looks for in <html data-debloat="...">. All switches are on by default.
const DEBLOAT_OPTIONS = [
  { key: 'enabled', label: 'Extension activée' },
  { key: 'topbar', label: 'Barre du haut : seulement la recherche' },
  { key: 'page', label: 'Page épurée : le streamer, sa vidéo, ses diffusions récentes' },
  { key: 'following', label: 'Chaînes suivies en bas de page, sans colonne de gauche' },
  { key: 'home', label: 'Accueil : lives suivis, regarder la suite, chaînes hors ligne' },
  { key: 'progress', label: 'Lire ma progression et mes suivis avec mon compte Twitch' },
  { key: 'chat', label: 'Masquer le chat' },
  { key: 'extensions', label: 'Masquer les extensions sur la vidéo' },
  { key: 'clips', label: 'Masquer les clips' },
];

const DEBLOAT_DEFAULTS = Object.fromEntries(DEBLOAT_OPTIONS.map((o) => [o.key, true]));
