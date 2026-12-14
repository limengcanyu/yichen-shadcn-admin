# yichen-shadcn-admin · 总体规划

> 一句话定位：**一套开箱即用的 shadcn/ui 通用管理后台骨架**——自带布局、登录鉴权、RBAC 权限、数据表格底座和明暗主题，不绑定任何后端，拿到就能改造成自己的项目。

- 形态：Vite + React SPA（静态部署，Nginx / 对象存储 / GitHub Pages 均可）
- 数据：内置内存 Mock（带延迟与失败开关），`src/api` 预留真实后端接入点
- 节奏：**一次只做一个组件**，每个组件走「设计文档 → 开发 → 测试 → 验收」四步，验收不通过不进下一个

---

## 1. 边界

做：

- 布局壳：可折叠侧边栏、Header、面包屑、标签页（可选）、命令面板、403/404/500
- 鉴权：登录页、token 存储、路由守卫、401 处理、登出
- 权限：菜单级 + 按钮级（权限码），角色→菜单授权树
- 系统管理三件套：用户、角色、菜单（用来说明骨架怎么用，也是通用后台的标配）
- 数据底座：`DataTable`（搜索、分页、排序、列显隐、三态、批量操作）+ 表单（react-hook-form + zod）
- 主题：明暗模式 + 色板切换，全部走 CSS 变量
- 工程化与开源化：lint/类型/单测/CI、README 截图、CONTRIBUTING、CHANGELOG、demo 站点

不做：

- 不做 SSR / SEO（后台无此需求，这也是选 SPA 的原因）
- 不写后端、不接具体业务系统；只提供 `api` 接入说明
- 不做商品/订单这类业务域（骨架不背业务包袱，使用者自己加）
- 不手改 `components/ui/*`（shadcn 生成物），定制走 wrapper 或 CSS 变量

## 2. 技术选型

| 层次       | 选型                                                                           | 说明                                                       |
| ---------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| 构建       | Vite 7 + React 19 + TypeScript 5.9（strict）                                   | 启动与 HMR 快，静态产物直接托管                            |
| 样式       | Tailwind CSS 4（`@tailwindcss/vite`）+ shadcn/ui（new-york）                   | CSS 变量驱动主题，暗色模式零成本                           |
| 路由       | React Router 7（library 模式）                                                 | 路由表即权限表，按路由懒加载                               |
| 服务端状态 | TanStack Query 5                                                               | 缓存、失效、重试统一收口，换真实后端也不用改页面           |
| 客户端状态 | Zustand（+ persist）                                                           | 只放会话、主题、侧边栏折叠等轻状态                         |
| 表单       | react-hook-form + zod                                                          | schema 同时产出类型与校验                                  |
| 表格       | TanStack Table 9（封装为 `DataTable`）                                         | 显式 feature，列定义声明式，服务端分页为主                 |
| 图表       | Recharts（shadcn Chart）                                                       | 只为仪表盘服务，不引重库                                   |
| 图标       | lucide-react                                                                   | shadcn 默认体系                                            |
| Mock       | 内存数据源 + 模拟延迟/失败                                                     | 不引 MSW，少一个 service worker 依赖，也方便使用者整体删除 |
| 单测       | Vitest 3 + Testing Library                                                     | 覆盖 lib / api / permission / 关键组件                     |
| 质量       | ESLint 9（flat）+ Prettier + `tsc --noEmit` + husky + lint-staged + commitlint | 提交即拦截                                                 |
| CI         | GitHub Actions                                                                 | lint → typecheck → test → build 四道门                     |

版本以 `pnpm create vite` / `shadcn@latest init` 实际拉到的为准，**lockfile 入库并锁定 major**。

## 3. 分层约定

```
页面 (features/*/pages)
   ↓ 只用 hooks 与 api 函数
features/*/hooks        ← TanStack Query 封装，query key 集中在 lib/query-keys.ts
   ↓
api/*.ts                ← 每个领域一个文件，导出 list/create/update/remove
   ↓
api/mock/db.ts          ← 内存数据 + 延迟模拟（唯一的"后端"）
```

铁律：**页面里不写 fetch/axios，不写 URL 字符串**。真实后端接入时，只改 `api/*.ts` 的内部实现，页面与 hooks 不动。

## 4. 目录结构

