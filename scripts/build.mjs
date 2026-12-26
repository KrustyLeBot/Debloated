// Copies src/ to dist/ and, in CI, stamps the version and the update address.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const { VERSION, GITHUB_REPOSITORY } = process.env;

rmSync('dist', { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true });

const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
if (VERSION) manifest.version = VERSION;
if (GITHUB_REPOSITORY) {
  manifest.browser_specific_settings.gecko.update_url =
    `https://github.com/${GITHUB_REPOSITORY}/releases/latest/download/updates.json`;
}
writeFileSync('dist/manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Built ${manifest.name} ${manifest.version}`);
