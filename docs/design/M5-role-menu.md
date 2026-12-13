# M5 角色与菜单（权限从静态配置变成数据）

## 1. 为什么做

到 M4 为止，侧边栏是 `nav-config.ts` 里写死的数组，登录用户只有「名字 + 角色名」，
页面没有任何访问控制——任何登录用户直接敲 `/system/users` 都能进。
M5 要把这条链路打通：

**菜单数据（可管理） → 角色持有菜单 → 用户持有角色 → 侧边栏与路由都按权限过滤。**

做完之后有两个可见结果：菜单能增删改（树形），角色能配权限（树形勾选），
改完权限侧边栏立刻变化，没权限的地址进 403。这也是「生产级骨架」和 demo 的分水岭：
后面任何一个业务模块加页面，只需要在菜单表加一行、给角色勾上，不用改代码。

## 2. 范围

做：

- 角色管理：列表（DataTable）+ 新建 / 编辑（右侧抽屉，含权限树）+ 删除（二次确认）
- 菜单管理：树形列表 + 新建（目录 / 菜单两种类型）+ 编辑 + 删除
- 权限模型：菜单即权限载体，角色持有菜单 id 集合，用户持有单个角色
- 侧边栏 / 顶部导航：从静态 `nav-config` 切到「我的菜单」接口，按权限过滤
- 路由守卫：当前地址不在我的菜单里 → 403（页面已存在，接上判断即可）
- 用户管理联动：表单里的「角色」从固定枚举改成角色表下拉（`roleId`）

不做（记入 ROADMAP 延后池）：

- 按钮级权限 UI（`system:user:create` 这类码的勾选与 `<Can>` 组件）——字段预留，界面不做
- 多角色、数据权限（部门/本人/全部）、角色继承
- 菜单拖拽排序、图标选择器（先用白名单映射 + 文本输入）
- 动态路由注入（后端返回路由表、前端按需注册）——本期用「静态路由 + 权限过滤」，理由见 §4
- 登录接口返回权限码 / token 刷新：Mock 阶段按会话里的 `roleId` 现算

## 3. 权限模型

```
user.roleId ──► role.menuIds[] ──► menu（目录 / 菜单，自引用 parentId）
```

三条约定：

1. **菜单就是权限单元**。没有独立 `permission` 表，也不做「权限码 → 资源」映射；
   菜单行的 `path` 既是导航地址，也是访问判据。
2. **角色只有一份菜单集合**，用户只有一个角色。多角色会让「取并集」渗进每一处判断，
   骨架阶段不值得。
3. **超级管理员走 code 旁路**：`role.code === 'super_admin'` 时跳过过滤，永远看到全部菜单，
   且该角色不可删除、权限不可编辑（否则一次误操作能把系统锁死）。

## 4. 数据流与守卫

```
登录 → AuthUser{ id, name, email, roleId, roleName }
          │
          ├─ useQuery(['menus','mine']) → api/menus.ts fetchMyMenus()
          │        └─ 侧边栏 / 顶部导航 / 面包屑 共用
          └─ useCanAccess(path) → 路由守卫，不在集合里渲染 <ErrorPage code="403" />
```

为什么用静态路由 + 过滤，而不是后端下发路由表：

- 页面组件是代码，不是数据。动态注入只能靠 `import.meta.glob` 拼字符路径，
  打包产物里仍然要预置所有页面，收益是「少写一行 children」，代价是类型、懒加载、错误边界全部变松。
- 静态路由 + 菜单过滤同样满足「没权限看不到、进不去」，且 `router.tsx` 保持可读。

守卫的两个细节（不做就会闪 403）：

- **加载中不能判 403**：菜单查询 `isPending` 时渲染骨架，不渲染 403。
- **超级管理员必须有兜底**：`fetchMyMenus` 返回全部，前端不做二次推导。
- **「菜单配了、页面没写」用测试守，不加运行时告警**：`menu-db.test.ts` 对每个 `menu` 类型节点的
  `path` 跑一遍 `matchRoutes(routes, path)`，配了却没有页面直接测试红。
  菜单种子在仓库里就是代码，编译期能测，就不必在生产里 `console.warn` 刷噪音；
  等菜单真由数据库驱动、改的人不写代码时，再补一条 `import.meta.env.DEV` 的兜底即可。