```
yichen-shadcn-admin/
├── docs/
│   ├── ROADMAP.md              # 本文件
│   └── design/                 # 每个组件的设计文档，一份一档
├── src/
│   ├── main.tsx                # 挂载 + providers
│   ├── app/
│   │   ├── providers.tsx       # QueryClient / Theme / Toaster / ErrorBoundary
│   │   ├── router.tsx          # 路由表（lazy + guard + 权限）
│   │   └── error-boundary.tsx
│   ├── components/
│   │   ├── ui/                 # shadcn 生成物，不手改
│   │   ├── layout/             # app-shell / sidebar / header / breadcrumbs / command-menu
│   │   └── common/             # page-header / data-table / search-form / empty-state / confirm-dialog / status-badge
│   ├── features/
│   │   ├── auth/               # login 页、session store、use-permission、require-auth
│   │   ├── dashboard/
│   │   └── system/             # users / roles / menus
│   ├── api/
│   │   ├── http.ts             # axios 实例与拦截器（真实后端时启用）
│   │   ├── mock/db.ts          # 种子数据 + 分页/搜索工具 + 延迟
│   │   ├── auth.ts / user.ts / role.ts / menu.ts / dashboard.ts
│   │   └── types.ts            # DTO、PageQuery、PageResult、ApiError
│   ├── lib/                    # utils / format / storage / permission / query-keys
│   ├── hooks/                  # use-table-query / use-debounce / use-theme
│   ├── styles/
│   └── routes/                 # 路由分组与懒加载清单
├── tests/
├── components.json             # shadcn 配置
└── README.md / CONTRIBUTING.md / CHANGELOG.md / LICENSE
```

约定：一个 feature 内部固定 `pages/ hooks/ components/ schema.ts`，跨 feature 复用才上移到 `components/common` 或 `hooks/`。

## 5. 权限模型

- 登录返回 `{ token, user, permissions: string[] }`，权限码形如 `system:user:create`
- 三层控制：
  - 路由级：`require-auth` + 路由 `handle.permission`，无权限跳 403
  - 菜单级：侧边栏按权限过滤；菜单数据本身也是一份可编辑的 Mock 树
  - 按钮级：`<Can permission="system:user:create">`
- 文档明确写出：**前端权限只做展示控制，真正的鉴权必须在后端**，避免开源使用者误解
- 角色授权用菜单树 + Checkbox 半选态，保存提交 `menuIds`

## 6. 里程碑

每个里程碑内也是「设计文档 → 开发 → 测试 → 验收」四步，一个组件一轮。

