import { Users } from 'lucide-react'
import { Link } from 'react-router'

import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'

/**
 * 用户管理占位页。
 * M4 会把它换成真实的列表 + 新建/编辑抽屉，
 * 届时页头与空状态组件保持复用，只替换中间内容。
 */
export function UserListPage() {
  return (
    <div>
      <PageHeader
        title="用户管理"
        description="M4 落地：列表、搜索、新建与编辑抽屉。"
        actions={<Button disabled>新建用户</Button>}
      />

      <EmptyState
        icon={Users}
        title="用户管理将在 M4 实现"
        description="M3 先完成表格底座，这里会直接复用同一个 DataTable，不重复造轮子。"
        action={
          <Button variant="outline" asChild>
            <Link to="/">回到工作台</Link>
          </Button>
        }
      />
    </div>
  )
}