导航层改动：

| 现在                              | M5 之后                                                     |
| --------------------------------- | ----------------------------------------------------------- |
| `nav-config.ts` 导出 `navGroups`  | 同文件只保留 `NavIconName` 图标白名单 + `resolveNavIcon()`  |
| `sidebar-nav` / `top-nav` 直接读  | 两处都改读 `useNavGroups()`（内部 `useQuery` + 树形转分组） |
| `nav-config.test.ts` 断言静态数组 | 改成断言 `buildNavGroups()` 纯函数（输入菜单树 → 输出分组） |

图标不能从接口传组件，所以菜单行存 `icon: string`（如 `users`），前端用白名单映射，
取不到就退化成 `Circle`——**这是接后端时最容易漏的一条**。

## 5. 数据契约

```ts
// api/types.ts 只加「菜单/角色」，不放权限码
export type MenuType = 'dir' | 'menu'

export interface MenuRecord {
  id: string
  parentId: string | null
  title: string
  /** 目录为 '/' 前缀的分组路径占位，菜单为真实路由 */
  path: string
  type: MenuType
  /** 图标白名单键，见 lib/nav-icons.ts */
  icon: string | null
  /** 同级排序，越小越前 */
  order: number
  /** 按钮级权限码，M5 只存不用 */
  permission: string | null
}

export interface MenuInput {
  parentId: string | null
  title: string
  path: string
  type: MenuType
  icon: string | null
  order: number
  permission: string | null
}

export interface RoleRecord {
  id: string
  code: string
  name: string
  status: 'active' | 'disabled'
  /** 只存叶子菜单 id，父级状态由子级推导 */
  menuIds: string[]
  /** 内置角色（超管）不可删、不可改权限 */
  builtin: boolean
  description: string
}

export interface RoleInput {
  code: string
  name: string
  status: RoleRecord['status']
  menuIds: string[]
  description: string
}
```

接口：

```ts
fetchMyMenus(): Promise<MenuRecord[]> // 扁平数组，前端 buildTree
fetchMenuList(): Promise<MenuRecord[]> // 菜单管理用，含全部
createMenu / updateMenu / deleteMenu(id)
fetchRoleList(params): Promise<ListResult<RoleRecord>>
createRole / updateRole / deleteRole // 删除需校验「还有用户在用」
fetchRoleOptions(): Promise<{ id: string; name: string }[]> // 用户表单下拉
```

错误语义（沿用 `ApiError`）：

| 场景                   | status | code  | 页面表现                         |
| ---------------------- | ------ | ----- | -------------------------------- |
| 角色 code 重复         | 409    | 40902 | 表单字段错误「该标识已被占用」   |
| 角色仍被用户引用       | 409    | 40903 | 确认框改为报错 toast，不执行删除 |
| 内置角色改权限 / 删除  | 403    | 40302 | toast「内置角色不可修改」        |
| 菜单下还有子项         | 409    | 40904 | toast「先删除子菜单」            |
| 菜单路径与已有菜单重复 | 409    | 40905 | 表单字段错误「该路径已存在」     |
| 菜单不存在             | 404    | 40402 | toast + 列表刷新                 |

## 6. Mock 存储

```
api/mock/menu-db.ts   // 树形种子 + 增删改查 + resetMenuDb()
api/mock/role-db.ts   // 4 个角色种子 + resetRoleDb()
api/mock/user-db.ts   // 改：role: string → roleId: string
```

菜单种子（对齐现有导航）：

```
总览        dir  order 1
  ├ 工作台        menu /             icon dashboard
  └ 样式指南      menu /styleguide   icon palette
系统管理    dir  order 2
  ├ 用户管理      menu /system/users  icon users
  ├ 角色管理      menu /system/roles  icon shield
  └ 菜单管理      menu /system/menus  icon list-tree
```

