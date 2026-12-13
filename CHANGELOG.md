# Changelog

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [SemVer](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Added

- 多页签（M8.1）：访问过的页面在顶栏下方留下页签，支持点击切换、关闭、上限 12 个、刷新后恢复；页签按 `pathname` 去重，query 变化只更新该页签的 search；无权限页签自动过滤
- 多页签（M8.2）：右键 / Shift+F10 打开页签菜单，支持刷新、关闭、关闭其他、关闭右侧；中键关闭；窄屏在条尾提供「页签操作」入口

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

- 样式指南在窄屏被表格最小宽度撑出页面级横向滚动，改为单列 `minmax(0, 1fr)`，表格在卡片内自行横向滚动
- `safeStorage` 在 localStorage 写入失败后退回内存，但读取不会回落内存，导致隐私模式/配额满时偏好读不到
- 登录页在懒加载后测试偶发超时（改用 `findByRole` 并放宽超时）

### Security

- CI 使用 npm 官方 registry 执行 `pnpm audit --prod`
- 生产依赖无已知漏洞；会话仅存 token 与用户信息，不存密码
