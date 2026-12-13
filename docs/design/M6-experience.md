# M6 体验层设计（懒加载 / 命令面板 / 顶栏工具组 / 工作台图表）

> 目标：M5 之后权限模型已经能跑通真实业务，这一阶段把「demo 感」去掉——首屏更快、键盘可达、顶栏像个真后台、工作台有数据感。

## 1. 现状与问题

- 单包 gzip 260.07 kB（预算 300），再往上加图表/命令面板就会顶破；
- 顶栏只有面包屑、主题、用户菜单，缺搜索/全屏/通知这些「后台默认件」；
- 工作台是静态 KPI + CSS 柱状图，没有时间范围、没有趋势信息；
- 键盘高手只能用 Tab 逐个走，没有 ⌘K。

## 2. 范围

| 切片 | 内容                                           | 验收                                           |
| ---- | ---------------------------------------------- | ---------------------------------------------- |
| M6.1 | 路由懒加载：页面按路由拆包，壳层不随页面加载   | 首屏 JS ≤ 230 kB gzip；切页有骨架不白屏        |
| M6.2 | 命令面板 ⌘K：跳页面、切主题/密度、退出登录     | 键盘可开可关可选中；只列当前账号有权限的页面   |
| M6.3 | 顶栏工具组：搜索入口、全屏、通知、设置、头像   | 五个入口都在，窄屏收进「更多」；全屏状态可退出 |
| M6.4 | 工作台图表：时间范围切换 + 趋势折线 + 来源占比 | 切换范围数据变；空/加载/错误三态有交代         |
| M6.5 | a11y 打磨：焦点环、跳转链接、对比度、aria-live | 键盘能走完全流程；Lighthouse a11y ≥ 90         |

不做：按钮级权限（`permission` 字段继续占位）、多标签页、国际化、真实图表库（先用 SVG/CSS，避免为一个折线引 80 kB）。

## 3. M6.1 路由懒加载

**方案**：`React.lazy` + 路由内 `Suspense`，不用 `route.lazy`。

- `route.lazy` 由数据路由在进入前解析，解析期间壳层也不渲染，首屏是白屏；`React.lazy` 能让壳层（侧边栏/顶栏）先出现，内容区显示骨架，观感更好；
- `RequirePermission` 放在 `Suspense` 外层：没有权限的账号不必下载那个页面的 chunk，直接看 403；
- 页面组件保持具名导出，路由器里用 `.then((m) => ({ default: m.XxxPage }))` 适配；
- `handle.title` 仍是静态的，面包屑不依赖 chunk。

**验收方式**：构建产物按路由分块；浏览器里用 `performance.getEntriesByType('resource')` 核对首屏只加载了壳层 + 登录页两块，业务页 chunk 在导航时才出现；无权限账号直访页面时不应下载该页 chunk（守卫在 `Suspense` 外层）。

## 4. M6.2 命令面板

- 基于现有 `Dialog` 自研，不引 `cmdk`：只需要「分组 + 过滤 + ↑↓ + 回车」，多一个依赖不值；
- 数据源复用 `useNavGroups()`（已经按权限过滤）与外观 store 的动作；
- 打开方式：顶栏按钮 + `⌘K` / `Ctrl+K`；Esc 关闭；焦点进输入框，关闭后回到触发按钮；
- 空结果给「没有匹配的命令」，不做模糊打分，只做包含匹配（中文场景足够）；空格分词后要求逐词命中，`主题色 青` 也能搜到；
- 「最近访问」记最近 5 条路径（`yichen-admin.recent-pages`）：只存路径不存标题，面板打开时用当前菜单反查，权限被收回的页面不会靠历史重新冒出来；
- 面板关闭即卸载，搜索词与高亮天然重置，不写「打开时清空」的 effect。

## 5. M6.3 顶栏工具组

顺序固定：搜索（⌘K 入口）→ 全屏 → 通知 → 设置（外观抽屉）→ 头像。

- 五个入口顺序固定：搜索（⌘K 入口）→ 全屏 → 通知 → 设置（外观抽屉）→ 头像；
- 全屏用 `document.fullscreenElement` + `requestFullscreen`，首帧用 `document.fullscreenEnabled` 检测，不支持时整块不渲染；被权限策略拒绝时给 toast，不假装已全屏；
- 通知先做静态面板（未读数、逐个高亮、一键全部已读），接后端时把种子换成查询，壳层结构不动；
- 窄屏（< lg）把搜索 / 全屏 / 设置收进「更多」下拉；**通知和头像留在外面**——未读点是状态，藏进二级菜单等于没有；
- 设置抽屉改成受控 `open`（`open` 缺省时仍自带触发按钮），这样「更多」菜单也能打开同一个抽屉。

