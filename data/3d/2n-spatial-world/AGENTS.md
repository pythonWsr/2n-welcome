# 2n Spatial World 维护入口

- 修改前先读 [文件与模块地图](docs/REPOSITORY_GUIDE.md)。发布相关任务再读[托管说明](docs/deployment/hosting-and-updates.md)，历史版本与原型见[归档索引](docs/archive/README.md)。
- `main` 是正式源码。基于最新 `main` 开发，经验证后按任务授权发布。EdgeOne 的 `perf/free-mirrors-2026-10-07` 分支由工作流快进同步。WSR 的同步范围是 `data/3d/2n-spatial-world/`。旧平面仓库是独立项目。
- 人物与工会史的事实来自 `content/`。五境只使用 Florr Petal 和用户提供的花朵，资产溯源见 `docs/resource-sources/`。
- 模型改动需保留原 GLB、五家候选、每个模型最多三路并发，以及解压、长度和 SHA-256 校验。配置入口为 `src/asset-transport.js`。生成文件的来源见文件地图。
- 改章节时检查正滑、倒滑、快划、自动播放和跨章节接力。默认道路、五境回声、预览与旧结尾共用部分模块，归档前先查入口、动态路径、测试和构建脚本。
- 本地验证使用 `npm ci`、`node --test test/*.test.js tests/*.test.js` 和 `npm run build -- --base=/2n-spatial-world/`。发布后对比实际 `release.json`，上传或构建成功只验证相应环节。iOS Safari 的视觉与手感需真机确认。
