import { cleanup, render, screen } from '@testing-library/react'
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

  it('7 个点时逐点画圆点，悬停能看到具体数值', () => {
    const { container } = render(<TrendChart points={points} />)

    expect(container.querySelectorAll('circle')).toHaveLength(7)
    expect(screen.getByText('周六 1920 次', { selector: 'title' })).toBeInTheDocument()
  })

  it('无数据时给一句话，而不是画一条空线', () => {
    render(<TrendChart points={[]} />)

    expect(screen.getByText('这段时间没有数据')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
