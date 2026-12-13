import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DataTableColumnDef } from '@/components/common/data-table/table-features'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'

import {
  createMenu,
  deleteMenu,
  fetchMenuList,
  updateMenu,
  type MenuInput,
  type MenuRecord,
} from '@/api/menus'
import { ApiError } from '@/api/types'
import { DataTable } from '@/components/common/data-table/data-table'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { MenuDeleteDialog } from '@/features/system/menus/components/menu-delete-dialog'
import { MenuFormSheet } from '@/features/system/menus/components/menu-form-sheet'
import { MENU_TYPE_META } from '@/features/system/menus/data/menu-type'
import { MY_MENUS_QUERY_KEY } from '@/hooks/use-nav-menus'
import { resolveNavIcon } from '@/lib/nav-icons'
import { cn } from '@/lib/utils'

/**
 * 菜单管理。
 *
 * 菜单即权限：这个页面是权限模型的源头。写完要同时失效两类缓存——
 * 菜单列表本身，以及当前账号的导航（改了自己权限内的菜单，侧边栏要跟着变）。
 *
 * 列表是树：`getSubRows` 交给 DataTable，默认全展开；数据量是十几条级别，
 * 所以不做分页、也不做搜索，靠收起目录来找。
 */
export function MenuListPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MenuRecord | null>(null)
  const [initialParentId, setInitialParentId] = useState<string | null>(null)
  const [pathError, setPathError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<MenuRecord | null>(null)

  const queryClient = useQueryClient()

  const query = useQuery({ queryKey: ['menus', 'all'], queryFn: fetchMenuList })
  const menus = useMemo(() => query.data ?? [], [query.data])

  const invalidate = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['menus'] }),
      // 菜单变了，当前账号能看到的导航也可能变
      queryClient.invalidateQueries({ queryKey: MY_MENUS_QUERY_KEY }),
    ])
  }, [queryClient])

  const handleFormError = useCallback((error: unknown) => {
    if (error instanceof ApiError && (error.code === 40905 || error.code === 40001)) {
      setPathError(error.message)
      return
    }
    toast.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
  }, [])

  const createMutation = useMutation({
    mutationFn: (input: MenuInput) => createMenu(input),
    onSuccess: async (created) => {
      toast.success(`菜单「${created.title}」已创建`)
      setFormOpen(false)
      setPathError(null)
      await invalidate()
    },
    onError: handleFormError,
  })

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; values: MenuInput }) => updateMenu(input.id, input.values),
    onSuccess: async (updated) => {
      toast.success(`菜单「${updated.title}」已更新`)
      setFormOpen(false)
      setPathError(null)
      await invalidate()
    },
    onError: handleFormError,
  })

  const deleteMutation = useMutation({
    mutationFn: (menu: MenuRecord) => deleteMenu(menu.id),
    onSuccess: async (_result, menu) => {
      toast.success(`菜单「${menu.title}」已删除`)
      setDeleting(null)
      await invalidate()
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
    },
  })

  const openCreate = useCallback((parentId: string | null = null) => {
    setEditing(null)
    setInitialParentId(parentId)
    setPathError(null)
    setFormOpen(true)
  }, [])

  const openEdit = useCallback((menu: MenuRecord) => {
    setEditing(menu)
    setInitialParentId(null)
    setPathError(null)
    setFormOpen(true)
  }, [])

  const columns = useMemo<DataTableColumnDef<MenuRecord>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        meta: { label: '名称', indent: true },
        header: '名称',
        cell: ({ row }) => {
          const Icon = resolveNavIcon(row.original.icon)
          return (
            <div className="flex min-w-0 items-center gap-2">
              {row.original.type === 'menu' && (
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="truncate font-medium">{row.original.title}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {row.original.path || '（分组，无路径）'}
                </p>
              </div>
            </div>
          )
        },
      },
      {
        id: 'type',
        accessorKey: 'type',
        meta: { label: '类型' },
        enableSorting: false,
        header: '类型',
        cell: ({ row }) => {
          const meta = MENU_TYPE_META[row.original.type]
          return (
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2 py-0.5 text-xs whitespace-nowrap',
                meta.className,
              )}
            >
              {meta.label}
            </span>
          )
        },
      },
      {
        id: 'order',
        accessorKey: 'order',
        meta: { label: '排序' },
        enableSorting: false,
        header: '排序',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">{row.original.order}</span>
        ),
      },
      {
        id: 'actions',
        meta: { label: '操作', sticky: 'right' },
        enableSorting: false,
        enableHiding: false,
        header: () => <span className="block text-right">操作</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {row.original.type === 'dir' && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`在 ${row.original.title} 下新建`}
                onClick={() => openCreate(row.original.id)}
              >
                <Plus className="size-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`编辑 ${row.original.title}`}
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`删除 ${row.original.title}`}
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setDeleting(row.original)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [openCreate, openEdit],
  )

  const roots = useMemo(() => menus.filter((menu) => menu.parentId === null), [menus])
  const getSubRows = useCallback(
    (row: MenuRecord) => menus.filter((menu) => menu.parentId === row.id),
    [menus],
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="菜单管理"
        description="菜单就是权限：这里的每一项都能在角色里勾选；改完侧边栏与页面守卫会一起同步。"
        actions={
          <Button onClick={() => openCreate(null)}>
            <Plus className="size-4" aria-hidden="true" />
            新建菜单
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={query.isLoading ? undefined : roots}
        total={menus.length}
        page={1}
        pageSize={Math.max(menus.length, 10)}
        sorting={null}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        getRowId={(row) => row.id}
        getSubRows={getSubRows}
        hidePagination
        minWidth="640px"
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyState={
          <EmptyState
            title="还没有菜单"
            description="先建一个目录，再在目录下建菜单页；建完记得给角色勾上。"
          />
        }
      />

      <MenuFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        menu={editing}
        menus={menus}
        initialParentId={initialParentId}
        pathError={pathError}
        isPending={createMutation.isPending || updateMutation.isPending}
        onSubmit={(values) => {
          if (editing) updateMutation.mutate({ id: editing.id, values })
          else createMutation.mutate(values)
        }}
      />

      <MenuDeleteDialog
        menu={deleting}
        menus={menus}
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        pending={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
      />
    </div>
  )
}
