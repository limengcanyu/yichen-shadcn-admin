import type { DataTableColumnDef } from '@/components/common/data-table/table-features'

import type { MenuRecord } from '@/api/menus'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { PermissionTree } from '@/components/common/permission-tree'
import { DataTable } from '@/components/common/data-table/data-table'
import { DataTableColumnHeader } from '@/components/common/data-table/data-table-column-header'
import { CommandPalette } from '@/components/layout/command-palette'
import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'
import { Surface } from '@/components/common/surface'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAppearanceStore } from '@/hooks/use-appearance-store'
import { useUiStore } from '@/hooks/use-ui-store'
import { ACCENT_OPTIONS } from '@/lib/appearance'

const typeScale = [
  { token: 'text-2xl / 24', className: 'text-2xl', sample: '大数字与空状态标题' },
  { token: 'text-xl / 20', className: 'text-xl', sample: '页面标题（PageHeader 输出）' },
  { token: 'text-base / 16', className: 'text-base', sample: '卡片标题' },
  { token: 'text-sm / 14', className: 'text-sm', sample: '正文、表格单元、表单' },
  { token: 'text-xs / 12', className: 'text-xs', sample: '辅助信息、标签' },
]

const colors = [
  { name: 'background', className: 'bg-background' },
  { name: 'card', className: 'bg-card' },
  { name: 'primary', className: 'bg-primary' },
  { name: 'secondary', className: 'bg-secondary' },
  { name: 'muted', className: 'bg-muted' },
  { name: 'destructive', className: 'bg-destructive' },
  { name: 'accent-brand', className: 'bg-[var(--accent-brand)]' },
]

/** 语义色：状态展示统一用这三档，不自己写 emerald/amber */
/** 权限树演示数据：与菜单表同构，只是不落库 */
const permissionDemoMenus: MenuRecord[] = [
  {
    id: 'd1',
    parentId: null,
    title: '总览',
    path: '',
    type: 'dir',
    icon: null,
    order: 1,
    permission: null,
  },
  {
    id: 'd2',
    parentId: 'd1',
    title: '工作台',
    path: '/',
    type: 'menu',
    icon: 'dashboard',
    order: 1,
    permission: null,
  },
  {
    id: 'd3',
    parentId: 'd1',
    title: '样式指南',
    path: '/styleguide',
    type: 'menu',
    icon: 'palette',
    order: 2,
    permission: null,
  },
  {
    id: 'd4',
    parentId: null,
    title: '系统管理',
    path: '',
    type: 'dir',
    icon: null,
    order: 2,
    permission: null,
  },
  {
    id: 'd5',
    parentId: 'd4',
    title: '用户管理',
    path: '/system/users',
    type: 'menu',
    icon: 'users',
    order: 1,
    permission: null,
  },
]

const semanticColors = [
  { name: 'success', className: 'bg-success', sample: '已完成、在线' },
  { name: 'warning', className: 'bg-warning', sample: '待处理、即将到期' },
  { name: 'info', className: 'bg-info', sample: '提示、进行中' },
]

const radii = [
  { token: 'rounded-sm / 6', className: 'rounded-sm' },
  { token: 'rounded-md / 8', className: 'rounded-md' },
  { token: 'rounded-card / 12', className: 'rounded-card' },
]

const shadows = [
  { token: 'shadow-sm', className: 'shadow-sm' },
  { token: 'shadow-md', className: 'shadow-md' },
  { token: 'shadow-lg', className: 'shadow-lg' },
]

interface DemoRow {
  id: string
  name: string
  role: string
  note: string
}

/** 表格示例数据：只为展示行高、hover、斑马线缺失（不用斑马线）与数字对齐 */
interface DemoMenuRow {
  id: string
  parentId: string | null
  title: string
  path: string
}

