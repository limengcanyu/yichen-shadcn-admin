import { Bell, CheckCheck } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface Notice {
  id: string
  title: string
  description: string
  time: string
  read: boolean
}

/**
 * 通知的种子数据。
 *
 * 先做静态面板：壳层只认「未读数 + 标记已读」两件事，
 * 接后端时把这里换成 `useQuery` 即可，组件结构不用动。
 */
const SEED_NOTICES: Notice[] = [
  {
    id: 'n1',
    title: '系统维护提醒',
    description: '本周日 02:00–03:00 停机升级，请提前保存工作。',
    time: '1 小时前',
    read: false,
  },
  {
    id: 'n2',
    title: '新用户注册',
    description: '李知节 通过邀请链接加入，等待分配角色。',
    time: '3 小时前',
    read: false,
  },
  {
    id: 'n3',
    title: '角色权限更新',
    description: '审计 角色新增「样式指南」访问权限。',
    time: '昨天',
    read: true,
  },
]

/**
 * 顶栏通知入口。
 *
 * 未读状态放在组件里而不是全局 store：通知是一次会话内的临时数据，
 * 刷新后由接口重新给，不需要持久化到 localStorage。
 */
export function NotificationsMenu() {
  const [notices, setNotices] = useState<Notice[]>(SEED_NOTICES)
  const unread = notices.filter((notice) => !notice.read).length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={unread > 0 ? `通知，${unread} 条未读` : '通知'}
          className="relative"
        >
          <Bell className="size-4" aria-hidden="true" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--accent-brand)] px-1 text-[10px] leading-none font-semibold text-[oklch(0.18_0.02_240)] ring-2 ring-background"
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-medium">通知</p>
          <Button
            variant="ghost"
            size="xs"
            disabled={unread === 0}
            onClick={() => setNotices((previous) => previous.map((n) => ({ ...n, read: true })))}
          >
            <CheckCheck className="size-3.5" aria-hidden="true" />
            全部已读
          </Button>
        </div>

        {notices.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">没有新通知</p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {notices.map((notice) => (
              <li
                key={notice.id}
                className={cn(
                  'flex gap-2 px-3 py-2.5 text-sm',
                  !notice.read && 'bg-[var(--nav-active-bg)]/40',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-1.5 size-1.5 shrink-0 rounded-full',
                    notice.read ? 'bg-transparent' : 'bg-[var(--accent-brand)]',
                  )}
                />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <p className="truncate font-medium">{notice.title}</p>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                      {notice.time}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{notice.description}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>

      {/* 标记已读后读屏也要知道结果，否则只有视觉上的未读点消失 */}
      <span aria-live="polite" className="sr-only">
        {unread === 0 ? '所有通知已读' : `${unread} 条未读通知`}
      </span>
    </Popover>
  )
}
