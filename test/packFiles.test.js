import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const script = fileURLToPath(new URL('../bin/packFiles.js', import.meta.url));

function run(cwd, ...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
}

test('packs all asset types and handles retained and cleaned files', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packfiles-'));
  const out = path.join(dir, 'OutPut');
  const nested = path.join(out, 'sfc');
  fs.mkdirSync(out);
  const files = {
    'copy.txt': 'copy contents',
    'page.htm': '<html>  <!-- comment --> <body> Test </body> </html>',
    'script.js': 'console.log("hidden"); const number = 1;',
    'data.json': '{ "key": 1 }',
    'style.scss': '$color: red; .sample { color: $color; }',
    'image.svg': '<svg>\n  <path d="M0 0"/>\n</svg>',
    'sample.sfc': '<template light><!-- example --><div>Example</div></template>',
    'components.txt': 'sample.sfc\n',
  };
  for (const [file, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, file), content);
  const assets = [
    { m: 'c', src: 'copy.txt' },
    { m: 'm', src: 'page.htm' },
    { js: 'script.js' },
    { json: 'data.json' },
    { css: 'style.scss', tar: 'style.css' },
    { m: 'xml', src: 'image.svg', tar: 'sfc/image.svg' },
    { ico: 'image.svg', tar: 'icons.svg' },
    { m: 'sfc', src: '@components.txt', tar: 'bundle.sfc' },
  ];
  fs.writeFileSync(path.join(dir, 'assets.json'), JSON.stringify(assets));
  fs.writeFileSync(path.join(out, 'keep.txt'), 'keep');
  t.after(() => {
    for (const file of [...Object.keys(files), 'assets.json']) fs.unlinkSync(path.join(dir, file));
    for (const file of ['copy.txt', 'page.htm', 'script.js', 'data.json', 'style.css',
      'icons.svg', 'bundle.sfc', 'list.txt', 'keep.txt']) {
      const target = path.join(out, file);
      if (fs.existsSync(target)) fs.unlinkSync(target);
    }
    if (fs.existsSync(path.join(nested, 'image.svg'))) fs.unlinkSync(path.join(nested, 'image.svg'));
    if (fs.existsSync(nested)) fs.rmdirSync(nested);
    fs.rmdirSync(out);
    fs.rmdirSync(dir);
  });

  const first = run(dir, 'assets.json', 'OutPut', '--verbose');
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /c: copy\.txt/);
  assert.equal(fs.readFileSync(path.join(out, 'copy.txt'), 'utf8'), 'copy contents');
  assert.doesNotMatch(fs.readFileSync(path.join(out, 'page.htm'), 'utf8'), /comment/);
  assert.doesNotMatch(fs.readFileSync(path.join(out, 'script.js'), 'utf8'), /console/);
  assert.equal(fs.readFileSync(path.join(out, 'data.json'), 'utf8'), '{"key":1}');
  assert.match(fs.readFileSync(path.join(out, 'style.css'), 'utf8'), /color:red/);
  assert.match(fs.readFileSync(path.join(out, 'icons.svg'), 'utf8'), /id="image"/);
  assert.equal(fs.readFileSync(path.join(nested, 'image.svg'), 'utf8'), '<svg><path d="M0 0"/></svg>');
  assert.doesNotMatch(fs.readFileSync(path.join(out, 'bundle.sfc'), 'utf8'), /example/);
  const list = fs.readFileSync(path.join(out, 'list.txt'), 'utf8').split('\n');
  assert.ok(list.includes('sfc/image.svg'));
  assert.ok(list.includes('keep.txt'));
  assert.ok(!list.includes('list.txt'));
  assert.equal(fs.readFileSync(path.join(out, 'keep.txt'), 'utf8'), 'keep');

  const clean = run(dir, 'assets.json', 'OutPut', '--clean', '--develop');
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(fs.existsSync(path.join(out, 'keep.txt')), false);
  assert.match(fs.readFileSync(path.join(out, 'bundle.sfc'), 'utf8'), /example/);
});

test('reports invalid assets and leaves earlier output in place', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packfiles-'));
  const output = path.join(dir, 'output');
  const manifest = path.join(dir, 'assets.json');
  const sentinel = path.join(output, 'keep.txt');
  fs.mkdirSync(output);
  fs.writeFileSync(sentinel, 'keep');
  fs.writeFileSync(manifest, JSON.stringify([{ m: 'c', src: 'missing.txt' }]));
  t.after(() => {
    fs.unlinkSync(sentinel);
    fs.unlinkSync(manifest);
    fs.rmdirSync(path.join(output, 'sfc'));
    fs.rmdirSync(output);
    fs.rmdirSync(dir);
  });

  const missing = run(dir, 'assets.json', 'output');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /missing\.txt/);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'keep');

  fs.writeFileSync(manifest, JSON.stringify([{ m: 'c', src: 'output/keep.txt', tar: '../outside' }]));
  const traversal = run(dir, 'assets.json', 'output');
  assert.notEqual(traversal.status, 0);
  assert.match(traversal.stderr, /Invalid target path/);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'keep');
});

