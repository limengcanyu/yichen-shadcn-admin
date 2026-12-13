import { beforeEach, describe, expect, it } from 'vitest'

import { fetchOverviewMetrics } from '@/api/metrics'
import { mockToggles } from '@/api/mock/toggles'

beforeEach(() => {
  mockToggles.latencyMs = 0
  mockToggles.failOverview = false
})

describe('工作台统计接口', () => {
  it('近 7 天返回 7 个点，总量是各点之和', async () => {
    const metrics = await fetchOverviewMetrics('7d')

    expect(metrics.range).toBe('7d')
    expect(metrics.trend).toHaveLength(7)
    expect(metrics.total).toBe(metrics.trend.reduce((sum, point) => sum + point.value, 0))
    expect(metrics.channels).toHaveLength(4)
    // 最后一个点是今天，标签是周几
    expect(metrics.trend[6]?.label).toMatch(/^周[一二三四五六日]$/)
  })

  it('近 30 天返回 30 个点，标签是 M/D', async () => {
    const metrics = await fetchOverviewMetrics('30d')

    expect(metrics.trend).toHaveLength(30)
    expect(metrics.trend[0]?.label).toMatch(/^\d{1,2}\/\d{1,2}$/)
    expect(metrics.total).toBeGreaterThan(30_000)
  })

  it('开关打开时抛错，页面才有错误态可验', async () => {
    mockToggles.failOverview = true

    await expect(fetchOverviewMetrics('7d')).rejects.toThrow('统计数据加载失败')
  })
})
