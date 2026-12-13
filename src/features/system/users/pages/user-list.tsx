import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Plus, RotateCcw, Search } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'

import { fetchUserList, hasUserFilter, type UserListParams, type UserRecord } from '@/api/users'
import { mockToggles } from '@/api/mock/toggles'
import { DataTable } from '@/components/common/data-table/data-table'
import { DataTableColumnHeader } from '@/components/common/data-table/data-table-column-header'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { USER_STATUS_META, USER_STATUS_OPTIONS } from '@/features/system/users/data/user-status'
import { useTableQuery } from '@/hooks/use-table-query'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

type StatusFilter = UserListParams['status']

/**
 * 用户管理：DataTable 的第一个落地页。
 *
 * 页面只做三件事：收筛选条件、把条件交给 `api/`、声明列怎么画。
 * 分页/排序/过滤一律由接口完成——这是骨架能换成真实后端的前提。
 */
export function UserListPage() {
  // 输入中的关键词与「已生效」的关键词分开：敲字不该每个字符都发一次请求
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')

  const { page, pageSize, sorting, setPage, setPageSize, toggleSort, resetPage } = useTableQuery()

  const params: UserListParams = { page, pageSize, keyword, status, sort: sorting }

  const query = useQuery({
    queryKey: ['users', 'list', params],
    queryFn: () => fetchUserList(params),
    // 翻页/改每页条数时保留上一页数据：表格不会先塌成骨架再长回来
    placeholderData: keepPreviousData,
  })

  const columns = useMemo<ColumnDef<UserRecord, unknown>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        meta: { label: '用户' },
        header: () => (
          <DataTableColumnHeader title="用户" columnId="name" sort={sorting} onSort={toggleSort} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium"
            >
              {row.original.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium">{row.original.name}</p>
              <p className="truncate text-xs text-muted-foreground">{row.original.email}</p>
            </div>
          </div>
        ),
      },
      {
        id: 'role',
        accessorKey: 'role',
        meta: { label: '角色' },
        header: () => (
          <DataTableColumnHeader title="角色" columnId="role" sort={sorting} onSort={toggleSort} />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-muted-foreground">{row.original.role}</span>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        meta: { label: '状态' },
        enableSorting: false,
        header: () => <DataTableColumnHeader title="状态" columnId="status" sortable={false} />,
        cell: ({ row }) => {
          const meta = USER_STATUS_META[row.original.status]
          return (
            <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap">
              <span aria-hidden="true" className={cn('size-1.5 rounded-full', meta.dot)} />
              {meta.label}
            </span>
          )
        },
      },
      {
        id: 'lastLoginAt',
        accessorKey: 'lastLoginAt',
        meta: { label: '最近登录' },
        header: () => (
          <DataTableColumnHeader
            title="最近登录"
            columnId="lastLoginAt"
            sort={sorting}
            onSort={toggleSort}
          />
        ),
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {formatDateTime(row.original.lastLoginAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        meta: { label: '操作', sticky: 'right' },
        header: () => (
          <DataTableColumnHeader
            title="操作"
            columnId="actions"
            sortable={false}
            className="block text-right"
          />
        ),
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            {/* 按钮先 disabled 并写明归属，避免「点了没反应」 */}
            <Button
              variant="ghost"
              size="icon-sm"
              disabled
              title="编辑抽屉在 M4 提供"
              aria-label={`编辑 ${row.original.name}`}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled
              title="更多操作在 M4 提供"
              aria-label={`${row.original.name} 的更多操作`}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [sorting, toggleSort],
  )

  function applyFilters(event?: FormEvent) {
    event?.preventDefault()
    setKeyword(keywordInput.trim())
    resetPage()
  }

  function clearFilters() {
    setKeywordInput('')
    setKeyword('')
    setStatus('all')
    resetPage()
  }

  const filtered = hasUserFilter({ keyword, status })

  return (
    <div className="space-y-4">
      <PageHeader
        title="用户管理"
        description="表格底座样板：服务端分页 / 排序 / 筛选，数据来自内存 Mock，接后端只改 src/api。"
        actions={
          <Button disabled title="新建用户抽屉在 M4 提供">
            <Plus className="size-4" aria-hidden="true" />
            新建用户
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.rows}
        total={query.data?.total ?? 0}
        page={page}
        pageSize={pageSize}
        sorting={sorting}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        getRowId={(row) => row.id}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        error={query.error}
        onRetry={() => void query.refetch()}
        enableSelection
        bulkActions={() => (
          <Button variant="outline" size="sm" disabled title="批量操作在 M4 提供">
            批量停用
          </Button>
        )}
        minWidth="760px"
        toolbar={
          <>
            <form onSubmit={applyFilters} className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={keywordInput}
                  onChange={(event) => setKeywordInput(event.target.value)}
                  placeholder="搜索姓名或邮箱"
                  aria-label="搜索用户"
                  className="bg-card! pl-8"
                />
              </div>
              <Button type="submit" size="sm">
                查询
              </Button>
              {filtered && (
                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  重置
                </Button>
              )}
            </form>

            <div
              role="radiogroup"
              aria-label="按状态筛选"
              className="flex w-fit shrink-0 gap-1 rounded-md bg-muted p-0.5"
            >
              {USER_STATUS_OPTIONS.map((option) => {
                const active = option.value === (status ?? 'all')
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setStatus(option.value)
                      resetPage()
                    }}
                    className={cn(
                      'h-7 rounded-sm px-3 text-xs whitespace-nowrap transition-colors',
                      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      active
                        ? 'bg-[var(--segment-active-bg)] font-medium text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </>
        }
        actions={
          // 仅开发环境可见：用来复现错误态，生产构建里这段会被 tree-shake 掉
          import.meta.env.DEV ? (
            <Button
              variant="ghost"
              size="sm"
              title="模拟服务端异常，用于验证错误态与重试"
              aria-pressed={mockToggles.failList}
              onClick={() => {
                // 开关是持久的：错误态要能停在页面上，否则重试一次就恢复，验不出问题
                mockToggles.failList = !mockToggles.failList
                void query.refetch()
              }}
            >
              {mockToggles.failList ? '关闭模拟' : '模拟失败'}
            </Button>
          ) : null
        }
        emptyState={
          filtered ? (
            <EmptyState
              title="没有符合条件的用户"
              description="换个关键词或把状态切回「全部」试试。"
              action={
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  清空筛选
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="还没有用户"
              description="接入后端后，这里会显示真实数据；现在可以先看示例数据。"
            />
          )
        }
      />
    </div>
  )
}
