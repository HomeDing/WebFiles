# Board components

The HomeDing board displays device elements as single-file web components (SFCs).
Component files live in [`hdw/`](../hdw/); reusable SFC controls and the loader live in
the separately maintained [`sfc/`](../sfc/) subsystem. The device firmware or the local
simulator serves the board and its assets.


## Loading and selecting components

[`board.htm`](../board.htm) loads `micro.js` utilities, `sfc/loader.js`, and
`board-bundle.sfc`. Its `<u-datahub>` provides `window.datahub`; `<u-toast>` reports
errors. The board waits for the SFC bundle before loading device data.

[`board-sfc-list.txt`](../board-sfc-list.txt) lists components in dependency order.
The loader registers them as custom elements. [`elements.json`](../elements.json)
maps each element type to its component through `sfc`, for example:

```json
"reference": {
  "sfc": "hdw-reference",
  "properties": ["reference", "invert"]
}
```

For each visible element, the board creates the mapped host with `class="card"`,
`id`, and `microid` set to the element path (such as `/reference/temp`). Hosts are
created in an inert document and inserted into the page so light-DOM SFCs upgrade on
insertion. An unknown mapped component is reported rather than silently substituted.
Types without an `sfc` mapping use `hdw-generic`. The `sys` metadata hides system
elements unless `board.htm#sys=true` is selected. No `u-control` host template is
needed.


## Data flow and bindings

On startup the board fetches `/elements.json`, `/env.json`, `/config.json`, and
`/api/state`. It publishes configuration and state to the data hub, creates cards as
elements appear, and polls `/api/state` every four seconds. After a successful action,
`window.updateState()` schedules an earlier refresh.

The board publishes lowercase, dot-separated paths such as `reference.temp.value`.
The SFC data hub supports `publish(path, object)`, `get(path)`,
`subscribe(pattern, callback)`, `unsubscribe(id)`, and `replay(path)`. A callback
receives `(path, value)`; `*` matches a single path segment and `**` matches
recursively. For direct subscriptions, subscribe before reading or replaying existing
data, and unsubscribe when the component disconnects.

Most cards extend [`HDWGeneric`](../hdw/hdw-generic.sfc). It derives the hub path from
`microid`, subscribes to the element's scalar properties, and reads current values
immediately. It calls `newData(path, key, value)` for initial and subsequent data,
clears removed values, unsubscribes on disconnect, and rebinds after `microid` changes.
The base class implements these light-DOM bindings:

* `u-text="key"` updates text content.
* `u-value="key"` updates a value or radio selection; a change sends that property.
* `u-active="key"` sets the active state on a `span` or `div`.
* `u-display="key"` shows or hides an element according to whether the value is nonempty.
* `u-color="key"` sets a `span` background color.
* `u-units="key"` adds a unit suffix to an input value sent on change.
* `u-action="key"` sends an action on click, using the element's `value` attribute or `1`.

Placeholders such as `${type}` and `${value}` in text or attributes are also updated
from the card's data. The `active` property toggles the card's `active` class.
`#cardHeader` in `board.htm` supplies a shared header via `u-include`.


## Actions

`HDWGeneric.dispatchAction(key, value)` sends a request to
`/api/state/<type>/<id>?<key>=<value>`. It also supports action paths containing
`${v}` and comma-separated action lists. Values are encoded, requests are queued in
order, failed responses are reported, and a successful action schedules a board state
refresh. Empty action values are not dispatched. The base click handler also handles
`.setconfig`, `.setactive`, and `.fullscreen`; change events on `u-value` controls
dispatch their current value.

Components that send requests directly must check the response and report failures.
When overriding an event handler, delegate unhandled events to the base handler so
standard card controls continue to work.


## Implementing a card

Use a light-DOM template so the shared board styles apply. A simple card can rely
entirely on the base class:

```html
<template light>
  <u-include ref="#cardHeader"></u-include>
  <div class="main form-grid">
    <label>Value:</label><output u-text="value"></output>
  </div>
</template>

<script>
  export default class HDWSample extends HDWGeneric {}
</script>
```

For custom behavior, initialize any elements required by `newData` before calling
`super.connectedCallback()`, because the base class can immediately deliver existing
data. Call `super.newData(path, key, value)` to retain standard bindings. Use lowercase
prototype event handlers, such as `onclick`, for the SFC loader. When overriding
observed attributes, retain `microid`; read host attributes in lifecycle callbacks.
Clean up custom subscriptions and timers in `disconnectedCallback()`.

For a new component:

1. Create `hdw/hdw-<type>.sfc` and reuse existing controls where practical.
2. Add it and any dependencies to `board-sfc-list.txt`, after their base components.
3. Add an explicit `sfc` mapping for each applicable type in `elements.json`.
4. Run `npm run sfc:board` to regenerate `board-bundle.sfc`, or `npm run sfc:dev`
   for an unminified development bundle.
5. Add or update the relevant simulator-backed board test and documentation.

Edit Sass sources in [`css/`](../css/) rather than generated CSS. Do not hand-edit
generated JavaScript or the board bundle. For detailed authoring conventions see
[`components.instructions.md`](../.github/instructions/components.instructions.md).


## Components with additional behavior

* [`hdw-scenes`](../hdw/hdw-scenes.sfc) groups scenes into one card and subscribes to
  scene data; [`hdw-button`](../hdw/hdw-button.sfc) groups buttons and distinguishes
  click, double-click, and long press.
* [`hdw-log`](../hdw/hdw-log.sfc) renders log data with `u-linechart`, reading the
  current file and, when available, its `_old.txt` archive.
* [`hdw-dstime`](../hdw/hdw-dstime.sfc) displays device and browser times and sends
  browser-local time; [`hdw-ntptime`](../hdw/hdw-ntptime.sfc) displays NTP settings.
  These system cards can be viewed using `#sys=true`.
* [`hdw-rfsend`](../hdw/hdw-rfsend.sfc) exposes buttons for configured on/off codes;
  [`hdw-rfcodes`](../hdw/hdw-rfcodes.sfc) displays and can resend a received code.
  The RF simulator records actions but does not transmit or receive RF.
* [`hdw-pwmout`](../hdw/hdw-pwmout.sfc) uses `u-vmeter` to show the value relative to
  the range, defaulting the meter maximum to 255 when no range is available.
* Display item components render inside a display card instead of displaying ordinary
  cards. See [`hdw-displayitem.sfc`](../hdw/hdw-displayitem.sfc) and its subclasses.


## Testing

Simulator cases under [`case/`](../case/) provide `env.json`, `config.json`, and a
`$board` state file. Build the server before running simulator tests:

```powershell
npm run build:server
npm run sfc:board
npm run test:board:air
```

Board test scripts use the `test:board:<case>` convention. The Playwright fixture
starts a simulator for each test, uses Microsoft Edge, and defaults to port 3123.
If that port is occupied, choose a free port, for example:

```powershell
$env:BOARD_TEST_PORT = '3124'
npm run test:board:air
```

To explore a case manually, run `node app.js --case=air` and open
`http://localhost:3123/board.htm`. Check initial and live updates, multiple instances,
missing values, action requests and errors, and reconnect behavior where relevant.
Use `npm run typecheck:ts` for client TypeScript changes and `npm run build:css` plus
`npm run test:css` for style changes.
