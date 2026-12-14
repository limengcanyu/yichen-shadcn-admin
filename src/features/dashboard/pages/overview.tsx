import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CircleDollarSign, Clock3, Eye, FlaskConical, Users } from 'lucide-react'
import { useState } from 'react'

import { fetchOverviewMetrics, type MetricRange } from '@/api/metrics'
import { mockToggles } from '@/api/mock/toggles'
import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'
import { StatCard } from '@/components/common/stat-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TrendChart } from '@/features/dashboard/components/trend-chart'
import { cn } from '@/lib/utils'

/**
 * 工作台仪表盘。
 *
 * KPI 仍是静态示例；趋势与来源走 `api/metrics`，切换范围时带 placeholderData，
 * 图不会先塌成骨架再长回来。接真实数据只换接口实现，版式与容器不动。
 */
const stats = [
  {
    label: '今日访问',
    value: '12,480',
    unit: '次',
    delta: { text: '+12.4%', direction: 'up' as const },
    series: [12, 18, 14, 22, 19, 26, 24],
    icon: Eye,
  },
  {
    label: '活跃用户',
    value: '1,326',
    unit: '人',
    delta: { text: '+3.1%', direction: 'up' as const },
    series: [8, 9, 7, 11, 10, 12, 13],
    icon: Users,
  },
  {
    label: '转化率',
    value: '4.8',
    unit: '%',
    delta: { text: '-0.6%', direction: 'down' as const },
    series: [10, 12, 9, 11, 8, 9, 7],
    icon: CircleDollarSign,
  },
  {
    label: '待处理工单',
    value: '17',
    unit: '单',
    delta: { text: '-2 单', direction: 'flat' as const },
    series: [9, 8, 8, 7, 7, 6, 6],
    icon: Clock3,
  },
]

const activities = [
  { text: '管理员 修改了「用户管理」的菜单权限', time: '2 分钟前' },
  { text: '新用户 李明 通过邀请链接加入', time: '26 分钟前' },
  { text: '角色「运营」新增 3 个页面权限', time: '1 小时前' },
  { text: '数据导出任务「订单明细」已完成', time: '3 小时前' },
  { text: '系统更新到 v0.2.0，完成图表数据表与可访问性收口', time: '昨天 18:20' },
]

const milestones = [
  { label: 'M0 骨架', done: true },
  { label: 'M1 布局壳', done: true },
  { label: 'M2 鉴权', done: true },
  { label: 'M3 表格底座', done: true },
  { label: 'M4 用户管理', done: true },
  { label: 'M5 角色与菜单', done: true },
  { label: 'M6 体验层', done: true },
  { label: 'M7 开源化', done: true },
  { label: 'M8 多页签', done: true },
  { label: 'M9 首屏预算', done: true },
  { label: 'M10–M12 可访问性', done: true },
]

const RANGE_OPTIONS: { value: MetricRange; label: string }[] = [
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
]

function RangeSwitch({
  value,
  onChange,
}: {
  value: MetricRange
  onChange: (range: MetricRange) => void
}) {
  return (
    <div role="radiogroup" aria-label="统计范围" className="flex gap-1 rounded-md bg-muted p-0.5">
      {RANGE_OPTIONS.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-7 rounded-sm px-2.5 text-xs transition-colors',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              active
                ? 'bg-[var(--segment-active-bg)] font-medium text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function OverviewPage() {
  const [range, setRange] = useState<MetricRange>('7d')

  const query = useQuery({
    queryKey: ['overview-metrics', range],
    queryFn: () => fetchOverviewMetrics(range),
    placeholderData: keepPreviousData,
  })

  const metrics = query.data
  const trendPoints = metrics?.trend ?? []
  const channelShares = metrics?.channels ?? []
  const totalVisits = metrics?.total ?? 0
  const periodLabel = range === '7d' ? '近 7 天' : '近 30 天'

  return (
    <div className="space-y-4">
      <PageHeader
        title="工作台"
        description="版式示意，KPI 为示例数据，趋势与来源走 Mock 接口。"
        actions={<Badge variant="secondary">示例数据</Badge>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="访问趋势"
          description={metrics ? `${periodLabel}每日访问量` : periodLabel}
          variant="glass"
          className="lg:col-span-2"
          actions={
            <div className="flex items-center gap-1">
              {import.meta.env.DEV && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="模拟统计接口失败"
                  title="演示用：让下一次统计请求失败"
                  onClick={() => {
                    mockToggles.failOverview = true
                    void query.refetch()
                  }}
                >
                  <FlaskConical className="size-3.5" aria-hidden="true" />
                </Button>
              )}
              <RangeSwitch value={range} onChange={setRange} />
            </div>
          }
        >
          {query.isPending ? (
            <div role="status" aria-live="polite" className="flex h-52 flex-col justify-end gap-2">
              <div className="h-40 animate-pulse rounded-md bg-muted/60" />
              <span className="sr-only">正在加载统计数据…</span>
            </div>
          ) : query.isError ? (
            <div className="flex h-52 flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-muted-foreground">没能加载统计数据</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // 重试时顺手关掉模拟失败，否则会一直失败，看起来像真的坏了
                  mockToggles.failOverview = false
                  void query.refetch()
                }}
              >
                重试
              </Button>
            </div>
          ) : (
            <div className={cn('transition-opacity', query.isFetching && 'opacity-60')}>
              <TrendChart points={trendPoints} />
            </div>
          )}
        </SectionCard>

        <SectionCard title="来源渠道" description={`${periodLabel}访问占比`} variant="glass">
          {query.isPending ? (
            <div className="space-y-3" role="status" aria-live="polite">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-8 animate-pulse rounded-md bg-muted/60" />
              ))}
              <span className="sr-only">正在加载来源渠道…</span>
            </div>
          ) : query.isError ? (
            <p className="py-10 text-center text-sm text-muted-foreground">数据暂不可用</p>
          ) : (
            <div className="flex h-full flex-col">
              <ul className="space-y-4">
                {channelShares.map((channel) => {
                  const visits = Math.round((totalVisits * channel.percent) / 100)

                  return (
                    <li key={channel.name} className="space-y-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm">{channel.name}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          <span className="font-medium text-foreground">{channel.percent}%</span>
                          {' · '}
                          {visits.toLocaleString('zh-CN')} 次
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-[var(--accent-brand)]"
                          style={{ width: `${channel.percent}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="mt-auto flex items-center justify-between border-t pt-4 text-xs">
                <span className="text-muted-foreground">本期合计</span>
                <span className="text-sm font-medium tabular-nums">
                  {totalVisits.toLocaleString('zh-CN')} 次
                </span>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="最近动态"
          description="操作日志占位（示例数据）"
          variant="glass"
          className="lg:col-span-2"
        >
          <ul className="space-y-3">
            {activities.map((activity) => (
              <li key={activity.text} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--accent-brand)]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{activity.text}</p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="里程碑"
          description="骨架按「设计 → 开发 → 测试 → 验收」推进"
          variant="solid"
        >
          <ul className="space-y-2 text-sm">
            {milestones.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3">
                <span className={item.done ? '' : 'text-muted-foreground'}>{item.label}</span>
                <span className={item.done ? 'text-success' : 'text-muted-foreground'}>
                  {item.done ? '已完成' : '待开始'}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  )
}
