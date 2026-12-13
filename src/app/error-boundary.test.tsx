import { cleanup, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RouteErrorBoundary } from '@/app/error-boundary'
import { renderWithProviders } from '@/test/render'

function renderWithError(loader: () => never) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        loader,
        element: <p>正常内容</p>,
        errorElement: <RouteErrorBoundary />,
      },
    ],
    { initialEntries: ['/'] },
  )
  renderWithProviders(<RouterProvider router={router} />)
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('RouteErrorBoundary', () => {
  it('404 响应渲染「页面不存在」，不是 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    renderWithError(() => {
      throw new Response('Not Found', { status: 404 })
    })

    expect(await screen.findByText('页面不存在')).toBeInTheDocument()
    expect(screen.queryByText('页面出错了')).not.toBeInTheDocument()
  })

  it('普通异常渲染 500，开发环境带上原始信息', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    renderWithError(() => {
      throw new Error('boom')
    })

    expect(await screen.findByText('页面出错了')).toBeInTheDocument()
    expect(screen.getByText(/Error: boom/)).toBeInTheDocument()
  })
})