| 阶段                 | 内容                                                                                                                                                          | 主要产出文件                                                                                                                                      | 验收标准                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| M0 骨架              | 脚手架、Tailwind 4、shadcn 初始化、`@` 别名、ESLint/Prettier/husky、CI                                                                                        | `package.json`、`vite.config.ts`、`tsconfig*.json`、`components.json`、`eslint.config.js`、`.github/workflows/ci.yml`                             | `pnpm dev` 起得来；lint/typecheck/build 全绿；空壳页可访问                 |
| M1 布局壳            | AppShell、可折叠侧边栏、Header（面包屑/主题/用户菜单）、403/404/500                                                                                           | `components/layout/*`、`app/router.tsx`                                                                                                           | 三种断点不塌；Tab 键可走完导航；暗色切换无闪烁                             |
| M1.5 视觉层          | 设计 token（字号/间距/圆角/阴影/材质）、玻璃壳层、`/styleguide` 展示页                                                                                        | `src/index.css`、`components/common/{surface,section-card}.tsx`、`features/styleguide/*`                                                          | 工作台玻璃、数据页实底；`/styleguide` 能看到全部 token；体积达标           |
| M1.6 外观            | 品牌色板（6 色）+ 密度两档 + 语义色（success/warning/info）+ 外观面板，全部走 CSS 变量                                                                        | `src/lib/appearance.ts`、`hooks/use-appearance-store.ts`、`components/layout/appearance-panel.tsx`、`src/index.css`                               | 换色/换密度即时生效且刷新不闪；旧存储能平滑迁移；`/styleguide` 有色板      |
| M1.7 导航布局        | 侧边 / 顶部两套壳可切换并持久化；外观 Popover 升级为右侧设置抽屉；顶部形态面包屑下移内容区                                                                    | `components/layout/{app-shell,header,top-nav,brand-mark,settings-drawer}.tsx`、`lib/nav-layout.ts`、`hooks/use-ui-store.ts`                       | 两种形态下所有页面可用；切换后刷新保持；aside 条件渲染不在 DOM；移动端不塌 |
| M1.8 样板页          | 工作台与用户列表换成「像真项目」的版式：KPI 卡、CSS 趋势柱、来源占比、时间线、原生表格样板；壳层补 skip link 与暗色滚动条                                     | `features/dashboard/pages/overview.tsx`、`components/common/stat-card.tsx`、`features/system/users/*`、`components/layout/app-shell.tsx`          | 示例数据有可见标注；884px 宽不横向裁切；键盘可达主内容；测试全绿           |
| M2 鉴权 ✅           | 登录页（zod 校验）、token 存储、路由守卫、401 处理、登出                                                                                                      | `features/auth/*`、`api/auth.ts`、`lib/storage.ts`                                                                                                | 正确/错误密码、无 token 直访、登出后回跳三个用例过；刷新保持登录           |
| M3 表格底座 ✅       | `DataTable` + 搜索表单 + 分页 + 排序 + 列显隐 + 三态 + 批量选择                                                                                               | `components/common/data-table/*`、`hooks/use-table-query.ts`、`api/users.ts`、`app/query-client.ts`                                               | 57 条 Mock 数据跑通查询/排序/翻页；加载/空/错可切换复现；列显隐即时生效    |
| M4 用户管理 ✅       | 用户列表 + 新建/编辑抽屉 + 删除确认 + 批量启停（第一个完整 CRUD 样板）                                                                                        | `features/system/users/*`、`api/users.ts`、`components/common/confirm-dialog.tsx`                                                                 | 全流程可用；表单校验覆盖必填/长度/邮箱；操作后有 toast                     |
| M5 角色与菜单 ✅     | 角色 CRUD + 菜单授权树；菜单 CRUD（树形）                                                                                                                     | `features/system/{roles,menus}/*`、`api/{role,menu}.ts`                                                                                           | 改权限后侧边栏即时变化；树形半选态正确                                     |
| M6.1 路由懒加载 ✅   | 页面按路由拆包，壳层内 `Suspense` 骨架；守卫在 `Suspense` 外，无权限不下载页面 chunk                                                                          | `app/{lazy-page,lazy-pages}.tsx`、`app/router.tsx`                                                                                                | 首屏 gzip 219.8 kB（原单包 260.1）；切页增量 2.5–5.7 kB                    |
| M6.2 命令面板 ✅     | ⌘K 面板：跳页面、切外观、退出登录；最近访问与权限过滤                                                                                                         | `components/layout/command-palette.tsx`、`components/ui/dialog.tsx`、`lib/recent-pages.ts`                                                        | 键盘可开关可选中；只列有权限页面；首屏 222.5 kB                            |
| M6.3 顶栏工具组 ✅   | 搜索 / 全屏 / 通知 / 设置 / 头像；窄屏收「更多」，通知与头像常驻                                                                                              | `components/layout/header-tools.tsx`、`fullscreen-toggle.tsx`、`notifications-menu.tsx`、`hooks/use-fullscreen.ts`                                | 五入口顺序固定；全屏失败有提示；未读可清零                                 |
| M6.4 工作台图表 ✅   | 近 7/30 天切换、手写 SVG 折线、来源占比、三态                                                                                                                 | `src/api/metrics.ts`、`features/dashboard/components/trend-chart.tsx`、`features/dashboard/pages/overview.tsx`                                    | 切换范围数据变；加载/错误/空态齐全；图表不引库                             |
| M6.5 可访问性打磨 ✅ | 品牌色焦点环 + 兜底焦点轮廓、`prefers-reduced-motion` 降级、面包屑焦点、通知状态播报；产出 `docs/A11Y.md` 自查清单                                            | `src/index.css`、`components/layout/{breadcrumbs,notifications-menu}.tsx`、`index.css.test.ts`、`app-shell-a11y.test.tsx`                         | 首个 Tab 落跳转链接；当前菜单带 `aria-current`；焦点环对比 ≥ 3:1           |
| M6 仪表盘与体验 ✅   | 统计卡 + 图表、命令面板（⌘K）、骨架屏、a11y 打磨                                                                                                              | `features/dashboard/*`、`components/layout/command-palette.tsx`                                                                                   | 首屏 gzip ≤ 230KB（实测 224.8）；路由懒加载生效；键盘可走完全流程          |
| M7 开源化 ✅         | README（截图/GIF/快速开始/如何接后端）、CONTRIBUTING、CHANGELOG、LICENSE(Apache-2.0)、demo 部署                                                               | 根目录文档、`.github/`、`docs/screenshots/`                                                                                                       | 新机器按 README 三条命令跑起来；demo 站点可体验                            |
| M8 多页签 ✅         | 页签模型、URL 表格状态、滚动恢复、右键菜单、窄屏入口                                                                                                          | `components/layout/{tabs-bar,app-shell}.tsx`、`lib/{tabs,table-params,scroll-positions}.ts`、`hooks/{use-tabs-store,use-scroll-restore}.ts`       | 页签可切换/关闭/刷新；筛选和页码可分享；375/390 无横向溢出；键盘焦点不丢   |
| M9 首屏预算 ✅       | 登录页去 RHF / zod，只保留受控表单与两条原生校验；首屏不再拉 `schemas` 共享 chunk                                                                             | `features/auth/pages/login.tsx`、`login.test.tsx`                                                                                                 | 首屏 gzip 189.83 kB（≤ 200）；登录校验、单测与 E2E 不回归                  |
| M10 axe 门禁 ✅      | WCAG 2.1 A/AA 自动扫描进 Playwright 与 CI；13 个快照覆盖登录、五个核心页面明暗与设置抽屉                                                                      | `e2e/a11y.spec.ts`、`src/index.css`、`components/layout/header-tools.tsx`、`docs/design/M10-axe-a11y.md`                                          | 13/13 快照 0 违规；全量 E2E 20 例在 Chromium 与 Edge 均通过                |
| M11 WCAG 2.2 收口 ✅ | 焦点不被吸顶栏遮挡加 `scroll-padding-top` 与键盘前后遍历回归；命令面板 listbox 语义、背景 inert；命令面板/通知/用户菜单进 axe 快照；拖拽/帮助条款定性为不适用 | `src/index.css`、`components/layout/{app-shell,command-palette,user-menu}.tsx`、`e2e/{a11y,focus}.spec.ts`、`docs/design/M11-wcag22-remaining.md` | 16/16 axe 快照 0 违规；24/24 E2E；焦点 `top` 不低于吸顶底边                |
| M12 图表数据表 ✅    | 趋势图下加原生 `<details>` 等价数据表，逐点数值可读；30 天内部滚动，表头 sticky、行头语义化                                                                   | `features/dashboard/components/{trend-chart,trend-data-table}.tsx`、`trend-chart.test.tsx`、`docs/design/M12-trend-data-table.md`                 | 数据表可展开；7/30 天逐点可读；axe 16/16、E2E 24/24 不回归                 |
| M13 200% 缩放 ✅     | 1280 宽下根字号 200% 回归；页签宽度改 rem、色板名称可断词，补登录页与五个核心页面 E2E                                                                         | `e2e/zoom.spec.ts`、`components/layout/tabs-bar.tsx`、`features/styleguide/pages/styleguide.tsx`、`docs/design/M13-text-zoom.md`                  | 页面无横向溢出；页签不截断；E2E 25/25、axe 16/16                           |

