import { delay } from '@/api/http'
import { mockToggles, shouldFailOverview } from '@/api/mock/toggles'
import { ApiError } from '@/api/types'

export type MetricRange = '7d' | '30d'

export interface TrendPoint {
  /** 横轴标签：7 天给周几，30 天给 M/D */
  label: string
  value: number
}

export interface ChannelShare {
  name: string
  percent: number
}

export interface OverviewMetrics {
  range: MetricRange
  /** 区间内访问总量，卡片上直接用 */
  total: number
  trend: TrendPoint[]
  channels: ChannelShare[]
}

/** 固定序列，保证每次刷新形状一致——随机数会让「截图对比」永远对不上 */
const TREND_7D = [860, 1240, 980, 1580, 1360, 1920, 1740]
const TREND_30D = [
  820, 910, 780, 1020, 1180, 960, 900, 1240, 1320, 1100, 980, 1450, 1520, 1380, 1260, 1600, 1720,
  1560, 1420, 1780, 1860, 1690, 1540, 1920, 2040, 1880, 1700, 2100, 2240, 2080,
]

const CHANNELS_7D: ChannelShare[] = [
  { name: '直接访问', percent: 42 },
  { name: '搜索引擎', percent: 28 },
  { name: '社交媒体', percent: 18 },
  { name: '外部链接', percent: 12 },
]

const CHANNELS_30D: ChannelShare[] = [
  { name: '直接访问', percent: 38 },
  { name: '搜索引擎', percent: 33 },
  { name: '社交媒体', percent: 17 },
  { name: '外部链接', percent: 12 },
]

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function labelForCanonicalDate(daysAgo: number, range: MetricRange): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)

  if (range === '7d') return WEEKDAYS[date.getDay()] ?? ''
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/**
 * 工作台统计。
 *
 * 和列表接口一样走 `delay` + 开关：加载态、错误态要能手动复现，
 * 否则「接口挂了好不好看」永远没人验证。接真实后端时只换这个文件。
 */
export async function fetchOverviewMetrics(range: MetricRange): Promise<OverviewMetrics> {
  await delay(mockToggles.latencyMs)

  if (shouldFailOverview()) {
    throw new ApiError('统计数据加载失败（已模拟服务端异常），关闭「模拟失败」后重试', {
      status: 500,
    })
  }

  const values = range === '7d' ? TREND_7D : TREND_30D

  return {
    range,
    total: values.reduce((sum, value) => sum + value, 0),
    trend: values.map((value, index) => ({
      label: labelForCanonicalDate(values.length - 1 - index, range),
      value,
    })),
    channels: range === '7d' ? CHANNELS_7D : CHANNELS_30D,
  }
}
