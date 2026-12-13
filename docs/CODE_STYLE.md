# 代码规范

这份文档约束「怎么写」，Lint 与 Prettier 约束「写成什么样」。两者冲突时以本文为准，并同步调整工具配置。

## 1. 分层与依赖方向

```
页面 / 组件  →  hooks  →  api  →  mock 或真实后端
```

- 页面组件不直接写 `fetch`、不拼 URL、不做数据转换
- `components/ui/*` 是 shadcn 生成物，**默认不手改**；需要新变体就包一层。唯一例外是 `button.tsx` 变体里的视觉类（`default` / `secondary` 指向 `btn-primary` / `btn-secondary`），改这类只动 `className`、不动 props 与行为，并在设计文档登记
- 跨 feature 复用的东西才上移到 `components/common` 或 `hooks/`
- `lib/` 只放纯函数，不依赖 React

## 2. 命名

| 对象          | 规则                 | 示例                                  |
| ------------- | -------------------- | ------------------------------------- |
| 文件          | kebab-case           | `user-list.tsx`、`use-theme-store.ts` |
| 组件          | PascalCase，具名导出 | `export function UserListPage()`      |
| Hook          | `use` 开头，动词在后 | `useTableQuery`、`useThemeSync`       |
| Store         | `useXxxStore`        | `useUiStore`                          |
| 事件回调 prop | `on` + 动词          | `onOpenChange`、`onNavigate`          |
| 布尔量        | `is/has/can` 前缀    | `isActive`、`canDelete`               |

页面组件统一以 `Page` 结尾（`OverviewPage`、`UserListPage`），方便一眼区分「页面」与「局部组件」。

## 3. 组件写法

- 函数组件 + 具名导出，不用 `default export`
- props 用 `interface XxxProps` 单独声明，不内联类型
- 条件渲染超过两层就抽子组件或早返回，不写嵌套三元
- 组件内部顺序：hooks → 派生数据 → 事件处理 → 渲染
- 样式只用 Tailwind 类名，动态拼接走 `cn()`，不写内联 `style`（主题变量除外）

## 4. 注释规则

**必须写注释的地方：**

| 场景                 | 原因                                                                    |
| -------------------- | ----------------------------------------------------------------------- |
| 与外部系统约定的常量 | 如 `THEME_STORAGE_KEY` 同时被 `index.html` 内联脚本读取，改动会引发闪屏 |
| 非直觉的实现         | 为什么用受控 Sheet、为什么 `min-w-0`、为什么 `end={path === '/'}`       |
| 业务规则             | 权限码含义、状态机顺序、金额单位                                        |
| 临时方案与 TODO      | 写清「为什么暂时这样」和「什么时候改」，只写 TODO 不写原因等于没写      |
| 公共组件的 props     | 用 JSDoc 说明非自解释的字段                                             |

**不要写的地方：**

- 复述代码的注释，例如 `// 设置 loading 为 true`
- 逐行翻译 JSX 的注释
- 已经由类型表达清楚的信息

判断标准：**注释解释「为什么」，代码解释「做什么」。** 一段注释如果删掉后读者仍能理解代码，那它就是噪音。

## 5. 状态管理

- 服务端数据归 TanStack Query（M2 起），组件状态归 `useState`
- 只有「跨页面、需要持久化、用户显式选择」的东西才进 Zustand
- store 里不放派生值，也不放临时 UI 开关（抽屉开合留在组件内）

## 6. 错误处理

- 网络错误统一在 `api/` 层转成 `ApiError`，页面只处理「提示 + 下一步动作」
- 渲染期异常交给路由 `errorElement`，页面不写 `try/catch` 包 JSX
- 不给用户看堆栈：开发环境展示，生产环境只展示统一文案
- 失败要有出口：重试、返回、联系管理员，至少给一个

## 7. 可访问性

- 图标按钮必须有 `aria-label`
- 装饰性图标加 `aria-hidden="true"`
- 导航、面包屑用语义化标签 + `aria-label`
- 交互元素只用 `button` / `a`，不用 `div onClick`

## 8. 测试

- 测行为不测实现：查询用 role / label，不用 class 或 DOM 结构
- 一个用例只验证一件事，命名写清「在什么条件下得到什么结果」
- 路由相关测试用 `createMemoryRouter`，别 mock `useNavigate`
- 新增公共组件时同步补一条最小用例

## 9. 提交

```
<type>(<scope>): <subject>

type: feat | fix | refactor | docs | test | chore | style | perf
```

- 一次提交只做一件事，跨模块改动拆开
- subject 用中文，动词开头，不超过 50 字
- 破坏性变更在 body 里写 `BREAKING CHANGE:`

## 10. 合入前检查

1. `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build` 全绿
2. 新增页面已同步路由与 `nav-config`
3. 新增公共组件有 props 注释与一条测试
4. 没有 `console.log`（`console.warn/error` 例外）
5. 文档与实现不一致时，改文档而不是留着

