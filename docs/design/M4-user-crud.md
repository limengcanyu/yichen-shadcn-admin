# M4 用户管理 CRUD（第一个完整增删改样板）

## 1. 为什么做

M3 只解决了「读」，行内按钮还是 disabled 占位。M4 要把「写」这条路走通：**新建 / 编辑 / 删除 / 批量改状态**，
并且把三件容易各写一套的东西固化下来——表单抽屉、二次确认、操作反馈（toast）。
M5 的角色、菜单会直接复用这三件，所以 M4 的做法就是后续所有写操作的模板。

## 2. 范围

做：

- 新建用户：右侧 Sheet 抽屉，`react-hook-form` + `zod`，字段 name / email / role / status
- 编辑用户：同一个抽屉，传入 `user` 即进入编辑态，标题与提交文案随之变化
- 删除用户：`AlertDialog` 二次确认，红色危险按钮，删完当前页空了自动回退一页
- 行操作：编辑按钮直接开抽屉；「更多」菜单提供启用 / 停用 / 删除
- 批量停用：勾选多行后批量条上的按钮可用
- 操作反馈：成功 / 失败统一走 toast，错误文案来自 `ApiError.message`
- 写接口：`createUser / updateUser / deleteUser / updateUserStatus`，Mock 端做存在性与邮箱唯一校验

不做（记入 ROADMAP 延后池）：

- 权限控制（M5 引入角色与菜单后再谈「谁能删」）
- 密码重置、头像上传、多角色选择、组织架构
- 乐观更新：统一「成功后失效重取」，实现简单、不会出现本地与后端不一致
- 表单草稿持久化、未保存离开二次确认
- 行内编辑（点单元格直接改）：表格里改不符合「先确认再提交」的习惯

## 3. 分层

```
user-list.tsx（页面：列表查询 + 当前编辑对象/待删对象三个 UI 状态）
   ├── UserFormSheet（表单 + 校验，提交调 mutation）
   ├── UserDeleteDialog（确认后调 mutation）
   └── useMutation → api/users.ts → api/mock/user-db.ts（内存库）
                 ↓ 成功后 invalidateQueries(['users','list'])
```

约定：

- **页面不认识 `fetch`**，只认识 `api/users.ts` 的函数；换真实后端只改 `api/` 与 Mock 之间的实现
- **表单不自己发请求**：`UserFormSheet` 只把合法值通过 `onSubmit` 交出去，请求由页面发起，这样同一个表单能复用到角色/菜单页
- **校验写两遍**：前端 zod 为了即时反馈，Mock 端再校验一次（邮箱唯一、id 存在），因为真实后端一定会校验，前端校验只是体验

## 4. 数据契约

```ts
/** 表单提交的载荷，不含 id 与 lastLoginAt */
export interface UserInput {
  name: string
  email: string
  role: string
  status: UserStatus
}

createUser(input: UserInput): Promise<UserRecord>
updateUser(id: string, input: UserInput): Promise<UserRecord>
deleteUser(id: string): Promise<void>
updateUserStatus(ids: string[], status: UserStatus): Promise<void>
```

错误语义（沿用 `ApiError`）：

| 场景                  | status | code  | 页面表现                       |
| --------------------- | ------ | ----- | ------------------------------ |
| 邮箱重复              | 409    | 40901 | 表单字段错误「该邮箱已被使用」 |
| 用户不存在/已删       | 404    | 40401 | toast 报错 + 列表刷新          |
| Mock 注入的服务端异常 | 500    | —     | toast 报错，抽屉保持打开       |

## 5. Mock 存储改造

现在 `mockUsers` 是模块级只读数组，写操作没地方落。改成有状态的内存库：

```ts
// api/mock/user-db.ts
userDb.list() // 返回副本，列表接口排序时不会再污染源数组
userDb.findById(id)
userDb.insert(input) // 生成 u_58、lastLoginAt: null
userDb.update(id, input)
userDb.remove(id)
userDb.updateStatus(ids, status)
userDb.reset() // 仅测试用：把数据恢复成初始 57 条
```

