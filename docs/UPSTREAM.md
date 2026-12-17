# 上游来源与署名

本站三维界面源自开源项目 **[LBEILC/RhineLabUI](https://github.com/LBEILC/RhineLabUI)**，
参考《明日方舟》特别映像「莱茵生命：访问」。本模板保留原作者署名与 MIT 许可，并**不声称**与原作
官方或上游项目存在隶属、赞助或认可关系。

## 1. 署名

```
Copyright (c) 2026 LBEILC        ← 三维界面与相关程序代码
```

完整许可见 [LICENSE](../LICENSE)。上游作者对其创作且有权授权的**全部内容**统一采用 MIT，包括
程序代码、建模脚本、技术文档、Blender 源工程、GLB 模型、原创配乐与音效，以及图像、动图和其他
原创资源——非代码资产同样适用。

**不覆盖**的只有第三方内容：《明日方舟》及莱茵生命相关名称、标志、设定、原 PV、原作视觉设计、
原片音频采样及其衍生片段，以及各字体与依赖的既有许可（见 §4）。分发获授权内容时须保留版权声明
与 MIT 许可证；所有内容按原样提供，不作担保。

## 2. 上游远端

本仓库把上游配置为**只读远端**，便于对照与取用更新：

```bash
git remote -v
# origin    <你的仓库>                                  (fetch/push)
# upstream  https://github.com/LBEILC/RhineLabUI.git     (fetch)
# upstream  DISABLED_UPSTREAM_IS_READ_ONLY               (push)
```

`ops/setup-remotes.sh` 负责这套配置：`upstream` 的 push 地址被刻意改写成占位串，
**物理上无法误推上游**。合并上游更新时先 `git fetch upstream`，再按需 cherry-pick 或对照移植。

## 3. 本模板相对上游的差异

| 方面 | 说明 |
| --- | --- |
| 博客层 | 新增 Markdown 写作、Astro 静态页面、RSS/sitemap、Pagefind 检索与独立文章 URL |
| 阅读层 | 新增 `/lab/` 内的沉浸式全文阅读，见 [READER.md](READER.md) |
| 认证 | 新增启动身份选择与 Go + SQLite 认证服务，见 [IDENTITY.md](IDENTITY.md) |
| 脱敏 | 域名、主机、账号与个人内容替换为中性示例，见 [SANITIZE-NOTES.md](../SANITIZE-NOTES.md) |
| PWA | 模板 MVP 默认**关闭** PWA；上游的离线安装说明仅作历史参考 |
| 开场文字 | 固定短语使用描边图形（字形来源与许可见 `public/assets/boot-lettering-notice.txt`），仓库不分发字体文件 |

## 4. 第三方资源与许可

| 资源 | 范围 | 许可与说明 |
| --- | --- | --- |
| MiSans | 正文 / 界面字体 | 小米官方字体，允许免费商用与网页嵌入；见 [fonts/README.md](fonts/README.md) 与 `public/fonts/MiSans-license.pdf` |
| JetBrains Maple Mono | 代码字体子集 | OFL-1.1；见 `public/fonts/JetBrains-Maple-Mono-OFL.txt` |
| 开场描边文字 | 固定短语图形 | 字体文件不随仓库或发布分发，仅发行图形；来源与声明见 `public/assets/boot-lettering-notice.txt` |
| Rolling Number | 数字/文字滚动 | MIT；见 `public/licenses/rolling-number.txt` |
| parse5 | 阅读层 HTML 解析 | MIT（依赖 `entities`，BSD-2-Clause） |
| 音频 | 启动与交互音效 | 来源与授权范围见 `public/audio/README.md` |
| 三维模型与图像 | 模型、截图、动图 | 上游素材，沿用上游许可与署名要求 |

新增第三方资源时，请同时补上来源、许可与重建方式，不要删除既有的许可文件。

## 5. 处理上游更新的原则

- 保留已确认的视觉与行为基线：不擅自恢复上游已撤回的实验（光影、波浪、内构方案）。
- 上游的性能与渲染优化可以移植，但必须在本仓库复测（绘制调用、实例上传、逐像素差异），
  不能直接用上游报告当成本仓库结论。
- 与本模板既有契约冲突时，先改契约与文档，再改实现；不要留下「实现与文档各说一套」的状态。

## 6. 同步方式：内容级移植

本仓库的历史是**独立起点**（开源发布时重建），与上游**没有共同祖先**：`git merge-base` 为空，
`git rev-list` 显示双方无共同提交。因此 **`git merge` 与 `cherry-pick` 都不可用**，上游更新只能
按**内容级移植**处理。

关键陷阱：三方合并（`git merge-file`，base 取上次同步的上游提交）**不报冲突不等于我们的改动都保住了**。
实测 `src/model-viewer.ts` 与 `src/style.css` 合并结果"0 冲突"，但与上游改动仍有 15 处 / 9 处
重叠区——直接采用会静默覆盖本仓库的自有改动（脱敏替换、裁剪、身份品牌）。因此：

1. 先取上游改动范围与我们的改动范围，算出**重叠区**；
2. 只在重叠区之外的改动可以直接采用；
3. 重叠区必须逐块确认：保留本仓库的自有改动，同时接入上游改动；
4. 移植后跑完整验证（构建、类型检查、内容契约与相关测试）才可提交。

统计重叠区的做法：对每个文件分别求「上游 base→HEAD 的改动行」与「我们相对 base 的改动行」，
两者交集即重叠区（见下表实测值）。

| 文件 | 基准行数 | 我们改动行 | 上游改动行 | 重叠区 |
| --- | --- | --- | --- | --- |
| `src/main.ts` | 1266 | 399 | 65 | **21** |
| `src/scene.ts` | 1841 | 294 | 30 | **2** |
| `src/model-viewer.ts` | 623 | 34 | 15 | **15** |
| `src/style.css` | 2104 | 13 | 9 | **9** |

**2026-09 模块化之后的收敛**：本站自有功能（启动身份门/登录、沉浸式阅读）已从 `src/` 根迁入
`src/features/<id>/`，各自只通过 `index.ts` 暴露「宿主端口 + 门面」，`src/main.ts` 里只剩装配块与
门面调用（详见 [FEATURES.md](FEATURES.md)）。因此上表中 `src/main.ts` 的重叠区主要落在装配块附近，
上游改动该文件时的冲突面比 21 处更集中；上游自带文件路径未做任何移动，移植流程本身不变。

## 7. 跳过范围

上游有自己的一套部署平台记录（Cloudflare Pages 相关脚本与文档）。本模板使用
「本机构建 + 不可变 release + SSH 上传激活」的部署方式（见 [BUILD.md](BUILD.md)），
因此以下内容**不进入本仓库**：上游的 Pages 部署脚本与文档，以及上游 `package.json` 中仅服务于
这些脚本的入口。

另外，本站裁剪掉了上游的 wallpaper / workbench 相关模块（本模板不分发这些实验功能），
因此依赖它们的上游脚本也不移植。

上游的动效验证文档（`MOTION-INTEGRATION.md` 等）作为开发过程记录不随模板分发；其中仍然有效的
控制关系已整理进本节与 [../AGENTS.md](../AGENTS.md)，验证入口见 `npm run check:motion-preferences`。

## 7.1 动效偏好（上游细粒度动效）

上游把原来的单一「减少动态效果」开关细化为 14 个按键偏好（`src/motion-preferences.ts`）：
开场、选档波浪、静止起伏、指针视差、拖拽动量、选档过渡、详情过渡、模型解密、正文揭示、
文字滚动、数字滚动、表面过渡、查看器导航、查看器模型过渡。

- 预设 `full` / `reduced` / `custom`：任一键被关闭即视为 `custom`；旧的 `reduced` 布尔设置会
  自动迁移为逐键偏好。
- 控制关系：`main.ts` 持有偏好并按 `motionActive(key)` 分发；`ArchiveScene.setMotion()` 接收
  阵列相关键（指针视差、拖拽动量等）；`ModelViewer.setMotion()` 接收查看器相关键；
  样式侧由 `#stage` 的 `reduce-motion` / `reduce-surfaces` 类驱动。
- 本仓库的 `scene.ts` 是裁剪版：逐键语义与上游一致，但代码结构因移除的模块而不同（见 §7.2）。

## 7.2 动效接线的落地情况

上游的细粒度动效**已完整接线**：

- `src/motion-preferences.ts` 逐字节取自上游。
- `src/main.ts`：初始化读取 `storedPrefs.motion` 并把旧的 `reduced` 设置迁移为逐键偏好；
  32 处动效判定改为 `motionActive(key)`（`boot` / `rollingText` / `rollingNumbers` /
  `surfaceTransitions` / `documentReveal` / `viewerNavigation`）；设置面板换成上游的
  预设按钮 + 14 键精细设置；事件处理与上游一致（逐键开关保留展开状态与滚动位置、预设按钮重绘面板）。
- `src/scene.ts`：阵列侧逐键接入——`selectionTransition`（轨道移动、悬停抬起、选中波浪抬升）、
  `detailTransition`（归位旋转与提升、清晰度收束）、`idleWave`（静止起伏）、`selectionWave`
  （涟漪与脉冲发射）、`pointerParallax`（指针视差）、`dragMomentum`（松手滑行动量）、
  `modelDecryption`（模型解密）；`setMotion()` 与 `setReduced()`（开发对照页兼容入口）保留。
- `src/model-viewer.ts`：`setMotion()` 接收查看器键（`viewerNavigation` / `viewerModelTransition`）。
- 样式侧由 `#stage` 的 `reduce-motion` / `reduce-surfaces` 类驱动。

**仍与上游不同的地方**（刻意保留）：

- 上游 `main.ts` / `scene.ts` 依赖本模板已移除的模块（wallpaper、workbench、startup、
  rolling-clock 等 12 个），因此这两个文件**不能直接取用上游版本**，只能按裁剪版逐处适配；
  本仓库的实现按功能对齐上游语义，但代码结构不完全相同。
- 本模板没有 wallpaper / workbench / PWA 等实验功能，因此与它们相关的动效键在界面上仍可用并保存，
  但不会作用于这些不存在的功能。

## 7.2 Web 渲染和交互

[上游 PR #16](https://github.com/LBEILC/RhineLabUI/pull/16) 提取了 PacificSauryMan 的
[PR #15](https://github.com/LBEILC/RhineLabUI/pull/15)（`257e939`）中的 Web 渲染优化。
原始视觉、模型、场景、动画和原创环境音归 LBEILC / RhineLabUI。原 PR 注明 DSH 适配、
性能优化与 PR 准备有 OpenAI Codex 协助。沿用 MIT 许可，本站只采用 Web 部分。

本站保留 9×32 的循环池和旧版开场的 160 个位置。相机更新后按视锥压缩绘制实例，拾取按
`drawnCells` 反查卡片，屏外卡片仍参与投影。切换时，正在抽出或归位的独立模型不在
阵列里重复绘制。只有未拖动时的鼠标悬停合并到下一帧，拖动、松开和阅读层输入隔离沿用本站逻辑。
阴影贴图按投影物和灯光变化更新，WebGL 恢复会同时使画面缓存和阴影缓存失效。

- `npm run check:render-updates` 检查实例更新、视锥边缘、阴影、波形与 AO 深度。
- `npm run check:render-browser` 使用 Playwright Chromium 和临时 Vite 服务验证拾取和上下文恢复。
- `npm run dev:reference` 后访问 `/reference/audio-check.html`，运行音频检查，覆盖带有和缺少
  `cancelAndHoldAtTime` 的电平变化。
- `npm run check:pwa-redirect` 用临时 HTTP 服务验证目录首页缓存及旧重定向响应。正式构建仍关闭 PWA。

## 7.3 Film 网页版

`/lab/` 默认使用上游 [Film 网页版](https://github.com/LBEILC/RhineLabUI/tree/928aed6)。
`/lab/?film=0` 使用旧版材质和镜头，不请求 Visit 数据，也不修改偏好设置。
本站沿用现有身份入口，按当前身份显示开场文字。Film 开场使用 240 个托盘，在追光处切换到独立选中模型，
第 26 秒开始用 1.2 秒将镜头、卡片高度、排距和光照过渡到档案总览，随后恢复 9×32 循环池。
自然播放时，最后 360 ms 收起取景标记、字幕和横线。总览在原定时刻开放操作，分隔线展开、标题和导航淡入上移。
跳过开场、关闭界面过渡或从详情返回时，不播放这段衔接。
环境光遮蔽的投影随镜头一起过渡，避免切换布局时阴影突然变深。加载期间离屏预热阵列、光墙、阴影、选中卡片和详情材质。切换到总览时，尺寸和像素比未变就复用画布与后处理缓冲区。
跳过开场仍直接进入总览，旧版仍在第 26 秒进入总览。打开详情与全文仍由读者操作。

- [五份网页导出物](../src/assets/visit/) 来自 LBEILC，分发范围见[上游说明](https://github.com/LBEILC/RhineLabUI/blob/928aed6/verification/FILM-TO-WEB.md)。
  默认加载 `visit-lighting.bin`、`visit-rotors.bin`、`visit-stock.json` 和 `visit-hero.json`。
  `visit-daylight.bin` 用于 `?lighting=0` 或 `?stock=0` 对照。Vite 在构建时生成带指纹的资源地址。
- 常规构建直接读取导出物。可选的 `art/extract_visit.py`、`art/extract_stock.py` 和 `art/extract_rotors.py`
  依赖单独的 Visit 工程和 Blender，输出到 `.tools/`。本仓库不包含该工程、原片或受限字体包。
- `npm run check:film` 校验模型、光学数据和动画曲线，`npm run check:render-browser` 验证开场和交互阵列交接。
  执行 `npm run prepare:assets` 和 `npm run dev:reference` 后访问 `/reference/film-review.html`，
  可逐帧比较两版。对照页允许查看 26 秒后的镜头，只供开发环境使用。
- 执行 `npm run build` 后用 `npm run measure:boot` 在本机 Chromium 以 1436 × 945 视口连续播放三轮访客开场。
  逐帧数据写入 `.tools/boot/<时间戳>/`，汇总覆盖阵列揭示（F665–690）、单卡出现（F750–770）和
  总览交接（前 360 ms 至后 1 秒）。帧号来自 25 fps 的影片时间轴，帧间隔取自浏览器的
  `requestAnimationFrame`。超过 25 ms 的次数按 60 Hz 环境解读。WebGL 编译、链接及存储调用次数只说明
  这些工作何时发生，不能直接换算为 GPU 耗时。对照时使用相同设备、浏览器和画质，避免并行运行渲染测试。

## 8. 同步锚点与记录

| 项 | 值 |
| --- | --- |
| 最近已同步的上游提交 | `928aed6`（Film 网页版） |
| 已评估的上游范围 | `12cc5e4..928aed6`，下次对比从 `928aed6` 开始，继续排除手柄依赖 |

**同步记录**

| 日期 | 上游范围 | 采纳 | 跳过 |
| --- | --- | --- | --- |
| 2026-09-13 | `51ba3b0`、`65fc700`、`d9ecb6c` | 渲染复用（同帧阴影、共享实例矩阵与变化区间上传、静止画面复用、AO/景深共享深度）与模型精度对照页 | — |
| 2026-09-13 | `8799b03` | 开场固定短语与角落品牌的描边图形；身份图形改用上游 `JOYCE MOORE` | 上游 MyFonts webfont 授权相关部分（本站不持有该授权） |
| 2026-09-24 | `d9ecb6c..6185da2` | **已全量采纳**：`src/motion-preferences.ts`（逐字节取上游）、`main.ts` 逐键面板与 32 处 `motionActive(key)`、`scene.ts` 阵列侧逐键接入、`model-viewer.ts` 的 `setMotion()`、`style.css` 动效样式、`scripts/check-motion-preferences.mjs`、许可范围调整（MIT 覆盖原创素材）。**已按流程同步到私有仓库并发布上线** | Cloudflare Pages 部署（5 个提交）及其脚本与文档；依赖 wallpaper / workbench 的上游脚本；上游动效验证文档（属开发过程记录，已整理进 §7.1） |
| 2026-12-14 | `6185da2..af8563b` | Web 渲染优化、弹窗链接焦点循环、自定义画质、Firefox 音频和缓存首页重定向修复。固定顶栏沿用本站已适配阅读器的实现 | `af8563b..12cc5e4` 的手柄支持及配套改动、上游专用维护与部署记录 |
| 2026-12-15 | `12cc5e4..928aed6` | Film 镜头、追光、盖板、双环、拆解与逐帧对照工具 | 继续排除手柄支持，保留本站身份入口、循环阵列和阅读层 |
