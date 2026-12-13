import type { UserStatus } from '@/api/users'

/**
 * 用户状态的展示元数据。
 *
 * 数据本身在 `api/mock`，这里只放「怎么显示」：文案与语义色点。
 * 颜色只走 success / warning / muted-foreground 三个语义 token，
 * 谁也不许在页面里写 `bg-green-500`。
 */
export const USER_STATUS_META: Record<UserStatus, { label: string; dot: string }> = {
  active: { label: '启用', dot: 'bg-success' },
  pending: { label: '待激活', dot: 'bg-warning' },
  disabled: { label: '停用', dot: 'bg-muted-foreground' },
}

export const USER_STATUS_OPTIONS: { value: UserStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '启用' },
  { value: 'pending', label: '待激活' },
  { value: 'disabled', label: '停用' },
]
