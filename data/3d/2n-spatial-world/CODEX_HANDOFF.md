# 接续开发

从 [README](README.md)、[当前状态](PROJECT_STATUS.md)和[文件地图](docs/REPOSITORY_GUIDE.md)开始。涉及发布时，再对照远程 `main` 和各站实际的 `release.json`。

1. `src/main.js` 接收输入与资源就绪状态，`src/people-story.js` 映射章节进度。修改人物速度时同时检查阅读停留、快速正反滑和进入道路故事的接力。
2. 默认三场道路故事与五境回声由 `src/guild-road-story.js` 和 `src/road-story/` 驱动。结尾字标提示来自 `echo.js`。`guild-memory-scene.js` 与 `guild-next-view.js` 仍供预览或回退路径使用。文字淡化时保留实体花瓣原本的深度写入。
3. 网页运行时共享五境原始模型、近景资产、人物与工会历史。换花瓣材质或方向时，检查地面、同行、道路和兼容结尾。模型赛道、构建提交标记和镜像边界见[托管说明](docs/deployment/hosting-and-updates.md)。
4. 按 [Agent 维护入口](AGENTS.md) 执行测试和子路径构建。手机上的视口稳定性、动画连贯性和性能由 iOS Safari 实机验收。
5. 原型和旧发布记录见[归档索引](docs/archive/README.md)。`npm run build:studies` 可独立打包早期研究页面。
