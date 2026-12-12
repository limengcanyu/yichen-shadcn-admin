import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/common/page-header'

const progress = [
  { label: 'M0 骨架', done: true },
  { label: 'M1 布局壳', done: true },
  { label: 'M2 鉴权', done: false },
  { label: 'M3 表格底座', done: false },
]

const capabilities = [
  '可折叠侧边栏，移动端自动切换为抽屉',
  '面包屑由路由配置推导，页面无需手写',
  '明暗主题三态，刷新不闪白',
  '403 / 404 / 500 统一错误页',
]

export function OverviewPage() {
  return (
    <div>
      <PageHeader
        title="工作台"
        description="这是布局壳的占位页，M6 会替换成统计卡与图表。"
        actions={<Badge variant="secondary">M1</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">里程碑进度</CardTitle>
            <CardDescription>骨架按「设计 → 开发 → 测试 → 验收」推进</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {progress.map((item) => (
                <li key={item.label} className="flex items-center justify-between">
                  <span className={item.done ? '' : 'text-muted-foreground'}>{item.label}</span>
                  <span className={item.done ? 'text-emerald-600' : 'text-muted-foreground'}>
                    {item.done ? '已完成' : '待开始'}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">布局壳能力</CardTitle>
            <CardDescription>M1 交付的可用部分</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">
              {capabilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">新增一个页面</CardTitle>
            <CardDescription>三步，不需要改布局</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
              <li>在 features 下建 pages 目录写页面组件</li>
              <li>路由表加一条，并给 handle.title</li>
              <li>nav-config 加一项，title 与路由保持一致</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
