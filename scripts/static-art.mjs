// Writes the few pictures that plain HTML needs before any script runs (the
// browser tab icon, the loading star) from the one shared library, so they
// are the very same drawings as everywhere else.
// Run after changing the tree or the star: node scripts/static-art.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { artURL } from '../public/js/art.js';

const svg = name => decodeURIComponent(artURL(name).slice('data:image/svg+xml,'.length));
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg('tree') + '\n');

const index = new URL('../public/index.html', import.meta.url);
const star = svg('star').replace('<svg ', '<svg width="84" height="84" aria-hidden="true" ');
writeFileSync(index, readFileSync(index, 'utf8').replace(/(<!-- star:start[^>]*-->)[^]*?(<!-- star:end -->)/, `$1${star}$2`));
console.log('wrote public/favicon.svg and the loading star in public/index.html');
