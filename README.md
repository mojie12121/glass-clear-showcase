# BLUEFRAME · 把一片蓝，装进玻璃里

[在线预览](https://mojie12121.github.io/glass-clear-showcase/)

一个用 Vite + React 19 + TypeScript 和 `@glass-hq/liquid-glass` 制作的单页展示：整页铺一张固定的蓝色夜景，所有控件都只用 `clear` 玻璃材质（不磨砂，只折射），切换取景、调色、拖拽时，玻璃下的画面实时跟着变化。

![桌面端首屏](screenshots/01-desktop-hero.png)

## 页面内容

- **顶栏与首屏**：固定 clear 玻璃 `GlassToolbar`（导航、收藏、菜单），标题、两个 clear `GlassButton`，以及带地点、分辨率与蓝色调色板的 clear 信息卡。
- **01 画面切换**：clear 玻璃 `GlassSegmented`（全景 / 近景 / 倒影），切换时背景同步换焦、放大或上下翻转。
- **02 玻璃材质**：四张 `GlassSurface` 卡片，展示不同圆角、轻 tint 与 `interactive` 按压/拖拽手感。
- **03 控制面板**：亮度与饱和度 `GlassSlider` 实时驱动背景；`GlassSwitch` 控制信息显示与慢速漂移；一键重置。
- **04 工具栏与标签栏**：clear 玻璃工具栏（缩放、漂移、收藏、信息、取景菜单）、clear `GlassTabBar`（星空 / 雪山 / 银河 / 森林四个取景章节）、`GlassHighlight` 悬停高亮、`GlassContextMenu` 右键菜单。
- **底部快捷工具栏**：收藏、下载原图、信息、分享、回到顶部；页脚标注照片与组件库来源。
- 窄屏单列布局，390px 宽度下无横向溢出。

![控制面板](screenshots/06-desktop-controls.png)

## 本地运行

```bash
npm install
npm run dev -- --port 5175 --strictPort   # http://localhost:5175/
npm run build                             # tsc -b && vite build
npm run lint                              # oxlint
npm run preview                           # 预览 dist（位于 /glass-clear-showcase/ 子路径）
```

## 部署到 GitHub Pages

生产构建使用 `/glass-clear-showcase/` 作为 base（开发服务器仍从根路径 `/` 提供）。Pages 从 `gh-pages` 分支发布：

```bash
npm run deploy   # 构建 dist/ 并推送到 gh-pages 分支
```

`scripts/deploy-pages.mjs` 会把 `dist/` 的内容作为一个新提交追加到 `gh-pages` 分支顶端，然后普通推送（不使用强推）。

## 截图

`screenshots/` 目录包含 24 张真实浏览器截图（1440 × 900 桌面 16 张，390 × 844 移动 8 张），覆盖首屏、三种取景、材质卡片、滑块拖拽、菜单、高亮、按压态与移动端各区块。

| 桌面端 | 移动端 |
| --- | --- |
| ![桌面端取景切换](screenshots/03-desktop-scene-closeup.png) | ![移动端首屏](screenshots/20-mobile-hero.png) |
| ![桌面端工具栏与菜单](screenshots/09-desktop-toolbar-menu.png) | ![移动端组件区](screenshots/23-mobile-components.png) |

## 素材与致谢

- 背景照片来自 Unsplash，摄影 Denis Degioanni（`photo-1519681393784-d120267933ba`），以 2400 × 1601 本地存放于 `public/blue-landscape.jpg`，避免外部图片的 CORS 限制。
- 玻璃材质与控件由 `@glass-hq/liquid-glass` 提供（`material="clear"` · `appearance="dark"`）。
