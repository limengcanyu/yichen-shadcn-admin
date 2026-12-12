import { CircleDollarSign, Clock3, Eye, Users } from 'lucide-react'

import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'
import { StatCard } from '@/components/common/stat-card'
import { Badge } from '@/components/ui/badge'

/**
 * 工作台仪表盘。
 *
 * 数据全部是示例（页头有徽标），只用于展示版式：
 * KPI → 趋势 / 渠道 → 动态 / 进度。M6 接真实数据时按区块替换，版式与容器不动。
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

const trend = [
  { label: '周一', value: 860 },
  { label: '周二', value: 1240 },
  { label: '周三', value: 980 },
  { label: '周四', value: 1580 },
  { label: '周五', value: 1360 },
  { label: '周六', value: 1920 },
  { label: '周日', value: 1740 },
]

const channels = [
  { name: '直接访问', percent: 42 },
  { name: '搜索引擎', percent: 28 },
  { name: '社交媒体', percent: 18 },
  { name: '外部链接', percent: 12 },
]

const activities = [
  { text: '管理员 修改了「用户管理」的菜单权限', time: '2 分钟前' },
  { text: '新用户 李明 通过邀请链接加入', time: '26 分钟前' },
  { text: '角色「运营」新增 3 个页面权限', time: '1 小时前' },
  { text: '数据导出任务「订单明细」已完成', time: '3 小时前' },
  { text: '系统更新到 v0.1.0，完成视觉层重构', time: '昨天 18:20' },
]

const milestones = [
  { label: 'M0 骨架', done: true },
  { label: 'M1 布局壳', done: true },
  { label: 'M1.5 视觉层', done: true },
  { label: 'M1.6 外观', done: true },
  { label: 'M1.7 导航布局', done: true },
  { label: 'M1.8 样板页', done: true },
  { label: 'M2 鉴权', done: false },
  { label: 'M3 表格底座', done: false },
]

export function OverviewPage() {
  const trendMax = Math.max(...trend.map((item) => item.value))

  return (
    <div className="space-y-4">
      <PageHeader
        title="工作台"
        description="版式示意，数据均为示例，接入后端后按区块替换。"
        actions={<Badge variant="secondary">示例数据</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="访问趋势"
          description="近 7 天访问量（示例数据）"
          variant="glass"
          className="lg:col-span-2"
        >
          <div className="flex h-40 items-end gap-2">
            {trend.map((item) => (
              <div key={item.label} className="flex h-full flex-1 flex-col items-center gap-2">
                {/* 柱高按百分比算，父级必须有确定高度，所以这里 flex-1 撑满 */}
                <div className="flex w-full flex-1 items-end">
                  <div
                    title={`${item.label} ${item.value} 次`}
                    className="mx-auto w-full max-w-10 rounded-t-md bg-gradient-to-t from-[var(--accent-brand)]/35 to-[var(--accent-brand)] transition-opacity hover:opacity-80"
                    style={{ height: `${Math.round((item.value / trendMax) * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="来源渠道" description="访问占比（示例数据）" variant="glass">
          <ul className="space-y-3">
            {channels.map((channel) => (
              <li key={channel.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span>{channel.name}</span>
                  <span className="text-muted-foreground tabular-nums">{channel.percent}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[var(--accent-brand)]"
                    style={{ width: `${channel.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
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
