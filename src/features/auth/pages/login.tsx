import { Check, Eye, EyeOff, KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'

import { DEMO_CREDENTIALS, login } from '@/api/auth'
import { ApiError } from '@/api/types'
import loginBgDark from '@/assets/login/login-bg-dark.jpg'
import loginBgLight from '@/assets/login/login-bg-light.jpg'
import { Surface } from '@/components/common/surface'
import { BrandMark } from '@/components/layout/brand-mark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/hooks/use-auth-store'

/** 登录表单只有两条非空校验，用原生受控表单即可，不把 RHF / zod 带进首屏 */
interface LoginValues {
  account: string
  password: string
}

type LoginErrors = Partial<Record<keyof LoginValues, string>>

/** 宽屏左栏的能力清单。写成常量而不是散在 JSX 里，改文案不用碰结构 */
const HIGHLIGHTS = [
  '侧边 / 顶部两套导航，主题与布局在右侧抽屉里调',
  '六档品牌色 + 明暗模式，全部走 CSS 变量，不写死色值',
  '登录、路由守卫、401 处理已就绪，Mock 可整体替换',
] as const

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

  const [values, setValues] = useState<LoginValues>({ account: '', password: '' })
  const [errors, setErrors] = useState<LoginErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  function updateField(field: keyof LoginValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  /**
   * 登录成功后要去的地方。
   * 先算好再用于两处：一是下面的「已登录」早返回，二是提交成功后的跳转。
   * 只写在后一处会出问题——`signIn` 一执行组件就带着 token 重渲染，
   * 早返回的 `<Navigate to="/">` 会先抢走跳转，`from` 就丢了（回不到原页面）。
   */
  const redirectTo = resolveRedirect(location.state)

  // 已登录还来 /login，直接送走，避免登录后按返回键又回到这里
  if (token) return <Navigate to={redirectTo} replace />

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: LoginErrors = {}
    if (!values.account.trim()) nextErrors.account = '请输入账号'
    if (!values.password) nextErrors.password = '请输入密码'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitError(null)
    setIsSubmitting(true)
    try {
      const result = await login(values)
      signIn(result)
      // replace 让登录页不留在历史里，登出后按返回键不会退回已登录界面
      navigate(redirectTo, { replace: true })
    } catch (error) {
      // 页面只认 message，不区分「网络错误 / 密码错误」之外的细节
      setSubmitError(error instanceof ApiError ? error.message : '登录失败，请稍后重试或联系管理员')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden p-4 md:p-6">
      {/* 背景图是纯装饰，读屏与命中测试都不需要它 */}
      <img
        src={loginBgLight}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full object-cover dark:hidden"
      />
      <img
        src={loginBgDark}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden size-full object-cover dark:block"
      />
      {/* 遮罩：保证卡片与文字在两套主题下都有足够对比度，图只作为氛围 */}
      <div aria-hidden="true" className="absolute inset-0 bg-background/40 dark:bg-background/60" />

      <div className="relative grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1fr_400px]">
        {/* 左栏只在宽屏出现：说清这个骨架能干什么，比一张空背景更有信息量 */}
        <section className="hidden lg:block">
          <BrandMark />
          <p className="mt-6 text-2xl font-semibold tracking-tight">
            先把骨架跑起来，
            <br />
            再往里长业务
          </p>
          <p className="mt-3 max-w-md text-sm text-muted-foreground">
            布局、主题、鉴权、表格都按生产口径搭好，接后端只改 api 一层。
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-[var(--accent-brand)]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-xs text-muted-foreground">Apache-2.0 · 开源模板</p>
        </section>

        <div className="mx-auto w-full max-w-sm lg:mx-0">
          <BrandMark className="mb-4 lg:hidden" />

          <Surface variant="solid" className="p-6 shadow-md">
            <h1 className="text-xl font-semibold tracking-tight">登录</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              未接入后端，使用示例账号即可体验完整骨架。
            </p>

            <form className="mt-5 space-y-4" onSubmit={onSubmit} noValidate>
              <div>
                <label htmlFor="account" className="text-sm font-medium">
                  账号
                </label>
                <Input
                  id="account"
                  autoComplete="username"
                  autoFocus
                  placeholder="请输入账号"
                  value={values.account}
                  onChange={(event) => updateField('account', event.target.value)}
                  aria-invalid={Boolean(errors.account)}
                  aria-describedby={errors.account ? 'account-error' : undefined}
                  className="mt-2"
                />
                {errors.account && (
                  <p id="account-error" className="mt-1 text-xs text-destructive">
                    {errors.account}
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
                    value={values.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    className="pr-9"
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
                    {errors.password}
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
                className="h-10 w-full"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? '登录中…' : '登录'}
              </Button>
            </form>

            <div className="mt-5 flex items-start gap-2 rounded-md border border-border/70 bg-muted/40 px-3 py-2.5">
              <KeyRound
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  示例账号：
                  <span className="font-medium text-foreground">{DEMO_CREDENTIALS.account}</span>
                  {' / '}
                  <span className="font-medium text-foreground">{DEMO_CREDENTIALS.password}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">接入后端后删除此区块。</p>
              </div>
            </div>
          </Surface>
        </div>
      </div>
    </div>
  )
}
