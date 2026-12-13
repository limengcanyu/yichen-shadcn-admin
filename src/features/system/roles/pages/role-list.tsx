import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DataTableColumnDef } from '@/components/common/data-table/table-features'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { fetchMenuList } from '@/api/menus'
import { ApiError } from '@/api/types'
import {
  createRole,
  deleteRole,
  fetchRoleList,
  updateRole,
  type RoleInput,
  type RoleListParams,
  type RoleRecord,
} from '@/api/roles'
import { DataTable } from '@/components/common/data-table/data-table'
import { DataTableColumnHeader } from '@/components/common/data-table/data-table-column-header'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RoleDeleteDialog } from '@/features/system/roles/components/role-delete-dialog'
import { RoleFormSheet } from '@/features/system/roles/components/role-form-sheet'
import { ROLE_STATUS_META } from '@/features/system/roles/data/role-status'
import { useAuthStore } from '@/hooks/use-auth-store'
import { MY_MENUS_QUERY_KEY } from '@/hooks/use-nav-menus'
import { useTableQuery } from '@/hooks/use-table-query'
import { clampPage } from '@/lib/table'
import { cn } from '@/lib/utils'

/**
 * 角色管理。
 *
 * 这个页面是「权限模型」的操作台：改完某个角色的菜单，如果它正好是当前账号的角色，
 * 侧边栏必须立刻变化——所以更新成功后会失效 `MY_MENUS_QUERY_KEY`。
 * 别人的角色只失效角色列表，对方下次登录（或下次刷新菜单）才生效。
 */
