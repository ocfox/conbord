# conbord

A web dashboard for [concord](https://github.com/concord-net/concord)'s Clash-compatible REST & WebSocket API.

<p align="center">
  <img width="3840" height="2160" alt="image_2026-12-23_01-11-31" src="https://github.com/user-attachments/assets/60294a18-dff8-49f8-8379-2d64da185b26" />
</p>

## Features

- Dashboard with outbound IP lookup, traffic sparklines, outbound mode, `Allow LAN` / `IPv6` toggles, memory usage, and a recent connections/logs feed
- Service status card with customizable checks (probes domestic services via `DIRECT` and others via `Proxy` / `GLOBAL` in rule mode)
- Proxies view with group filtering, selection, pin clearing, and delay testing
- Live and closed connections with search, sort, disconnect, and a details dialog (`Overview`, `Raw`, `Proxies`)
- Rules view with search, hit counts, provider updates, and per-rule disable toggles (`PATCH /rules/disable`)
- Tools for `tcp-concurrent`, `find-process-mode`, `log-level`, DNS / FakeIP cache flush, DNS lookup, and live logs
- Light / dark / system theme, color presets, and English / 简体中文 / 日本語

## Development

```sh
npm install
npm run dev      # proxies API requests to http://127.0.0.1:9090
```

## Build

```sh
npm run check
npm run build    # outputs to dist/ with relative base (./)
```

## Usage with Concord

Copy the contents of `dist/` into Concord's data directory (symlinks are rejected by Concord for `external-ui`):

```yaml
external-controller: 127.0.0.1:9090
external-ui: ui
```

Then open `http://127.0.0.1:9090/ui/`.

## Credits

- Code: [MIT](./LICENSE)
- Service icons: [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0-1.0)
- Country flags: [circle-flags](https://github.com/HatScripts/circle-flags) (MIT)
- Font: Google Sans Flex (OFL-1.1)
- Design inspired by Material 3 and FlClash / `prism_ui`