依赖关系：M0 → M1 → M2 → M3 硬串行；M1.5/M1.6 是视觉层，做在 M2 之前，避免后面页面各自硬编码颜色；M1.7 是壳层形态，先于 M2 定掉，登录后的每一屏都受益；M4、M5 复用 M3 底座；M6、M7 收尾。

## 7. 质量门禁

- `tsc -b` 零错误，`strict` + `noUncheckedIndexedAccess` 全开
- oxlint `--deny-warnings` 零 warning；`no-unused-vars`、`rules-of-hooks` 为 error（导入顺序暂未强制）
- Prettier `format:check` 通过（CI 与本地同一套配置）
- 单测：全局行覆盖 ≥ 80%，`src/lib/**` ≥ 90%，`src/api/**` ≥ 85%，由 `pnpm test:coverage` 卡阈值；组件测覆盖交互而非快照
- 依赖审计：CI 用 npm 官方 registry 跑 `pnpm audit --prod`（npmmirror 没有 audit 端点）
- 提交规范：Conventional Commits（commitlint + husky）
- 包体预算：首屏 JS gzip ≤ 230KB（M6 按路由拆包后重定），超出阻断 CI

## 8. 风险与决策点

| 风险                           | 应对                                                             |
| ------------------------------ | ---------------------------------------------------------------- |
| shadcn CLI / Tailwind 4 演进快 | 锁 major 版本；`components/ui` 生成后冻结，升级单独开 PR         |
| 骨架过度设计                   | 只保留一个 CRUD 样板（用户），其余靠文档说明「照着抄」，不堆抽象 |
| Mock 与真实后端差异            | `api/types.ts` 作为字段契约，接入时按它对齐；README 给出改造清单 |
| 表格大数据量                   | 服务端分页优先，虚拟滚动按需再引，不提前优化                     |

