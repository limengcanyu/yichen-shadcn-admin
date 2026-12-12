import { MoreHorizontal, Pencil } from 'lucide-react'

import { Surface } from '@/components/common/surface'
import { Button } from '@/components/ui/button'
import type { DemoUser } from '@/features/system/users/data/mock-users'
import { userStatusMeta } from '@/features/system/users/data/mock-users'
import { cn } from '@/lib/utils'

interface UserTableProps {
  users: DemoUser[]
}

/**
 * 用户列表样板（M3 会被 DataTable 取代）。
 *
 * 存在的意义是先定下表格的样式口径：表头、行高、hover、状态表达、分页条。
 * M3 做 DataTable 时删掉本文件，把这里的口径迁移过去，不要两套表格并存。
 */
export function UserTable({ users }: UserTableProps) {
  return (
    <Surface variant="solid" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-3 text-left font-medium">
                用户
              </th>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                角色
              </th>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                状态
              </th>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                最近登录
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const status = userStatusMeta[user.status]
              return (
                <tr
                  key={user.id}
                  className="border-b transition-colors last:border-0 hover:bg-muted/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium"
                      >
                        {user.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{user.role}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap">
                      <span
                        aria-hidden="true"
                        className={cn('size-1.5 rounded-full', status.dot)}
                      />
                      {status.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {user.lastLogin}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {/* 按钮先 disabled 并给出归属说明，避免「点了没反应」 */}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled
                        title="编辑抽屉在 M4 提供"
                        aria-label={`编辑 ${user.name}`}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled
                        title="更多操作在 M4 提供"
                        aria-label={`${user.name} 的更多操作`}
                      >
                        <MoreHorizontal className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="tabular-nums">共 {users.length} 条 · 第 1 / 1 页</p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled>
            上一页
          </Button>
          <Button variant="outline" size="sm" disabled>
            下一页
          </Button>
        </div>
      </div>
    </Surface>
  )
}
