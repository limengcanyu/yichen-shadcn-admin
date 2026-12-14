import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'

import { TrendChart } from '@/features/dashboard/components/trend-chart'

afterEach(cleanup)

const points = [
  { label: '周一', value: 860 },
  { label: '周二', value: 1240 },
  { label: '周三', value: 980 },
  { label: '周四', value: 1580 },
  { label: '周五', value: 1360 },
  { label: '周六', value: 1920 },
  { label: '周日', value: 1740 },
]

describe('TrendChart', () => {
  it('用 aria-label 概述峰值与区间，读屏不必猜图', () => {
    render(<TrendChart points={points} />)

    const chart = screen.getByRole('img')
    expect(chart).toHaveAccessibleName(/近 7 天访问趋势/)
    expect(chart).toHaveAccessibleName(/周六 1920 次/)
  })

  it('纵轴给出取整后的刻度，折线不是一条没有参照的曲线', () => {
    render(<TrendChart points={points} />)

    expect(screen.getByText('0', { selector: 'text' })).toBeInTheDocument()
    expect(screen.getByText('1,000', { selector: 'text' })).toBeInTheDocument()
    expect(screen.getByText('2,000', { selector: 'text' })).toBeInTheDocument()
  })

  it('7 个点时逐点画圆点，悬停能看到具体数值', () => {
    const { container } = render(<TrendChart points={points} />)

    expect(container.querySelectorAll('circle')).toHaveLength(7)
    expect(screen.getByText('周六 1920 次', { selector: 'title' })).toBeInTheDocument()
  })

  it('提供可展开的等价数据表，逐点数值可读', async () => {
    const user = userEvent.setup()
    render(<TrendChart points={points} />)

    const summary = screen.getByText('查看数据表')
    const details = summary.closest('details')
    expect(details).not.toBeNull()
    expect(details!.open).toBe(false)

    await user.click(summary)

    expect(details!.open).toBe(true)
    const table = screen.getByRole('table', { name: '近 7 天访问趋势数据' })
    expect(within(table).getAllByRole('row')).toHaveLength(8)
    expect(within(table).getByRole('rowheader', { name: '周六' })).toBeInTheDocument()
    expect(within(table).getByRole('cell', { name: '1,920' })).toBeInTheDocument()
  })

  it('30 天时数据表保留全部行，交给滚动区而不是截断', async () => {
    const user = userEvent.setup()
    const monthPoints = Array.from({ length: 30 }, (_, index) => ({
      label: `12-${String(index + 1).padStart(2, '0')}`,
      value: 500 + index * 10,
    }))
    render(<TrendChart points={monthPoints} />)

    await user.click(screen.getByText('查看数据表'))

    const table = screen.getByRole('table', { name: '近 30 天访问趋势数据' })
    expect(within(table).getAllByRole('row')).toHaveLength(31)
  })

  it('无数据时给一句话，而不是画一条空线', () => {
    render(<TrendChart points={[]} />)

    expect(screen.getByText('这段时间没有数据')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
