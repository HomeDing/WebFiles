---
title: Server Implementation Instructions
applyTo: "app.js,/server/*.ts"
description: Server implementation Details and instructions.
---

This guide describes the Node.js portal and device-simulation server in `server/`.


## Structure

| File                           | Responsibility                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `app.js`                       | Command-line entry point; parses yargs options and starts `HomeDingServer`.                                |
| `server/HomeDingServer.ts`     | Express application, HTTP/HTTPS setup, static files, API routes, and case/portal mode selection.           |
| `server/Registry.ts`           | Maps element type names to virtual-element classes and creates instances.                                  |
| `server/EventBus.ts`           | Creates virtual elements, dispatches actions, queues and executes events, and gathers state.               |
| `server/VirtualBaseElement.ts` | Base class for virtual elements: configuration, state, actions, and event-loop hooks.                      |
| `server/MockElements.ts`       | In-process element implementations used by simulation cases.                                               |
| `server/ProxyElement.ts`       | Virtual element implementation that reads configuration and state from a real device and forwards actions. |
| `server/Discover.ts`           | mDNS discovery of local HomeDing devices and the `/api/discovery` data source.                             |
| `server/ConfigCache.ts`        | Caches `env.json` and `config.json` fetched from discovered devices.                                       |
| `server/Logger.ts`             | Shared debug-based logging.                                                                                |

Compiled JavaScript is written to `dist-server/` by `npm run build:server`. `app.js` imports those compiled modules.


## Startup flow

1. `app.js` parses `-c`, `-m`, `-p`, `-s`, `-d`, and `-v`.
2. `HomeDingServer.start()` merges the supplied options with defaults and reads `settings.json`.
3. Express installs request monitoring, configuration, discovery, upload, state, file-list, and static-file handlers.
4. In case mode, `MockElements` is registered and configuration comes from the selected folder's `env.json` and `config.json`.
   Otherwise portal mode uses the root `env.json` and `config.json`.
5. `ProxyElement` is registered in both modes. `EventBus.startup()` activates the configured virtual elements.
6. The server listens over HTTP or HTTPS and the event bus loops every 200 ms.


## Element model

All virtual elements extend `VirtualBaseElement` and are identified by `type/id`, for example `switch/1`.
The registry in `RegistryClass` owns type registrations. Use `registry.registerType(typeName, Implementation)` before
`EventBus.startup()` creates elements.

Implementation hooks:

* `setConfig(bus, config, defaults?)` sets the event bus and merges configuration.
* `getState()` returns the current state for API responses.
* `doAction(action)` handles query actions.
* `loop()` performs periodic work and queues events.

Add mock implementations to `MockElements.ts` and register them from `MockElements.register()`. Keep proxy behavior in
`ProxyElement.ts` so it remains separate from local simulation behavior.


## HTTP API

The main routes are implemented in `HomeDingServer.ts`:

* `/` redirects to `index.htm`.
* `/api/discovery` lists discovered devices when discovery is enabled.
* `/api/config/:hostname` serves cached device configuration.
* `/api/state` returns the state of all active elements.
* `/api/state/:type/:id` returns or updates one element.
* `/api/list?path=...` lists server files.
* `/api/sysinfo` exposes portal system information.
* `/api/elements` and `/api/scan` provide element metadata and scan placeholders.
* `/$flush` clears the configuration cache.
* `/$setup*ext`, `/$update*ext`, and `/$upload*ext` serve built-in setup pages.
* `POST /` accepts multipart uploads in `uploads/`.

Case-specific static files are mounted before root static files, so files in the active case folder take precedence.


## Discovery and configuration

Discovery uses multicast DNS to query `_homeding._tcp.local`, builds device records from SRV/TXT responses, and removes
devices that have not answered for five minutes. `ConfigCache` fetches `env.json` and `config.json` from discovered hosts
and caches the merged result. `$flush` clears this cache.


## Event flow

State and actions follow this path:

```text
HTTP action -> EventBus.dispatch -> VirtualElement.doAction
Mock/Proxy state -> EventBus.allState/state -> /api/state response
VirtualElement.loop -> EventBus.queueEvents -> EventBus.executeEvents
```

Event actions use `type/id?action=value`-style strings; `$v` is replaced with the queued value.


## Modification rules

* Add or change Express routes in `HomeDingServer.ts`.
* Keep route handlers focused: registry/state/event logic belongs in the event bus and virtual elements.
* Preserve the `type/id` identity and `active`, `config`, `state`, `getState()`, `doAction()`, and `loop()` conventions.
* Register a new virtual element type explicitly in `RegistryClass` before it is used.
* Add case data under `case/<name>/` or `case-<name>/` and include `$board`, `env.json`, and `config.json`.
* Rebuild with `npm run build:server` and validate server changes with `npm run test:server`.
