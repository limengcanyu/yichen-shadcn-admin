# Changelog

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [SemVer](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [0.2.0] - 2026-12-14

### Added

- 多页签（M8.1）：访问过的页面在顶栏下方留下页签，支持点击切换、关闭、上限 12 个、刷新后恢复；页签按 `pathname` 去重，query 变化只更新该页签的 search；无权限页签自动过滤
- 多页签（M8.2）：右键 / Shift+F10 打开页签菜单，支持刷新、关闭、关闭其他、关闭右侧；中键关闭；窄屏在条尾提供「页签操作」入口
- 多页签（M8.3）：用户列表的页码、每页条数、排序、关键词与状态写进 URL，链接可分享、刷新可还原；每个页签记住滚动位置，切回恢复，点当前页签回顶部
- 多页签（M8.4）：命令面板、设置抽屉、移动端导航关闭后把焦点还给触发按钮；表格横向滚动区可键盘聚焦；补顶部导航、用户菜单、移动导航与焦点归还测试
- 首屏优化（M9）：登录页改用受控表单 + 原生校验，不再加载 `schemas` 与 RHF；首屏 gzip 从 227.96 kB 降到 189.83 kB
- 可访问性门禁（M10）：接入 `@axe-core/playwright`，13 个 WCAG 2.1 A/AA 快照覆盖登录、核心页面明暗与设置抽屉；`pnpm test:e2e:a11y` 可单独运行，全量 E2E 与 CI 自动包含
- 目标尺寸（M10.1）：补 WCAG 2.2 `target-size`；页签关闭按钮从 16×16 扩大到 24×24，axe 13 个快照同时覆盖 2.1 与 2.2
- 浏览器回归：Playwright + Chromium，覆盖登录/刷新/退出、375/390 × 两种导航 × 明暗 × 6 路由的 48 组横向溢出矩阵、命令面板/设置抽屉/移动导航的焦点归还；CI 新增独立 `e2e` job
- 工程门禁：新增 `pnpm verify`，一条命令串起格式、lint、类型、覆盖率与构建
- 200% 文本缩放（M13）：页签宽度从像素改 rem，色板名称可断词；新增登录页与五个核心页面的 1280 宽 / 200% 根字号回归，检查页面横向溢出与页签文字截断
- 图表等价数据表（M12）：趋势图下加原生 `<details>`，展开后按「日期 / 访问量」列出逐点数值；30 天时内部滚动，表头 sticky，行头用 `th scope="row"`
- WCAG 2.2 收口（M11）：根滚动容器加 `scroll-padding-top`，键盘前后遍历时焦点不再被吸顶栏遮挡；命令面板修正 `listbox` 语义并在打开时让背景 `inert`，用户菜单改非模态；axe 快照从 13 扩到 16，覆盖命令面板/通知/用户菜单

### Changed

- 表格依赖升级：`@tanstack/react-table` 8.21.3 → 9.3.1，改用 `useTable` + 显式 `tableFeatures`；新增 `DataTableColumnDef` 统一列类型，移除全局 `ColumnMeta` 声明合并；首屏 gzip 186.81 kB，与 v8 基本持平

### Fixed

- 命令面板的 `role="listbox"` 直接包 `<ul>`，触发 axe `aria-required-children` / `aria-required-parent`；改为 `group` / `option` 结构，并修复用户菜单打开时背景 `aria-hidden` 仍含可聚焦元素的问题

## [0.1.0] - 2026-12-13

首个可运行版本：一套不绑定后端的 React 管理后台骨架。

### Added

- 布局壳：侧边 / 顶部两套导航可切换并持久化，右侧外观抽屉，移动端抽屉导航，面包屑，跳过导航链接
- 外观：明暗三态、六档品牌色（indigo / teal / violet / amber / rose / wine）、两档密度，全部走 CSS 变量，首屏无闪烁
- 鉴权：登录页（zod 校验）、token 持久化、路由守卫、401 统一清会话、登出回跳
- 权限：菜单级 + 按钮级权限码，角色→菜单授权树，改权限后导航即时生效
- 表格底座：搜索、分页（默认 10 条）、排序、列显隐、加载/空/错三态、批量选择、右侧固定操作列
- 系统管理：用户 CRUD（抽屉表单 + 删除确认 + 批量启停）、角色 CRUD、树形菜单管理
- 工作台：KPI 卡、手写 SVG 趋势图（7/30 天切换）、来源占比、时间线
- 体验层：路由级懒加载、⌘K 命令面板与最近访问、顶栏工具组（搜索/全屏/通知/设置/头像）、骨架屏
- 可访问性：品牌色焦点环、焦点兜底轮廓、`prefers-reduced-motion` 降级、状态播报，见 `docs/A11Y.md`
- 工程化：oxlint、Prettier、Vitest + 覆盖率阈值、commitlint + husky、GitHub Actions（格式/审计/覆盖率/构建）
- 文档：ROADMAP、CODE_STYLE、A11Y、按里程碑的设计文档、全量体检报告

### Fixed

- 工作台在 375/390 宽被趋势图最小内容宽度撑出页面级横向滚动，`Surface` 与图表外层补 `min-w-0`
- 受控弹层关闭后焦点落到 `body`，键盘用户丢失当前位置
- 样式指南在窄屏被表格最小宽度撑出页面级横向滚动，改为单列 `minmax(0, 1fr)`，表格在卡片内自行横向滚动
- 趋势图首帧固定按 640 宽绘制，窄屏在 ResizeObserver 回调前会被撑出页面级横向滚动；改为 layout effect 先量容器宽度，量到前只渲染等高占位
- `safeStorage` 在 localStorage 写入失败后退回内存，但读取不会回落内存，导致隐私模式/配额满时偏好读不到
- 登录页在懒加载后测试偶发超时（改用 `findByRole` 并放宽超时）

### Security

- CI 使用 npm 官方 registry 执行 `pnpm audit --prod`
- 生产依赖无已知漏洞；会话仅存 token 与用户信息，不存密码
