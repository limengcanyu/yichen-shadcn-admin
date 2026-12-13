import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { USER_ROLES, type UserInput, type UserRecord } from '@/api/users'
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
import { USER_STATUS_META } from '@/features/system/users/data/user-status'
import { userSchema, type UserFormValues } from '@/features/system/users/schemas/user'

interface UserFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 传入即编辑态，不传为新建 */
  user?: UserRecord | null
  /** 提交中：按钮转 loading，抽屉不允许关闭 */
  submitting?: boolean
  /** 服务端返回的邮箱冲突文案，落回 email 字段而不是弹 toast */
  emailError?: string | null
  onSubmit: (values: UserInput) => void
}

/** 状态选择项去掉 `all`（表单里没有「全部」这个状态），文案统一取状态元数据 */
const STATUS_ITEMS = (['active', 'pending', 'disabled'] as const).map((value) => ({
  value,
  label: USER_STATUS_META[value].label,
}))

const EMPTY_VALUES: UserFormValues = { name: '', email: '', role: '', status: 'pending' }

function toFormValues(user?: UserRecord | null): UserFormValues {
  if (!user) return EMPTY_VALUES
  return { name: user.name, email: user.email, role: user.role, status: user.status }
}

/**
 * 新建 / 编辑用户的抽屉。
 *
 * 设计取舍：组件不发请求，只把校验通过的值交给 `onSubmit`。
 * 这样同一个表单能复用到别处，页面也能决定「成功后关抽屉 + toast + 刷新列表」的节奏。
 */
export function UserFormSheet({
  open,
  onOpenChange,
  user,
  submitting = false,
  emailError,
  onSubmit,
}: UserFormSheetProps) {
  const isEdit = Boolean(user)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    // 校验时机：失焦时报错，改的时候清掉，避免刚打开就满屏红字
    mode: 'onBlur',
    defaultValues: EMPTY_VALUES,
  })

  // 每次打开都按当前行重置：否则编辑 A 之后再点 B，表单里还留着 A 的值
  useEffect(() => {
    if (open) reset(toFormValues(user))
  }, [open, user, reset])

  // 服务端说邮箱重复时，把错误挂回字段；错误消失时 formState 会随重新提交清空
  useEffect(() => {
    if (emailError) setError('email', { type: 'server', message: emailError })
  }, [emailError, setError])

  function submit(values: UserFormValues) {
    onSubmit(values)
  }

  return (
    <Sheet open={open} onOpenChange={(next) => (!submitting ? onOpenChange(next) : undefined)}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{isEdit ? '编辑用户' : '新建用户'}</SheetTitle>
          <SheetDescription>
            {isEdit ? '修改后保存，列表会立即刷新。' : '填写基本信息，新用户默认没有登录记录。'}
          </SheetDescription>
        </SheetHeader>

        <form
          id="user-form"
          noValidate
          onSubmit={handleSubmit(submit)}
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="user-name">姓名</Label>
            <Input
              id="user-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'user-name-error' : undefined}
              {...register('name')}
            />
            {errors.name && (
              <p id="user-name-error" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="user-email">邮箱</Label>
            <Input
              id="user-email"
              type="email"
              autoComplete="off"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'user-email-error' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id="user-email-error" className="text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="user-role">角色</Label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="user-role"
                    aria-invalid={Boolean(errors.role)}
                    aria-describedby={errors.role ? 'user-role-error' : undefined}
                  >
                    <SelectValue placeholder="选择角色" />
                  </SelectTrigger>
                  <SelectContent>
                    {USER_ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.role && (
              <p id="user-role-error" className="text-xs text-destructive">
                {errors.role.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="user-status">状态</Label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="user-status">
                    <SelectValue placeholder="选择状态" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_ITEMS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </form>

        <SheetFooter className="border-t">
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              取消
            </Button>
            <Button type="submit" form="user-form" disabled={submitting}>
              {submitting ? '保存中…' : isEdit ? '保存修改' : '创建用户'}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
