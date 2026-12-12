import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserTable } from '@/features/system/users/components/user-table'
import type { UserStatus } from '@/features/system/users/data/mock-users'
import { demoUsers, userStatusOptions } from '@/features/system/users/data/mock-users'
import { cn } from '@/lib/utils'

type StatusFilter = UserStatus | 'all'

/**
 * 用户管理：列表样板。
 *
 * 搜索与状态筛选是**本地过滤**（不发请求），只为让样板可交互；
 * M3 接入 DataTable 后换成服务端查询，页面结构（页头 + 工具栏 + 表格）不变。
 */
export function UserListPage() {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')

  const filtered = useMemo(() => {
    const text = keyword.trim().toLowerCase()
    return demoUsers.filter((user) => {
      const matchStatus = status === 'all' || user.status === status
      const matchText =
        text.length === 0 ||
        user.name.toLowerCase().includes(text) ||
        user.email.toLowerCase().includes(text)
      return matchStatus && matchText
    })
  }, [keyword, status])

  return (
    <div className="space-y-4">
      <PageHeader
        title="用户管理"
        description="列表样板：搜索与状态筛选可用，数据为示例。M3 换成 DataTable，M4 补新建与编辑。"
        actions={
          <Button disabled title="新建用户抽屉在 M4 提供">
            <Plus className="size-4" aria-hidden="true" />
            新建用户
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索姓名或邮箱"
            aria-label="搜索用户"
            className="bg-card! pl-8"
          />
        </div>

        <div
          role="radiogroup"
          aria-label="按状态筛选"
          className="flex w-fit shrink-0 gap-1 rounded-md bg-muted p-0.5"
        >
          {userStatusOptions.map((option) => {
            const active = option.value === status
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStatus(option.value)}
                className={cn(
                  'h-7 rounded-sm px-3 text-xs whitespace-nowrap transition-colors',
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

        <div className="lg:ml-auto">
          <Button variant="outline" size="sm" disabled title="列设置随 DataTable 在 M3 提供">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            列设置
          </Button>
        </div>
      </div>

      {filtered.length > 0 ? (
        <UserTable users={filtered} />
      ) : (
        <EmptyState
          title="没有符合条件的用户"
          description="换个关键词或把状态切回「全部」试试。"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setKeyword('')
                setStatus('all')
              }}
            >
              清空筛选
            </Button>
          }
        />
      )}
    </div>
  )
}