test('bundles and clears icon and SFC sources at each target', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packfiles-'));
  const output = path.join(dir, 'output');
  const files = {
    'one.svg': '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>',
    'two.svg': '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>',
    'one.sfc': '<template light><div>First</div></template>',
    'two.sfc': '<template light><div>Second</div></template>',
  };
  for (const [file, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, file), content);
  const manifest = path.join(dir, 'assets.json');
  fs.writeFileSync(manifest, JSON.stringify([
    { m: 'ico', src: 'o*.svg' },
    { m: 'sfc', src: 'one' },
    { m: 'ico', tar: 'first.svg' },
    { m: 'sfc', src: 'two', tar: 'both.sfc' },
    { m: 'ico', src: 'two.svg', tar: 'both.svg' },
    { m: 'sfc', src: 'one', tar: 'again.sfc' },
  ]));
  t.after(() => {
    for (const file of ['first.svg', 'both.svg', 'both.sfc', 'again.sfc', 'list.txt']) {
      const target = path.join(output, file);
      if (fs.existsSync(target)) fs.unlinkSync(target);
    }
    if (fs.existsSync(path.join(output, 'sfc'))) fs.rmdirSync(path.join(output, 'sfc'));
    if (fs.existsSync(output)) fs.rmdirSync(output);
    for (const file of Object.keys(files)) fs.unlinkSync(path.join(dir, file));
    fs.unlinkSync(manifest);
    fs.rmdirSync(dir);
  });

  const result = run(dir, 'assets.json', 'output', '--develop');
  assert.equal(result.status, 0, result.stderr);
  const first = fs.readFileSync(path.join(output, 'first.svg'), 'utf8');
  const icons = fs.readFileSync(path.join(output, 'both.svg'), 'utf8');
  assert.match(first, /id="one"/);
  assert.doesNotMatch(first, /id="two"/);
  assert.doesNotMatch(icons, /id="one"/);
  assert.match(icons, /id="two"/);
  const firstComponents = fs.readFileSync(path.join(output, 'both.sfc'), 'utf8');
  const secondComponents = fs.readFileSync(path.join(output, 'again.sfc'), 'utf8');
  assert.match(firstComponents, /tag='one'/);
  assert.match(firstComponents, /tag='two'/);
  assert.match(secondComponents, /tag='one'/);
  assert.doesNotMatch(secondComponents, /tag='two'/);
  assert.deepEqual(fs.readFileSync(path.join(output, 'list.txt'), 'utf8').trim().split('\n').sort(),
    ['again.sfc', 'both.sfc', 'both.svg', 'first.svg']);
});

test('reports pending sources at the end and delegates missing inputs to packers', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packfiles-'));
  const output = path.join(dir, 'output');
  const manifest = path.join(dir, 'assets.json');
  const input = path.join(dir, 'copy.txt');
  fs.writeFileSync(input, 'copied');
  t.after(() => {
    for (const file of ['copy.txt', 'list.txt', 'icons.svg', 'bundle.sfc']) {
      const target = path.join(output, file);
      if (fs.existsSync(target)) fs.unlinkSync(target);
    }
    if (fs.existsSync(path.join(output, 'sfc'))) fs.rmdirSync(path.join(output, 'sfc'));
    if (fs.existsSync(output)) fs.rmdirSync(output);
    fs.unlinkSync(input);
    fs.unlinkSync(manifest);
    fs.rmdirSync(dir);
  });

  for (const mode of ['ico', 'sfc']) {
    fs.writeFileSync(manifest, JSON.stringify([
      { m: mode, src: 'missing' },
      { m: 'c', src: 'copy.txt' },
    ]));
    const pending = run(dir, 'assets.json', 'output');
    assert.notEqual(pending.status, 0);
    assert.match(pending.stderr, /Missing target for remaining bundle sources/);
    assert.equal(fs.readFileSync(path.join(output, 'copy.txt'), 'utf8'), 'copied');

    fs.unlinkSync(path.join(output, 'copy.txt'));
    fs.writeFileSync(manifest, JSON.stringify([
      { m: mode, src: 'missing' },
      { m: 'c', src: 'copy.txt' },
      { m: mode, tar: mode === 'ico' ? 'icons.svg' : 'bundle.sfc' },
    ]));
    const missing = run(dir, 'assets.json', 'output');
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, mode === 'ico' ? /No files match missing/ : /File not found/);
    assert.equal(fs.readFileSync(path.join(output, 'copy.txt'), 'utf8'), 'copied');
    fs.unlinkSync(path.join(output, 'copy.txt'));
  }
});
