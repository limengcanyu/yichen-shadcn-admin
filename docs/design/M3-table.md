# M3 数据表格底座（DataTable）

## 1. 为什么做

M4~M6 的每个业务页（用户、角色、菜单、订单类）都长一个样子：搜索区、表格、分页、批量操作。
如果每个页面自己写 `<table>`，会出现三类问题：空/加载/错误三态各写一套、分页越界无人管、列显隐与排序重复实现。
`DataTable` 的目标是把这些**共性**收进一个组件，让业务页只描述「列是什么、筛什么、批量操作做什么」。

## 2. 范围

做：

- 列定义走 TanStack Table 的 `ColumnDef`（`accessorKey` + `cell` + `header`）
- 排序：单列，升/降/无序三态循环，**服务端排序**（把 `sort` 参数交给接口，前端不排）
- 分页：服务端分页，默认每页 10 条（一屏看完，不用为看底部滚动），可切 10 / 20 / 50，越界自动纠正
- 固定列：列定义可声明 `meta: { sticky: 'right' }`，操作列固定在右侧，横向滚动时不动
- 列显隐：内置「列设置」下拉，勾选即生效，最少保留一列
- 三态：骨架屏（首次加载）、空状态（区分「无数据」与「筛不到」）、错误态（带重试）
- 批量选择：首列复选框 + 表头全选（含半选），选中后出现批量操作条
- 翻页/筛选时的「旧数据留白」：`isFetching` 只降透明度，不闪骨架屏

不做（记在 ROADMAP 延后池）：

- 虚拟滚动：服务端分页优先，十万级数据再引
- 列宽拖拽 / 列顺序调整 / 固定列
- 表格状态同步到 URL：等 M6 和标签页一起做
- 行内编辑

## 3. 分层

```
user-list.tsx（页面：列定义、筛选表单、查询参数）
   ↓ useQuery
api/users.ts（fetchUserList：把参数交给 mock，将来换成真实后端只改这里）
   ↓
api/mock/user-db.ts（57 条确定性数据 + 延迟 + 可注入失败）
```

关键约定：

- **页面不排序、不过滤、不分页**，只把参数交给接口。这是为了将来后端接管时页面零改动
- 表格状态归 `useTableQuery`（分页 + 每页条数 + 排序），筛选条件归页面 `useState`，两者在页面里合成请求参数
- 所有请求参数与返回值形状写在 `api/types.ts`，它是前后端的字段契约

## 4. 数据契约（`src/api/types.ts`）

```ts
export type SortDirection = 'asc' | 'desc'
export interface SortState {
  id: string
  direction: SortDirection
}
export interface ListParams {
  page: number // 从 1 开始，和用户看到的「第 N 页」一致
  pageSize: number
  keyword?: string
  sort?: SortState | null
  filters?: Record<string, string | undefined>
}
export interface ListResult<T> {
  rows: T[]
  total: number
}
```

分页用 1 起算：接口、组件、分页条文字全部 1 起算，避免「0 起算的 index 在展示时 +1」这类往返换算错误。

## 5. 状态与工具

- `hooks/use-table-query.ts`：`{ page, pageSize, sorting }` + `setPage / setPageSize / setSorting / resetPage`
  - `setSorting` 与 `setPageSize` 都把页码拉回第 1 页（否则排序后停在第 5 页，用户看到的是「空表」）
  - 筛选条件变化由页面调 `resetPage()`
- `lib/table.ts`：纯函数，全部有测试
  - `clampPage(page, total, pageSize)`：数据变少后把页码夹回有效范围
  - `pageCount(total, pageSize)`：至少 1，避免「第 1 / 0 页」
  - `formatRange(page, pageSize, total)`：`第 1-20 条，共 57 条`
  - `nextSort(current, id)`：升 → 降 → 无序

## 6. 组件（`components/common/data-table/`）

| 文件                           | 职责                                                                 |
| ------------------------------ | -------------------------------------------------------------------- |
| `data-table.tsx`               | 组合：工具栏槽位 + 批量条 + 表格 + 三态 + 分页；持有列显隐与选择状态 |
| `data-table-column-header`     | 可排序表头：图标指示 + `aria-sort`，不可排序列退回纯文本             |
| `data-table-pagination.tsx`    | 左「第 x-y 条，共 n 条」，右每页条数 + 上一页 / 下一页               |
| `data-table-column-toggle.tsx` | 「列设置」下拉，复选框列表，至少保留一列                             |
| `data-table-skeleton.tsx`      | 首次加载的骨架行，行高与真实行一致，避免加载完跳动                   |
| `data-table-error.tsx`         | 错误态：文案取 `ApiError.message`，给「重试」出口                    |

