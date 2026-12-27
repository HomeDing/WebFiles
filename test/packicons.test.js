import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const script = fileURLToPath(new URL('../bin/packicons.js', import.meta.url));

test('packs default and selected SVG files', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packicons-'));
  const input = path.join(dir, 'i');
  fs.mkdirSync(input);
  const a = path.join(input, 'Alpha.svg');
  const b = path.join(input, 'beta.svg');
  const output = path.join(dir, 'selected.svg');
  const defaultOutput = path.join(dir, 'icons.svg');
  fs.writeFileSync(a, '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>');
  fs.writeFileSync(b, '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>');
  t.after(() => {
    for (const file of [a, b, output, defaultOutput]) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.rmdirSync(input);
    fs.rmdirSync(dir);
  });

  execFileSync(process.execPath, [script], { cwd: dir });
  const defaults = fs.readFileSync(defaultOutput, 'utf8');
  assert.match(defaults, /id="alpha"/);
  assert.match(defaults, /id="beta"/);

  const log = execFileSync(process.execPath, [script, a, '-o', output, '-v'], {
    cwd: dir, encoding: 'utf8',
  });
  const selected = fs.readFileSync(output, 'utf8');
  assert.match(selected, /id="alpha"/);
  assert.doesNotMatch(selected, /id="beta"/);
  assert.match(log, /Adding .*Alpha\.svg/);

  execFileSync(process.execPath, [script, path.join(input, '*.svg'), '--outfile', output], { cwd: dir });
  assert.match(fs.readFileSync(output, 'utf8'), /id="beta"/);
});

test('rejects missing inputs without creating output', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packicons-'));
  const output = path.join(dir, 'icons.svg');
  t.after(() => {
    if (fs.existsSync(output)) fs.unlinkSync(output);
    fs.rmdirSync(dir);
  });
  const result = spawnSync(process.execPath, [script, 'missing.svg'], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /No files match/);
  assert.equal(fs.existsSync(output), false);

  const unmatched = spawnSync(process.execPath, [script, '*.svg'], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(unmatched.status, 0);
  assert.match(unmatched.stderr, /No files match/);
  assert.equal(fs.existsSync(output), false);
});
