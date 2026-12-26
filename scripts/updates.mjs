// Writes the update manifest that Firefox polls.
// Usage: node scripts/updates.mjs <signed.xpi> <updates.json>
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [xpi, output] = process.argv.slice(2);
const { version, browser_specific_settings: { gecko } } = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
const hash = createHash('sha256').update(readFileSync(xpi)).digest('hex');

writeFileSync(output, `${JSON.stringify({
  addons: {
    [gecko.id]: {
      updates: [{
        version,
        update_link: `https://github.com/${process.env.GITHUB_REPOSITORY}/releases/download/v${version}/debloated-twitch.xpi`,
        update_hash: `sha256:${hash}`,
        applications: { gecko: { strict_min_version: gecko.strict_min_version } },
      }],
    },
  },
}, null, 2)}\n`);
