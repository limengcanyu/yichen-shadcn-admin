# M8 多页签设计（标签栏 / 状态保持）

> 目标：补上后台骨架最后一块「标志性能力」。开着的页面留在标签栏里，切走再回来，筛选条件、页码和滚动位置还在；刷新、关闭、批量关闭都能用键盘完成。
>
> 范围只做「导航层」的多页签，不做 DOM keep-alive，也不动混合布局。

## 1. 现状与问题

- 壳层只有一个 `<Outlet />`，离开页面即卸载，用户列表的筛选、页码、排序全部丢失；
- 页面之间只能靠侧边栏/顶部导航来回跳，没有「刚才那个页面」的概念；
- `useTableQuery` 的状态在组件内部（注释里已预留「将来的 URL 同步」），深链接无法还原列表视图；
- 全局 Query `staleTime` 30s，数据本身能复用，但页面状态不能。

## 2. 目标与非目标

**目标**

| 能力       | 说明                                                  |
| ---------- | ----------------------------------------------------- |
| 打开即入签 | 进入有权限的业务页自动加一个页签，同一路径不重复      |
| 首页固定   | `/` 永远在最左，不能关闭                              |
| 切换还原   | 点页签回到该页最后一次的 `search`，不是简单跳回根路径 |
| 关闭策略   | 关闭当前页后落到右邻，没有右邻落到左邻，都没有回首页  |
| 批量操作   | 关闭其他、关闭右侧、刷新当前页                        |
| 持久化     | 刷新浏览器后页签还在；无权限的页签不显示              |
| 状态保持   | 用户列表的筛选/页码/排序进 URL；每页签记住滚动位置    |
| 键盘可用   | 页签是链接语义，关闭是独立按钮，焦点关闭后不丢        |

**非目标（明确不做）**

- 整棵组件树的 keep-alive（DOM 缓存）——React 没有官方方案，第三方库在 React 19 下风险高；
- 页签拖拽排序、页签分组、分屏；
- 混合布局（顶栏一级 + 侧边二级）；
- 跨窗口同步（`storage` 事件）；
- 带动态参数的路由（`/users/:id`）独立成签——当前没有这类页面，先按 pathname 去重。

## 3. 状态模型

新建 `src/hooks/use-tabs-store.ts`，与 `useUiStore`（结构）、`useAppearanceStore`（外观）并列，职责单一：**只存页签，不存导航形态和颜色**。

```ts
interface Tab {
  /** 路由路径，同时作为唯一键；不含 search */
  path: string
  /** 该页最后一次的查询串，切回时还原 */
  search: string
  /** 刷新计数：加一让内容区 remount，页面重新取数 */
  version: number
}

interface TabsState {
  tabs: Tab[]
  /** 记录当前位置，供持久化恢复时判断；真实激活态仍以 location 为准 */
  activePath: string | null
  syncActive: (path: string, search: string, allowedPaths: string[]) => void
  close: (path: string) => string | null
  closeOthers: (path: string) => void
  closeRight: (path: string) => void
  refresh: (path: string) => void
}
```

约定：

- **path 是唯一键**，query 变化只更新对应 tab 的 `search`，不新开页签；
- `close` 返回「关闭后应该去哪」，导航由组件做，store 不碰 router；
- 上限 12 个，超出时淘汰最左的非首页、非当前页；首页不计入淘汰；
- 持久化 key `yichen-admin.tabs`，带 `version` 与 `merge` 兜底，参考 `useUiStore` 的写法；
- 只持久化 `tabs`，`activePath` 启动时由 `location` 覆盖。

## 4. 与路由 / 权限的边界

- **标题与图标**来自 `useNavGroups()` 的扁平结果（`title` / `icon`），不再单独维护一份映射；页面必须出现在菜单里才会成签，这也符合现有「新增页面要同步 nav-config」的约定。
- **权限**：`allowedPaths` = 当前账号导航里的全部 path。`syncActive` 只对 allowed 的路径开签；渲染时再按 allowed 过滤一次，权限被收回的页签立即消失，不需要额外 effect 清理持久化数据（下次任意页签操作会顺带写回干净列表）。
- **不页签化的路由**：`/login`、`/403`、`404` 通配、以及不在导航里的路径都不开签，避免错误页占位。
- **刷新**：`refresh(path)` 只把 `version + 1`；组件同时 `queryClient.invalidateQueries()`，让数据真的重取，而不是 remount 后直接读 30s 缓存。
- **切换**：`navigate(path + search)`；点当前页签时只把内容区滚回顶部，不重复导航。

## 5. 界面与交互

**位置**：顶栏下方、内容区上方，`h-9`，`border-b`，与 `bar-panel` 同底色；两种导航形态都显示。顶部形态下顺序变为「页签条 → 面包屑 → 内容」。

**单个页签**：

