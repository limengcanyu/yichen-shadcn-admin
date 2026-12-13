import type { RowData, Table } from '@tanstack/react-table'
import { Columns3 } from 'lucide-react'

import type { DataTableFeatures } from '@/components/common/data-table/table-features'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface DataTableColumnToggleProps<TData extends RowData> {
  table: Table<DataTableFeatures, TData>
}

function readLabel<TData extends RowData>(
  table: Table<DataTableFeatures, TData>,
  columnId: string,
): string {
  const column = table.getColumn(columnId)
  const definition = column?.columnDef
  // 列显隐菜单只需要一个可读名字：优先取 meta.label（可排序表头的 header 是组件，读不出来），
  // 其次是字符串 header，最后退回列 id
  if (definition?.meta?.label) return definition.meta.label
  return typeof definition?.header === 'string' ? definition.header : columnId
}

/**
 * 列设置。
 *
 * 用下拉而不是抽屉：选项就是列本身，数量有限，且需要「勾一下就看见表格变化」的即时感。
 * 至少保留一列——全关掉会得到一张只有表头的空表，对用户没有意义。
 */
export function DataTableColumnToggle<TData extends RowData>({
  table,
}: DataTableColumnToggleProps<TData>) {
  const columns = table.getAllLeafColumns().filter((column) => column.getCanHide())
  const visibleCount = columns.filter((column) => column.getIsVisible()).length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label="列设置">
          <Columns3 className="size-4" aria-hidden="true" />
          列设置
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          显示的列（{visibleCount}/{columns.length}）
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map((column) => {
          const visible = column.getIsVisible()
          const isLastVisible = visible && visibleCount === 1
          return (
            <DropdownMenuItem
              key={column.id}
              // 用 onSelect 阻止默认关闭：连续勾选多列时不该每次都重新打开菜单
              onSelect={(event) => event.preventDefault()}
              disabled={isLastVisible}
              className="gap-2"
            >
              <Checkbox
                checked={visible}
                disabled={isLastVisible}
                onCheckedChange={() => column.toggleVisibility()}
                aria-label={`显示「${readLabel(table, column.id)}」列`}
              />
              <span className="truncate">{readLabel(table, column.id)}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
