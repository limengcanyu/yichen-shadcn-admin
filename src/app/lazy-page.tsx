import { Loader2 } from 'lucide-react'
import { Suspense, type ReactNode } from 'react'

/**
 * 懒加载页面的落地骨架。
 *
 * 壳层（侧边栏/顶栏）不跟着页面一起懒加载，所以切页时用户看到的是
 * 「导航还在 + 内容区骨架」，而不是整屏白一下。
 */
export function PageLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      正在加载页面…
    </div>
  )
}

export function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoading />}>{children}</Suspense>
}