- 结构：`<Link>` 包图标 + 标题，右侧独立 `<button>` 关闭；整块 `aria-current="page"` 标当前页；
- 当前页：品牌色 2px 顶线 + `bg-accent-brand/10`，标题 `text-foreground`；
- 非当前页：`text-muted-foreground`，hover 才提亮；
- 关闭按钮：当前页与 hover/focus 时可见，非当前页默认 `opacity-0`；命中区 24×24；
- 首页无关闭按钮，`title="首页"`。

**溢出**：容器 `overflow-x-auto`，隐藏滚动条；切换/新开页签后对当前项 `scrollIntoView({ inline: 'nearest', block: 'nearest' })`。窄屏保留横向滚动，不折叠成下拉——折叠会把「一眼看到开了哪些页」这个核心价值弄丢。

**批量操作**：页签右键（或 `Shift+F10`）打开 `DropdownMenu`，菜单项：刷新、关闭、关闭其他、关闭右侧（首页与当前页禁用项按状态置灰）。窄屏在页签条尾部放一个「页签操作」按钮，对当前页开同一套菜单。中键点击页签直接关闭（阻止默认的新标签页行为）。

**焦点**：

- 关闭当前页后，焦点落到新激活页签的链接上；
- 关闭非当前页不影响焦点；
- 页签条整体是一个 `nav[aria-label="已打开的页面"]`，不用 `role="tablist"`——这些是导航链接，不是同一容器里的面板切换，误用 tab 语义反而要求实现方向键与 `aria-controls`。

## 6. 状态保持（M8.3，已完成）

不做 DOM 缓存，用三层组合把「回来还是原样」做到可用：

1. **URL 是唯一事实**：新增 `useUrlTableQuery`（`useTableQuery` 保留给角色页等不需要分享的列表），把 `page`、`size`、`sort=字段.方向` 写进 `search`，统一 `replace: true` 不污染历史；用户列表再把 `keyword`、`status` 一并同步，值为默认时就删掉参数。读取集中在 `parseTableQuery`：页码必须是正整数、`size` 只能取分页选项、排序方向只能是 `asc`/`desc`，非法值回落默认，且只增删自己的 key，不碰其它参数；页码超过总页数时等数据回来纠正到最后一页。
2. **Query 缓存**：沿用全局 `staleTime: 30s`；切回 30s 内的页签不发请求，超过则后台刷新，不闪骨架（`placeholderData` 已有）。
3. **滚动位置**：`useScrollRestore(path, version)` 监听 `scroll` 实时写入内存 Map，进入页面时恢复；关闭页签即删除记录，刷新页签（version 变）作废并回顶部。**不能在 effect cleanup 里读 `scrollY`**：路由切换时新页面 DOM 已经换上，若新页更矮，浏览器会先把 `scrollY` 夹到 0，存下来的永远是 0。只存内存，刷新浏览器后回顶部，这是符合直觉的边界。

> 为什么不做 keep-alive：要缓存 React 组件树，就得让所有页签同时挂在 DOM 里、用 `display:none` 切换，路由上下文、`useLocation`、定时器、ResizeObserver 都会变成「后台仍在跑」；表格页还会常驻几十行 DOM。收益是保留未提交的表单草稿，代价是内存和一类难查的 bug，不划算。

## 6.1 键盘与窄屏收尾（M8.4，已完成）

**375 / 390 全页无横向滚动**：根因不在全局，而是网格项默认 `min-width: auto` 不允许收缩——工作台趋势图 SVG 的初始宽度把卡片撑到 682px。`Surface` 根节点统一补 `min-w-0`，趋势图外层补 `w-full min-w-0`。验收矩阵覆盖 2 个宽度 × 侧边/顶部 2 种导航 × 明暗 2 种主题 × 6 个路由，共 48 次测量，`scrollWidth - innerWidth` 全部为 0。

**表格键盘滚动**：`DataTable` 的 `overflow-x-auto` 容器补 `role="region"`、`aria-label="数据表格，可横向滚动"`、`tabIndex={0}` 和焦点环。窄屏用 Tab 进入表格后，方向键可横向查看右侧固定操作列。

**弹层焦点归还**：命令面板、设置抽屉、移动端导航都是受控打开、没有 Radix `Trigger`，关闭后焦点会落到 `body`。新增 `restoreFocusOnClose`，由调用方记录打开它的按钮，在 `onCloseAutoFocus` 里归还焦点；命令面板改为常驻挂载（关闭后才能执行焦点还原），搜索词在关闭时清空。移动端导航关闭后回到顶部菜单按钮，命令面板回到搜索按钮，设置抽屉回到设置按钮。

**组件测试补全**：新增 `top-nav.test.tsx`（权限过滤、`aria-current`）、`user-menu.test.tsx`（账号展示、退出清会话）、`sidebar-sheet.test.tsx`（焦点归还）、`data-table.test.tsx` 的横向滚动区聚焦用例；命令面板与设置抽屉补「关闭后焦点回到触发按钮」断言。测试总数 48 个文件 / 265 例。

## 7. 文件与改动面