## 11. 视觉规范（强制）

完整数值见 [design/M1.5-visual-style.md](design/M1.5-visual-style.md)，这里只列不可协商的约束。

### 11.1 数值

- 字号只用 5 档：`text-xs` / `text-sm` / `text-base` / `text-xl` / `text-2xl`，**禁止 `text-lg` 和任意值**
- 间距只用 4 的倍数：`p-4` / `p-5` / `p-6` / `gap-2` / `gap-4` / `space-y-2` / `space-y-5`
- 圆角只用三个语义值：控件 `rounded-md`、卡片 `rounded-card`、徽章 `rounded-sm`
- 阴影只用 `shadow-sm` / `shadow-md` / `shadow-lg` 与玻璃专用的 `--glass-shadow`
- 图标只用 3 档：`size-4` / `size-5`（按钮内特殊场景）/ `size-8`
- 动效只用 150ms（hover）与 200ms（展开），只动 `opacity` 与 `transform`

### 11.2 禁止

```tsx
// ❌ 任意值，破坏视觉节奏
<div className="p-[18px] text-[13px] rounded-[10px]" />

// ❌ 自造层级，浮层会互相盖住
<div className="z-[9999]" />

// ❌ 同屏堆叠玻璃，模糊叠加后发灰
<Surface variant="glass"><Surface variant="glass" /></Surface>

// ❌ 弹窗用玻璃，焦点区域反而不清晰
<Dialog className="glass" />

// ❌ 在卡片/顶栏上自己加模糊：叠在固定背景上会出彩色条带，性能也白花
<div className="backdrop-blur-md" />
```

`backdrop-filter` 只允许出现在侧边栏的 `glass-blur` 一处，别的地方要玻璃感就用 `glass` / `bar-panel` 的半透明 + 上亮渐变 + 细边组合。

### 11.3 材质选择

| 场景                 | 用哪个                                                 |
| -------------------- | ------------------------------------------------------ |
| 侧边栏               | `glass-panel glass-blur`（布局壳统一处理，页面不用管） |
| 顶栏                 | `bar-panel`（更实，内容会从下面滚过）                  |
| 概览、仪表盘卡片     | `<SectionCard variant="glass">`                        |
| 表格、表单、详情容器 | `<Surface variant="solid">`                            |
| 空状态容器           | `<Surface variant="inset">`                            |
| 弹窗、下拉、toast    | shadcn 默认实底，不加玻璃                              |

### 11.4 排版细节

- 所有数字（金额、数量、时间、统计）加 `tabular-nums`，避免宽度跳动
- 表格单元格 14px，表头 14px 中等字重，不使用大写转换
- 分页默认每页 10 条（`DEFAULT_PAGE_SIZE`），一屏能看到全部行与分页条；需要更大页容量时由用户切档，不改默认值
- 列数 ≥ 5 或含操作列时，操作列必须固定右侧：列定义写 `meta: { sticky: 'right' }`，不要手写 `sticky` 类；固定列的背景由 DataTable 给，页面不要再叠背景
- 列定义统一从 `@/components/common/data-table/table-features` 引 `DataTableColumnDef<T>`，不要直接从 `@tanstack/react-table` 引 `ColumnDef`；新增列固定、列宽拖拽等能力前，先在 `table-features.ts` 注册对应 feature
- 行高由外观密度统一放大/缩小，页面里不允许给 `td` 单独加 padding
- 页面上只允许一个 `h1`，由 `PageHeader` 输出；卡片标题用 `text-base`，不抢层级
- 长文本必须 `truncate` 或 `line-clamp-*`，不允许撑破容器

### 11.5 状态表达

- 导航选中 = 品牌色淡底 + 品牌色文字 + 左侧 4×16 指示条，三者同源（`--nav-active-*`），只改其中一项算没改
- 按钮只允许两种观感：主操作走 `btn-primary`（品牌渐变 + 内高光 + 同色投影），其余走 `btn-secondary` / `outline` / `ghost`，不自己拼渐变
- 不可用态用 `opacity` 或 `text-muted-foreground`，不要靠改字号表达
- 危险操作用 `destructive`，不自己调红色

### 11.6 可访问性

- 玻璃元素上的正文对比度 ≥ 4.5:1；达不到就把正文移到实底容器
- 图标按钮必须有 `aria-label`，装饰图标 `aria-hidden="true"`
- 焦点环不可省略，`focus-visible:ring-2 ring-ring ring-offset-2` 全局统一
- 纯装饰层（光晕、纹理等，若将来加入）必须 `aria-hidden` + `pointer-events-none`

### 11.7 新增组件的默认动作

1. 先判断属于哪种材质，用 `Surface` / `SectionCard`，不要直接写 `bg-white/60`；模糊更不要自己加
2. 颜色、圆角、阴影取 token，不写死 oklch 值
3. 加一条测试，并在 `/styleguide` 里加一个示例块
4. 如果确实需要新 token，先改 `src/index.css` 和本规范，再写组件

