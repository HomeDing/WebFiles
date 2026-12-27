# Packing icons

The icon packer combines SVG files into one SVG sprite containing `<symbol>` elements.
Run the commands below from the repository root with Node.js and the project
dependencies installed.


## Pack the default icons

```powershell
npm run pack:icons
```

With no input arguments, the packer reads all SVG files directly in `i` and writes
`icons.svg` in the current directory. Existing output is overwritten.


## Select inputs and output

Pass one or more SVG paths after `--`. Use `-o` or `--outfile` to choose another
output file:

```powershell
npm run pack:icons -- i\audio.svg i\bulb.svg -o selected-icons.svg
```

Quoted glob patterns can select multiple files. For example, pack every SVG in `i`
and print each input:

```powershell
node bin/packicons.js "i\*.svg" --outfile custom-icons.svg --verbose
```

Paths are relative to the current working directory. When inputs are supplied, only
the selected files are packed. A missing file, an unmatched pattern, a non-SVG input,
or an output path that is also an input causes an error.


## Options

* `-o`, `--outfile`: output path; defaults to `icons.svg`.
* `-v`, `--verbose`: log each input file.
* `-h`, `--help`: show command help.

The script can also be called directly:

```powershell
node bin\packicons.js --help
node bin\packicons.js i\audio.svg -o audio-icons.svg -v
```


## Use a packed icon

Each symbol ID comes from the input filename, lowercased and truncated at its first
period. For example, `i\audio.svg` becomes `audio`:

```html
<svg class="icon"><use href="selected-icons.svg#audio"></use></svg>
```

Serve the generated sprite alongside the page that references it.