export function RoleListPage() {
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<RoleRecord | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<RoleRecord | null>(null)

  const currentRoleId = useAuthStore((state) => state.user?.roleId)
  const queryClient = useQueryClient()
  const { page, pageSize, sorting, setPage, setPageSize, toggleSort, resetPage } = useTableQuery()

  const params: RoleListParams = { page, pageSize, keyword, sort: sorting }

  const query = useQuery({
    queryKey: ['roles', 'list', params],
    queryFn: () => fetchRoleList(params),
    placeholderData: keepPreviousData,
  })

  // 权限树的数据源：只在抽屉打开时才需要整棵菜单
  const menusQuery = useQuery({
    queryKey: ['menus', 'all'],
    queryFn: fetchMenuList,
    enabled: formOpen,
  })

  const total = query.data?.total ?? 0
  const invalidateList = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['roles', 'list'] }),
    [queryClient],
  )

  const handleFormError = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.code === 40902) {
      setCodeError(error.message)
      return
    }
    toast.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
  }, [])

  const createMutation = useMutation({
    mutationFn: (input: RoleInput) => createRole(input),
    onSuccess: async (created) => {
      toast.success(`角色「${created.name}」已创建`)
      setFormOpen(false)
      setCodeError(null)
      resetPage()
      await invalidateList()
    },
    onError: handleFormError,
  })

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; values: RoleInput }) => updateRole(input.id, input.values),
    onSuccess: async (updated) => {
      toast.success(`角色「${updated.name}」已更新`)
      setFormOpen(false)
      setCodeError(null)
      await invalidateList()

      // 改的是自己的角色：菜单缓存必须失效，否则侧边栏还是旧的
      if (updated.id === currentRoleId) {
        await queryClient.invalidateQueries({ queryKey: MY_MENUS_QUERY_KEY })
        toast.info('你的菜单权限已更新，侧边栏已同步')
      }
    },
    onError: handleFormError,
  })

  const deleteMutation = useMutation({
    mutationFn: (role: RoleRecord) => deleteRole(role.id),
    onSuccess: async (_result, role) => {
      toast.success(`角色「${role.name}」已删除`)
      setDeleting(null)

      const nextPage = clampPage(page, Math.max(0, total - 1), pageSize)
      if (nextPage !== page) setPage(nextPage)

      await invalidateList()
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
    },
  })

  const openCreate = useCallback(() => {
    setEditing(null)
    setCodeError(null)
    setFormOpen(true)
  }, [])

  const openEdit = useCallback((role: RoleRecord) => {
    setEditing(role)
    setCodeError(null)
    setFormOpen(true)
  }, [])

  const columns = useMemo<DataTableColumnDef<RoleRecord>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        meta: { label: '角色' },
        header: () => (
          <DataTableColumnHeader title="角色" columnId="name" sort={sorting} onSort={toggleSort} />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate font-medium">{row.original.name}</p>
              {row.original.builtin && (
                <span className="rounded-full border px-1.5 py-0.5 text-[11px] text-muted-foreground">
                  内置
                </span>
              )}
            </div>
            <p className="truncate font-mono text-xs text-muted-foreground">{row.original.code}</p>
          </div>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        meta: { label: '状态' },
        enableSorting: false,
        header: () => <DataTableColumnHeader title="状态" columnId="status" sortable={false} />,
        cell: ({ row }) => {
          const meta = ROLE_STATUS_META[row.original.status]
          return (
            <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap">
              <span aria-hidden="true" className={cn('size-1.5 rounded-full', meta.dot)} />
              {meta.label}
            </span>
          )
        },
      },
      {
        id: 'menuCount',
        meta: { label: '菜单数' },
        enableSorting: false,
        header: () => (
          <DataTableColumnHeader title="菜单数" columnId="menuCount" sortable={false} />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.builtin ? '全部' : `${row.original.menuIds.length} 项`}
          </span>
        ),
      },
      {
        id: 'description',
        accessorKey: 'description',
        meta: { label: '说明' },
        enableSorting: false,
        header: () => (
          <DataTableColumnHeader title="说明" columnId="description" sortable={false} />
        ),
        cell: ({ row }) => (
          <span className="line-clamp-1 text-xs text-muted-foreground">
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        meta: { label: '操作', sticky: 'right' },
        enableSorting: false,
        enableHiding: false,
        header: () => (
          <DataTableColumnHeader
            title="操作"
            columnId="actions"
            sortable={false}
            className="block text-right"
          />
        ),
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`编辑 ${row.original.name}`}
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
            {!row.original.builtin && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`删除 ${row.original.name}`}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => setDeleting(row.original)}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [sorting, toggleSort, openEdit],
  )

  function applyFilters(event?: FormEvent) {
    event?.preventDefault()
    setKeyword(keywordInput.trim())
    resetPage()
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="角色管理"
        description="角色持有菜单权限；改完自己的角色，侧边栏会立刻同步。内置角色只读。"
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-4" aria-hidden="true" />
            新建角色
          </Button>
        }
      />

      <DataTable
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
        toolbar={
          <form onSubmit={applyFilters} className="flex items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={keywordInput}
                onChange={(event) => setKeywordInput(event.target.value)}
                placeholder="搜索名称、标识或说明"
                aria-label="搜索角色"
                className="w-56 pl-8"
              />
            </div>
            <Button type="submit" size="sm">
              查询
            </Button>
            {keyword.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setKeywordInput('')
                  setKeyword('')
                  resetPage()
                }}
              >
                重置
              </Button>
            )}
          </form>
        }
        emptyState={
          <EmptyState
            title={keyword ? '没有匹配的角色' : '还没有角色'}
            description={
              keyword ? '换个关键词试试，或清空搜索条件。' : '新建一个角色，然后给它勾选菜单权限。'
            }
          />
        }
      />

      <RoleFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        role={editing}
        menus={menusQuery.data ?? []}
        codeError={codeError}
        isPending={createMutation.isPending || updateMutation.isPending}
        onSubmit={(values) => {
          if (editing) updateMutation.mutate({ id: editing.id, values })
          else createMutation.mutate(values)
        }}
      />

      <RoleDeleteDialog
        role={deleting}
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        pending={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
      />
    </div>
  )
}