const demoMenuRows: DemoMenuRow[] = [
  { id: 'dm_overview', parentId: null, title: '总览', path: '（分组）' },
  { id: 'dm_dashboard', parentId: 'dm_overview', title: '工作台', path: '/' },
  { id: 'dm_system', parentId: null, title: '系统管理', path: '（分组）' },
  { id: 'dm_users', parentId: 'dm_system', title: '用户管理', path: '/system/users' },
  { id: 'dm_roles', parentId: 'dm_system', title: '角色管理', path: '/system/roles' },
]

const demoMenuColumns: DataTableColumnDef<DemoMenuRow>[] = [
  { id: 'title', accessorKey: 'title', header: '名称', meta: { label: '名称', indent: true } },
  { id: 'path', accessorKey: 'path', header: '路径', meta: { label: '路径' } },
]

const demoRows: DemoRow[] = [
  { id: 'd1', name: '林山', role: '超级管理员', note: '2026-12-12 09:14' },
  { id: 'd2', name: '陈默', role: '运营', note: '2026-12-12 08:02' },
  { id: 'd3', name: '王砚', role: '只读', note: '2026-11-28 17:40' },
]

const demoColumns: DataTableColumnDef<DemoRow>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    meta: { label: '姓名' },
    header: () => <DataTableColumnHeader title="姓名" columnId="name" sortable={false} />,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    id: 'role',
    accessorKey: 'role',
    meta: { label: '角色' },
    header: () => <DataTableColumnHeader title="角色" columnId="role" sortable={false} />,
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.role}</span>,
  },
  {
    id: 'note',
    accessorKey: 'note',
    meta: { label: '最近登录' },
    header: () => <DataTableColumnHeader title="最近登录" columnId="note" sortable={false} />,
    cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.note}</span>,
  },
]

const spacings = [
  { token: 'gap-2 / 8', className: 'w-2' },
  { token: 'gap-3 / 12', className: 'w-3' },
  { token: 'gap-4 / 16', className: 'w-4' },
  { token: 'gap-6 / 24', className: 'w-6' },
]

/**
 * 样式指南：token 与组件状态的唯一展示入口。
 * 新增 token 或公共组件时在这里加一块示例，改完对着它验收；
 * 后续里程碑（表格、表单、弹窗）也统一往这里补。
 */
