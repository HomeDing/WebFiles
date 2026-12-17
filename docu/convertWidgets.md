# Re-implementing Widgets as SFC Components

When moving a widget from `/src/*Widget.ts` to `/hdw/*.sfc`, preserve its behavior and rendered UI while moving component-specific layout and behavior into the SFC.

## Migration checklist

1. **Understand the existing behavior.** Trace the widget lifecycle, hub subscriptions and replay, data bindings, actions, and any coordination between instances. Inspect the page templates and the case configuration that exercises it. Preserve the existing user-visible HTML and interaction unless a redesign is explicitly intended.

2. **Move the layout into the SFC.** Put the widget's inner markup in its `<template>` (often `<template light>` for existing board styles). Pages should provide only a host element in `#u-templates`, for example:

   ```html
   <hdw-scenes class="card" u-control="scene" microID="${id}"></hdw-scenes>
   ```

   Do not hardcode creation of the custom element in a page script. Let the existing `micro.insertTemplate()` flow find and clone the `[u-control]` template.

3. **Keep special behavior inside the component.** If several widget instances contribute to one visible card, retain that aggregation in the SFC: identify the first live instance as the shared card, hide later instances, and route each instance's data to its corresponding UI. Ignore template instances when selecting the live shared instance; elements under `#u-templates` are not rendered controls.

4. **Use the correct data hub and lifecycle.** `board.htm` publishes element data to the SFC `window.datahub`; its paths and callbacks differ from the legacy `window.hub`. The board mirrors updates to the legacy hub for widgets and dialogs not yet migrated. Other pages can still use the legacy hub. Initialize subscriptions only when the component is live and its template DOM is ready; subscribe before reading current state, and unsubscribe on disconnect. Keep SFC event-handler names lowercase, such as `onclick`.

5. **Preserve actions and errors.** Keep the existing action semantics and state-refresh behavior; encode values once. `HDWGeneric` queues action lists sequentially and reports failures without blocking subsequent actions. Check responses and report failures for direct fetches.

6. **Update all integration points.** For `board.htm`, add the SFC to `board-sfc-list.txt` after its dependencies and run `npm run sfc:board` to generate `board-bundle.sfc`, which the page loads. Add the host template and component loading to any other page that uses it. Remove the old widget registration/import from both `src/micro.ts` and `src/micro-mini.ts` once no legacy page depends on it. Ensure deployment serves the component file or generated bundle.

## Verification

- Run the TypeScript typecheck and lint after removing the old widget.
- Run `npm run sfc:board` to build and validate the board SFC bundle. Use `npm run sfc:dev` for an unminified bundle.
- Run the relevant Node.js case server and test the actual case `env.json`/`config.json`.
- Check initial hub replay, live data updates, multiple instances, one visible aggregated card, no-data behavior, and the action request/response.
- Run `npm run test:board` for the DHT board integration tests. They require Microsoft Edge and start their own simulator on port 3123; stop any existing server on that port first, or set `BOARD_TEST_PORT` to an available port.

For scene elements, the simulator can be started with `node app.js -m=false -d -c=scene` using the configuration from the /case/scene folder.
After migrating find a test case with the migrated widget or create a new one when none was found.

## Log widget notes

`LogWidget` renders the configured log card and loads the current log file plus its optional `_old.txt` archive. Keep the chart and its header inside `hdw-log.sfc`; the board only needs an `hdw-log` host in `#u-templates`. Load the SFC after `hdw-generic` and ensure `u-linechart` is available from the shared SFC bundle. Initialize chart defaults before replaying the legacy hub so the first `filename` update can draw immediately. Preserve the current/old file ordering, CSV row filtering, chart options, and refresh behavior; report failures when the current file cannot be loaded.

Test against `/case/air` using `node app.js -m=false -d -c=air` to exercise configured log cards and real data files.

## Button widget notes

`ButtonWidget` supports both `button` (labelled from `title`) and `webbutton` (labelled from `description`). Preserve its shared `.btnPanel` grouping and distinguish the label key through a host attribute. Keep short-click dispatch delayed by 250 ms so a following double-click can cancel it; dispatch `doubleclick` for double-clicks and `press` for pointer presses longer than 800 ms. Test all three actions using the `/case/radio` configuration.
