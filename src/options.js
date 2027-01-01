// Every feature is a switch, grouped by site. The key is where the choice is
// stored and the token that the site's style.css looks for in
// <html data-debloat="...">, so it is unique across sites. All are on by default.
const DEBLOAT_SITES = {
  twitch: {
    name: 'Twitch',
    options: [
      { key: 'enabled', label: 'Activé sur Twitch' },
      { key: 'topbar', label: 'Barre du haut : seulement la recherche' },
      { key: 'page', label: 'Page épurée : le streamer, sa vidéo, ses diffusions récentes' },
      { key: 'following', label: 'Chaînes suivies en bas de page, sans colonne de gauche' },
      { key: 'home', label: 'Accueil : lives suivis, regarder la suite, chaînes hors ligne' },
      { key: 'progress', label: 'Lire ma progression et mes suivis avec mon compte Twitch' },
      { key: 'chat', label: 'Masquer le chat, avec un bouton en haut pour l’afficher' },
      { key: 'extensions', label: 'Masquer les extensions sur la vidéo' },
      { key: 'clips', label: 'Masquer les clips' },
    ],
  },
  youtube: {
    name: 'YouTube',
    options: [
      { key: 'shorts', label: 'Masquer tous les Shorts' },
      { key: 'yt-topbar', label: 'Barre du haut : sans micro, Créer ni notifications' },
      { key: 'yt-sidebar', label: 'Barre de gauche : seulement Accueil, Historique et Abonnements' },
      { key: 'yt-actions', label: 'Sous la vidéo : seulement Partager, sans les autres boutons' },
      { key: 'yt-description', label: 'Masquer la description des vidéos, sauf la date et les vues' },
      { key: 'yt-chips', label: 'Masquer les catégories : accueil et vidéos suggérées' },
      { key: 'yt-comments', label: 'Masquer les commentaires' },
    ],
  },
};

for (const site of Object.values(DEBLOAT_SITES)) {
  site.DEFAULTS = Object.fromEntries(site.options.map((o) => [o.key, true]));
}
