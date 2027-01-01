# Hexchora Documentation

[简体中文](./README.zh-CN.md) | [English](./README.md)

Source for the Hexchora documentation site, built with VitePress. The site provides Chinese (default) and English (`/en/`) documentation.

Live site: <https://hexchora.github.io/docs/>

## Repository layout

- `.vitepress/` — VitePress configuration, theme and home page components
- `concepts/`, `setup/`, `tasks/`, `reference/`, `about/` — Chinese documentation
- `en/` — English documentation, paired with the Chinese pages
- `reference/api/`, `en/reference/api/` — API reference, with the Chinese and English copies as the single authoritative source
- `public/` — static assets and diagrams

## Local development

Node.js 24 or a compatible version is required.

```bash
npm ci
npm run docs:dev       # local preview at /docs/
npm run docs:build     # build into .vitepress/dist
npm run docs:preview   # preview the build output
```

GitHub Pages build:

```bash
VITEPRESS_BASE=/docs/ \
DOCS_SITE_URL=https://hexchora.github.io \
VITEPRESS_NO_CLEAN=1 \
npm run docs:build
```

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITEPRESS_BASE` | `/docs/` | Deployment base path |
| `DOCS_SITE_URL` | `https://hexchora.github.io` | Site origin used for the sitemap |
| `VITEPRESS_NO_CLEAN` | unset (clean URLs enabled) | Set to `1` to keep `.html` suffixes for GitHub Pages |
| `HEXCHORA_REPO_URL` | `https://github.com/hexchora/hexchora` | Main repository link |
| `HEXCHORA_FIRMWARE_REPO_URL` | `https://github.com/hexchora/hexchora-firmware` | Firmware repository link |
| `HEXCHORA_DOCS_REPO_URL` | `https://github.com/hexchora/docs` | Documentation repository link |

## Contributing and license

- Chinese and English pages are maintained as pairs with identical page sets
- API documentation is authoritative in `reference/api/` and `en/reference/api/`
- API reference coverage is validated in CI against `hexchora/hexchora` `control_plane/openapi.json`; run locally with `npm run docs:check-api -- --schema <path-to-openapi.json>`
- Related repositories: [hexchora](https://github.com/hexchora/hexchora), [hexchora-firmware](https://github.com/hexchora/hexchora-firmware)
- Contributing: [简体中文](./about/contributing.md) / [English](./en/about/contributing.md)
- License: [Apache License 2.0](./LICENSE)
