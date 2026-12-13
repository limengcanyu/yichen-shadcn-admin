import type { RoleStatus } from '@/api/roles'

/** 状态展示只走语义色，不单独写绿/灰 */
export const ROLE_STATUS_META: Record<RoleStatus, { label: string; dot: string }> = {
  active: { label: '启用', dot: 'bg-emerald-500' },
  disabled: { label: '停用', dot: 'bg-muted-foreground/50' },
}
