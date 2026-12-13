import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AuthUser } from '@/api/types'
import { HeaderTools } from '@/components/layout/header-tools'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAuthStore } from '@/hooks/use-auth-store'
import { renderWithProviders } from '@/test/render'

const ADMIN: AuthUser = {
  id: 'u_1001',
  name: '管理员',
  email: 'admin@yichen.local',
  roleId: 'r_super',
  roleName: '超级管理员',
}

function renderTools() {
  return renderWithProviders(
    <MemoryRouter>
      <TooltipProvider>
        <HeaderTools onOpenCommand={() => undefined} />
      </TooltipProvider>
    </MemoryRouter>,
  )
}

/** 把断点查询固定成窄屏，其他查询保持不命中 */
function mockNarrowViewport(narrow: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: narrow && query.includes('max-width'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  )
}

beforeEach(() => {
  useAuthStore.setState({ token: 'yc_test', user: ADMIN })

  Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true })
  Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true })
  document.documentElement.requestFullscreen = vi.fn().mockResolvedValue(undefined)
  document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  useAuthStore.setState({ token: null, user: null })
})

describe('顶栏工具组', () => {
  it('宽屏按固定顺序摆出五个入口', () => {
    mockNarrowViewport(false)

    renderTools()

    expect(screen.getByRole('button', { name: '搜索页面或命令（⌘K）' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '进入全屏' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '通知，2 条未读' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '外观与布局设置' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '用户菜单' })).toBeInTheDocument()
  })

  it('点全屏按钮调用 requestFullscreen', async () => {
    mockNarrowViewport(false)
    const user = userEvent.setup()

    renderTools()
    await user.click(screen.getByRole('button', { name: '进入全屏' }))

    expect(document.documentElement.requestFullscreen).toHaveBeenCalledTimes(1)
  })

  it('全屏不受支持时整块不渲染', () => {
    mockNarrowViewport(false)
    Object.defineProperty(document, 'fullscreenEnabled', { value: false, configurable: true })

    renderTools()

    expect(screen.queryByRole('button', { name: '进入全屏' })).not.toBeInTheDocument()
  })

  it('通知面板能一键全部已读，未读数随之归零', async () => {
    mockNarrowViewport(false)
    const user = userEvent.setup()

    renderTools()
    await user.click(screen.getByRole('button', { name: '通知，2 条未读' }))

    expect(await screen.findByText('系统维护提醒')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '全部已读' }))

    expect(screen.getByRole('button', { name: '通知' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '全部已读' })).toBeDisabled()
  })

  it('关闭外观抽屉后焦点回到设置按钮', async () => {
    mockNarrowViewport(false)
    const user = userEvent.setup()

    renderTools()
    const trigger = screen.getByRole('button', { name: '外观与布局设置' })
    await user.click(trigger)
    expect(await screen.findByRole('dialog')).toHaveTextContent('外观与布局')

    await user.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('窄屏收进「更多」，仍能从菜单打开外观设置', async () => {
    mockNarrowViewport(true)
    const user = userEvent.setup()

    renderTools()

    expect(screen.getByRole('button', { name: '更多工具' })).toBeInTheDocument()
    // 图标按钮进了二级菜单，顶栏不再直接出现
    expect(screen.queryByRole('button', { name: '进入全屏' })).not.toBeInTheDocument()
    // 通知与头像留在外面
    expect(screen.getByRole('button', { name: '通知，2 条未读' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '用户菜单' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '更多工具' }))
    await user.click(await screen.findByRole('menuitem', { name: /外观与布局/ }))

    expect(await screen.findByRole('dialog')).toHaveTextContent('外观与布局')
  })
})
