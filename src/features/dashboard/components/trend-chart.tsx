import { useId, useLayoutEffect, useRef, useState } from 'react'

import type { TrendPoint } from '@/api/metrics'
import { TrendDataTable } from '@/features/dashboard/components/trend-data-table'
import { cn } from '@/lib/utils'

const HEIGHT = 200
const PADDING_Y = 18
// 左边留给纵轴刻度，右边留一点呼吸位，首尾圆点不再贴着卡片边缘
const PADDING_LEFT = 40
const PADDING_RIGHT = 8

/** 把数据上限收成「好读的整数」，例如 1920 → 2000，避免刻度出现 1,920 这种值 */
function niceMax(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const normalized = value / magnitude
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]
  const step = steps.find((candidate) => normalized <= candidate) ?? 10
  return step * magnitude
}

/** 纵轴只在万位做缩写，千位保留千分位，读起来不用换算 */
function formatTick(value: number): string {
  if (value >= 10_000) {
    const wan = value / 10_000
    return `${Number.isInteger(wan) ? wan : wan.toFixed(1)}万`
  }
  return value.toLocaleString('zh-CN')
}

interface TrendChartProps {
  points: TrendPoint[]
  className?: string
}

/**
 * 手写折线图。
 *
 * 不引图表库：这里只需要「一条折线 + 面积 + 峰值点」，一个 ECharts/Recharts
 * 引进来就是 80 kB 起步，还会把首屏预算顶破。SVG 路径几十行就够。
 *
 * 为什么量宽度：`viewBox` 固定 + `preserveAspectRatio="none"` 会把圆点和文字
 * 拉扁，用 ResizeObserver 拿真实宽度再按像素画，圆点才是圆的。
 */
export function TrendChart({ points, className }: TrendChartProps) {
  const gradientId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  // 初始宽度不用 640：首帧就画 640 宽会把窄屏页面撑出横向滚动，
  // 等 ResizeObserver 回调又晚一帧。先渲染空占位，layout effect 里同步量一次。
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const element = containerRef.current
    if (!element) return

    const measure = () => setWidth(Math.max(element.getBoundingClientRect().width, 240))
    measure()

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      setWidth(Math.max(entry.contentRect.width, 240))
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  if (points.length === 0) {
    return <p className="py-16 text-center text-sm text-muted-foreground">这段时间没有数据</p>
  }

  // 首帧占位：保持高度，避免量宽度前先画出 640 宽的 SVG
  if (width === 0) {
    return (
      <div className={cn('w-full min-w-0', className)}>
        <div ref={containerRef} className="relative w-full" style={{ height: HEIGHT + 16 }} />
      </div>
    )
  }

  const values = points.map((point) => point.value)
  const dataMax = Math.max(...values, 1)
  const axisMax = niceMax(dataMax)
  const plotWidth = Math.max(width - PADDING_LEFT - PADDING_RIGHT, 1)
  const stepX = points.length > 1 ? plotWidth / (points.length - 1) : 0
  const plotHeight = HEIGHT - PADDING_Y * 2
  const baseline = HEIGHT - PADDING_Y

  const coordinates = points.map((point, index) => ({
    x: PADDING_LEFT + (points.length > 1 ? index * stepX : plotWidth / 2),
    y: baseline - (point.value / axisMax) * plotHeight,
  }))
  const ticks = [0, axisMax / 2, axisMax]

  const linePath = coordinates
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')
  const firstX = coordinates[0]!.x
  const lastX = coordinates[coordinates.length - 1]!.x
  const areaPath = `${linePath} L${lastX.toFixed(1)},${baseline} L${firstX.toFixed(1)},${baseline} Z`

  const peak = points.reduce((best, point) => (point.value > best.value ? point : best), points[0]!)
  const period = points.length === 7 ? '近 7 天' : `近 ${points.length} 天`
  const summary = `${period}访问趋势：峰值${peak.label} ${peak.value} 次，区间 ${Math.min(...values)}–${dataMax} 次`

  const showDots = points.length <= 7
  const lastCoordinate = coordinates[coordinates.length - 1]
  const labelStep = points.length <= 7 ? 1 : Math.ceil(points.length / 6)

  return (
    <div className={cn('w-full min-w-0', className)}>
      <div ref={containerRef} className="relative w-full" style={{ height: HEIGHT + 16 }}>
        <svg
          role="img"
          aria-label={summary}
          width={width}
          height={HEIGHT}
          className="block overflow-visible"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-brand)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent-brand)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* 三条参考线 + 纵轴刻度：折线图不能只有形状，没有数值参照 */}
          {ticks.map((value) => {
            const y = baseline - (value / axisMax) * plotHeight
            return (
              <g key={value}>
                <line
                  x1={PADDING_LEFT}
                  x2={width - PADDING_RIGHT}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth={1}
                  className="text-border"
                  strokeDasharray="3 4"
                />
                <text
                  x={0}
                  y={y + 3}
                  fontSize={10}
                  fill="currentColor"
                  className="text-muted-foreground"
                  aria-hidden="true"
                >
                  {formatTick(value)}
                </text>
              </g>
            )
          })}

          <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
          <path
            d={linePath}
            fill="none"
            stroke="var(--accent-brand)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {showDots &&
            coordinates.map(({ x, y }, index) => {
              const point = points[index]!
              return (
                <circle key={point.label + index} cx={x} cy={y} r={3} fill="var(--accent-brand)">
                  <title>{`${point.label} ${point.value} 次`}</title>
                </circle>
              )
            })}

          {!showDots && lastCoordinate && (
            <circle
              cx={lastCoordinate.x}
              cy={lastCoordinate.y}
              r={3}
              fill="var(--accent-brand)"
              stroke="var(--background)"
              strokeWidth={2}
            />
          )}
        </svg>

        {/* 横轴标签独立渲染成 HTML：SVG 文本在不同字号下基线不稳定 */}
        {points.map((point, index) => {
          if (index % labelStep !== 0 && index !== points.length - 1) return null
          const isLast = index === points.length - 1
          return (
            <span
              key={point.label + index}
              className={cn(
                'absolute text-xs whitespace-nowrap text-muted-foreground',
                isLast ? '-translate-x-full' : '-translate-x-1/2',
              )}
              style={{
                left: `${(coordinates[index]!.x / width) * 100}%`,
                top: HEIGHT - 2,
              }}
            >
              {point.label}
            </span>
          )
        })}
      </div>

      <TrendDataTable points={points} period={period} />
    </div>
  )
}