角色种子：

| code          | 名称       | 菜单                                        | builtin |
| ------------- | ---------- | ------------------------------------------- | ------- |
| `super_admin` | 超级管理员 | 全部（旁路，`menuIds` 存全量便于展示）      | 是      |
| `operator`    | 运营       | 总览全部 + 用户管理                         | 否      |
| `auditor`     | 审计       | 总览全部 + 用户管理（只读语义靠后端，不做） | 否      |
| `viewer`      | 只读       | 总览全部                                    | 否      |

用户种子里的 57 条要按角色名映射成 `roleId`，**列表接口仍返回 `roleName`**（api 层 join），
页面列不用改。

## 7. 组件与改造清单

新增：

| 文件                                                      | 说明                                                                                |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `lib/tree.ts`                                             | `buildTree / flattenTree / collectDescendantIds / deriveParentState`，纯函数 + 单测 |
| `lib/nav-icons.ts`                                        | 图标白名单 `resolveNavIcon(name)`，未知退化 `Circle`                                |
| `hooks/use-nav-menus.ts`                                  | `useMyMenus()` / `useNavGroups()` / `useCanAccess(path)`                            |
| `components/common/permission-tree.tsx`                   | 受控树形勾选框，父子级联 + 半选，键盘可达                                           |
| `components/common/require-permission.tsx`                | 路由守卫（pending 给骨架，无权限给 403）                                            |
| `features/system/roles/pages/role-list.tsx`               | 角色列表 + 权限摘要列                                                               |
| `features/system/roles/components/role-form-sheet.tsx`    | 信息区 + 权限树，抽屉 `sm:max-w-lg`                                                 |
| `features/system/roles/components/role-delete-dialog.tsx` | 复用 `ConfirmDialog`，带「N 个用户在用」提示                                        |
| `features/system/roles/schemas/role.ts`                   | `roleSchema`（code 大写字母+下划线、name 2–12）                                     |
| `features/system/menus/pages/menu-list.tsx`               | 树形列表页                                                                          |
| `features/system/menus/components/menu-form-sheet.tsx`    | 类型切换（目录/菜单）时联动字段显隐                                                 |
| `features/system/menus/schemas/menu.ts`                   | `menuSchema`（path 规则随 type 变化）                                               |
| `api/{menus,roles}.ts` + 各自 `*.test.ts`                 | 接口层                                                                              |

改造：

| 文件                                           | 改动                                                              |
| ---------------------------------------------- | ----------------------------------------------------------------- |
| `api/types.ts`                                 | `AuthUser` 加 `roleId`/`roleName`，去掉 `role`                    |
| `api/auth.ts`、`features/auth/pages/login.tsx` | 登录返回带 `roleId`；演示账号展示对应角色                         |
| `components/layout/nav-config.ts`              | 删 `navGroups`，留类型与图标解析                                  |
| `sidebar-nav.tsx` / `top-nav.tsx`              | 改读 `useNavGroups()`，分组标题、分组分隔线逻辑不变（输入换成树） |
| `app/router.tsx`                               | `/system/roles`、`/system/menus` 两条路由 + 权限守卫包裹          |
| `features/system/users/*`                      | `role` → `roleId`，下拉改 `fetchRoleOptions()`                    |
| `components/common/data-table/data-table.tsx`  | 增加可选 `getSubRows` + 展开列（见 §8 决策 2）                    |
| `features/styleguide/pages/styleguide.tsx`     | 新增「树形选择」示例                                              |

## 8. 已拍板的技术选择

四点均取 A 方案（2026-12-13 确认），实现时不再回头讨论：

