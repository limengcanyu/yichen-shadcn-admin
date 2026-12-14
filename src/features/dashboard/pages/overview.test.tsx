import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { mockToggles } from '@/api/mock/toggles'
import { OverviewPage } from '@/features/dashboard/pages/overview'
import { renderWithProviders } from '@/test/render'

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failOverview = false
})

afterEach(() => {
  cleanup()
  mockToggles.failOverview = false
})

describe('工作台', () => {
  it('默认加载近 7 天趋势与渠道总量', async () => {
    renderWithProviders(<OverviewPage />)

    expect(await screen.findByRole('img', { name: /近 7 天访问趋势/ })).toBeInTheDocument()
    expect(screen.getByText('近 7 天每日访问量')).toBeInTheDocument()
    expect(screen.getByText('本期合计')).toBeInTheDocument()
  })

  it('切到近 30 天会重新取数，图与占比描述同步换掉', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OverviewPage />)
    await screen.findByRole('img', { name: /近 7 天访问趋势/ })

    await user.click(screen.getByRole('radio', { name: '近 30 天' }))

    expect(await screen.findByRole('img', { name: /近 30 天访问趋势/ })).toBeInTheDocument()
    expect(screen.getByText('近 30 天访问占比')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '近 30 天' })).toHaveAttribute('aria-checked', 'true')
  })

  it('接口失败时给错误态，重试后恢复', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OverviewPage />)
    await screen.findByRole('img', { name: /近 7 天访问趋势/ })

    await user.click(screen.getByRole('button', { name: '模拟统计接口失败' }))
    expect(await screen.findByText('没能加载统计数据')).toBeInTheDocument()
    expect(screen.getByText('数据暂不可用')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '重试' }))

    expect(await screen.findByRole('img', { name: /近 7 天访问趋势/ })).toBeInTheDocument()
  })
})