| 文件                                            | 改动                                                         |
| ----------------------------------------------- | ------------------------------------------------------------ |
| `src/hooks/use-tabs-store.ts`                   | 新增：页签状态、持久化、关闭/刷新策略                        |
| `src/components/layout/tabs-bar.tsx`            | 新增：页签条、关闭按钮、右键菜单、溢出滚动                   |
| `src/components/layout/app-shell.tsx`           | 挂载 `TabsBar`；`syncActive`、滚动恢复、清理已关闭页签的位置 |
| `src/hooks/use-table-query.ts`                  | 新增 `useUrlTableQuery`，URL ↔ 表格状态                      |
| `src/lib/table-params.ts`                       | 新增：URL 参数解析/序列化纯函数                              |
| `src/features/system/users/pages/user-list.tsx` | 接 URL 同步（keyword/status/page/size/sort）                 |
| `src/hooks/use-scroll-restore.ts`               | 新增：滚动位置保存/恢复                                      |
| `src/lib/scroll-positions.ts`                   | 新增：按 pathname 记位置的内存 Map                           |
| `src/lib/tabs.ts`                               | 纯函数：去重、淘汰、关闭后的落点，便于单测                   |

## 8. 测试与验收

**单测（`src/lib/tabs.test.ts`、`use-tabs-store.test.ts`）**

- 同路径重复打开只保留一个，search 更新为最新；
- 关闭当前页返回右邻 → 左邻 → 首页；
- 首页不可关闭；上限 12 时淘汰最左非首页；
- 非法/空持久化数据回落默认；
- 权限过滤后不返回无权路径。

**表格 URL 测试（`table-params.test.ts`、`user-list.test.tsx`）**

- 空地址/非法页码/非法条数/非法方向全部回默认；
- 默认值不写进地址，`keyword`、`status` 等无关参数原样保留；
- 带 `page/size/sort/status` 直达时表格按链接还原；
- 翻页、改每页条数、点表头、筛选后地址同步更新，筛选会清掉 `page`；
- 地址里的页码越界时自动纠正到最后一页；
- 重置筛选后 `keyword/status/page` 都从地址消失。

**滚动恢复测试（`scroll-positions.test.ts`、`use-scroll-restore.test.tsx`）**

- 记住/取回/忘掉某个路径的位置，位置为 0 时不留记录；
- 进入有记录的页面恢复位置，无记录回顶部；
- 切走时靠 `scroll` 事件保留旧页位置；
- 刷新页签（version 变）作废记录并回顶部。

**组件测试（`tabs-bar.test.tsx`）**

- 进入 `/system/users` 出现「用户管理」页签，`aria-current="page"`；
- 点另一个页签触发导航并还原其 search；
- 关闭当前页后焦点落在相邻页签；
- 右键菜单「关闭其他」只留首页 + 当前页；
- 窄屏不出现横向页面溢出（容器 `scrollWidth > clientWidth` 仅发生在条内）。

**手工验收**

1. 依次打开工作台、样式指南、用户管理、角色管理 → 四个页签顺序正确，首页不可关；
2. 在用户管理筛「停用」并翻到第 2 页 → 切到角色再切回 → 筛选与页码还在，URL 可直接分享；
3. 刷新浏览器 → 页签与当前页保留，无权限页签不出现；
4. 用 `viewer` 登录 → 只看到工作台、样式指南，历史里的用户管理页签消失；
5. 全键盘：`Tab` 到页签、`Enter` 切换、`Shift+F10` 开菜单、关闭后焦点不丢；
6. 375px 宽度：页签条内部横向滚动，页面本身不出现横向滚动条；
7. 样式指南滚到中部 → 切到用户管理再切回 → 回到原位置；点当前页签 → 回顶部。

**质量门禁**：沿用 `format:check` / `lint` / `typecheck` / `test:coverage` / `build`；新增纯函数与 store 的行覆盖不低于 `src/lib` 的 90% 阈值。

## 9. 风险与决策

| 风险                       | 应对                                                              |
| -------------------------- | ----------------------------------------------------------------- |
| URL 同步与页签 search 打架 | location 是唯一事实；tab.search 只在离开时记录，回来时以 URL 为准 |
| 刷新 remount 丢表单草稿    | 明确这是「刷新」的预期；普通切页签不 remount，不受影响            |
| 页签越开越多               | 上限 12 + 淘汰最左非首页；不提供「永不关闭」                      |
| 权限变化后的脏数据         | 渲染时过滤 + 下次写入顺带清理；不做跨标签页同步                   |
| 移动端横向滚动误触         | 关闭按钮 24×24，页签最小宽度 120px，触控目标不重叠                |

**决策记录**

- 页签按 `pathname` 去重，query 不新开签；
- 不做 DOM keep-alive，用 URL + Query 缓存 + 滚动位置组合；
- 用导航语义（`nav` + `aria-current`），不用 `tablist`；
- 批量操作走右键菜单，窄屏用条尾按钮复用同一菜单；
- 首页固定不可关，上限 12。
