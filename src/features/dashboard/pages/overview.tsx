import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'
import { Badge } from '@/components/ui/badge'

const progress = [
  { label: 'M0 骨架', done: true },
  { label: 'M1 布局壳', done: true },
  { label: 'M1.5 视觉层', done: true },
  { label: 'M2 鉴权', done: false },
  { label: 'M3 表格底座', done: false },
]

const capabilities = [
  '壳层与概览卡片使用玻璃材质，数据页保持实底',
  '字号、间距、圆角、阴影全部来自 token',
  '明暗主题与玻璃参数各自独立调校',
  '关闭模糊时自动退回实底，不影响可读性',
]

export function OverviewPage() {
  return (
    <div>
      <PageHeader
        title="工作台"
        description="这是布局壳的占位页，M6 会替换成统计卡与图表。"
        actions={<Badge variant="secondary">M1.5</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="里程碑进度"
          description="骨架按「设计 → 开发 → 测试 → 验收」推进"
          variant="glass"
        >
          <ul className="space-y-2 text-sm">
            {progress.map((item) => (
              <li key={item.label} className="flex items-center justify-between">
                <span className={item.done ? '' : 'text-muted-foreground'}>{item.label}</span>
                <span
                  className={
                    item.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                  }
                >
                  {item.done ? '已完成' : '待开始'}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="视觉层能力" description="M1.5 交付的可用部分" variant="glass">
          <ul className="list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">
            {capabilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="新增一个页面" description="三步，不需要改布局" variant="glass">
          <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
            <li>在 features 下建 pages 目录写页面组件</li>
            <li>路由表加一条，并给 handle.title</li>
            <li>nav-config 加一项，title 与路由保持一致</li>
          </ol>
        </SectionCard>
      </div>
    </div>
  )
}
