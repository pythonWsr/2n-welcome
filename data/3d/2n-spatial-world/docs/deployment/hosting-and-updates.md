# 托管、五家竞速与自动更新
适用于 [Llhleo/2n-spatial-world](https://github.com/Llhleo/2n-spatial-world)。

| 平台 | 入口 | 发布来源 |
| --- | --- | --- |
| GitHub Pages | https://llhleo.github.io/2n-spatial-world/ | pages.yml监听main，保留原github-pages环境与子路径 |
| Cloudflare Pages | https://2n.llhleo.top/ | Git 集成跟踪 main，自动生产发布 |
| EdgeOne | https://2n.edgeone.llhleo.top/ | 仍监听perf/free-mirrors-2026-10-07；sync-edgeone.yml在main更新后快进该分支 |
| Vercel | https://2n-spatial-world.vercel.app/ | Git 集成跟踪 main，自动生产发布 |
| jsDelivr | https://cdn.jsdelivr.net/gh/Llhleo/2n-spatial-world@COMMIT/public/assets/ | 资源CDN；COMMIT由每次构建真实40位SHA替换，无网页部署 |

EdgeOne 通过工作流快进跟踪 main。快进失败时先检查生产分支是否有独立提交。清理分支时保留该分支。

模型先试本地有效缓存，再最多三条活动请求，五家候选按供应商去重。先通过解压、GLB、原长度和SHA256校验的请求获胜并取消其他活动请求。没有降低高清模型质量。原始GLB、缓存和候选失败回退保留；加载日志默认隐藏。网页/JS/字体本身不参加模型竞速。

main推送不等于部署成功。需观察Pages/CF/EdgeOne/Vercel各自发布结果，核对四个网页的release.json，再GET模型校验长度/SHA256/CORS。jsDelivr读取commit固定的仓库原始GLB，不使用main缓存当即时版本。Sites单独部署，GitHub更新不会自动更新Sites。

正式站使用 `npm run build` 并发布 `dist/`。GitHub Pages 额外传入 `--base=/2n-spatial-world/`。研究构建写到 `dist-studies/`。WSR 同步复用目标仓库的脚本，保留目标侧的 Vite 配置和工作流。

旧发布与核对记录见 [2026-10-10 主分支发布](../archive/development/2026-10-10-main-release.md)和[归档索引](../archive/README.md)。
