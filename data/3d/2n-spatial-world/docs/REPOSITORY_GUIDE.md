# 文件与模块地图

[项目主页](../README.md)提供本地启动命令和站点入口。[接续开发](../CODEX_HANDOFF.md)记录跨模块约定。查找旧方案和对比素材时，从[历史归档](archive/README.md)进入。

## 运行时

| 要维护的内容 | 从这里开始 |
| --- | --- |
| 页面入口、WebGL 生命周期、滚动与章节切换 | [index.html](../index.html)、[main.js](../src/main.js)、[style.css](../src/style.css)。`main.js` 对接输入、资源就绪状态、共享相机和渲染分支。 |
| 开场 2n、尘埃、光照、加载态 | [monument.js](../src/monument.js) 组装雕塑，[sculpture-shapes.js](../src/sculpture-shapes.js) 定义轮廓，[atmosphere.js](../src/atmosphere.js)、[reveal-light.js](../src/reveal-light.js) 负责背景与侧光，[loading-intro.js](../src/loading-intro.js) 和 [biome-warmup.js](../src/biome-warmup.js) 管理开场时序和 GPU 预热。 |
| 五境地图、花瓣落位、雾与回望 | [biomes.js](../src/biomes.js) 装配场景和预加载，[world-surface.js](../src/world-surface.js) 提供地形，[区域文件](../src/)中的 `*-production.js` 定义各区调色、地表和摆放，[regional-fog.js](../src/regional-fog.js) 处理渐变雾，[map-flowers.js](../src/map-flowers.js) 布置用户花朵，[lookback.js](../src/lookback.js) 定义回望镜头。 |
| 手动滚动、自动播放、人物过渡 | [people-story.js](../src/people-story.js) 映射全站进度和镜头，[people-distance.js](../src/people-distance.js) 映射人物阅读时间与滚动距离，[gesture-playback.js](../src/gesture-playback.js) 处理道路至回声段的定速播放，[autoplay.js](../src/autoplay.js) 和 [viewport.js](../src/viewport.js) 分别处理自动播放时钟和稳定视口。 |
| 工会人物与成员排版 | [people.json](../content/people.json) 保存人物资料，[people-data.js](../src/people-data.js) 规范化资料，[people-courtyard.js](../src/people-courtyard.js) 组装阅读路径，[people-gallery.js](../src/people-gallery.js) 和 [people-layout.js](../src/people-layout.js) 负责显示和字形布局。 |
| 三场工会故事的文案、道路和光珠 | [history.json](../content/history.json) 保存内容，[guild-road-story.js](../src/guild-road-story.js) 装配三场道路与花瓣，[road-story/path.js](../src/road-story/path.js) 定义镜头和阅读停点，[road-story/light-flight.js](../src/road-story/light-flight.js) 与 [road-story/lights.js](../src/road-story/lights.js) 负责空间光珠。修改文案后按脚本流程重建道路矢量文字。 |
| 五境回声、银箔字标、兼容结尾 | [road-story/view.js](../src/road-story/view.js) 串联道路与结尾，[road-story/echo.js](../src/road-story/echo.js) 处理默认回声粒子和字标提示，[style.css](../src/style.css) 中的 `#echo-wordmark` 定义字标样式。兼容路径和预览使用 [guild-memory-scene.js](../src/guild-memory-scene.js)、[guild-next-view.js](../src/guild-next-view.js) 及 `guild-ending-*.js`。 |
| 模型下载、解码、加载详情 | [asset-transport.js](../src/asset-transport.js) 管理缓存、竞速和完整性校验，[asset-provider.js](../src/asset-provider.js) 识别镜像别名，[petal-loader.js](../src/petal-loader.js) 调度解码与资源复用，[loading-log.js](../src/loading-log.js) 显示诊断。 |

## 构建、资源与发布

| 文件或目录 | 职责 |
| --- | --- |
| [package.json](../package.json)、[vite.config.js](../vite.config.js) | npm 入口、静态产物与研究预览的构建配置。正式站写入 `dist/`，单独的研究构建写入 `dist-studies/`。 |
| [public/assets/](../public/assets/) | 五境的 `*-petals/` 用于地面，`companion-display/` 是近景模型，`map-flowers/` 是用户提供的花朵，`road-story/` 保存矢量文字、字标和波形参数。对应资源可有不同面数与朝向。 |
| [bake-petal-placement.mjs](../scripts/bake-petal-placement.mjs) | 从摆放算法和 GLB 生成 `src/baked-petals.js`。调整落位时编辑算法，再运行生成脚本。 |
| [build-model-transport.mjs](../scripts/build-model-transport.mjs) | 从 GLB 生成 `public/assets/model-transport/`、`src/transport-manifest.js` 和 `public/release.json`。生成的清单记录当前构建提交，维护提交只带本次资产或算法所需的生成变化。 |
| [scripts/road-story/](../scripts/road-story/) | `make_vector_text.py` 从文案和字体提取轮廓，`resolve_font.py` 处理边界与孔洞，`triangulate_text.mjs` 生成文字网格，`verify_font.py` 校验字形。四个 `audit-*.mjs` 检查布局、交通、转场和结尾。 |
| [test/](../test/) 与 [tests/](../tests/) | 均由发布工作流运行。前者集中在早期开场与地图边界，后者覆盖完整运行路径、资料和资产回归。 |
| [.github/workflows/](../.github/workflows/) | `pages.yml` 测试并发布带子路径的站点。 `sync-edgeone.yml` 快进跟踪分支，`sync-wsr.yml` 提交镜像 PR，`cleanup-merged-branches.yml` 检查开放 PR、部署分支和检查点，再处理已合并分支。 |
| [public/_headers](../public/_headers)、[vercel.json](../vercel.json)、[edgeone.json](../edgeone.json)、[.openai/hosting.json](../.openai/hosting.json) | 各平台的输出目录、CORS 与缓存配置，以[托管说明](deployment/hosting-and-updates.md)为发布入口。 |

维护时把 `v36` 等标签、`PROJECT_STATUS.md` 里的验收快照和线上 `release.json` 分开核对。研究分支、生产分支和预览依赖应先核实用途，再做归档或清理。
