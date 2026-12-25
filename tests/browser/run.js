// Runs every browser check, two at a time, against the built site.
// `npm run test:browser` for all, or name some: `npm run test:browser -- site admin`.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const all = ['responsive', 'coverage', 'site', 'admin'];
const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !all.includes(name));
if (unknown.length) {
  console.error(`Unknown check: ${unknown.join(', ')}. Choose from ${all.join(', ')}.`);
  process.exit(1);
}
if (!existsSync(new URL('../../dist/index.html', import.meta.url))) {
  console.error('Run "npm run build" first: these checks open the built site.');
  process.exit(1);
}

const waiting = asked.length ? asked : [...all];
const failed = [];

async function worker() {
  for (let name = waiting.shift(); name; name = waiting.shift()) {
    const started = Date.now();
    const [code, output] = await new Promise((resolve) => {
      const child = spawn(process.execPath, [`tests/browser/${name}.js`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      let text = '';
      child.stdout.on('data', (chunk) => { text += chunk; });
      child.stderr.on('data', (chunk) => { text += chunk; });
      child.on('close', (exit) => resolve([exit, text]));
    });
    if (code !== 0) failed.push(name);
    console.log(`\n${name} (${Math.round((Date.now() - started) / 1000)} s)\n${output.trimEnd()}`);
  }
}

await Promise.all([worker(), worker()]);
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nAll browser checks passed.');
process.exit(failed.length ? 1 : 0);
