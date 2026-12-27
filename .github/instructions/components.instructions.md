---
name: homeding-webfiles-ui
applyTo: "*.sfc,src/*Widget.ts"
description: >-
  Implement and maintain HomeDing board components as single-file web components in hdw/.
---

# HomeDing board components

Use SFCs in `hdw/hdw-<type>.sfc` for board cards. Do not introduce legacy
`src/*Widget.ts` controls or `u-is` templates. See
[`docu/board-components.md`](../../docu/board-components.md) for the architecture,
bindings, examples, and verification workflow.


## Authoring

* Extend `HDWGeneric` for element cards; extend `UComponent` for independent controls
  or components with their own data handling.
* Use `<template light>` for cards so project styles apply. Prefer existing CSS classes
  and bundled `u-*` components over new dependencies.
* Include the standard header with `<u-include ref="#cardHeader"></u-include>` where
  appropriate. Data keys and attribute names are lowercase on the board.
* `HDWGeneric` subscribes to `window.datahub`, reads current data, binds scalar updates,
  unsubscribes on disconnect, and rebinds when `microid` changes. Initialize DOM
  references needed by `newData` **before** `super.connectedCallback()` because
  initial data can be delivered immediately.
* When overriding lifecycle methods, call the corresponding `super` method. Clean up
  additional subscriptions, timers, and listeners on disconnect. Keep template
  instances under `#u-templates` inert where a component can be used there.
* Declare `observedAttributes` for attributes a component observes; include `microid`
  when overriding it in an `HDWGeneric` subclass. Read host attributes in lifecycle
  callbacks, not in the constructor.
* Event handlers are lowercase prototype methods such as `onclick`, `onchange`, and
  `ondblclick`. Delegate unhandled events to the base class where appropriate.
* Use `u-text`, `u-value`, `u-active`, `u-display`, `u-color`, `u-units`, and
  `u-action` bindings when suitable. `${key}` placeholders in light DOM are bound by
  `HDWGeneric`; do not use empty placeholders.
* Use `this.dispatchAction(key, value)` for card actions. It encodes values, queues
  requests, reports failures, and schedules a state refresh after successful actions.
  Check HTTP status and report errors for direct requests.
* Preserve aggregation, interactions, and behavior across multiple instances,
  reconnection, missing data, and updates. Read the actual component and base class
  before changing behavior.


## Registration and verification

1. Add the component and its dependencies to `board-sfc-list.txt` in dependency order,
   after `hdw\hdw-generic` when extending it.
2. Set `sfc` in `elements.json` for each applicable element type. The board creates
   hosts with `microid`, `id`, and `class="card"`; no `u-control` is needed.
3. Run `npm run sfc:board` to regenerate `board-bundle.sfc`; use `npm run sfc:dev` for
   an unminified bundle. Do not edit generated assets by hand.
4. Add or update a focused `test/board-<case>.spec.js` integration test and run the
   corresponding `npm run test:board:<case>` script. Test initial and live data,
   actions and failures, missing data, and multiple instances as applicable.
5. Update relevant documentation. For style changes edit `css/*.scss`, not generated
   CSS, and follow the CSS instructions.

The `sfc/` subsystem is maintained separately; do not modify it as part of a WebFiles
component change unless explicitly requested. Keep device bundles small.
