import { ChevronRight } from 'lucide-react'
import { Link, useMatches } from 'react-router'

import type { RouteHandle } from '@/app/route-handle'

interface Crumb {
  pathname: string
  title: string
}

/**
 * 面包屑：完全由路由 handle 推导，页面组件不需要关心。
 * handle 里没有 title 的路由（如分组路由）会被跳过。
 */
export function Breadcrumbs() {
  const matches = useMatches()

  const crumbs: Crumb[] = matches.flatMap((match) => {
    const title = (match.handle as RouteHandle | undefined)?.title
    return title ? [{ pathname: match.pathname, title }] : []
  })

  if (crumbs.length === 0) return null

  return (
    <nav aria-label="面包屑" className="flex min-w-0 items-center gap-1.5 text-sm">
      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1
        return (
          <span key={crumb.pathname} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && (
              <ChevronRight
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            {isLast ? (
              <span aria-current="page" className="truncate font-medium">
                {crumb.title}
              </span>
            ) : (
              <Link
                to={crumb.pathname}
                className="truncate rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {crumb.title}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}
