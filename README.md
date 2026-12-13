# Starwhale Atlas · 星鲸漫游

**[进入星系](https://shadow-hg.github.io/starwhale-atlas/)**　·　[下载源码 ZIP](https://github.com/shadow-hg/starwhale-atlas/archive/refs/heads/main.zip)　·　[English](README.en.md)

> **仅限非商业使用 · 必须署名**　[查看中英文许可](LICENSE)

在海边的码头等一只星鲸。等它游过灯塔，按下快门，再去雪山那一侧看看。回到小屋，你刚拍的照片已经摆在画架上。

[![星鲸经过海湾，四周环绕着冰川、棱镜城、纸坊和天文台。点击进入实时星系。](docs/atlas.jpg)](https://shadow-hg.github.io/starwhale-atlas/)

这是一个用 **Three.js、TypeScript 和 WebGL 2** 制作的交互式微型星系。小屋、山川、星鲸和飞船都由代码生成。浏览器实时绘制海面、折射和星光，也负责合成环境音。整个网站可以部署为静态文件，无需后端、账号或 API 密钥。

## 从哪里开始

拖动星球旋转视角，用滚轮或双指缩放。点一颗外围星球让它移到中央，再点球体或底部标题就能互动。键盘方向键 `←` `→` 可以切换星球，`Esc` 逐层返回。

| 星球 | 试着做一件事 |
| --- | --- |
| **Tidehaven** · 海湾 | 打开红色信箱，翻看四封明信片。点鱼形图标去码头，或者拉到最近后再向前滚三格。 |
| **Frostpeak** · 冰川 | 进入山口取景，拖动调整构图。点「拍下此刻」，再选「带回家」。 |
| **Prism City** · 棱镜城 | 在文字、图像和声音之间切换，跟着光点看棱镜把它送到哪座工作站。 |
| **Cloudpost** · 云端纸坊 | 把左岸的叶片拓印到另一岸，留意叶脉和边缘的小缺口。 |
| **Astrarium** · 天文台 | 转动星仪，等望远镜对准下一颗星，点「前往」沿航线出发。 |

| 码头观鲸 | 山口取景 |
| --- | --- |
| ![从码头的居民身后仰望星鲸](docs/pier.jpg) | ![雪山山口的缆车与冰湖](docs/peaks.jpg) |

点击左上角的 GitHub 图标，可以在新标签页查看源码。右上角可以切换光照、声音和全屏。试着点一下流星、远处的亮星或红白飞船。系统开启「减少动态效果」时，部分动画会暂停。

**照片只保留在当前标签页的内存中。** 快门截取的是 3D 画面，不调用设备摄像头。再次拍摄会替换上一张，刷新后清空。纸坊使用内置图案，棱镜城使用模拟信号。

## 使用许可与署名

欢迎用于个人学习、非商业创作和教学演示。商业产品、付费客户项目、企业推广和广告变现等用途须先取得权利人的书面授权。

公开部署或展示时，请在页面上展示署名，或保留从主界面一步可达的署名入口。图片、视频和文章可以在说明中标注。以下署名可直接复制。

```text
Starwhale Atlas · 星鲸漫游 — © 2026 shadow-hg
https://github.com/shadow-hg/starwhale-atlas
```

分发源码或构建产物时，请随附[许可全文](LICENSE)和[第三方声明](THIRD_PARTY_NOTICES.txt)。发布修改版时请标明已修改。运行 `npm run build` 会将两份文件复制到 `dist/`。

## 本地运行

准备 Git、Node.js 22.22 或更新的兼容版本和 npm。用支持 WebGL 2 的浏览器打开终端中显示的地址。

```sh
git clone https://github.com/shadow-hg/starwhale-atlas.git
cd starwhale-atlas
npm ci
npm run dev
```

默认地址为 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。在开发模式的地址后加 `?demo=1` 可以更快看到彗星、流星雨和自动巡航。

## 构建与部署

```sh
npm run build
npm run preview
```

构建先运行 TypeScript 检查，再把页面和资源写入 `dist/`。生产构建使用相对路径，支持站点根目录和仓库子路径。请通过 HTTP 或 HTTPS 预览，直接双击 HTML 文件可能导致浏览器拦截模块加载。

### 发布自己的 GitHub Pages

1. Fork 到自己的账号，再克隆自己的仓库。运行 `git remote get-url origin`，确认目标是你要发布的仓库。
2. 在项目目录执行 `npm ci` 和 `npm run deploy`。后者会重新构建并将静态文件推送到远端 `gh-pages` 分支。请将这个分支专用于生成文件。
3. 第一次发布时，在仓库 **Settings → Pages → Build and deployment** 里选择 **Deploy from a branch**，选 `gh-pages` 和 `/ (root)`，点击 **Save**。
4. 在 **Pages** 页面查看站点地址。以后更新源码后，单独运行 `npm run deploy` 发布新版。仅推送 `main` 不会重新构建线上页面。

### 其他静态托管

构建命令填 `npm ci && npm run build`，发布目录填 `dist`。手动上传时把 `index.html` 和 `assets/` 保持在同一层级。只需提供静态文件服务。

## 从代码里找到一颗星

| 想改什么 | 从这里读起 |
| --- | --- |
| 星球名称、说明文字与初始镜头 | [src/space/index.ts](src/space/index.ts) |
| 海湾建筑、地貌与海岸 | [village.ts](src/space/village.ts) · [atlas.ts](src/space/atlas.ts) · [harbor.ts](src/space/harbor.ts) |
| 信箱、地标与星球互动 | [home.ts](src/home.ts) · [journey.ts](src/journey.ts) |
| 星鲸、流星与飞船 | [whale.ts](src/cosmos/whale.ts) · [meteors.ts](src/cosmos/meteors.ts) · [traveler.ts](src/cosmos/traveler.ts) |
| 光照与折射 | [climate.ts](src/space/climate.ts) · [light.ts](src/space/light.ts) · [refraction.ts](src/space/refraction.ts) |
| 镜头与手势 | [main.ts](src/main.ts) · [shore.ts](src/shore.ts) · [lookout.ts](src/lookout.ts) |

五颗星球的顺序也决定了地形、卫星和互动的对应关系。第一次改造时，建议先替换其中一个场景，保留它的序号。

## 验证

```sh
npx playwright install chromium
npm test
```

Playwright 自动在本机 4179 端口启动测试服务，覆盖桌面和触控操作、站内导航、星鲸轨迹与折射、取景和返回家园。建议开启浏览器硬件加速。已安装 Edge 的 Windows 用户也可以在 PowerShell 中先运行 `$env:PLAYWRIGHT_CHANNEL = 'msedge'`，再运行 `npm test`。
