/**
 * 用户列表的示例数据。
 *
 * 放在这里而不是页面里：M3 做 DataTable 时需要同一份数据跑通分页/排序，
 * M4 接真实接口时把 `demoUsers` 换成 api 调用即可，页面结构不变。
 */
export type UserStatus = 'active' | 'disabled' | 'pending'

export interface DemoUser {
  id: string
  name: string
  email: string
  role: string
  status: UserStatus
  lastLogin: string
}

export const demoUsers: DemoUser[] = [
  {
    id: 'u_01',
    name: '林山',
    email: 'linshan@yichen.local',
    role: '超级管理员',
    status: 'active',
    lastLogin: '2026-12-12 09:14',
  },
  {
    id: 'u_02',
    name: '陈默',
    email: 'chenmo@yichen.local',
    role: '运营',
    status: 'active',
    lastLogin: '2026-12-12 08:02',
  },
  {
    id: 'u_03',
    name: '张三丰',
    email: 'zhangsanfeng@yichen.local',
    role: '审计',
    status: 'pending',
    lastLogin: '从未登录',
  },
  {
    id: 'u_04',
    name: '王砚',
    email: 'wangyan@yichen.local',
    role: '运营',
    status: 'disabled',
    lastLogin: '2026-11-28 17:40',
  },
  {
    id: 'u_05',
    name: '赵岚',
    email: 'zhaolan@yichen.local',
    role: '只读',
    status: 'active',
    lastLogin: '2026-12-11 21:03',
  },
  {
    id: 'u_06',
    name: '周予安',
    email: 'zhouyuan@yichen.local',
    role: '只读',
    status: 'active',
    lastLogin: '2026-12-10 14:25',
  },
]

/** 状态文案与圆点颜色，颜色只走语义色，不要各写各的绿黄红 */
export const userStatusMeta: Record<UserStatus, { label: string; dot: string }> = {
  active: { label: '启用', dot: 'bg-success' },
  pending: { label: '待激活', dot: 'bg-warning' },
  disabled: { label: '停用', dot: 'bg-muted-foreground' },
}

export const userStatusOptions: { value: UserStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '启用' },
  { value: 'pending', label: '待激活' },
  { value: 'disabled', label: '停用' },
]
