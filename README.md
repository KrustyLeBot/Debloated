# Debloated Twitch

Twitch reduced to the essentials. A small Firefox extension that:

- reduces the top bar to the logo, the streamer (with "Subscribe") and the search box;
- keeps only the video, then the streamer's recent broadcasts, live or not;
- shows for each broadcast its date, its length and whether you already started it;
- moves the followed channels from the left column to the bottom of the page;
- replaces the front page with the followed channels that are live, the videos to
  resume, then the followed channels that are offline;
- hides the chat, the Twitch extensions drawn over the video and the clip features.

A switch at the right of Twitch's top bar turns everything off and back on.
Each point is also a switch in the extension's toolbar popup. The
watch progress and the followed channels are read from your Twitch account with the session already open in
the browser, which is sent nowhere but Twitch. The extension never touches the video
stream, so it can run next to an ad blocker.

## Install and updates

Open `debloated-twitch.xpi` from the latest release in Firefox (142 or newer). Firefox then
checks the release's `updates.json` about once a day and updates by itself.
The repository must stay public and keep its name: installed copies look for
updates at the address they were built with.

## Release setup (once)

Firefox only installs extensions signed by Mozilla. Create API credentials at
<https://addons.mozilla.org/developers/addon/api/key/>, then add two repository
secrets: `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`. The add-on is signed as
"unlisted": it does not appear in Mozilla's public catalogue.

Each push to `main` then builds, signs and releases version `1.0.<run number>`.
Without the secrets, CI only produces an unsigned package.

## Development

`npm install`, then `npm run build && npm start` opens Firefox with the extension.
`npm test` runs the unit tests and `npm run lint` checks the built extension.

- `src/debloated-twitch.css`: what is hidden. Fix selectors here when Twitch changes its site.
- `src/content.js`: the streamer block, recent broadcasts and followed channels.
- `src/options.js`: the list of switches.
