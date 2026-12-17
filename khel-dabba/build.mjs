// Bundles the hub, then Knife Rush (from ../game) as a page of the same app.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const out = 'android/app/src/main/assets'; mkdirSync(out, { recursive: true });
const opt = { bundle: true, minify: true, target: 'chrome80', loader: { '.woff2': 'dataurl' } };
await build({ ...opt, format: 'iife', entryPoints: ['src/main.js'], outfile: `${out}/app.js` });
await build({ ...opt, entryPoints: ['src/style.css'], outfile: `${out}/app.css`, external: ['img/*'] });
await build({ ...opt, format: 'iife', entryPoints: ['../game/src/main.js'], outfile: `${out}/knife.js` });
await build({ ...opt, entryPoints: ['../game/src/style.css'], outfile: `${out}/knife.css` });
await build({ ...opt, format: 'iife', entryPoints: ['src/knife-bridge.js'], outfile: `${out}/knife-bridge.js` });
cpSync('src/index.html', `${out}/index.html`); cpSync('src/img', `${out}/img`, { recursive: true });
writeFileSync(`${out}/knife.html`, readFileSync('../game/src/index.html', 'utf8').replace('style.css', 'knife.css').replace('<script src="game.js"></script>', '<script src="knife.js"></script>\n<script src="knife-bridge.js"></script>'));
