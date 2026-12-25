import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { describe, it } from 'node:test';

// Windows and macOS treat Intro.jsx and intro.jsx as one file; the host does
// not. Git's names are the ones the host gets, so imports are compared with those.
describe('file names', { skip: !existsSync('.git') && 'not a git checkout' }, () => {
  it('match the letters used in every import', () => {
    const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard']).toString().split('\0').filter(Boolean);
    const names = new Set(files);
    const wrong = [];
    for (const file of files.filter((name) => /^(api|scripts|server|shared|src)\/.*\.jsx?$/.test(name) && existsSync(name))) {
      for (const [, target] of readFileSync(file, 'utf8').matchAll(/(?:from\s+|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
        const path = posix.join(posix.dirname(file), target);
        if (!['', '.js', '.jsx'].some((ending) => names.has(path + ending))) wrong.push(`${file} imports ${target}`);
      }
    }
    assert.deepEqual(wrong, []);
  });
});
