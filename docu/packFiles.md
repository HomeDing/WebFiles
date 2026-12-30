# Packing files from a manifest

`bin\packFiles.js` packs files using a JSON asset definition and writes them to a
chosen output folder. Run it from the repository root with Node.js and the project
dependencies installed:

```powershell
node bin\packFiles.js dist-assets.json dist --verbose
```

Both the manifest and output folder are required. Asset source paths and SFC list
entries are resolved from the current working directory; target paths are relative to
the output folder. The supplied [`dist-assets.json`](../dist-assets.json) describes the
standard board assets.


## Options

* `-v`, `--verbose`: log each asset.
* `-d`, `--develop`: leave SFC component markup unminified; other processing is unchanged.
* `--clean`: delete the existing output folder and its contents before packing.
* `-h`, `--help`: show command help.

By default the packer overwrites matching output files and retains other files. Use
`--clean` when a fresh output is desired. **Check the output path carefully:** cleaning
does not protect source files, including those referenced by SFC lists or glob patterns.
All output contents are deleted before asset processing, even if packing later fails.

```powershell
node bin\packFiles.js dist-assets.json dist --clean --develop
```

The packer creates the output folder and its `sfc` subfolder. Other target subfolders
must already exist. It writes `list.txt` with the relative paths of output files,
excluding `list.txt` itself; retained files are also listed. Asset processing errors
stop the command with a nonzero exit status and may leave partial output.


## Asset definitions

The manifest is a JSON array. Each entry has a mode `m`, a source `src`, and an
optional target `tar`. For non-bundle modes, if `tar` is omitted, `src` is also used
as the target.

```json
[
  { "m": "c", "src": "elements.json" },
  { "m": "css", "src": "css/iot.scss", "tar": "iotstyle.css" },
  { "m": "sfc", "src": "@dist-sfc-list.txt", "tar": "board-bundle.sfc" },
  { "m": "ico", "src": "i/default.svg" },
  { "m": "ico", "src": "i/device.svg", "tar": "icons.svg" }
]
```

* `c`: copy a file.
* `m`: minify HTML, including embedded CSS and JavaScript.
* `js`: minify JavaScript and remove console and debugger statements.
* `json`: parse and minify JSON.
* `css`: compile Sass or SCSS to compressed CSS.
* `xml`: remove whitespace following XML or SVG tags.
* `sfc`: collect SFC component names, glob patterns, or `@` list files, then bundle
  them using `sfc\bin\pack-sfc.js`.
* `ico`: collect SVG file paths or glob patterns, then bundle them as SVG symbols
  using `bin\packicons.js`.

Short asset definitions are available for these modes:

* `{ "copy": "source.txt", "tar": "target.txt" }`
* `{ "minify": "page.htm" }`
* `{ "js": "script.js" }`
* `{ "json": "data.json" }`
* `{ "css": "css/iot.scss", "tar": "iotstyle.css" }`
* `{ "xml": "browserconfig.xml" }`
* `{ "sfc": "hdw/hdw-switch.sfc", "tar": "board-bundle.sfc" }`
* `{ "ico": "i/*.svg", "tar": "icons.svg" }`

Short asset definitions are also supported:

* `{ "copy": "source.txt", "tar": "target.txt" }`
* `{ "minify": "page.htm", "tar": "page.htm" }`
* `{ "xml": "browserconfig.xml" }`
* `{ "sfc": "hdw/hdw-switch.sfc", "tar": "board-bundle.sfc" }`

For `sfc` and `ico`, an entry with `src` adds a source to that mode's collection.
An entry with `tar` writes a bundle from the collected sources and clears that
collection. An entry can have both fields, or `tar` alone. Sources left over at the
end are reported as an error. Missing inputs are reported by the respective packer
when the target is processed. With no icon sources, `packicons.js` uses its default
`i` folder; `pack-sfc.js` requires at least one source.

Targets must resolve inside the output folder. Relative destination paths are
converted to lowercase without changing the casing of the output folder or repository
path.

The packer does not reject duplicate targets, so a later entry can overwrite an
earlier one.

It also writes `list.txt` after processing all entries. Keep inputs
separate from output files. SFC bundles are written directly to the output folder;
the source-tree bundle is not regenerated.
