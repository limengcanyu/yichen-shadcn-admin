import { cleanup, render, screen } from '@testing-library/react'
import { lazy } from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { LazyPage, PageLoading } from '@/app/lazy-page'

afterEach(cleanup)

describe('LazyPage', () => {
  it('chunk 未到时给出可读的加载态，落地后替换为页面内容', async () => {
    let resolveModule: (value: { default: () => React.ReactElement }) => void = () => {}
    const Deferred = lazy(
      () =>
        new Promise<{ default: () => React.ReactElement }>((resolve) => {
          resolveModule = resolve
        }),
    )

    render(
      <LazyPage>
        <Deferred />
      </LazyPage>,
    )

    // 壳层还在，内容区先给骨架；屏幕阅读器能读到「正在加载」
    expect(screen.getByRole('status')).toHaveTextContent('正在加载页面…')

    resolveModule({ default: () => <p>页面到了</p> })

    expect(await screen.findByText('页面到了')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('PageLoading 带 aria-live，避免加载态对读屏用户静默', () => {
    render(<PageLoading />)

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
  })
})
