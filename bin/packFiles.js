#!/usr/bin/env node

// Pack files from a manifest into an output folder, with optional cleaning and development mode.
// see docu/packFiles.md for usage and options.

import fs from 'node:fs';
import path from 'node:path';
import shell from 'shelljs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import yargs from 'yargs';

import * as sass from 'sass';
import * as HTMLMinifier from 'html-minifier-terser';
import * as JSMinifier from 'terser';

const options = yargs(process.argv.slice(2))
  .usage('Usage: node bin\\packFiles.js <assets.json> <output-folder> [options]')
  .example('node bin\\packFiles.js distassets.json dist --verbose', 'pack the standard distribution')
  .example('node bin\\packFiles.js distassets.json dist --clean --develop', 'clean the output and keep SFCs unminified')
  .option('v', { alias: 'verbose', describe: 'Log each asset', type: 'boolean', default: false })
  .option('d', { alias: 'develop', describe: 'Do not minify SFC components', type: 'boolean', default: false })
  .option('clean', { describe: 'Remove existing output contents before packing', type: 'boolean', default: false })
  .alias('help', 'h')
  .parserConfiguration({ 'parse-positional-numbers': false })
  .demandCommand(2, 2)
  .strictOptions()
  .argv;

const [definition, folder] = options._;
const output = path.resolve(folder);

// loading the asset definition JSON file, optionally containing 
// `//` comments on individual lines or at the end of lines
let def = fs.readFileSync(definition, 'utf8').replace(/\/\/.*$/gm, '');
const assets = JSON.parse(def);
if (!Array.isArray(assets)) throw new Error('Asset definition must be a JSON array.');

const targets = new Set();
const inputs = [path.resolve(definition)];
const styles = new Map();
const icoAssets = [];
const sfcAssets = [];
const sfcPacker = fileURLToPath(new URL('../sfc/bin/pack-sfc.js', import.meta.url));
const icoPacker = fileURLToPath(new URL('./packicons.js', import.meta.url));

// Parse and validate an individual asset definition, ensuring required fields are present and correctly typed.
function parseAsset(asset) {
  if (!asset || typeof asset !== 'object') {
    throw new Error(`Invalid asset definition ${JSON.stringify(asset)}.`);
  }

  if (!asset.m) {
    // try to use short version of asset definition
    if (asset.copy) { asset.m = "c", asset.src = asset.copy; }
    if (asset.minify) { asset.m = "m", asset.src = asset.minify; }
    if (asset.js) { asset.m = "js", asset.src = asset.js; }
    if (asset.json) { asset.m = "json", asset.src = asset.json; }
    if (asset.css) { asset.m = "css", asset.src = asset.css; }
    if (asset.xml) { asset.m = "xml", asset.src = asset.xml; }
    if (asset.sfc) { asset.m = "sfc", asset.src = asset.sfc; }
    if (asset.ico) { asset.m = "ico", asset.src = asset.ico; }
  }

  if (asset.src && typeof asset.src !== 'string') {
    throw new Error(`Invalid src definition in ${JSON.stringify(asset)}.`);
  }
  if (asset.tar && typeof asset.tar !== 'string') {
    throw new Error(`Invalid tar definition in ${JSON.stringify(asset)}.`);
  }

  // create output path if not specified
  if (!asset.dest) {
    if (asset.tar) {
      asset.dest = path.resolve(output, asset.tar);
    } else if (asset.src) {
      asset.dest = path.resolve(output, asset.src);
    }
  }

  if (asset.dest) {
    const relative = path.relative(output, asset.dest);
    if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error(`Invalid target path: ${asset.dest}`);
    }
    asset.dest = path.resolve(output, relative.toLowerCase());
  }

  return asset;
} // parseAsset()


if (options.clean && fs.existsSync(output)) {
  const stat = fs.lstatSync(output);
  if (!stat.isDirectory()) {
    throw new Error(`Output path exists and is not a directory: ${output}`);
  }
  fs.rmSync(output, { recursive: true, force: true });
}

if (!fs.existsSync(output)) {
  console.log(`Creating output folder: ${output}`);
  fs.mkdirSync(output, { recursive: true });
}
if (!fs.existsSync(output + '/sfc')) {
  console.log(`Creating output folder: ${output + '/sfc'}`);
  fs.mkdirSync(output + '/sfc', { recursive: true });
}

