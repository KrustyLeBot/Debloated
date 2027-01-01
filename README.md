# Debloated

A small Firefox extension that reduces websites to the essentials, on desktop and
Android. Every point below is a switch in the extension's toolbar popup.

## YouTube

No Short is ever shown, on the desktop and mobile sites:

- Shorts are hidden in the front page, subscriptions, search, history, suggestions,
  channels, playlists and notifications;
- the Shorts button, channel tab and search filter are hidden;
- a link that opens a Short directly leads to the front page instead, and links to
  Shorts inside YouTube do nothing.

On the desktop site, only the useful parts of the page are kept:

- the top bar loses the microphone, "Create" and the notifications;
- the left bar keeps the front page, the history (in place of "You") and the subscriptions;
- "Share" is the only button left below a video, next to "Subscribe";
- the description is reduced to one line: the release date and the views or, on a live
  stream, the number of viewers and how long it has been running;
- the filters of the front page and of the suggested videos, and the comments are
  hidden. Comments are hidden on the mobile site too.

Each of these has its own switch in the extension's popup.

## Twitch

- reduces the top bar to the logo, the streamer (with "Subscribe") and the search box;
- keeps only the video, then the streamer's recent broadcasts, live or not;
- shows the title of the live stream, its viewers and how long it has been running,
  below the video and in the list of live channels;
- shows for each broadcast its date, its length and whether you already started it;
- moves the followed channels from the left column to the bottom of the page;
- replaces the front page with the followed channels that are live, the videos to
  resume, then the followed channels that are offline;
- hides the chat, the Twitch extensions drawn over the video and the clip features;
- adds a "Chat" button to the top bar that shows the chat until it is pressed again or
  the tab is reloaded.

A switch at the right of Twitch's top bar turns the Twitch part off and back on. The
watch progress and the followed channels are read from your Twitch account with the
session already open in the browser, which is sent nowhere but Twitch. The extension
never touches the video stream, so it can run next to an ad blocker.

## Install and updates

Open `debloated.xpi` from the latest release in Firefox (142 or newer). Firefox then
checks the release's `updates.json` about once a day and updates by itself. When a
version covers a new site, Firefox asks for permission before it installs it.

Installed copies look for updates at the address they were built with. GitHub redirects
the addresses of a renamed repository, as long as no other repository takes the old
name (`DebloatedTwitch`). The repository must stay public.

The add-on id, `debloated-twitch@krustylebot`, dates from when Twitch was the only site.
Never change it: Firefox would see another extension and stop updating the installed one.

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

- `src/options.js`: the switches of every site.
- `src/live.js`: viewers and duration of a live stream, used by both sites.
- `src/<site>/style.css`: what is hidden. Fix selectors here when a site changes.
- `src/<site>/content.js`: what CSS cannot do.

To add a site: a folder in `src/`, an entry in `src/options.js` and a content script in
`src/manifest.json`.