export function StyleguidePage() {
  const accent = useAppearanceStore((state) => state.accent)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [permissionChecked, setPermissionChecked] = useState<string[]>(['d2'])
  const [commandOpen, setCommandOpen] = useState(false)
  const navLayout = useUiStore((state) => state.navLayout)

  return (
    <div>
      <PageHeader
        title="样式指南"
        description="视觉 token 与组件状态的集中展示，改样式后先看这一页。"
        actions={<Badge variant="outline">开发辅助</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard title="字体阶梯" description="只允许 5 档，禁止 13/15/18 这类中间值">
          <ul className="space-y-3">
            {typeScale.map((item) => (
              <li key={item.token} className="flex items-baseline justify-between gap-4">
                <span className={item.className}>{item.sample}</span>
                <code className="shrink-0 text-xs text-muted-foreground">{item.token}</code>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="颜色" description="中性灰打底，强调色仅用于主操作与当前态">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {colors.map((color) => (
              <li key={color.name} className="space-y-1.5">
                <div className={`h-10 rounded-md border ${color.className}`} />
                <p className="text-xs break-words text-muted-foreground">{color.name}</p>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="材质分层" description="玻璃只给壳层与概览，数据容器用实底">
          <div className="space-y-3">
            <Surface variant="glass" className="p-4">
              <p className="text-sm font-medium">glass · 概览卡片</p>
              <p className="mt-1 text-xs text-muted-foreground">
                半透明底 + 顶部内高光 + 冷灰细边（真实模糊只留给侧边栏/顶栏）
              </p>
            </Surface>
            <Surface variant="solid" className="p-4">
              <p className="text-sm font-medium">solid · 表格 / 表单容器</p>
              <p className="mt-1 text-xs text-muted-foreground">实底 + 1px 边 + 轻投影</p>
            </Surface>
            <Surface variant="inset" className="p-4">
              <p className="text-sm font-medium">inset · 空状态</p>
              <p className="mt-1 text-xs text-muted-foreground">虚线边 + 更浅底色</p>
            </Surface>
          </div>
        </SectionCard>

        <SectionCard title="圆角与阴影" description="圆角三档，阴影四档（含玻璃专用）">
          <div className="grid grid-cols-3 gap-3">
            {radii.map((item) => (
              <div key={item.token} className="space-y-1.5">
                <div className={`h-12 border bg-card ${item.className}`} />
                <p className="text-xs text-muted-foreground">{item.token}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {shadows.map((item) => (
              <div key={item.token} className="space-y-1.5">
                <div className={`h-12 rounded-md border bg-card ${item.className}`} />
                <p className="text-xs text-muted-foreground">{item.token}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="按钮" description="主操作不超过一个，其余用 outline / ghost">
          <div className="flex flex-wrap items-center gap-2">
            <Button>主操作</Button>
            <Button variant="secondary">次要</Button>
            <Button variant="outline">描边</Button>
            <Button variant="ghost">幽灵</Button>
            <Button variant="destructive">危险</Button>
            <Button variant="link">链接</Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm">小号</Button>
            <Button>默认</Button>
            <Button size="lg">大号</Button>
            <Button disabled>禁用</Button>
          </div>
        </SectionCard>

        <SectionCard title="标签" description="状态用语义色，分类用 outline">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>默认</Badge>
            <Badge variant="secondary">次要</Badge>
            <Badge variant="outline">描边</Badge>
            <Badge variant="destructive">危险</Badge>
          </div>
        </SectionCard>

        <SectionCard
          title="表格"
          description="实底容器、行间 1px 分隔、hover 用 muted/50；不使用斑马线，数字列加 tabular-nums。完整能力见「用户管理」"
        >
          {/* 示例表格关掉外层阴影，避免和 SectionCard 的卡片层级打架 */}
          <DataTable<DemoRow>
            columns={demoColumns}
            data={demoRows}
            total={demoRows.length}
            page={1}
            pageSize={20}
            sorting={null}
            onPageChange={() => {}}
            onPageSizeChange={() => {}}
            getRowId={(row) => row.id}
            minWidth="520px"
            className="shadow-none"
          />
          <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
            <li>· 分页、排序、筛选一律走接口参数，组件不接管数据</li>
            <li>· 三态：骨架屏只在首次加载出现，翻页只降透明度，失败给重试</li>
            <li>· 可排序列的表头是三态按钮（升 → 降 → 取消），并带 aria-sort</li>
          </ul>
        </SectionCard>

        <SectionCard
          title="树形表格"
          description="同一个 DataTable：传 getSubRows 就多出展开列，默认全展开，收起状态不跟数据刷新一起丢"
        >
          <DataTable<DemoMenuRow>
            columns={demoMenuColumns}
            data={demoMenuRows.filter((row) => row.parentId === null)}
            total={demoMenuRows.length}
            page={1}
            pageSize={20}
            sorting={null}
            onPageChange={() => {}}
            onPageSizeChange={() => {}}
            getRowId={(row) => row.id}
            getSubRows={(row) => demoMenuRows.filter((child) => child.parentId === row.id)}
            hidePagination
            minWidth="420px"
            className="shadow-none"
          />
          <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
            <li>· 树形只影响展示，增删改仍由页面发起，组件不接管数据</li>
            <li>· 层级缩进挂在名称列的 meta.indent 上，操作列依旧固定在右侧</li>
          </ul>
        </SectionCard>

        <SectionCard
          title="表单"
          description="标签在上、错误在下；错误文案 12px 走 destructive，控件标 aria-invalid 并挂 aria-describedby"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="demo-name">姓名</Label>
              <Input id="demo-name" placeholder="请输入姓名" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="demo-role">角色</Label>
              <Select defaultValue="运营">
                <SelectTrigger id="demo-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['超级管理员', '运营', '审计', '只读'].map((role) => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="demo-email">邮箱（错误态）</Label>
              <Input
                id="demo-email"
                defaultValue="user01@yichen.local"
                aria-invalid
                aria-describedby="demo-email-error"
              />
              <p id="demo-email-error" className="text-xs text-destructive">
                该邮箱已被使用
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="反馈"
          description="成功与失败统一走 toast，不在页面里再塞一行提示；不可逆动作先二次确认"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => toast.success('用户已创建')}>
              成功提示
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toast.error('保存失败（已模拟服务端异常）')}
            >
              失败提示
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
              删除确认
            </Button>
          </div>
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="删除用户 林山？"
            description="删除后该账号立即失效，且无法恢复。确定要继续吗？"
            confirmText="删除"
            onConfirm={() => {
              setConfirmOpen(false)
              toast.success('用户「林山」已删除')
            }}
          />
        </SectionCard>

        <SectionCard
          title="树形选择"
          description="只提交叶子节点，父级勾选与半选由子级推导；键盘 ↑↓ 移动、空格勾选"
        >
          <PermissionTree
            items={permissionDemoMenus}
            value={permissionChecked}
            onChange={setPermissionChecked}
            label="演示权限树"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            已选叶子：
            <code className="text-foreground">{permissionChecked.join(', ') || '（空）'}</code>
          </p>
        </SectionCard>

        <SectionCard
          title="命令面板"
          description="⌘K / Ctrl+K 打开；页面分组按当前账号权限出，外观项与退出登录共用同一套命令"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => setCommandOpen(true)}>
              打开命令面板
            </Button>
            <span className="text-xs text-muted-foreground">
              也可以点顶栏的搜索按钮，或直接按 ⌘K
            </span>
          </div>
          {commandOpen && <CommandPalette open onOpenChange={setCommandOpen} />}
        </SectionCard>

        <SectionCard title="间距与栅格" description="4px 基准，常用档位只有这四档">
          <ul className="space-y-3">
            {spacings.map((item) => (
              <li key={item.token} className="flex items-center gap-4">
                <span className="w-24 shrink-0 text-xs text-muted-foreground">{item.token}</span>
                <span className={`h-2 rounded-sm bg-[var(--accent-brand)]/40 ${item.className}`} />
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="主题色板"
          description="换色只改 --brand-hue / --brand-chroma（个别色加 --brand-l-shift），导航与按钮跟着变"
        >
          <ul className="grid grid-cols-3 gap-3">
            {ACCENT_OPTIONS.map((item) => (
              <li key={item.value} className="space-y-1.5">
                <div className="h-10 rounded-md border" style={{ backgroundColor: item.swatch }} />
                <p className="text-xs text-muted-foreground">
                  {item.label} · {item.value}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            当前生效色：<code className="text-foreground">{accent}</code>
          </p>
        </SectionCard>

        <SectionCard title="语义色" description="状态展示统一走这三档，不自己写绿和黄">
          <ul className="space-y-3">
            {semanticColors.map((item) => (
              <li key={item.name} className="flex items-center gap-3">
                <span className={`size-4 shrink-0 rounded-sm ${item.className}`} />
                <span className="w-20 shrink-0 text-xs">{item.name}</span>
                <span className="text-xs text-muted-foreground">{item.sample}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="壳层形态"
          description="同一份菜单数据，竖向或横向渲染；形态在右上角设置抽屉里切换"
        >
          <div className="space-y-3 text-xs text-muted-foreground">
            <p>
              当前形态：<code className="text-foreground">{navLayout}</code>
            </p>
            <ul className="space-y-1.5">
              <li>· 侧边：竖向导航，选中态是淡底 + 品牌色文字 + 左侧竖条</li>
              <li>· 顶部：横向导航在顶栏，选中态是淡底 + 底部横条，面包屑下移到内容区顶部</li>
              <li>· 两种形态共用 useNavGroups 与 --nav-active-*，换主题色同步生效</li>
            </ul>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
