// Every feature is a switch. The key is also the token that twoins.css looks for
// in <html data-twoins="...">. All switches are on by default.
const TWOINS_OPTIONS = [
  { key: 'recommendations', label: 'Masquer les chaînes non suivies (colonne de gauche)' },
  { key: 'chat', label: 'Masquer le chat' },
  { key: 'extensions', label: 'Masquer les extensions sur la vidéo' },
  { key: 'clips', label: 'Masquer les clips' },
  { key: 'infos', label: 'Masquer titre, catégorie, vues et followers' },
  { key: 'buttons', label: 'Masquer cadeaux, cloche et promos' },
  { key: 'about', label: 'Masquer « À propos » et les panneaux' },
  { key: 'shelf', label: 'Afficher les diffusions récentes' },
];

const TWOINS_DEFAULTS = Object.fromEntries(TWOINS_OPTIONS.map((o) => [o.key, true]));
