#!/usr/bin/env node

// bin/packicons.js

// Combine SVG files into one SVG containing symbols.

import fs from 'fs';
import path from 'path';
import shell from 'shelljs';
import yargs from 'yargs';
import svgstore from 'svgstore';

const options = yargs(process.argv.slice(2))
  .usage('Usage: node bin/packicons.js [options] [svg-files...]')
  .example('node bin\\packicons.js "i\\*.svg" -o out.svg', 'pack SVG files into out.svg')
  .option('v', { alias: 'verbose', describe: 'Verbose logging', type: 'boolean', demandOption: false, default: false })
  .option('o', { alias: 'outfile', describe: 'Name of the output file', type: 'string', demandOption: false, default: 'icons.svg' })
  .alias('help', 'h')
  .parserConfiguration({ 'parse-positional-numbers': false })
  .strictOptions()
  .argv;

console.log('Packing icons...');

const iconStore = svgstore();
const files = options._.length
  ? options._.flatMap(input => {
    const matches = shell.ls('-d', String(input).replace(/\\/g, '/'));
    if (matches.code !== 0 || matches.length === 0) {
      throw new Error(`No files match ${input}`);
    }
    return [...matches];
  })
  : fs.readdirSync('./i', { withFileTypes: true })
    .filter(file => file.isFile() && file.name.toLowerCase().endsWith('.svg'))
    .map(file => path.join('i', file.name));

for (const file of files) {
  if (!file.toLowerCase().endsWith('.svg') || !fs.statSync(file).isFile()) {
    throw new Error(`Not an SVG file: ${file}`);
  }
  if (path.resolve(file) === path.resolve(options.outfile)) {
    throw new Error(`Output file is also an input: ${file}`);
  }
  if (options.verbose) console.log(`Adding ${file}`);
  const name = path.basename(file).toLowerCase().split('.')[0];
  iconStore.add(name, fs.readFileSync(file, 'utf8'));
}

let svgText = iconStore.toString();
svgText = svgText.replace(/\s+/g, ' ');
svgText = svgText.replace(/<symbol/g, '\n<symbol');
svgText = svgText.replace(/> </g, '><');

console.log(`writing ${options.outfile}...`);
fs.writeFileSync(options.outfile, svgText);
console.log('');

console.log('done.');