| #   | 问题           | 选项 A（建议）                                    | 选项 B                          | 建议理由                                                                                 |
| --- | -------------- | ------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | 权限粒度       | 只做菜单级，`permission` 字段预留                 | 同时做按钮码勾选 + `<Can>` 组件 | 按钮码要逐页标注、要和后端码表对齐，M5 做会让里程碑翻倍；字段已留，M6 补 UI 不返工       |
| 2   | 树形表格       | 给 DataTable 加 `getSubRows` + 展开列（默认关闭） | 菜单页单独写一个 TreeTable      | 复用列定义、sticky 操作列、分页样式；代价是 DataTable 要加约 60 行，M3/M4 现有测试要回归 |
| 3   | 用户-角色      | 单角色 `roleId`                                   | 多角色 `roleIds[]` + 并集计算   | 单角色让侧边栏过滤是一行 `filter`；多角色会在守卫、表单、种子数据三处同时变复杂          |
| 4   | 权限勾选怎么存 | 只存叶子菜单 id，父级由子级推导                   | 存所有勾选节点（含半选父）      | 只存叶子不会出现「父勾了但子没勾」的矛盾状态，提交数据也最小                             |

## 9. 交互细节（权限树）

- 目录节点：勾选 = 全选子项，取消 = 全不选；只部分选中时半选（`indeterminate`），**目录自身不落库**。
- 菜单节点：独立可勾，勾上后自动补齐父级展示（不做落库）。
- 展开状态不参与提交；默认展开到二级。
- 禁用态：`builtin` 角色进入抽屉时整棵树 `readOnly`，顶部提示「内置角色权限固定」。
- 键盘：`↑↓` 在同级移动、`Space` 勾选、`←→` 收起展开；树容器 `role="tree"`，节点 `role="treeitem" aria-checked`。

## 10. 实施顺序（一次一个组件）

| 步骤 | 内容                                                       | 完成标志                                                          |
| ---- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| M5.1 | `lib/tree.ts` + `lib/nav-icons.ts` + 单测                  | 建树/展开/父级推导有测试，纯函数无 React 依赖                     |
| M5.2 | `menu-db` / `role-db` 种子 + `api/{menus,roles}.ts` + 测试 | 接口层可独立验证（含 6 条错误语义）                               |
| M5.3 | 导航切换：`useMyMenus` / `useNavGroups` + 两处导航改造     | 侧边栏内容来自接口，仅「工作台 + 样式指南」可见的账号也能正确渲染 |
| M5.4 | `PermissionTree` + `RequirePermission`                     | 树勾选/半选有测试；直访未授权地址得到 403                         |
| M5.5 | 角色管理页（列表 + 抽屉 + 删除）                           | 改权限保存后侧边栏即时变化（同角色时）                            |
| M5.6 | 菜单管理页（树形列表 + 表单 + 删除）                       | 新增菜单后给角色勾上，导航出现该项                                |
| M5.7 | 用户模块 `roleId` 迁移 + 文档/样式指南更新                 | 用户表单角色来自接口，全量测试绿                                  |

每步都跑 `lint / typecheck / test / build`，绿了再进下一步；M5.7 之后再统一截图更新 README。

## 11. 测试

- `lib/tree.test.ts`：乱序 parentId 建树、孤儿节点不丢、`collectDescendantIds` 深度正确
- `api/menus.test.ts`：超管全量、运营看不到角色菜单、新增重名路径 409、删父级 409
- `api/roles.test.ts`：code 重复 409、内置角色改权限 403、引用中删除 409、菜单 id 过滤非法值
- `permission-tree.test.tsx`：勾父级全选子级、取消一个子级父级变半选、提交只含叶子
- `role-form-sheet.test.tsx`：编辑回填权限、只读态不可勾、提交载荷
- `menu-form-sheet.test.tsx`：目录不填 path 也能过、菜单必填 path、类型切换清空冲突字段
- `require-permission.test.tsx`：加载中不闪 403、无权限渲染 403、超管直通
- `nav` 相关：`buildNavGroups` 纯函数断言分组顺序与分组标题

## 12. 验收（浏览器手工）

