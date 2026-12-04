# 历史归档

这里保存已完成或弃用的阶段记录。旧文中的日期、未链接路径和版本号均沿用当时的记录。部署命令、分支与当前行为以[维护地图](../REPOSITORY_GUIDE.md)和[托管说明](../deployment/hosting-and-updates.md)为准。

| 要找的资料 | 位置 |
| --- | --- |
| 早期雕塑、雾、视口、五境入场与 Pages 记录 | [early-milestones/](early-milestones/) |
| 2026-10-03 至 2026-11-01 的开发、验证和交接记录 | [development/](development/)，日期保留在文件名中 |
| 当时的评审、专项实验、设计规格和计划 | [reviews/](development/reviews/)、[experiments/](development/experiments/)、[plans/](development/plans/) 和 [superpowers/](development/superpowers/) |
| 旧版状态与交接入口快照 | [2026-10-10-before-main/](2026-10-10-before-main/) 及本目录的 2026-10-04 文档 |
| 已退出正式入口且没有调用方的四个原型模块 | [prototypes/](prototypes/)，保留 Garden 雕刻地景、程序化植物与石块、旧 Garden 资产装载器，以及固定两排花瓣布局 |
| Ocean 与 Jungle 的模型优化报告 | [asset-reviews/ocean-jungle/](asset-reviews/ocean-jungle/) |

## 二进制评审素材

原始评审工作树固定在提交 `a04bf02b63c29a77091f307e8470cbb292c6a949`。从下列链接可找回旧模型和渲染对照图。正式站的 GLB 仍位于 `public/assets/`，Hell 模型来源报告仍是[回归测试的输入](../../studies/hell-asset-gate/web-asset-report.json)。

- [Ocean 与 Jungle 的七组模型和六视图](https://github.com/Llhleo/2n-spatial-world/tree/a04bf02b63c29a77091f307e8470cbb292c6a949/studies/ocean-asset-gate)
- [Hell 两种模型和六视图](https://github.com/Llhleo/2n-spatial-world/tree/a04bf02b63c29a77091f307e8470cbb292c6a949/studies/hell-asset-gate)
- [同行花瓣远近景对照图](https://github.com/Llhleo/2n-spatial-world/blob/a04bf02b63c29a77091f307e8470cbb292c6a949/studies/companion-display/geometry-texture-comparison.jpg)。本地也可用 `python3 scripts/qa-companion-display.py` 重新生成。