### 11.8 品牌色与语义色

- 品牌色唯一源头是 `--brand-hue` / `--brand-chroma`，所有品牌相关 token（`--accent-brand`、`--nav-active-*`、`--btn1-*`、`--btn2-*`）都必须用 `oklch(... var(--brand-chroma) var(--brand-hue))` 派生，**不允许再写第二处色相常量**
- 默认色板是 `teal`（改默认值要同时改 `src/lib/appearance.ts` 的 `DEFAULT_ACCENT` 与 `index.html` 内联脚本，有测试断言）
- 新增色板只能在 `[data-accent='...']` 里改 `--brand-hue` / `--brand-chroma`，个别色可加 `--brand-l-shift`（取值范围 0 ~ -0.08，超出会把按钮白字压到 4.5:1 以下），并在 `src/lib/appearance.ts` 的 `ACCENT_OPTIONS` 里同步一条（含中文名与色点值），两处漏一处算没做完（有测试断言）
- 品牌色不提供绿色：绿色固定表示「成功」。新增色也必须和 `success`(155) / `warning`(75) / `info`(240) / `destructive`(27) 的色相拉开，宁可少一个色也不要语义打架。语义状态一律用 `success` / `warning` / `info` / `destructive`，不要用 `text-emerald-600`、`bg-red-500` 这类色阶硬编码表达状态
- 语义色与品牌色互不替代：品牌色用于「可操作、被选中」，语义色用于「结果状态」，一个按钮的成功提示不要用品牌色
- 存储里读到的外观值必须过 `normalizeAccent` / `normalizeDensity`，色板下线或存储被改坏时兜回默认值，不允许把非法值直接挂到 `<html>`

### 11.9 壳层形态与设置面板

- 壳层形态只有 `sidebar` / `top` 两档，判定点只允许在 `AppShell` 与 `Header` 读 `useUiStore().navLayout`，不要在页面里判断形态
- 切换形态必须条件渲染，禁止用 `hidden` / `display:none` 让另一套导航留在 DOM（会污染 Tab 顺序与读屏）
- 侧边与顶部两套导航共用 `nav-config.ts` 与 `--nav-active-*`，新增菜单只改配置，不改两个组件
- 浮层类设置面板（主题、布局、偏好）一律用右侧 `Sheet` 抽屉，不用 `Popover`：选项会持续增加，浮层撑不下
- 抽屉里的枚举档位用分段控件（`role="radiogroup"` + `role="radio"`），色板用色点 + 中文名，不写颜色代码给用户看
- 抽屉关闭按钮必须是中文可读名（自建），不要直接用 `components/ui/sheet.tsx` 里自带的 "Close"

### 11.10 写操作：表单、确认、反馈

- 页面负责发请求与编排「成功后做什么」，表单组件只把校验通过的值通过 `onSubmit` 交出去，不许自己 `useMutation`
- 表单校验用 `zod` + `react-hook-form`（`mode: 'onBlur'`），规则写在 `features/*/schemas/` 下，组件与测试共用一份
- 字段错误：控件 `aria-invalid` + `aria-describedby` 指向错误节点，文案 `text-xs text-destructive`；服务端字段级错误（如邮箱重复）落回字段，不弹 toast
- 不可逆动作（删除、批量改状态）一律走 `ConfirmDialog`，标题写清对象与数量，确认按钮用动词而不是「确定」；`window.confirm` 禁止使用
- 结果反馈统一 `toast.success` / `toast.error`，`Toaster` 已挂在 `AppProviders`；页面内不再额外放提示条
- 写成功后失效列表查询（`invalidateQueries`），不在本地改缓存；删除当前页最后一条时要按新总数 `clampPage` 回退
- `api/` 的写函数必须做服务端侧校验（存在性、唯一性），并用 `ApiError` 的 `status` / `code` 表达语义，页面按 `code` 分支
- 有状态 Mock（内存库）必须提供 `reset()`，测试 `beforeEach` 调用，否则用例之间互相污染

## 12. 鉴权会话

- 登录态唯一来源是 `useAuthStore().token`，组件里不另存 `isLoggedIn`，也不从 localStorage 现读
- 需要登录的页面挂在 `AppShell` 的 children 下即可，**不要**在页面内再套 `RequireAuth`（守卫只在路由层出现一次）
- 401 只在 `api/` 层处理：走 `rethrowWithSessionCleanup` 清会话，由守卫送回登录页；页面不要自己写「跳登录」
- 登出顺序固定：先请求 `logout()`（失败也继续）→ `signOut()` → `navigate('/login', { replace: true })`
- 登录成功后的跳转地址只算一次（`resolveRedirect`），`signIn` 后的重渲染会抢走跳转，两处必须用同一个值
- token 只经 `lib/storage.ts` 的 `safeStorage` 落盘，不存密码、不存「记住我」开关
