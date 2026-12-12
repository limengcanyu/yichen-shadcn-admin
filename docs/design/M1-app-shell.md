# M1 · 布局壳设计文档

状态：已确认，进入开发

## 1. 目标

把 M0 的占位页换成一个真正能承载业务的后台外壳：左侧导航、顶部工具条、面包屑、主题切换、错误页。M1 结束时要满足：

- 桌面端侧边栏可折叠（展开 16rem / 折叠 4rem），折叠状态刷新后保持
- 移动端侧边栏变为抽屉，点击遮罩关闭
- 面包屑由路由配置自动推导，不在页面里手写
- 明暗主题三态（亮 / 暗 / 跟随系统），刷新前后不闪白
- 403 / 404 / 500 三个错误页共用一套组件，文案与操作一致

本轮不接真实菜单接口、不做权限过滤——菜单暂时是静态配置，M5 再换成接口数据。

## 2. 信息架构

```
/                    工作台（占位）
/system/users        用户管理（占位，M4 落地）
/403                 无权限
/*                   404
```

导航分两组：`总览`（工作台）、`系统管理`（用户管理）。角色、菜单两项在 M5 加入同一组，结构不用改。

## 3. 组件树

```
AppShell
├── Sidebar           桌面固定 / 移动抽屉，读取 nav-config
│   └── SidebarNav    分组 + NavLink，折叠时只留图标并给 Tooltip
├── SidebarSheet      移动端抽屉，复用 SidebarNav
├── Header
│   ├── MobileNavTrigger
│   ├── Breadcrumbs   由 useMatches + handle.title 推导
│   ├── ThemeToggle   DropdownMenu：亮 / 暗 / 跟随系统
│   └── UserMenu      头像 + 占位菜单（退出登录 M2 接）
└── Outlet            页面内容
```

页面统一用 `PageHeader`（标题、描述、右侧操作区），保证所有页面标题层级和间距一致。

## 4. 状态与持久化

| 状态       | 位置                         | 持久化                            |
| ---------- | ---------------------------- | --------------------------------- |
| 侧边栏折叠 | `use-ui-store`（Zustand）    | localStorage `yichen-admin.ui`    |
| 主题       | `use-theme-store`（Zustand） | localStorage `yichen-admin.theme` |
| 当前路由   | React Router                 | 不持久化                          |

两个 store 都只存「用户的显式选择」，不存计算后的结果（例如存 `system` 而不是存 `dark`）。

## 5. 主题与防闪烁

`<html class="dark">` 由 store 的 `applyTheme` 统一写入。为避免首屏闪白，`index.html` 里放一段同步内联脚本：在 CSS 加载前读取 localStorage 并给 `<html>` 打上 `dark`。这段脚本没有类型、没有构建期处理，必须加注释说明「改动要与 use-theme-store 的 key 保持一致」。

## 6. 响应式

- `md`（768px）以下：侧边栏隐藏，Header 左侧出现菜单按钮，抽屉宽度 18rem
- `md` 及以上：侧边栏常驻，可折叠；折叠后 `aria-expanded=false`，图标带 Tooltip
- 内容区始终 `min-w-0`，避免表格撑破布局（M3 会用到）

## 7. 可访问性

- 侧边栏 `<aside>` + `nav aria-label="主导航"`
- 折叠按钮有 `aria-expanded` 与可读的 `aria-label`
- 面包屑用 `<nav aria-label="面包屑">` + `aria-current="page"`
- 抽屉用 shadcn `Sheet`，自带焦点陷阱与 Esc 关闭
- 主题切换用 `DropdownMenu`，支持方向键操作

## 8. 文件清单

新增：

```
src/app/router.tsx                  路由表 + handle.title + 错误边界
src/app/error-boundary.tsx          渲染 ErrorPage 并输出堆栈（仅开发环境）
src/components/layout/app-shell.tsx
src/components/layout/sidebar.tsx
src/components/layout/sidebar-nav.tsx
src/components/layout/sidebar-sheet.tsx
src/components/layout/header.tsx
src/components/layout/breadcrumbs.tsx
src/components/layout/theme-toggle.tsx
src/components/layout/user-menu.tsx
src/components/layout/nav-config.ts
src/components/layout/nav-config.test.ts   breadcrumb/菜单结构的基本断言
src/components/common/page-header.tsx
src/components/common/error-page.tsx
src/components/common/empty-state.tsx
src/features/dashboard/pages/overview.tsx
src/features/system/users/pages/user-list.tsx   占位页
src/hooks/use-ui-store.ts
src/hooks/use-theme-store.ts
src/hooks/use-media-query.ts
```

修改：

```
src/main.tsx            改为 RouterProvider
src/App.tsx             删除（由 router 取代）
src/App.test.tsx        改为 AppShell 冒烟
src/index.css           补侧边栏滚动条与过渡样式（如需要）
index.html              加防闪烁内联脚本
package.json            新增 react-router、zustand
```

shadcn 新增组件：`sheet`、`tooltip`、`dropdown-menu`、`separator`。

## 9. 验收

1. 折叠/展开侧边栏，刷新页面后仍保持折叠
2. 浏览器宽度缩到 375px，侧边栏变抽屉，Esc 可关
3. 访问 `/system/users`，面包屑显示「系统管理 / 用户管理」
4. 切到暗色后刷新，首屏即为暗色，无白屏闪烁
5. 访问不存在的路径，显示 404 且「返回工作台」可用
6. `pnpm lint` / `typecheck` / `test` / `build` 全绿

## 10. 风险

- React Router 7 的 `useMatches` 需要路由对象由 `createBrowserRouter` 创建，测试里要用 `createMemoryRouter`，否则拿不到 handle
- 抽屉与桌面侧边栏复用同一个导航组件，注意 `NavLink` 的 `end` 属性，避免 `/` 一直高亮

## 11. 落地记录与验收

实际使用 React Router **8.5**（不是 7），`createBrowserRouter` / `useMatches` / `NavLink` 等 API 未变，设计无需调整。新增依赖：`react-router`、`zustand`；新增 shadcn 组件：`sheet`、`tooltip`、`dropdown-menu`、`separator`。

| 检查项                                       | 结果                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------- |
| 侧边栏展开 / 折叠                            | 通过，折叠后图标居中并带 Tooltip，状态写入 localStorage               |
| 面包屑推导                                   | 通过，`/system/users` 显示「系统管理 / 用户管理」，由 handle 自动生成 |
| 主题三态                                     | 通过，亮色 / 暗色 / 跟随系统均可切换，`color-scheme` 同步             |
| 404 页面                                     | 通过，包含「返回上一页」「回到工作台」                                |
| `pnpm lint` / `typecheck` / `test` / `build` | 全绿，6 个用例通过                                                    |
| 构建体积                                     | JS 154.2 kB (gzip)、CSS 9.3 kB (gzip)，仍在 300 kB 预算内             |

未在本轮验证：375px 下的抽屉交互（浏览器视口固定为 884px，留待 M7 用 Playwright 覆盖）。
