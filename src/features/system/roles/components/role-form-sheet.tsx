import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'

import type { MenuRecord } from '@/api/menus'
import type { RoleInput, RoleRecord } from '@/api/roles'
import { ROLE_STATUS_OPTIONS } from '@/api/roles'
import { PermissionTree } from '@/components/common/permission-tree'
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
import { roleSchema, type RoleFormValues } from '@/features/system/roles/schemas/role'

interface RoleFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 传入即为编辑态；`builtin` 角色进入只读 */
  role: RoleRecord | null
  /** 全量菜单，权限树的数据源 */
  menus: MenuRecord[]
  /** 服务端返回的 code 冲突，落回字段而不是只弹 toast */
  codeError?: string | null
  isPending?: boolean
  onSubmit: (values: RoleInput) => void
}

const EMPTY: RoleFormValues = { code: '', name: '', status: 'active', description: '', menuIds: [] }

function toDefaults(role: RoleRecord | null): RoleFormValues {
  if (!role) return EMPTY
  return {
    code: role.code,
    name: role.name,
    status: role.status,
    description: role.description,
    menuIds: role.menuIds,
  }
}

/**
 * 角色抽屉。
 *
 * 与用户抽屉同一套分工：表单只交值（`RoleInput`），不发请求；
 * 请求由页面发起，成功后关闭抽屉并失效列表。
 *
 * 内置角色（超级管理员）整张表单只读：权限固定、不可删除，
 * 这是防止「一次误操作把系统锁死」的最后一道闸。
 */
export function RoleFormSheet({
  open,
  onOpenChange,
  role,
  menus,
  codeError,
  isPending = false,
  onSubmit,
}: RoleFormSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        // 请求飞行中不让关：卸载后 setState 会打到已卸载组件
        if (isPending) return
        onOpenChange(next)
      }}
    >
      {/* 按角色重新挂载：默认值直接由 props 得来，省掉「在 effect 里 reset」那条路 */}
      <SheetContent key={`${open}-${role?.id ?? 'create'}`} className="w-full gap-0 sm:max-w-lg">
        <RoleForm
          role={role}
          menus={menus}
          codeError={codeError}
          isPending={isPending}
          onSubmit={onSubmit}
          onClose={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  )
}

interface RoleFormProps {
  role: RoleRecord | null
  menus: MenuRecord[]
  codeError?: string | null
  isPending: boolean
  onSubmit: (values: RoleInput) => void
  onClose: () => void
}

function RoleForm({ role, menus, codeError, isPending, onSubmit, onClose }: RoleFormProps) {
  const readOnly = role?.builtin ?? false
  const [submitError, setSubmitError] = useState<string | null>(null)
  /** 空权限的第一下只是拦一道确认，第二下才真提交；抽屉每次打开都重新挂载，无需重置 */
  const [emptyConfirmed, setEmptyConfirmed] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: toDefaults(role),
  })

  useEffect(() => {
    if (codeError) setError('code', { type: 'server', message: codeError })
  }, [codeError, setError])

  const busy = isPending || isSubmitting

  function submit(values: RoleFormValues) {
    if (values.menuIds.length === 0 && !emptyConfirmed) {
      // 空权限不是错误，但很容易是误操作，拦一次确认；再点一次就放行
      setEmptyConfirmed(true)
      setSubmitError(
        '没有勾选任何菜单，该角色登录后看不到任何页面；确定要这样保存请再点一次「保存」',
      )
      return
    }
    setSubmitError(null)
    onSubmit(values)
  }

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle>{role ? `编辑角色 ${role.name}` : '新建角色'}</SheetTitle>
        <SheetDescription>
          {readOnly
            ? '内置角色的权限固定，只能查看。'
            : '勾选该角色可访问的菜单；目录的勾选状态由子级自动推导。'}
        </SheetDescription>
      </SheetHeader>

      <form
        id="role-form"
        onSubmit={handleSubmit(submit)}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="role-name">名称</Label>
            <Input
              id="role-name"
              aria-invalid={!!errors.name}
              disabled={readOnly}
              {...register('name')}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="role-code">标识</Label>
            <Input
              id="role-code"
              aria-invalid={!!errors.code}
              // 标识是稳定引用（超管判定、种子数据都靠它），创建后不允许改
              disabled={readOnly || !!role}
              className="font-mono"
              {...register('code')}
            />
            {errors.code ? (
              <p className="text-xs text-destructive">{errors.code.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">创建后不可修改</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="role-status">状态</Label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={readOnly}>
                  <SelectTrigger id="role-status" aria-label="状态">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="role-description">说明</Label>
            <Input
              id="role-description"
              disabled={readOnly}
              placeholder="这个角色能做什么"
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>菜单权限</Label>
          <Controller
            control={control}
            name="menuIds"
            render={({ field }) => (
              <PermissionTree
                items={menus}
                value={field.value}
                onChange={field.onChange}
                disabled={readOnly}
                label="角色菜单权限"
              />
            )}
          />
          <p className="text-xs text-muted-foreground">
            目录只做分组，勾上目录等于勾上它下面的全部菜单。
          </p>
        </div>

        {submitError && (
          <p role="alert" className="text-xs text-destructive">
            {submitError}
          </p>
        )}
      </form>

      <SheetFooter className="border-t">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
          {readOnly ? '关闭' : '取消'}
        </Button>
        {!readOnly && (
          <Button type="submit" form="role-form" disabled={busy}>
            {busy ? '保存中…' : role ? '保存修改' : '创建角色'}
          </Button>
        )}
      </SheetFooter>
    </>
  )
}