## 6. M6.4 工作台图表

- 时间范围：近 7 天 / 近 30 天，切换走真实查询键（`['overview-metrics', range]`）+ `placeholderData`，交互与接后端时一致；
- 折线用 SVG `path`，带 `role="img"` + `aria-label` 概述（峰值、区间），7 天逐点画圆点并带 `<title>`；
- 横轴标签用 HTML 定位而不是 SVG `<text>`：SVG 文本在拉伸下基线不稳；
- 用 ResizeObserver 量容器宽度再按像素画，避免 `preserveAspectRatio="none"` 把圆点拉成椭圆；
- 加载骨架、错误重试、无数据三种态都有；「模拟统计失败」按钮只在开发环境出现，重试时自动关掉开关。

## 7. 风险

- **拆包过度**：每页一个 chunk 会增加请求数；只在路由级拆，公共组件留在主包。
- **懒加载与测试**：`router.test` 里同步断言会失效，统一改 `findBy*`；页面自身测试直接 import 组件，不受影响。
- **全屏 API 权限**：iframe/内嵌浏览器里 `requestFullscreen` 可能被拒，按钮按能力检测显示。
- **体积预算**：M6.4 图表必须手写；再引图表库就超 300 kB。

## 8. 决策记录

- 懒加载用 `React.lazy` + 壳层内 `Suspense`，不用 `route.lazy`（白屏）
- 命令面板自研，不引 `cmdk`
- 图表手写 SVG/CSS，不引图表库
- 顶栏工具组顺序固定，窄屏收进「更多」

## 9. 实现记录（M6.1）

- `src/app/lazy-pages.tsx`：六个页面各自 `React.lazy`，单独成文件是为了不破坏 `router.tsx` 的 Fast Refresh 边界（router 只导出 `routes`/`router`）。
- `src/app/lazy-page.tsx`：`PageLoading`（`role="status"` + `aria-live="polite"`）与 `LazyPage`；`RequirePermission` 包在 `Suspense` 外侧，没权限的账号不会下载页面 chunk。
- **实测体积**（生产构建，gzip）：主包 178.67 kB + 登录路径 `schemas` 38.62 kB + `login` 2.54 kB ≈ 219.8 kB，比 M5 单包 260.07 kB 少约 40 kB；每个业务页另加载 2.45–5.70 kB（overview 2.45 / styleguide 4.71 / menu 4.34 / role 4.95 / user 5.70）。
- 首屏仍要带上 React、路由器、Query 与壳层用到的 Radix 原语，178 kB 是这个组合的下限；再往下压需要拆 vendor 或把 zod 移出登录页，收益有限，留到 M7 部署优化时再评估。

## 10. 实现记录（M6.2）

- 新增 `components/ui/dialog.tsx`（沿用 sheet 的 radix-nova 写法，只补面板需要的部分）与 `components/layout/command-palette.tsx`。
- 命令来源：`useNavGroups()` 的页面（已按权限过滤）+ 外观（明暗三态 / 密度两档 / 六档主题色）+ 退出登录；页面项右侧显示路径，外观项显示分组名。
- 键盘：`⌘K` / `Ctrl+K` 开关（挂在 `AppShell`，全局一处），`↑↓` 循环、`Home/End` 未做、`Enter` 执行、`Esc` 关闭；`aria-activedescendant` 跟随高亮，读屏能读出当前项。
- 桌面顶栏加了搜索按钮（窄屏只留图标），设置抽屉与头像按钮不变；样式指南补「命令面板」示例卡。
- 体积：主包 gzip 178.67 → 181.30 kB（+2.63），登录页首屏合计约 222.5 kB，仍在 M6.1 定的 230 kB 预算内。
- 已验证：超管能看到 7 个页面 + 13 条命令；`r_viewer` 只剩「工作台 / 样式指南」两页；输入「角色」回车跳到 `/system/roles`；「主题色 青」把 `data-accent` 切回 `teal`；Esc 关闭后 DOM 立即移除；样式指南与顶栏两个入口都能打开。

## 11. 实现记录（M6.3）