**测试隔离是硬要求**：存储变成有状态后，`beforeEach` 必须 `resetUserDb()`，否则「共 57 条」这类断言会被前一个用例污染。

## 6. 组件

| 组件               | 位置                                                      | 职责                                                         |
| ------------------ | --------------------------------------------------------- | ------------------------------------------------------------ |
| `Toaster`          | `components/ui/sonner.tsx`                                | 包 sonner，跟随明暗与品牌色，挂在 `AppProviders`             |
| `Label`            | `components/ui/label.tsx`                                 | 表单标签，`htmlFor` 与控件 id 绑定                           |
| `Select`           | `components/ui/select.tsx`                                | 角色 / 状态选择（Radix，键盘可用）                           |
| `AlertDialog`      | `components/ui/alert-dialog.tsx`                          | 二次确认的基础件，危险按钮走 `destructive`                   |
| `ConfirmDialog`    | `components/common/confirm-dialog.tsx`                    | 确认弹窗的通用外壳：传标题/正文/按钮文案，删除与批量启停共用 |
| `UserFormSheet`    | `features/system/users/components/user-form-sheet.tsx`    | 新建/编辑抽屉，内部完成校验与错误展示                        |
| `UserDeleteDialog` | `features/system/users/components/user-delete-dialog.tsx` | 删除确认，提交中禁用两个按钮                                 |
| `UserRowActions`   | `features/system/users/components/user-row-actions.tsx`   | 编辑按钮 + 更多菜单（启用/停用/删除）                        |
| `userSchema`       | `features/system/users/schemas/user.ts`                   | zod 规则，抽屉与测试共用，避免两处写同一份约束               |

校验规则：

- `name`：`trim()` 后 2–20 字，不允许纯空格
- `email`：`z.email()`（zod 4 内置），并 `trim()`
- `role`：必选，枚举来自 `USER_ROLE_OPTIONS`
- `status`：必选，复用 `USER_STATUS_OPTIONS`

## 7. 视觉与交互

- 抽屉宽度：桌面 `sm:max-w-md`（448px），内容单列，字段间距 `gap-4`；底部操作区固定在抽屉底部，滚动时不动
- 错误文案：`text-xs text-destructive`，控件加 `aria-invalid`，错误 id 挂 `aria-describedby`
- 提交中：按钮显示「保存中…」并 `disabled`，抽屉关闭键同时禁用，避免半途关闭
- 删除确认：标题写清对象（「删除用户 林山？」），正文说明不可恢复，按钮文案「删除」而非「确定」
- toast：成功 `toast.success('用户已创建')`，失败 `toast.error(error.message)`；位置统一右下，不在页面内再放一行提示
- 批量条按钮从 disabled 变为可用，执行前同样走确认（复用 `UserDeleteDialog` 的交互模式，文案改为「停用 2 个用户？」）

## 8. 文件清单

新增：

- `src/components/ui/{sonner,label,select,alert-dialog}.tsx`
- `src/features/system/users/components/{user-form-sheet,user-delete-dialog,user-row-actions}.tsx`
- `src/features/system/users/schemas/user.ts`
- 测试：`src/features/system/users/components/user-form-sheet.test.tsx`、`src/features/system/users/components/user-delete-dialog.test.tsx`

修改：

- `src/api/mock/user-db.ts`：只读数组 → 有状态内存库（含 `reset`）
- `src/api/users.ts`：新增四个写函数 + 邮箱唯一校验
- `src/features/system/users/pages/user-list.tsx`：启用新建/编辑/删除/批量停用，接 `useMutation` 与 `invalidateQueries`
- `src/app/providers.tsx`：挂 `<Toaster />`
- `src/test/render.tsx`：包一层 Toaster 并 `resetUserDb()`
- `docs/{CODE_STYLE,ROADMAP}.md`、`README.md`：状态与表单/反馈规范
- `src/features/styleguide/pages/styleguide.tsx`：补「表单控件」「反馈」两个示例块

