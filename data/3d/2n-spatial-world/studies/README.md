# 研究页面与预览

运行 `npm run dev` 后，在开发服务器上打开以下路径。需要预览静态版本时，运行 `npm run build:studies`，再运行 `npm run preview -- --outDir dist-studies`。研究构建写入 `dist-studies/`，包含主站、两组雕塑研究和 Garden 构图。

| 路径 | 内容 |
| --- | --- |
| [model-01/index.html](model-01/index.html) 与 [model-01/review.html](model-01/review.html) | 第一批 2n 雕塑轮廓和静态对照 |
| [model-02/index.html](model-02/index.html) 与 [model-02/review.html](model-02/review.html) | 第二批切面研究和静态对照 |
| [garden-art/index.html](garden-art/index.html) | 独立 Garden 构图。地形贴图和 glTF 依赖仍在 `public/assets/garden-study/`，供研究页面与镜像使用。 |
| [ending/index.html](ending/index.html) | 历史粒子结尾的独立调试页。用 `node scripts/build-model-transport.mjs` 和 `node scripts/build-ending-preview.mjs` 构建到 `dist-ending/`。旧脚本的 `--site` 会写入正式站的 `dist/`。 |

正式站默认构建发布单一叙事入口，五个研究页面及 Garden 研究资源通过研究构建查看。Hell 评审报告仍用于模型身份测试。旧模型快照与六视图见[历史归档](../docs/archive/README.md)。
