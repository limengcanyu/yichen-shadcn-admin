import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DataTableColumnDef } from '@/components/common/data-table/table-features'
import { Plus, RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { mockToggles } from '@/api/mock/toggles'
import { ApiError } from '@/api/types'
import {
  createUser,
  deleteUser,
  fetchUserList,
  hasUserFilter,
  updateUser,
  updateUserStatus,
  type UserInput,
  type UserListParams,
  type UserRecord,
  type UserStatus,
} from '@/api/users'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable } from '@/components/common/data-table/data-table'
import { DataTableColumnHeader } from '@/components/common/data-table/data-table-column-header'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { USER_STATUS_META, USER_STATUS_OPTIONS } from '@/features/system/users/data/user-status'
import { UserDeleteDialog } from '@/features/system/users/components/user-delete-dialog'
import { UserFormSheet } from '@/features/system/users/components/user-form-sheet'
import { UserRowActions } from '@/features/system/users/components/user-row-actions'
import { useAuthStore } from '@/hooks/use-auth-store'
import { useUrlTableQuery } from '@/hooks/use-table-query'
import { formatDateTime } from '@/lib/format'
import { clampPage, pageCount } from '@/lib/table'
import { cn } from '@/lib/utils'

type StatusFilter = UserListParams['status']

/** 地址里的 status 只认这三个值，其它一律按「全部」处理 */
function readStatus(value: string | null): StatusFilter {
  return value === 'active' || value === 'pending' || value === 'disabled' ? value : 'all'
}

/**
 * 用户管理：DataTable 的第一个落地页，也是第一个完整 CRUD 样板。
 *
 * 职责边界：
 * - 页面只收筛选条件、声明列、编排「成功之后做什么」；
 * - 请求全在 `api/users.ts`，表单只把合法值交出来（`UserFormSheet` 不发请求）；
 * - 写成功后统一失效列表查询，不在本地改缓存——少一份「本地与后端不一致」的可能。
 */