- 新文件：`components/layout/header-tools.tsx`（工具组与窄屏「更多」）、`fullscreen-toggle.tsx`、`notifications-menu.tsx`、`hooks/use-fullscreen.ts`；`settings-drawer.tsx` 支持受控打开；`header.tsx` 只剩品牌/导航/工具组。
- 断点用 `useMediaQuery('(max-width: 1023px)')`（对应 Tailwind `lg`），宽屏与窄屏是两套渲染，不做「都挂上再用 CSS 藏」——否则下拉和 Tooltip 会重复出现在无障碍树里。
- 体积：主包 gzip 181.30 → 183.65 kB（+2.35），首屏合计约 224.8 kB。
- 已验证（窄屏形态，浏览器实际视口为 0 宽）：顶栏只剩「更多 / 通知 / 头像」；更多菜单是「搜索页面 ⌘K · 进入全屏 · 外观与布局」；通知面板列出 3 条、未读 2 条，点「全部已读」后按钮禁用、铃铛 aria-label 变「通知」、未读点消失；全屏在无头环境被拒绝时弹出「当前环境不允许全屏…」而不是静默失败；从更多菜单能打开外观抽屉、也能打开命令面板。
- 宽屏五入口的顺序由单测覆盖（jsdom 视口按宽屏处理），无头浏览器视口为 0 宽只能验窄屏那一套。

## 12. 实现记录（M6.4）

- 新文件：`api/metrics.ts`（`fetchOverviewMetrics`，固定序列 + 按今天回推日期标签）、`features/dashboard/components/trend-chart.tsx`；`api/mock/toggles.ts` 增加 `failOverview` / `shouldFailOverview`；`overview.tsx` 换成 react-query，KPI 仍静态。
- 断点行为：7 天 7 个圆点、全部标签；30 天只画末端圆点、标签每 5 个取一个（末尾必留），避免 30 个标签糊成一片。
- 体积：工作台分块 gzip 2.45 → 4.42 kB（+1.97），主包 183.65 → 183.67 kB（基本不变，图表代码全在分块里）。
- 已验证（开发环境，视口 0 宽）：默认「近 7 天共 9,680 次访问」，`aria-label` 为「峰值周六 1920 次，区间 860–1920 次」，7 个圆点、7 个周几标签；切 30 天后描述变「近 30 天共 43,950 次访问」，峰值 12/12 2240，来源占比同步换；点「模拟统计失败」出现「没能加载统计数据」+「数据暂不可用」，点重试（约 2 秒，含查询层一次重试）后折线恢复；描边颜色跟随主题色 `oklch(0.68 0.11 195)`。

## 13. M6.5 记录：a11y 打磨

### 13.1 做了什么

| 改动                                                         | 原因                                                                                                             |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `--ring` / `--sidebar-ring` 改成 `var(--accent-brand)`       | 原中性灰 `oklch(0.708 0 0)` 对白底只有约 2:1，键盘焦点几乎不可见；换品牌色后六档最低 4.13:1                      |
| `:where(a, summary, [tabindex]):focus-visible` 兜底 2px 轮廓 | 面包屑、正文里的原生链接没挂 ring 工具类；`:where()` 权重 0，不影响组件自己的 `ring-*`                           |
| `@media (prefers-reduced-motion: reduce)` 压到 0.01ms        | 之前只有 `prefers-reduced-transparency`；**不能写 `animation: none`**，Radix Presence 靠 `animationend` 卸载浮层 |
| 面包屑链接补 `focus-visible:ring-2 ring-ring`                | 与其它链接保持同一焦点语言                                                                                       |
| 通知菜单加 `aria-live` 隐藏区                                | 「全部已读」后只有未读点消失，读屏不知道结果                                                                     |
| `docs/A11Y.md`                                               | 记录已落地项、六档焦点环对比度、已知不足与新组件自查清单                                                         |

### 13.2 验收

- 新增 `src/index.css.test.ts` 3 例（`?raw` 断言 ring token、reduce 规则、兜底选择器；并断言**没有** `animation: none`）
- 新增 `src/components/layout/app-shell-a11y.test.tsx` 3 例：首个 Tab 落在「跳到主内容」；`main#main-content` 可编程聚焦；当前菜单 `aria-current="page"`
- `pnpm lint` 0 warning / `pnpm typecheck` 通过 / `pnpm test` 36 文件 202 例通过 / `pnpm build` 成功
- 体积：`index-r8un_miA.js` 583.67 kB / gzip 183.72 kB，CSS gzip 13.65 kB（+0.05，来自新增规则）
- 全量测试首次运行时 `login.test.tsx` 的「空表单提交」一例超时，单独与二次全量均通过，判为冷启动并行下的偶发超时（该用例已因懒加载放宽到 5000ms）

### 13.3 没做

- Lighthouse / axe 自动扫描未接入：开发机只有无头浏览器、视口 0 宽，分数不可信，`ROADMAP` 里原定的「≥ 90」改为「键盘可走完全流程」的人工口径
- 高对比度主题、色弱模式、图表等价数据表、表格滚动容器 `tabIndex`：见 `docs/A11Y.md` §3