`DataTable` 的 props 约定（`interface DataTableProps<TData>`，带 JSDoc）：

- `columns` / `data` / `total` / `getRowId`
- `page` / `pageSize` / `sorting` + 三个 `on…Change`
- `isLoading`（首次加载）/ `isFetching`（翻页刷新）/ `error` / `onRetry`
- `toolbar`：筛选表单等（页面自己的 UI）
- `emptyState`：区分「无数据」与「筛不到」由页面决定，组件不猜
- `enableSelection` + `bulkActions(selectedRows)`：批量操作条右侧内容

列显隐与选择是**组件内部状态**：它们只影响这一屏，不需要跨页面持久化，所以不进 Zustand。

## 7. 视觉

沿用 M1.8 样板页定下的口径，不新造样式：

- 容器：`Surface variant="solid"`（规范 11.3：表格用实底，不用玻璃）
- 表头：`text-sm` 中等字重 + `text-muted-foreground`，不用大写转换
- 行高：`px-4 py-3`，行间 `border-b`，最后一行去边框，hover `bg-muted/50`
- 数字列（数量、时间）一律 `tabular-nums`
- 复选框：shadcn `Checkbox`（M3 新增），命中区 16px，表头半选用 `indeterminate`
- 加载中不整块变灰，只有表格区域降到 `opacity-60`，工具栏保持可用

## 8. 文件清单

新增：

- `src/api/mock/user-db.ts`、`src/api/users.ts`、`src/api/mock/toggles.ts`
- `src/hooks/use-table-query.ts`、`src/lib/table.ts`
- `src/components/common/data-table/*`（6 个文件）
- `src/components/ui/checkbox.tsx`（手写：shadcn registry 拉取超时，按官方源码改写品牌色勾选态）
- `src/lib/format.ts`（`formatDateTime`，`null` → 从未登录）
- `src/app/query-client.ts` + `src/app/providers.tsx`（QueryClient 配置与 Provider）
- `src/test/render.tsx`（带 provider 的测试渲染助手）
- 测试：`src/lib/{table,format}.test.ts`、`src/api/users.test.ts`、`src/components/common/data-table/data-table.test.tsx`

修改：

- `src/api/types.ts`：追加列表契约
- `src/main.tsx`：挂 `AppProviders`
- `src/features/system/users/pages/user-list.tsx`：改为 DataTable + 查询参数
- `src/features/system/users/data/mock-users.ts` → 拆为 `user-status.ts`（只留状态元数据）
- `src/features/styleguide/pages/styleguide.tsx`：加一个表格示例块（规范 11.7 要求）

删除：

- `src/features/system/users/components/user-table.tsx`（样板表格被 DataTable 取代，不并存两套）

## 9. 测试

- `lib/table.test.ts`：夹取页码、页数下限、区间文案、排序循环
- `api/users.test.ts`：关键词过滤、状态过滤、排序方向、分页切片、失败注入
- `data-table.test.tsx`：渲染行、骨架屏、错误重试、空状态、全选与半选、批量条出现/清除
- `user-list.test.tsx`：查询按钮提交生效、重置、翻页请求新页、排序点击请求新顺序

## 10. 验收

1. `pnpm lint` / `typecheck` / `test` / `build` 全绿
2. 用户管理页：搜索「张」→ 1 条；清空 → 57 条；点「每页 10 条」→ 6 页；点姓名表头 → 排序图标变化且数据顺序变化
3. 断网/失败开关打开 → 错误态可见，点「重试」恢复
4. 勾选 2 行 → 批量条显示「已选 2 项」；点「清除」消失
5. 关闭「邮箱」列 → 表格列少一列，且无法关闭最后一列
6. 暗色 / 亮色、窄屏（884px）下无横向溢出问题（表格自身 `overflow-x-auto`）

## 11. 风险

| 风险                                 | 应对                                                           |
| ------------------------------------ | -------------------------------------------------------------- |
| TanStack Table 9 已发布，API 有变    | 锁 `^8`，升级单独开 PR，别混着改业务代码                       |
| 服务端排序字段名与后端不一致         | `SortState.id` 用列的 `id`，接真实后端时在 `api/` 里做字段映射 |
| 大页数时「下一页」误点导致空页       | `clampPage` 在渲染前纠正，并有单测                             |
| 复选框无障碍：表头半选状态读屏读不出 | 表头复选框用 `aria-checked="mixed"`，行复选框带 `aria-label`   |
