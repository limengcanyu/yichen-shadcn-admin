# 代码规范

这份文档约束「怎么写」，Lint 与 Prettier 约束「写成什么样」。两者冲突时以本文为准，并同步调整工具配置。

## 1. 分层与依赖方向

```
页面 / 组件  →  hooks  →  api  →  mock 或真实后端
```

- 页面组件不直接写 `fetch`、不拼 URL、不做数据转换
- `components/ui/*` 是 shadcn 生成物，**不手改**；需要变体就包一层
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