try {
  for (const rawAsset of assets) {
    // check the asset entry for validity
    let asset = parseAsset(rawAsset)

    // const destination = path.resolve(output, asset.tar ?? asset.src);
    // let parent = output;
    // for (const part of path.relative(output, path.dirname(destination)).split(path.sep).filter(Boolean)) {
    //   parent = path.join(parent, part);
    //   if (fs.lstatSync(parent, { throwIfNoEntry: false })?.isSymbolicLink()) {
    //     throw new Error(`Target directory cannot be a symbolic link: ${parent}`);
    //   }
    //   fs.mkdirSync(parent, { recursive: true });
    // }
    // checkDestination(destination);

    if (options.verbose) console.log(`${asset.m}: ${asset.src} -> ${asset.dest}`);

    let text;
    let cmd = asset.m;

    switch (asset.m) {
      case 'c': // sync copy
        try {
          fs.copyFileSync(asset.src, asset.dest);
        } catch (err) {
          throw new Error(`Failed to copy ${asset.src} to ${asset.dest}: ${err}`);
        }
        break;

      case 'm': // async minify html
        text = await HTMLMinifier.minify(fs.readFileSync(asset.src, 'utf8'), {
          collapseWhitespace: true, removeComments: true, removeTagWhitespace: true,
          minifyCSS: true, minifyJS: true, verbose: true, quoteCharacter: "'",
        });
        fs.writeFileSync(asset.dest, text);
        break;

      case 'js': // async minify javascript
        try {
          const result = await JSMinifier.minify(fs.readFileSync(asset.src, 'utf8'), {
            compress: { drop_console: true, drop_debugger: true }, mangle: true,
            output: { indent_level: 0, beautify: false },
          });
          if (result.code === undefined) throw new Error(`JavaScript minification failed: ${asset.src}`);
          fs.writeFileSync(asset.dest, result.code);
        } catch (err) {
          throw new Error(`Failed to minify JavaScript ${asset.src}: ${err}`);
        }
        break;

      case 'json': // minify json
        text = JSON.stringify(JSON.parse(fs.readFileSync(asset.src, 'utf8')));
        fs.writeFileSync(asset.dest, text);
        break;

      case 'css': // write precompiled minified css
        text = sass.compile(asset.src, {
          style: 'compressed',
          sourceMap: false
        }).css;
        fs.writeFileSync(asset.dest, text);
        break;

      case 'xml': // sync minify xml
        text = fs.readFileSync(asset.src, 'utf8').replace(/([>])\s+/g, '$1');
        fs.writeFileSync(asset.dest, text);
        break;

      case 'sfc': { // bundle components into a single sfc file using the provided list file or pattern
        try {
          if (asset.src) { sfcAssets.push(asset.src); }
          if (asset.tar) {
            const args = [sfcPacker];
            if (options.develop) args.push('-p=0');
            args.push(...sfcAssets, '-o', asset.dest);

            const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
            if (result.error) throw result.error;
            if (result.status !== 0) throw new Error(`SFC packing failed: ${asset.dest}`);
            sfcAssets.length = 0;
          }
        } catch (err) {
          throw new Error(`Failed to bundle SFC ${asset.dest}: ${err}`);
        }
        break;
      }

      case 'ico': { // bundle icons into a single svg symbols file
        if (asset.src) { icoAssets.push(asset.src); }
        if (asset.tar) {
          const args = [icoPacker, ...icoAssets, '-o', asset.dest];
          if (options.verbose) {
            args.push('--verbose');
            console.log(args);
          }
          const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
          if (result.error) throw result.error;
          if (result.status !== 0) throw new Error(`Icon packing failed: ${asset.dest}`);
          icoAssets.length = 0;
        }
        break;
      }

      default:
        console.error(`Invalid asset mode: ${asset.m}`);
    }
  }

} catch (err) {
  console.error(err);
  process.exit(1);
}

if (icoAssets.length) {
  console.error(`Missing target for remaining bundle sources: ${icoAssets.length} un-bundled icons.`);
  process.exitCode = 1;
}

if (sfcAssets.length) {
  console.error(`Missing target for remaining bundle sources: ${sfcAssets.length} un-bundled SFC components.`);
  process.exitCode = 1;
}

function listFiles(folder, prefix = '') {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (relative === 'list.txt') return [];
    if (entry.isDirectory()) return listFiles(path.join(folder, entry.name), relative);
    if (entry.isFile()) return [relative];
    throw new Error(`Unsupported output entry: ${relative}`);
  });
}

// create list.txt of all files in the dist Folder
let listText = listFiles(output).join('\n') + '\n';
shell.ShellString(listText).to(output + '/list.txt');

console.log(`Packed ${assets.length} assets into ${output}.`);