export function UserListPage() {
  // 筛选条件以地址为唯一事实：刷新、分享链接、切回页签都能还原
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = (searchParams.get('keyword') ?? '').trim()
  const status = readStatus(searchParams.get('status'))

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<UserRecord | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<UserRecord | null>(null)
  const [bulkTarget, setBulkTarget] = useState<{ ids: string[]; status: UserStatus } | null>(null)
  /** 自增后作为 DataTable 的 key，用来在批量操作后清空勾选（选择状态在组件内部） */
  const [selectionEpoch, setSelectionEpoch] = useState(0)

  const currentUserId = useAuthStore((state) => state.user?.id)
  const queryClient = useQueryClient()

  const { page, pageSize, sorting, setPage, setPageSize, toggleSort, resetPage } =
    useUrlTableQuery()

  const params: UserListParams = { page, pageSize, keyword, status, sort: sorting }

  const query = useQuery({
    queryKey: ['users', 'list', params],
    queryFn: () => fetchUserList(params),
    // 翻页/改每页条数时保留上一页数据：表格不会先塌成骨架再长回来
    placeholderData: keepPreviousData,
  })

  const total = query.data?.total ?? 0
  const dataLoaded = query.data !== undefined

  // 手改地址或删数据后页码可能越界：等数据回来纠正到最后一页，避免「第 9991-57 条」这种文案。
  // 必须等 data 到位，否则首帧 total=0 会把深链里的 page=2 直接抹成 1。
  useEffect(() => {
    if (!dataLoaded) return
    if (total === 0) {
      if (page !== 1) setPage(1)
      return
    }
    const lastPage = pageCount(total, pageSize)
    if (page > lastPage) setPage(lastPage)
  }, [dataLoaded, page, pageSize, setPage, total])

  /** 写操作成功后统一刷新列表；await 它，避免 toast 先于数据出现 */
  const invalidateList = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['users', 'list'] }),
    [queryClient],
  )

  /**
   * 表单类错误（邮箱重复）落回字段，其它错误给 toast。
   * 只看 `ApiError.code`：状态码 409 也可能来自别的原因，业务码更精确。
   */
  const handleFormError = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.code === 40901) {
      setEmailError(error.message)
      return
    }
    toast.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
  }, [])

  const createMutation = useMutation({
    mutationFn: (input: UserInput) => createUser(input),
    onSuccess: async (created) => {
      toast.success(`用户「${created.name}」已创建`)
      setFormOpen(false)
      setEmailError(null)
      resetPage()
      await invalidateList()
    },
    onError: handleFormError,
  })

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; values: UserInput }) => updateUser(input.id, input.values),
    onSuccess: async (updated) => {
      toast.success(`用户「${updated.name}」已更新`)
      setFormOpen(false)
      setEmailError(null)
      await invalidateList()
    },
    onError: handleFormError,
  })

  const statusMutation = useMutation({
    mutationFn: (input: { ids: string[]; status: UserStatus }) =>
      updateUserStatus(input.ids, input.status),
    onSuccess: async (changed, input) => {
      toast.success(`已${input.status === 'disabled' ? '停用' : '启用'} ${changed} 个用户`)
      setBulkTarget(null)
      setSelectionEpoch((epoch) => epoch + 1)
      await invalidateList()
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : '操作失败，请稍后重试')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (user: UserRecord) => deleteUser(user.id, currentUserId),
    onSuccess: async (_result, user) => {
      toast.success(`用户「${user.name}」已删除`)
      setDeleting(null)

      // 删掉当前页最后一条时页码会越界：先按新总数夹一次，再刷新，避免停在空页
      const nextTotal = Math.max(0, total - 1)
      const nextPage = clampPage(page, nextTotal, pageSize)
      if (nextPage !== page) setPage(nextPage)

      await invalidateList()
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
    },
  })

  const openCreate = useCallback(() => {
    setEditing(null)
    setEmailError(null)
    setFormOpen(true)
  }, [setEmailError, setFormOpen])

  const openEdit = useCallback(
    (user: UserRecord) => {
      setEditing(user)
      setEmailError(null)
      setFormOpen(true)
    },
    [setEmailError, setFormOpen],
  )

  /** 行内「停用/启用」与批量操作共用同一个 mutation，只是入参条数不同 */
  const toggleStatus = useCallback(
    (user: UserRecord) => {
      statusMutation.mutate({
        ids: [user.id],
        status: user.status === 'disabled' ? 'active' : 'disabled',
      })
    },
    [statusMutation],
  )

  const isRowBusy = statusMutation.isPending || deleteMutation.isPending

  const columns = useMemo<DataTableColumnDef<UserRecord>[]>(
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
          <UserRowActions
            user={row.original}
            disabled={isRowBusy}
            onEdit={() => openEdit(row.original)}
            onToggleStatus={() => toggleStatus(row.original)}
            onDelete={() => setDeleting(row.original)}
          />
        ),
      },
    ],
    [sorting, toggleSort, isRowBusy, openEdit, toggleStatus, setDeleting],
  )

  /** 筛选只改地址，table 参数由 useUrlTableQuery 跟着地址走 */
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('keyword') ?? '').trim()

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set('keyword', value)
        else next.delete('keyword')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('keyword')
        next.delete('status')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  function changeStatus(value: StatusFilter) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value && value !== 'all') next.set('status', value)
        else next.delete('status')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  const filtered = hasUserFilter({ keyword, status })

  return (
    <div className="space-y-4">
      <PageHeader
        title="用户管理"
        description="完整的增删改样板：抽屉表单、删除确认、操作反馈都在这里，接后端只改 src/api。"
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-4" aria-hidden="true" />
            新建用户
          </Button>
        }
      />

      <DataTable
        // 批量操作后换 key 让选择状态归零，比把选择状态提到页面更省事也更好读
        key={selectionEpoch}
        columns={columns}
        data={query.data?.rows}
        total={total}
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
        bulkActions={(rows) => (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={isRowBusy}
              onClick={() => setBulkTarget({ ids: rows.map((row) => row.id), status: 'disabled' })}
            >
              批量停用
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isRowBusy}
              onClick={() => setBulkTarget({ ids: rows.map((row) => row.id), status: 'active' })}
            >
              批量启用
            </Button>
          </>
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
                  // 已生效的关键词变化时换 key，让未提交的草稿跟着地址重置
                  key={keyword}
                  name="keyword"
                  defaultValue={keyword}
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
                    onClick={() => changeStatus(option.value)}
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
              description="点右上角「新建用户」加第一个账号。"
              action={
                <Button variant="outline" size="sm" onClick={openCreate}>
                  新建用户
                </Button>
              }
            />
          )
        }
      />

      <UserFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
        submitting={createMutation.isPending || updateMutation.isPending}
        emailError={emailError}
        onSubmit={(values) => {
          if (editing) updateMutation.mutate({ id: editing.id, values })
          else createMutation.mutate(values)
        }}
      />

      <UserDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : undefined)}
        user={deleting}
        pending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />

      <ConfirmDialog
        open={Boolean(bulkTarget)}
        onOpenChange={(open) => (!open ? setBulkTarget(null) : undefined)}
        pending={statusMutation.isPending}
        title={
          bulkTarget
            ? `把 ${bulkTarget.ids.length} 个用户设为「${USER_STATUS_META[bulkTarget.status].label}」？`
            : ''
        }
        description="只影响已勾选的行，随时可以再改回来。"
        confirmText={bulkTarget?.status === 'disabled' ? '批量停用' : '批量启用'}
        variant="default"
        onConfirm={() => {
          if (bulkTarget) statusMutation.mutate(bulkTarget)
        }}
      />
    </div>
  )
}
