# 2n Spatial World

Florr 2n 工会的全 3D 叙事网站。使用 Three.js 和 Vite，以滚动串联五境、工会人物、三场工会故事和五瓣粒子结尾。项目永久免费、永不商业化、永不盈利。

[项目幕后 · Behind the Project](BEHIND_THE_PROJECT.md)

## 在线体验

| 线路 | 入口 |
| --- | --- |
| GitHub Pages（主站） | [打开网站](https://llhleo.github.io/2n-spatial-world/) |
| Cloudflare Pages（主站） | [打开网站](https://2n.llhleo.top/) |
| EdgeOne | [打开网站](https://2n.edgeone.llhleo.top/) |
| Vercel | [打开网站](https://2n-spatial-world.vercel.app/) |
| Sites 迭代预览 | [打开预览](https://twon-road-history-preview.llhleo.chatgpt.site/) |

GLB 模型配置五个资源候选，每个模型最多三路并发。加载器校验解压后的 GLB 格式、长度和 SHA-256。jsDelivr 是资源 CDN，新提交已观测到超过其 50 MB 包体限制而返回 403。其余四个站点已通过模型抽样校验。

## 本地开发

```sh
npm ci
npm run dev
node --test test/*.test.js tests/*.test.js
npm run build
```

GitHub Pages 的子路径构建使用 `npm run build -- --base=/2n-spatial-world/`。部署流程从源码和原始资产生成 `dist/` 和模型传输文件。早期雕塑和 Garden 样板用 `npm run build:studies` 单独构建，详见[研究页面说明](studies/README.md)。

## 发布与维护

正式源为 `main`。GitHub Pages、Cloudflare Pages 和 Vercel 跟随主线发布。EdgeOne 由 Actions 将主线快进同步到生产分支 `perf/free-mirrors-2026-10-07`。Sites 单独发布。各平台的版本可通过 `release.json` 核对。

WSR 同步工作流复用目标仓库的现有脚本，通过 PR 更新 `pythonWsr/2n-welcome` 的 `data/3d/2n-spatial-world/`。

- [当前状态](PROJECT_STATUS.md) · [接续开发](CODEX_HANDOFF.md)
- [托管与自动更新](docs/deployment/hosting-and-updates.md) · [文档索引](docs/README.md)
- [人物资料](content/people.json) · [工会历史](content/history.json)
- [文件与模块地图](docs/REPOSITORY_GUIDE.md) · [Agent 维护入口](AGENTS.md) · [历史归档](docs/archive/README.md)
