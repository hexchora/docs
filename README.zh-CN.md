# Hexchora 文档站

[简体中文](./README.zh-CN.md) | [English](./README.md)

Hexchora 文档站源码，基于 VitePress 构建，提供中文（默认）与英文（`/en/`）双语文档。

在线文档：<https://hexchora.github.io/docs/>

## 目录结构

- `.vitepress/`：VitePress 配置、主题与首页组件
- `concepts/`、`setup/`、`tasks/`、`reference/`、`about/`：中文文档
- `en/`：英文文档，与中文页面一一对应
- `reference/api/`、`en/reference/api/`：API 参考，中英文两份为唯一权威源
- `public/`：静态资源与图表

## 本地开发

需要 Node.js 24 或兼容版本。

```bash
npm ci
npm run docs:dev       # 本地预览（路径 /docs/）
npm run docs:build     # 构建到 .vitepress/dist
npm run docs:preview   # 预览构建产物
```

GitHub Pages 形态构建：

```bash
VITEPRESS_BASE=/docs/ \
DOCS_SITE_URL=https://hexchora.github.io \
VITEPRESS_NO_CLEAN=1 \
npm run docs:build
```

## 环境变量

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `VITEPRESS_BASE` | `/docs/` | 站点部署基路径 |
| `DOCS_SITE_URL` | `https://hexchora.github.io` | 站点 origin，用于 sitemap |
| `VITEPRESS_NO_CLEAN` | 未设置（启用 clean URLs） | 设为 `1` 时保留 `.html` 后缀，适配 GitHub Pages |
| `HEXCHORA_REPO_URL` | `https://github.com/hexchora/hexchora` | 主仓库链接 |
| `HEXCHORA_FIRMWARE_REPO_URL` | `https://github.com/hexchora/hexchora-firmware` | 固件仓库链接 |
| `HEXCHORA_DOCS_REPO_URL` | `https://github.com/hexchora/docs` | 文档仓库链接 |

## 贡献与许可

- 中英文页面成对维护，页面集合保持一致
- API 文档以 `reference/api/` 与 `en/reference/api/` 为准
- API 参考的覆盖情况在 CI 中对照 `hexchora/hexchora` 的 `control_plane/openapi.json` 校验；本地运行 `npm run docs:check-api -- --schema <path-to-openapi.json>`
- 项目相关仓库：[hexchora](https://github.com/hexchora/hexchora)、[hexchora-firmware](https://github.com/hexchora/hexchora-firmware)
- 参与贡献：[中文](./about/contributing.md) / [English](./en/about/contributing.md)
- 许可证：[Apache License 2.0](./LICENSE)