## 9. 实施顺序（一次一个组件）

| 步骤 | 内容                                    | 完成标志                                |
| ---- | --------------------------------------- | --------------------------------------- |
| M4.1 | 反馈层：sonner + Toaster + 测试挂载     | 手动 `toast.success` 能看到，测试可断言 |
| M4.2 | 表单原子：Label / Select + `userSchema` | 单测覆盖校验规则                        |
| M4.3 | `UserFormSheet` 支持新建                | 新建后列表出现新行、总数 +1             |
| M4.4 | 同一抽屉支持编辑                        | 改名/改状态即时生效                     |
| M4.5 | 删除确认 + 行「更多」菜单               | 删除后总数 -1，空页自动回退             |
| M4.6 | 批量停用                                | 勾 2 行停用后状态同步更新               |

每步都跑 `lint / typecheck / test / build`，绿了再进下一步。

## 10. 测试

- `api/users.test.ts`：创建成功、邮箱重复 409、更新不存在 404、删除后总数减一、批量停用只改选中行
- `user-form-sheet.test.tsx`：空提交拦下、邮箱格式错、提交走 `onSubmit`、提交中按钮禁用
- `user-delete-dialog.test.tsx`：取消不触发、确认触发、提交中禁用
- `user-list.test.tsx`：新建全流程（打开 → 填写 → 保存 → toast + 新行）、删除全流程、批量停用

## 11. 验收（浏览器手工）

1. 新建「测试用户 / test@yichen.local / 运营 / 待激活」→ 抽屉关闭、toast、列表首行出现、共 58 条
2. 再次新建同一邮箱 → 抽屉不关，邮箱下方提示「该邮箱已被使用」
3. 编辑该用户改名为「测试用户二」→ 行内立即更新
4. 更多菜单 → 停用 → 状态变「停用」；再启用 → 恢复
5. 删除 → 确认框标题含用户名 → 删除后共 57 条
6. 切到最后一页删到空 → 自动回到上一页而不是停在空页
7. 勾 2 行批量停用 → 两行同时变「停用」
8. 键盘：Tab 走完表单、Esc 关闭（未提交时）、Enter 提交
9. 亮/暗主题、六档品牌色下抽屉与 toast 都可读

## 12. 风险

- **测试互相污染**：有状态 Mock 必须 `resetUserDb()`，否则 57 条的断言会随机失败
- **toast 依赖 DOM 挂载点**：`renderWithProviders` 里没有 Toaster 就断言不到文案
- **Radix 焦点**：提交中禁用按钮会让焦点丢失，关闭抽屉需拦 `onOpenChange`，避免请求中卸载导致状态更新到已卸载组件
- **删除自己**：`deleteUser` 拒绝删除当前登录用户，错误码 40301；Mock 列表里没有当前账号，这条路径用单测覆盖
- **体积**：sonner + select + alert-dialog 预计 +8~12 kB gzip，预算 300 kB 内仍有余量

## 13. 实现记录（与初稿的差异）

- 批量启停没有单独做弹窗，直接复用通用 `ConfirmDialog`，标题写明数量与目标状态；顺带补了「批量启用」（只做停用会让误操作无法一键还原）
- 批量操作后通过给 `DataTable` 换 `key` 清空勾选：选择状态在组件内部，与其把它提到页面，不如用一次重挂载换更简单的数据流
- 表单提交中除了禁用按钮，也拦住了抽屉的 `onOpenChange`，避免请求飞行中卸载导致状态更新到已卸载组件
- `deleteUser` 的「不能删自己」由调用方传 `currentUserId`，`api/` 不反向依赖 auth store