## 9. 延后项池（设置抽屉 / 壳层相关）

对照 ruoyi-vue-pro（yudao-ui-admin-vue3）与 vue-element-plus-admin 的布局设置，记下来以后迭代，不要临时想起就加。

| 项                                                      | 为什么延后                               | 计划                   |
| ------------------------------------------------------- | ---------------------------------------- | ---------------------- |
| 标签栏（多页签）                                        | 属于路由缓存与状态保持，不是壳层形态     | M8 已完成（M8.1–M8.4） |
| 固定头部 / 显示 Logo / 页面切换动画                     | 头部已 sticky、Logo 已就绪；切换动画未做 | 动画按需再议           |
| 灰色模式                                                | 会让语义色全部失真，需要单独设计         | 按需求再议             |
| 色弱模式                                                | 真实可访问性需求，但要逐色校验对比度     | M7 之后                |
| 混合布局（顶栏一级 + 侧边二级）                         | 需要二级菜单，当前菜单只有一层           | 未排期                 |
| 顶部导航「更多」溢出下拉                                | M6.3 已随顶栏工具组实现                  | 已完成                 |
| 内容区定宽 / 全宽切换                                   | 与布局模式组合爆炸，先不做               | 按需求再议             |
| 顶栏工具组（搜索/命令面板 · 全屏 · 通知 · 设置 · 头像） | M6.3 完成                                | 已完成                 |

## 10. 下一步（v0.2）

已完成：

1. ~~`CONTRIBUTING.md`：开发命令、组件流程（设计 → 开发 → 测试 → 验收）、提交规范~~ ✅
2. ~~`CHANGELOG.md`：从 M0 起的里程碑与包体变化~~ ✅
3. ~~`.github/`：PR 模板、Issue 模板、Dependabot~~ ✅
4. ~~demo 部署：GitHub Pages + SPA 回退；README 换线上地址~~ ✅ 见 `docs/DEPLOY.md`

待做：

5. ~~M8.4：键盘焦点全量验收、组件测试补全、375/390 宽全页无横向滚动~~ ✅ 见 `docs/design/M8-tabs.md`
6. ~~`@tanstack/react-table` 8 → 9：升级完成。v9 显式 `features`，迁移面 10 个文件；266 单测 + 20 E2E 通过，首屏无回退~~ ✅ 见 `docs/design/v0.2-react-table-v9.md`
7. ~~打首个 tag（`v0.1.0`）并补 release notes~~ ✅
8. ~~回归门禁：`pnpm verify`；Playwright 浏览器回归（登录、375/390 溢出、弹层焦点）~~ ✅ 见 `docs/design/E2E-regression.md`
9. ~~可访问性自动扫描：axe WCAG 2.1 A/AA 进 Playwright 与 CI~~ ✅ 见 `docs/design/M10-axe-a11y.md`
10. ~~WCAG 2.2 其余条款（焦点不被遮挡、拖拽替代、一致性帮助）、命令面板/通知菜单等弹层快照~~ ✅ 见 `docs/design/M11-wcag22-remaining.md`；剩余人工读屏抽查、200% 缩放与 Lighthouse 报告，不做分数门禁
11. ~~图表等价数据表：趋势图逐点数值对读屏不可达~~ ✅ 见 `docs/design/M12-trend-data-table.md`
12. ~~200% 文本缩放：核心页面与页签在桌面放大后不裁切~~ ✅ 见 `docs/design/M13-text-zoom.md`
