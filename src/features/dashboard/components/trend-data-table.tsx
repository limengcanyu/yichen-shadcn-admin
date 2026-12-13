import type { TrendPoint } from '@/api/metrics'

interface TrendDataTableProps {
  points: TrendPoint[]
  period: string
}

/**
 * 趋势图的等价数据表。
 *
 * 图表本身只有一句概述，逐点数值对读屏用户不可达。这里用原生 `<details>`：
 * 默认不占版面，键盘与读屏语义都由浏览器提供，不需要额外的开关状态。
 */
export function TrendDataTable({ points, period }: TrendDataTableProps) {
  if (points.length === 0) return null

  return (
    <details className="group mt-4 border-t border-border/60 pt-2">
      <summary className="w-fit cursor-pointer rounded-sm text-xs text-muted-foreground transition-colors select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        查看数据表<span className="ml-1 text-muted-foreground/80">（{points.length} 天）</span>
      </summary>

      <div
        role="region"
        aria-label={`${period}访问趋势数据表`}
        tabIndex={0}
        className="mt-2 max-h-72 overflow-auto rounded-md border border-border/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <table className="w-full border-collapse text-xs">
          <caption className="sr-only">{period}访问趋势数据</caption>
          <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur">
            <tr className="border-b border-border/60">
              <th scope="col" className="px-3 py-2 text-left font-medium text-muted-foreground">
                日期
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium text-muted-foreground">
                访问量（次）
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr
                key={`${point.label}-${index}`}
                className="border-b border-border/40 last:border-0"
              >
                <th scope="row" className="px-3 py-1.5 text-left font-normal">
                  {point.label}
                </th>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {point.value.toLocaleString('zh-CN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
