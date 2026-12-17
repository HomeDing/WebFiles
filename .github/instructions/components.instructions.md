---
name: homeding-webfiles-ui
applyTo: "*.sfc,src/*Widget.ts, src/microRegistry.ts, src/microHub.ts"
description: >-
  Implement, fix and migrate web UI components (cards/widgets) for the embedded webserver of HomeDing devices
  in the HomeDing/WebFiles repository. New components are Single File Components (SFC, mathertel/sfc) in
  hdw/hdw-<type>.sfc; legacy src/*Widget.ts micro controls are migrated to SFC. Use for: "new HomeDing card",
  "board.htm widget", "hdw-*.sfc", "convert widget to sfc", "micro.js widget", "WebFiles UI component".
---

# HomeDing WebFiles UI Components (SFC first)

This skill covers the browser side of HomeDing devices: the files in
[HomeDing/WebFiles](https://github.com/HomeDing/WebFiles). The device (firmware
[HomeDing/HomeDing](https://github.com/HomeDing/HomeDing)) serves them from its file system. Components are built with
[mathertel/sfc](https://github.com/mathertel/sfc). Documentation is at <https://homeding.github.io>.

> **Golden rule:** every new or reworked UI component is an **SFC** in `hdw/hdw-<type>.sfc`.
> Never add a new `src/*Widget.ts` / `@MicroControl(...)` widget. You may change legacy widgets only for small bug fixes
> or to keep them working until they are migrated.

## 1. Architecture you must understand first

| Part | Location | Role |
| --- | --- | --- |
| Legacy micro framework | `src/micro.ts`, `src/micro-mini.ts`, `src/microRegistry.ts`, `src/microHub.ts`, `src/*Widget.ts` | Built by esbuild into `micro.js` (full) / `micro-mini.js` (minimal). Provides the hub, template registry and `u-is` mixin widgets. |
| SFC loader | `sfc/` (git submodule of mathertel/sfc), `sfc/loader.js` | `window.loadComponent(list, base)`, base class `UComponent`, generic `u-*` components. |
| HomeDing SFC widgets | `hdw/hdw-*.sfc` | Cards for element types. `hdw-generic.sfc` (class `HDWGeneric`) is the base class. |
| Bundle list | `board-sfc-list.txt` | Ordered list packed into `board-bundle.sfc` (`npm run sfc:board`). |
| Dashboard page | `board.htm` (+ `board-templates.htm`, `board-new.htm`) | Creates one card per element instance from templates in `#u-templates`. |
| Element metadata | `elements.json` | Per type: `ui` (template name), `icon`, `sys`, `extends`, properties/actions/events. |
| Styles | `css/*.scss` → `iotstyle.css` | Generated CSS. Never edit `iotstyle.css` / `docstyle.css` by hand. |
| Simulator | `server/`, `app.js`, `case/<name>/` | Express portal that mocks the device (`env.json`, `config.json`, `$board` state). |

### Runtime flow on `board.htm`

1. `board.htm` imports `micro.js` and exposes `window.hub`, `window.setAttr`, `window.toBool` and `window.debounce`.
2. `/sfc/loader.js` loads, then `window.boardComponentsLoaded = window.loadComponent('board-bundle.sfc', '/')` runs.
   `DOMContentLoaded` waits for this promise before it calls `loaded()`.
3. `/api/state` is polled every 4 s and published to `window.datahub`; updates are mirrored to the legacy hub.
   `window.updateState()` forces a refresh about 200 ms after an action.
4. For every new element path without a `[microID="<path>"]` node, the page calls
   `micro.insertTemplate(panel, <ui>, {icon, id, type})`. `<ui>` is the element type, or `elements.json[type].ui` as a
   fallback, or `'generic'`. Elements marked `sys` are hidden unless the URL hash has `#sys=true`.
5. `insertTemplate` clones `#u-templates [u-control="<ui>"]`, replaces the `${...}` placeholders, and appends the clone
   to the panel. A legacy template carries `u-is="<widget>"`, which `micro.attach` mixes in. An SFC template is simply the
   custom element tag, which the browser upgrades itself.

### Data hubs

- Paths look like `/<type>/<id>?<key>`. Matching is lowercase. `*` matches `[^/?]*` and `**` matches `\S*`.
- API: `subscribe(match, cb(path, key, value), replay = false)` returns an id, plus `replay(id)`, `unsubscribe(id)`,
  `publishObj(obj)`, `publishValue(path, key, value)`, `read(path)` and `write(path, key, value)`.
- `board.htm` uses the SFC `window.datahub` with dot-separated paths and `(path, value)` callbacks. `HDWGeneric`
  subscribes there, reads existing data after subscribing, and unsubscribes on disconnect. The board mirrors updates
  into `window.hub` for legacy controls; other pages can still use the legacy hub directly.

### Device REST API used by UI code

- `GET /api/state` returns all element states. `GET /api/state/<type>/<id>?<key>=<value>` sends an action.
- `/api/elements`, `/env.json`, `/config.json` and `/elements.json` provide configuration and metadata.
- Size limits: the full dist must stay ≤ 1 MB and the minimal set ≤ 128 KB. Keep components small and avoid dependencies.

## 2. SFC authoring rules (mathertel/sfc + HomeDing conventions)

An `.sfc` file is HTML with up to three parts:

- `<template light|open|closed>`: HomeDing cards use **`light`**, so the global `iotstyle.css` applies.
- `<style [scoped]>`: a non-scoped style is copied into `<head>` once (low priority). Prefer the existing iotstyle classes.
- `<script>`: must `export default class X extends HDWGeneric|UComponent {}`. The class becomes `window.X`, so
  subclasses can reference it.

Rules:

1. **Base class:** extend `HDWGeneric` for element cards, which gives you the u-* bindings, hub subscription and
   actions. Extend `UComponent` only for small reusable controls (for example `hdw-onoff`) that have no element binding.
2. **Attributes:** declare `static observedAttributes = ['microid', ...]`. The loader creates property proxies for
   them. Read state in `init()` / `attributeChangedCallback`, **never through `getAttribute` in the constructor**.
   HTML attributes are lowercase (`microID` is read as `microid`).
3. **Event handlers** are prototype methods named all-lowercase, such as `onclick`, `onchange`, `oninput` and
   `ondblclick`. The loader registers them automatically, and camelCase names are reported as errors. Do **not** use the
   legacy `on_click` style.
4. **Lifecycle:** constructor → `connectedCallback` → `init()` (deferred until the DOM is ready and scripts imported with
   `importScript()` are loaded). Always call `super.connectedCallback()` / `super.init()` when you override them.
5. **Template guard:** the host element also exists inside the hidden `#u-templates`. Start any behavior with
   `if (this.closest('#u-templates')) return;` so template instances don't subscribe or fetch.
6. **Subscribe, then read current data:** `HDWGeneric` handles the data hub subscription, initial data and cleanup.
   Initialize subclass fields needed by `newData` before calling `super.connectedCallback()`.
7. **Placeholders:** `${name}` in text nodes and attributes of the light template is re-rendered from the element data
   (HDWGeneric). Always write a key name, because `${}` is a bug.
8. **Binding attributes** (handled by HDWGeneric.newData, the same as the legacy GenericWidget):
   - `u-text="key"`: textContent.
   - `u-value="key"`: input/select/output value (radios are checked).
   - `u-active="key"`: boolean state (adds the `active` class and a 0/1 value).
   - `u-display="key"`: show/hide.
   - `u-color="key"`: background color.
   - `u-units="key"`: unit suffix for values sent on change.
   - `u-action="type/id?key=${v}"` or `u-action="key"`: action on click.
   - The `.setconfig`, `.setactive` and `.fullscreen` classes are standard card buttons.
   - The `active` key toggles `.active` on the card.
9. **Actions:** use `this.dispatchAction(key, value)`. It queues `/api/state<microid>?key=value`, or for a key that
   contains `/` an action URL with `${v}` replaced. It sends requests in sequence and calls `updateState()`. When you
   call `fetch` directly, **check `response.ok`** and report errors (for example with `u-toast`). Preserve action
   semantics and encode each value once.
10. **Globals available on board pages:** `hub`, `datahub`, `toBool`, `setAttr`, `debounce` and `updateState`. Do not
    depend on `getHashParams` (it is not global). Use `window.` explicitly if lint complains.
11. **Logging:** use `console.debug` only (console/debugger statements are stripped when packing). Don't leave `debugger`.
12. **Reuse u-components** from the shared bundle rather than writing your own: `u-include` (card header via
    `<u-include ref="#cardHeader">`), `u-linechart`, `u-piechart` and `u-toast`. Other sfc components (`u-switch`, `u-color`,
    `u-time`, `u-duration`, `u-gauge`, `u-radiogroup`, `u-tabs`, `u-form-dialog`, …) must be added to
    `board-sfc-list.txt` before you use them. Mind the size budget.
13. **Header comment** at the top of every new file:

    ```html
    <!--
      File: hdw-<type>.sfc
      Copyright (c) 2026 by Matthias Hertel, http://www.mathertel.de
      This work is licensed under a BSD 3-Clause style license, see https://www.mathertel.de/License.aspx
      HomeDing widget for <type> elements: <one line purpose>
    -->
    ```

## 3. Templates

### 3.1 New card component `hdw/hdw-<type>.sfc`

The template-only variant (enough for most "generic" cards):

```html
<!--
  File: hdw-sample.sfc
  ...header as above...
-->
<template light>
  <u-include ref="#cardHeader"></u-include>
  <div class="block">
    <label>Value:</label><span u-text="value"></span><span>${unit}</span>
  </div>
  <div class="block">
    <label>Mode:</label>
    <select u-value="mode"><option>on</option><option>off</option></select>
  </div>
  <div class="block">
    <button u-action="start">Start</button>
  </div>
</template>

<script>
export default class HDWSample extends HDWGeneric {}
</script>
```

The variant with behavior:

```html
<template light>
  <u-include ref="#cardHeader"></u-include>
  <div class="u-bar"><div class="current"></div></div>
  <div class="block"><label>Level:</label><span u-text="value"></span>%</div>
</template>

<script>
export default class HDWSample extends HDWGeneric {
  static observedAttributes = ['microid'];

  connectedCallback() {
    if (this.closest('#u-templates')) return;
    this._bar = this.querySelector('.u-bar .current');
    super.connectedCallback();
  }

  // called by HDWGeneric for every key/value of this element
  newData(path, key, value) {
    super.newData(path, key, value);
    if (key === 'value' && this._bar) {
      this._bar.style.width = `${Math.max(0, Math.min(100, Number(value)))}%`;
    }
  }

  onclick(evt) {
    super.onclick?.(evt);
    if (evt.target.closest('.reset')) this.dispatchAction('value', 0);
  }
}
</script>
```

Always check the real method signatures in `hdw/hdw-generic.sfc` before you override anything. Keep the `super` calls.

### 3.2 Host element in the page templates

Add this inside `<div id="u-templates">` of **every** page that should show the card (`board.htm`,
`board-templates.htm`, and `ding.htm` if relevant). Replace the legacy `div` that has the same `u-control`:

```html
<hdw-sample class="card" u-control="sample" id="${id}" microID="${id}"></hdw-sample>
```

- `u-control` is the element type or the `ui` name used in `elements.json`.
- To reuse a card for related types, set `"ui": "sample"` in `elements.json` instead of duplicating templates.

## 4. Integration checklist (new component or migration)

1. Create `hdw/hdw-<type>.sfc` (sections 2 and 3).
2. Add `hdw\hdw-<type>` to `board-sfc-list.txt`, **after `hdw\hdw-generic`** and after any SFC it extends or uses.
3. Put the host element into `#u-templates` on every page that uses the type, and remove the legacy template there.
4. Update `elements.json` `ui` mappings if several types share the card.
5. Once no page uses the legacy widget any more, remove its `@MicroControl` import/registration from **both**
   `src/micro.ts` and `src/micro-mini.ts` and delete `src/<X>Widget.ts`. Keep shared helpers in `utils.ts`.
6. Run `npm run sfc:board` to rebuild `board-bundle.sfc`. Use `npm run sfc:dev` for an unminified bundle while debugging.
7. If you changed CSS, edit `css/*.scss` and run `npm run build:css`.
8. Update the docs (`docu/`, the homeding.github.io element page) if the card's behavior changed visibly.

## 5. Verification

```powershell
npm run test            # tsc typecheck (src) + stylelint
npm run build:ts        # legacy bundle still builds (micro.js) after removing widgets
npm run build:ts-mini   # micro-mini.js still builds
npm run sfc:board       # bundle packs without "File not found"
node app.js -m=false -d -c=<case>   # simulator on http://localhost:3123/board.htm
```

- Use or create a case in `case/<name>/` with `env.json`, `config.json` and a `$board` state file that contains the
  element type (examples: `scene`, `air`, `radio`). Edit `$board` while the server runs to simulate live updates.
- Check in the browser:
  - The card is created once per instance, and multiple instances work independently.
  - The initial values come from replay.
  - Live updates arrive through the 4 s poll.
  - An element with no data or missing keys doesn't throw.
  - Every action sends the same URL as before (see the Network tab), errors are reported, and the state refreshes.
  - `setconfig`, `setactive` and `fullscreen` still work.
  - No console errors, and the template instance in `#u-templates` stays inert.
- Before a release, run `npm run pack:dist` / `pack:minimal` and confirm the size limits (1 MB / 128 KB).

## 6. Remaining component gaps

1. **`hdw-air.sfc`:** the co2 placeholder is `${}`. Use the correct key.
2. **`hdw-onoff.sfc`:** move the `getAttribute` reads from the constructor into `observedAttributes`/`init()`.
3. **`hdw-digitalvalue.sfc`:** the header comment names the wrong file (`hdw-switch`).

`HDWGeneric` handles standard clicks, action errors, queued action lists and subscription lifecycle. The legacy
`GenericWidget` still has its own action-list behavior; do not assume fixes to the SFC base apply to legacy controls.

## 7. Migration inventory (remaining legacy widgets → SFC)

Already SFC: `generic` (base), `value`, `air`, `switch`, `onoff`, `digitalvalue`, `reference`, `schedule`, `scenes`, `button`, `log`.

Use `docu/convertWidgets.md` as the official procedure:

1. Understand the behavior.
2. Move the markup into `<template light>`.
3. Keep any special behavior, such as aggregation, inside the component.
4. On `board.htm`, use `window.datahub`; retain the legacy hub fallback for other pages. Subscribe before reading
   current data, unsubscribe on disconnect, and use lowercase handlers.
5. Preserve the action URLs and check the responses.
6. Update all integration points.

Suggested order: template-only cards first, then behavioral widgets, then the display family last.

### Wave 1: template-only (`u-is="generic"` divs). Each becomes `export default class HDWX extends HDWGeneric {}`

| Template (`u-control`) | Page | Target SFC | Notes |
| --- | --- | --- | --- |
| `generic` | ding.htm | `hdw-generic` host | The board fallback is already SFC; preserve the other page's header and behavior when migrating it. |
| `dallas` | board-templates.htm | `hdw-dallas` | Temperature display. |
| `rfcodes` | board.htm | `hdw-rfcodes` | |
| `stripe` | board.htm | `hdw-stripe` | Also used for `neo` and `apa102` through `ui`. Consider using a shared `hdw-color` later. |
| `light` | board.htm | `hdw-light` | Migrated for `my9291` in the bulb case. |
| `tm1637` | board.htm | `hdw-tm1637` | |
| `ina2xx` | board.htm | `hdw-ina2xx` | Used for `ina219` and `ina226`. |
| `radio` | board.htm | `hdw-radio` | Test case `radio`. |
| `my` | board.htm | `hdw-my` | |
| `displaylcd` | board-templates.htm | `hdw-displaylcd` | |
| `device` (ding.htm) | ding.htm | `hdw-device` | ding.htm still uses the old `u-is="include"`. Switch it to `u-include`. |

### Wave 2: behavioral widgets (`src/*Widget.ts`)

| Legacy widget | Target SFC | Behavior to preserve |
| --- | --- | --- |
| `TimerWidget` (`timer`, form template in board-templates.htm and ding.htm) | `hdw-timer` | `toSeconds()` for waittime/pulsetime/cycletime/time. Draw the `.u-bar .pulse` / `.current` widths from these values. Keep the start/stop/next actions. Consider `u-duration`. |
| Legacy `ValueWidget` (`u-is="value"`) | Removed | No active selector remains: `board.htm` uses `hdw-value`, while `ding.htm`'s `u-control="value"` template uses `generic` and nested `input`. |
| `InputWidget` (`input`, nested `u-is="input"`) | `hdw-input` (UComponent) or `hdw-onoff` | Range/switch/checkbox, `.up`/`.down` buttons, toggle. Emit a bubbling `change` so that HDWGeneric's `onchange` dispatches it. |
| `SelectWidget` (`select`) | `hdw-select` | Migrated for the bulb scene selector; reads nested options from DataHub and dispatches `index` on change. |
| `PWMoutWidget` (`pwmout`) | `hdw-pwmout` | `.ux-levelbar` border-bottom-width proportional to value/range. |
| `BL0937Widget` (`bl0937`) | `hdw-bl0937` | Shows the current or the voltage row depending on `mode`. Mode switch action. |
| `ColorWidget` (`color`) | `hdw-color` | Migrated for the bulb color card. Preserves `wwrrggbb` normalization, color/white/brightness/duration actions, and `config=wrgb` white controls using DataHub. |
| `DSTimeWidget` (`dstime`) | `hdw-dstime` | `.setnow` click sends `time` as an ISO local date. A 200 ms interval updates the `.setnow` text; clear it in `disconnectedCallback`. |
| `modal` (`u-is="modal"`) | `u-form-dialog` / native `<dialog>` | Preserve the `#configElement` dialog and its standard setconfig action. |

### Wave 3: display family (only in `micro.ts`, not in micro-mini)

| Legacy widget | Target SFC | Behavior to preserve |
| --- | --- | --- |
| `DisplayWidget` (`display`) | `hdw-display` | Size `.display` from width/height/rotation. Zoom 2 when ≤128 px. Background color. `page` shows the items of the current page. Used for all `display*` types through `ui`. |
| `DisplayItemWidget` (base) | `hdw-displayitem` (base class, bundle before its subclasses) | Find the parent `.panel .display`. `grid` attribute (ch/em vs px). x/y/page/color/background. Card hidden unless sys. |
| `DisplayTextWidget` | `hdw-displaytext extends HDWDisplayItem` | Span with prefix/value/postfix and fontsize. |
| `DisplayDotWidget` | `hdw-displaydot extends HDWDisplayItem` | Dot with value-driven on/off. |
| `DisplayLineWidget` | `hdw-displayline extends HDWDisplayItem` | Line x0/y0 → x1/y1. |
| `DisplayButtonWidget` | `hdw-displaybutton extends HDWDisplayItem` | Clickable area that dispatches the button action. |

Display items render **into another card** (the display) and are hidden themselves. Keep the template guard, and
handle the case where the display card is created after the item card (wait for or re-find the display in `newData`).

### End state

When all rows are migrated:

- `micro.ts` / `micro-mini.ts` keep only the hub, the template insertion and the utilities.
- No `u-is` remains in `board*.htm` / `ding.htm`.
- `GenericWidget.ts` and `microControls.ts` can be removed.

The board already uses `window.datahub`; migrate other pages and retire the legacy hub separately.

## 8. Do / Don't

- Do read the legacy widget, its template(s), and a case config before changing anything. Keep the visual and
  network behavior identical unless you were asked to change it.
- Do make one widget per change, with its test case and the integration steps from section 4.
- Do keep the components tiny: no frameworks, no external fetches, no new npm runtime dependencies.
- Don't edit generated files (`micro.js`, `board-bundle.sfc`, `iotstyle.css`, `dist*`, `upload.h`).
  Regenerate them instead.
- Don't edit files in the `sfc/` submodule from WebFiles. Change them upstream in mathertel/sfc.
- Don't create cards from page scripts. Always use the `#u-templates` host + `micro.insertTemplate` flow.

## References

- WebFiles: <https://github.com/HomeDing/WebFiles>. See `docu/convertWidgets.md`, `.github/copilot-instructions.md`, `hdw/`, `src/`.
- SFC: <https://github.com/mathertel/sfc>. See `sfc-cheats.md`, `src/loader.ts`, `doc/u-*.md`, `.github/instructions/new-sfc.instructions.md`.
- Firmware and element behavior: <https://github.com/HomeDing/HomeDing>.
- Docs: <https://homeding.github.io> (elements, web services `/api/state`).

---

I wrote the skill to WebFiles-Skill.md (341 lines, named homeding-webfiles-ui). It's based on the WebFiles and sfc source code and the official migration guide in the WebFiles repo (docu/convertWidgets.md). I checked the example code against the real hdw/*.sfc files, but none of the commands or examples have been run against the repo.

What the skill covers:

SFC first: new components must be SFC files in hdw/hdw-<type>.sfc, extending HDWGeneric. Adding new src/*Widget.ts widgets is ruled out.
How the UI works: how board.htm loads the bundle and creates one card per device element, how the data hubs work, and the device REST API calls the UI uses.
Authoring rules: the rules for writing SFC cards, and two ready-to-use starting templates (one with markup only, one with behavior).
Integration checklist: which files to update when adding a component, and when to remove the old widget from micro.ts and micro-mini.ts.
Verification: the npm commands, the local device simulator, and a browser checklist.
Migration plan for every remaining widget, in three waves:
Wave 1: the template-only cards.
Wave 2: the remaining widgets with behavior (timer, input, pwmout, bl0937, dstime, modal), with the behavior each must keep.
Wave 3: the display family last.
Fix these first: while reading the code I found gaps that the migrated widgets would trip over. The skill lists them as things to fix before migrating:


hdw-air has an empty ${} placeholder for co2.
hdw-onoff reads its attributes in the constructor, which the sfc guidelines advise against.
To use it, save it as SKILL.md in a folder of its own, for example `.github/skills/homeding-webfiles-ui/SKILL.md` in the WebFiles repo.