1. 用运营角色账号登录 → 侧边栏只有总览 + 用户管理，直访 `/system/roles` 得到 403
2. 换超管登录 → 三个系统菜单都在
3. 角色管理：编辑「运营」勾上「角色管理」→ 保存 → 侧边栏立即出现该项（当前账号属该角色）
4. 编辑「审计」改权限 → 提示「其他账号下次登录生效」，当前导航不动（不是当前角色时）
5. 内置角色抽屉只读、无删除按钮；试图删某个仍有用户引用的角色 → 报错 toast，列表不变
6. 菜单管理：新增目录「报表」+ 菜单「销售报表」/`/reports/sales` → 给运营勾上 → 导航出现
7. 删除「报表」父目录 → 提示先删子菜单
8. 用户管理新建用户，角色下拉里出现 4 个角色，保存后列表显示角色名
9. 亮/暗主题、折叠侧边栏、顶部导航三种形态下都能正确过滤与高亮
10. 刷新页面（持久化会话）后权限不回弹

## 13. 风险

- **改 `AuthUser` 会打断现有会话**：`use-auth-store` 的 `merge` 校验 `role` 字段，老数据会回落到未登录。做法是在 `merge` 里兼容旧字段（把 `role` 名映射成 `roleId`），否则用户会被莫名踢下线。
- **`useMyMenus` 与 `RequireAuth` 的竞态**：菜单查询开始前就渲染守卫会闪 403，必须按 `isPending` 分流骨架。
- **循环 parentId**：菜单库里若出现 A 父 B、B 父 A，建树会死循环。`buildTree` 需要「已访问集合」保护，并由 Mock 在 `updateMenu` 时拒绝把节点挂到自己后代下。
- **删除角色与用户数量**：种子 57 个用户里 4 个角色都有引用，「删除」验收要新建一个空角色来删，不能拿内置角色试。
- **体积**：新增页面若同步引入，gzip 可能越过 300 kB 预算；M5.5/M5.6 落地时同批把 `/styleguide`、`/system/*` 改路由懒加载会更稳（也可推到 M6）。
- **测试污染**：三套内存库都要 `reset*Db()`，`beforeEach` 统一重置，避免用例顺序影响。

## 14. 决策记录

- 权限粒度只做菜单级，`permission` 字段落库但不做勾选 UI，`<Can>` 推到 M6
- 树形表格走「DataTable 加 `getSubRows`」，不新写 TreeTable
- 用户与角色是单角色 `roleId`，不做多角色并集
- 权限只存叶子菜单 id，父级三态由 `deriveCheckStates` 现算
- 「菜单 path 必须在路由表里」用一条单测守，不做运行时校验（见 §4）

## 15. 实现记录（M5.5 / M5.6）

- **角色管理**（`fd2759d`）：列表默认每页 10 条、操作列 sticky；内置角色只读且不给删除按钮；空权限保存要连点两次才放行；改的是当前账号的角色时同时失效 `MY_MENUS_QUERY_KEY`，侧边栏即时同步。抽屉改成「按角色 key 重新挂载」，默认值直接由 props 得来，不再在 effect 里 `reset()`。
- **菜单管理**：树形列表复用 DataTable，`getSubRows` 默认全展开、只记「收起过哪些行」；目录行才有「下新建」；删除带子项的目录直接禁用确认；路径冲突（40905/40001）落回路径字段。
- **DataTable 扩展**：新增 `getSubRows`、`hidePagination` 与列 `meta.indent`；展开列固定在首列，缩进只作用于名称列，操作列仍 sticky right。树形模式默认关闭，M3/M4 的表格行为不变。
- **一致性单测**：`src/api/mock/menu-db.test.ts` 用 `matchRoutes(routes, path)` 校验每个菜单页都有对应路由，配了菜单却没页面会直接红。
- **体积**：M5 收尾时 gzip 260.07 kB（预算 300 kB），路由懒加载仍按计划留到 M6。
- **顺带修复**：权限树原先记「展开了哪些目录」，菜单异步到达时首屏 items 为空，导致整棵树默认折叠；改成记「收起了哪些」。
