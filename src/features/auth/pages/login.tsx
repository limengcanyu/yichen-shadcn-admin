import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'

import { DEMO_CREDENTIALS, login } from '@/api/auth'
import { ApiError } from '@/api/types'
import { Surface } from '@/components/common/surface'
import { BrandMark } from '@/components/layout/brand-mark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/hooks/use-auth-store'

/** 登录表单的校验规则；zod 同时供表单校验与类型推导，避免两处写同一份约束 */
const loginSchema = z.object({
  account: z.string().trim().min(1, '请输入账号'),
  password: z.string().min(1, '请输入密码'),
})

type LoginValues = z.infer<typeof loginSchema>

/** 从守卫塞进来的 state 里取回跳地址，非法值一律回工作台 */
function resolveRedirect(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const { from } = state as { from?: unknown }
    if (typeof from === 'string' && from.startsWith('/') && from !== '/login') return from
  }
  return '/'
}

/**
 * 登录页。
 *
 * 职责边界：
 * - 校验与提交都在这一页，`api/auth.ts` 只负责「能不能登录」；
 * - 登录成功后把会话写进 `useAuthStore`，守卫检测到 token 就不会再拦；
 * - 这里不做「记住我」，刷新保持登录由 store 的持久化决定（见 use-auth-store）。
 */
export function LoginPage() {
  const token = useAuthStore((state) => state.token)
  const signIn = useAuthStore((state) => state.signIn)
  const navigate = useNavigate()
  const location = useLocation()

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { account: '', password: '' },
  })

  /**
   * 登录成功后要去的地方。
   * 先算好再用于两处：一是下面的「已登录」早返回，二是提交成功后的跳转。
   * 只写在后一处会出问题——`signIn` 一执行组件就带着 token 重渲染，
   * 早返回的 `<Navigate to="/">` 会先抢走跳转，`from` 就丢了（回不到原页面）。
   */
  const redirectTo = resolveRedirect(location.state)

  // 已登录还来 /login，直接送走，避免登录后按返回键又回到这里
  if (token) return <Navigate to={redirectTo} replace />

  async function onSubmit(values: LoginValues) {
    setSubmitError(null)
    try {
      const result = await login(values)
      signIn(result)
      // replace 让登录页不留在历史里，登出后按返回键不会退回已登录界面
      navigate(redirectTo, { replace: true })
    } catch (error) {
      // 页面只认 message，不区分「网络错误 / 密码错误」之外的细节
      setSubmitError(error instanceof ApiError ? error.message : '登录失败，请稍后重试或联系管理员')
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-sm space-y-5">
        <BrandMark />

        <Surface variant="solid" className="p-6">
          <h1 className="text-xl font-semibold tracking-tight">登录</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            未接入后端，使用示例账号即可体验完整骨架。
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div>
              <label htmlFor="account" className="text-sm font-medium">
                账号
              </label>
              <Input
                id="account"
                autoComplete="username"
                autoFocus
                placeholder="请输入账号"
                aria-invalid={Boolean(errors.account)}
                aria-describedby={errors.account ? 'account-error' : undefined}
                className="mt-2"
                {...register('account')}
              />
              {errors.account && (
                <p id="account-error" className="mt-1 text-xs text-destructive">
                  {errors.account.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-medium">
                密码
              </label>
              <div className="relative mt-2">
                <Input
                  id="password"
                  type={isPasswordVisible ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="请输入密码"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className="pr-9"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  aria-label={isPasswordVisible ? '隐藏密码' : '显示密码'}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {isPasswordVisible ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="mt-1 text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {submitError && (
              <p
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {submitError}
              </p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? '登录中…' : '登录'}
            </Button>
          </form>

          <Surface variant="inset" className="mt-5 p-3">
            <p className="text-xs text-muted-foreground">
              示例账号：
              <span className="font-medium text-foreground">{DEMO_CREDENTIALS.account}</span>
              {' / '}
              <span className="font-medium text-foreground">{DEMO_CREDENTIALS.password}</span>
              ，接入后端后删除此区块。
            </p>
          </Surface>
        </Surface>
      </div>
    </div>
  )
}
