import { Link, useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'

type ErrorCode = '403' | '404' | '500'

interface ErrorPageProps {
  code: ErrorCode
  title?: string
  description?: string
  /** 开发环境下展示原始错误信息，生产环境不传 */
  detail?: string
}

const defaults: Record<ErrorCode, { title: string; description: string }> = {
  403: {
    title: '没有访问权限',
    description: '当前账号没有权限打开这个页面，可以联系管理员分配角色。',
  },
  404: { title: '页面不存在', description: '地址可能写错了，或者页面已经被移除。' },
  500: { title: '页面出错了', description: '渲染过程中发生了异常，刷新一次通常可以恢复。' },
}

/**
 * 403 / 404 / 500 共用一套布局，保证错误场景的视觉与操作一致。
 * 500 由路由的 errorElement 触发，403 留给 M5 的权限守卫使用。
 */
export function ErrorPage({ code, title, description, detail }: ErrorPageProps) {
  const navigate = useNavigate()
  const copy = defaults[code]

  return (
    <div className="grid min-h-[60vh] place-items-center px-6">
      <div className="w-full max-w-md text-center">
        <p className="font-mono text-5xl font-semibold tracking-tight text-muted-foreground/40">
          {code}
        </p>
        <h1 className="mt-4 text-lg font-semibold">{title ?? copy.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description ?? copy.description}</p>
        {detail && (
          <pre className="mt-4 max-h-40 overflow-auto rounded-md bg-muted p-3 text-left text-xs whitespace-pre-wrap">
            {detail}
          </pre>
        )}
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="outline" onClick={() => navigate(-1)}>
            返回上一页
          </Button>
          <Button asChild>
            <Link to="/">回到工作台</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
