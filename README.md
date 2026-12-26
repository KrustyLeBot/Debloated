# Twoins

Twitch, minus the noise ("Twitch" + "moins"). A small Firefox extension that:

- keeps only followed channels in the left column;
- hides the chat (live and replays) and gives its space to the video;
- hides Twitch extensions drawn over the video, and the clip features;
- keeps only the streamer's name, "Follow" and "Subscribe" below the video;
- shows the recent broadcasts below the video, whether the streamer is live or not.

Each point is a switch in the extension's toolbar popup. It never touches the
video stream, so it can run next to an ad blocker.

## Install and updates

Open `twoins.xpi` from the latest release in Firefox (142 or newer). Firefox then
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

- `src/twoins.css`: what is hidden. Fix selectors here when Twitch changes its site.
- `src/content.js`: page tracking and the recent broadcasts shelf.
- `src/options.js`: the list of switches.
