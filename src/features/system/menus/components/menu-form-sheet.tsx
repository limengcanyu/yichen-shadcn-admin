import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import type { MenuInput, MenuRecord, MenuType } from '@/api/menus'
import { MENU_TYPE_OPTIONS } from '@/api/menus'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { MENU_ICON_OPTIONS } from '@/features/system/menus/data/menu-type'
import { menuSchema, type MenuFormValues } from '@/features/system/menus/schemas/menu'
import { buildTree, collectDescendantIds, flattenTree } from '@/lib/tree'

interface MenuFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 传入即为编辑态 */
  menu: MenuRecord | null
  /** 全量菜单：上级候选、子菜单判定都靠它 */
  menus: MenuRecord[]
  /** 新建子项时预选的上级 */
  initialParentId?: string | null
  /** 服务端返回的路径冲突，落回字段 */
  pathError?: string | null
  isPending?: boolean
  onSubmit: (values: MenuInput) => void
}

const EMPTY: MenuFormValues = {
  parentId: null,
  type: 'menu',
  title: '',
  path: '',
  icon: null,
  order: 1,
}

function toDefaults(menu: MenuRecord | null, initialParentId: string | null): MenuFormValues {
  if (!menu) return { ...EMPTY, parentId: initialParentId }
  return {
    parentId: menu.parentId,
    type: menu.type,
    title: menu.title,
    path: menu.path,
    icon: menu.icon,
    order: menu.order,
  }
}

/**
 * 菜单抽屉。
 *
 * 两个类型共用一张表单：切到「目录」时路径与图标都不再需要，
 * 切到「菜单页」时路径变成必填并以 `/` 开头。
 * 编辑一个有子菜单的目录时类型锁死——把父目录改成菜单页会让子菜单无处可挂。
 */
export function MenuFormSheet({
  open,
  onOpenChange,
  menu,
  menus,
  initialParentId = null,
  pathError,
  isPending = false,
  onSubmit,
}: MenuFormSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        onOpenChange(next)
      }}
    >
      {/* 按记录重新挂载：默认值直接由 props 得来，不需要在 effect 里 reset */}
      <SheetContent
        key={`${open}-${menu?.id ?? 'create'}-${initialParentId ?? ''}`}
        className="w-full gap-0 sm:max-w-lg"
      >
        <MenuForm
          menu={menu}
          menus={menus}
          initialParentId={initialParentId}
          pathError={pathError}
          isPending={isPending}
          onSubmit={onSubmit}
          onClose={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  )
}

interface MenuFormProps {
  menu: MenuRecord | null
  menus: MenuRecord[]
  initialParentId: string | null
  pathError?: string | null
  isPending: boolean
  onSubmit: (values: MenuInput) => void
  onClose: () => void
}

function MenuForm({
  menu,
  menus,
  initialParentId,
  pathError,
  isPending,
  onSubmit,
  onClose,
}: MenuFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null)
  const hasChildren = menu ? menus.some((item) => item.parentId === menu.id) : false

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MenuFormValues>({
    resolver: zodResolver(menuSchema),
    defaultValues: toDefaults(menu, initialParentId),
  })

  useEffect(() => {
    if (pathError) setError('path', { type: 'server', message: pathError })
  }, [pathError, setError])

  const type = useWatch({ control, name: 'type' })
  const busy = isPending || isSubmitting

  // 上级候选：只能挂到目录下；编辑时排除自己与自己的后代（挂了会成环）
  const blocked = menu
    ? new Set([menu.id, ...collectDescendantIds(menus, menu.id)])
    : new Set<string>()
  const parentOptions = flattenTree(buildTree(menus))
    .filter((node) => node.item.type === 'dir' && !blocked.has(node.item.id))
    .map((node) => ({
      value: node.item.id,
      label: `${'　'.repeat(node.depth)}${node.item.title}`,
    }))

  function submit(values: MenuFormValues) {
    setSubmitError(null)
    if (values.type === 'dir' && values.path) {
      // 目录没有页面，留个路径只会在路由里制造一条永远打不开的地址
      setSubmitError('目录只做分组，不需要填路径；要挂页面请把类型改成「菜单页」')
      return
    }
    onSubmit({
      parentId: values.parentId,
      title: values.title,
      path: values.type === 'dir' ? '' : values.path,
      type: values.type,
      icon: values.type === 'menu' ? values.icon : null,
      order: values.order,
      // 按钮级权限留给 M6，这里保持原值不丢
      permission: menu?.permission ?? null,
    })
  }

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle>{menu ? `编辑菜单 ${menu.title}` : '新建菜单'}</SheetTitle>
        <SheetDescription>
          菜单就是权限：这里的每一项都可以在角色里勾选，勾上才会出现在侧边栏。
        </SheetDescription>
      </SheetHeader>

      <form
        id="menu-form"
        onSubmit={handleSubmit(submit)}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="menu-type">类型</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(next) => {
                    field.onChange(next as MenuType)
                    if (next === 'dir') setValue('icon', null)
                  }}
                  disabled={hasChildren}
                >
                  <SelectTrigger id="menu-type" aria-label="类型">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MENU_TYPE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {hasChildren && (
              <p className="text-xs text-muted-foreground">有子菜单的目录不能改成菜单页</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="menu-order">排序</Label>
            <Input
              id="menu-order"
              type="number"
              min={0}
              max={999}
              inputMode="numeric"
              aria-invalid={!!errors.order}
              {...register('order', { valueAsNumber: true })}
            />
            {errors.order && <p className="text-xs text-destructive">{errors.order.message}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="menu-title">名称</Label>
          <Input
            id="menu-title"
            aria-invalid={!!errors.title}
            placeholder="侧边栏上显示的名字"
            {...register('title')}
          />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="menu-parent">上级菜单</Label>
          <Controller
            control={control}
            name="parentId"
            render={({ field }) => (
              <Select
                value={field.value ?? 'root'}
                onValueChange={(next) => field.onChange(next === 'root' ? null : next)}
              >
                <SelectTrigger id="menu-parent" aria-label="上级菜单">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="root">顶级（无上级）</SelectItem>
                  {parentOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className="text-xs text-muted-foreground">只有目录能当上级；菜单页不能再挂子项。</p>
        </div>

        {type === 'menu' && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="menu-path">路径</Label>
            <Input
              id="menu-path"
              aria-invalid={!!errors.path}
              placeholder="/reports/sales"
              className="font-mono"
              {...register('path')}
            />
            {errors.path ? (
              <p className="text-xs text-destructive">{errors.path.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                以 / 开头，必须与路由表里注册的地址一致。
              </p>
            )}
          </div>
        )}

        {type === 'menu' && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="menu-icon">图标</Label>
            <Controller
              control={control}
              name="icon"
              render={({ field }) => (
                <Select
                  value={field.value ?? 'none'}
                  onValueChange={(next) => field.onChange(next === 'none' ? null : next)}
                >
                  <SelectTrigger id="menu-icon" aria-label="图标">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">不显示图标</SelectItem>
                    {MENU_ICON_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        )}

        {submitError && (
          <p role="alert" className="text-xs text-destructive">
            {submitError}
          </p>
        )}
      </form>

      <SheetFooter className="border-t">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
          取消
        </Button>
        <Button type="submit" form="menu-form" disabled={busy}>
          {busy ? '保存中…' : menu ? '保存修改' : '创建菜单'}
        </Button>
      </SheetFooter>
    </>
  )
}
