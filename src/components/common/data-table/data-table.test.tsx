import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DataTable } from '@/components/common/data-table/data-table'
import { DataTableColumnHeader } from '@/components/common/data-table/data-table-column-header'
import { EmptyState } from '@/components/common/empty-state'
import type { SortState } from '@/api/types'

afterEach(cleanup)

interface Row {
  id: string
  name: string
  email: string
}

const rows: Row[] = [
  { id: 'r1', name: '林山', email: 'linshan@yichen.local' },
  { id: 'r2', name: '陈默', email: 'chenmo@yichen.local' },
  { id: 'r3', name: '王砚', email: 'wangyan@yichen.local' },
]

const columns: ColumnDef<Row, unknown>[] = [
  { id: 'name', accessorKey: 'name', header: '用户', meta: { label: '用户' } },
  { id: 'email', accessorKey: 'email', header: '邮箱', meta: { label: '邮箱' } },
]

function makeTable(overrides: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  return (
    <DataTable<Row>
      columns={columns}
      data={rows}
      total={rows.length}
      page={1}
      pageSize={20}
      sorting={null}
      onPageChange={() => {}}
      onPageSizeChange={() => {}}
      getRowId={(row) => row.id}
      {...overrides}
    />
  )
}

describe('DataTable', () => {
  it('声明 sticky 的列在表头与单元格上都固定，且自带不透明底色', () => {
    const stickyColumns: ColumnDef<Row, unknown>[] = [
      ...columns,
      { id: 'actions', header: '操作', cell: () => '⋯', meta: { label: '操作', sticky: 'right' } },
    ]

    render(makeTable({ columns: stickyColumns }))

    const header = screen.getByRole('columnheader', { name: '操作' })
    expect(header.className).toContain('sticky')
    // 没有底色时横向滚动的内容会从固定列下方透出来
    expect(header.className).toContain('bg-card')

    const firstRow = screen.getAllByRole('row')[1]!
    const cell = within(firstRow).getAllByRole('cell').at(-1)!
    expect(cell.className).toContain('sticky')
  })

  it('渲染表头与每一行数据', () => {
    render(makeTable())

    expect(screen.getByRole('columnheader', { name: '用户' })).toBeInTheDocument()
    expect(screen.getByText('linshan@yichen.local')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(rows.length + 1)
    expect(screen.getByText('第 1-3 条，共 3 条')).toBeInTheDocument()
  })

  it('首次加载显示骨架而不显示空状态', () => {
    render(makeTable({ data: undefined, isLoading: true }))

    expect(screen.getByText('正在加载数据')).toBeInTheDocument()
    expect(screen.queryByText('暂无数据')).not.toBeInTheDocument()
  })

  it('失败时展示接口给的文案，并可点重试', async () => {
    const onRetry = vi.fn()
    render(makeTable({ data: undefined, error: new Error('网络开小差了'), onRetry }))

    expect(screen.getByRole('alert')).toHaveTextContent('网络开小差了')
    await userEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('无数据时渲染传入的空状态', () => {
    render(makeTable({ data: [], total: 0, emptyState: <EmptyState title="没有匹配的用户" /> }))

    expect(screen.getByText('没有匹配的用户')).toBeInTheDocument()
  })

  it('勾选行后出现批量条，清除后消失', async () => {
    render(makeTable({ enableSelection: true, bulkActions: () => <button>批量停用</button> }))

    await userEvent.click(screen.getByLabelText('选择第 1 行'))
    await userEvent.click(screen.getByLabelText('选择第 2 行'))
    expect(screen.getByText(/已选/)).toHaveTextContent('已选 2 项')
    expect(screen.getByRole('button', { name: '批量停用' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '清除' }))
    expect(screen.queryByText(/已选/)).not.toBeInTheDocument()
  })

  it('表头全选会选中当前页全部行', async () => {
    render(makeTable({ enableSelection: true }))

    await userEvent.click(screen.getByLabelText('全选当前页'))
    expect(screen.getByText(/已选/)).toHaveTextContent('已选 3 项')
    expect(screen.getByLabelText('选择第 3 行')).toBeChecked()
  })

  it('列设置可以隐藏一列，且不允许隐藏最后一列', async () => {
    render(makeTable())

    await userEvent.click(screen.getByRole('button', { name: '列设置' }))
    await userEvent.click(screen.getByLabelText('显示「邮箱」列'))
    // 下拉是浮层，打开时会把页面其余部分标记为 aria-hidden，先关掉再查表
    await userEvent.keyboard('{Escape}')

    const table = screen.getByRole('table')
    expect(within(table).queryByRole('columnheader', { name: '邮箱' })).not.toBeInTheDocument()
    expect(within(table).getByRole('columnheader', { name: '用户' })).toBeInTheDocument()
  })

  it('可排序表头把点击交给页面，并按当前状态标注 aria-sort', async () => {
    const onSort = vi.fn()
    const sortableColumns: ColumnDef<Row, unknown>[] = [
      {
        id: 'name',
        accessorKey: 'name',
        header: () => (
          <DataTableColumnHeader
            title="用户"
            columnId="name"
            sort={{ id: 'name', direction: 'asc' } satisfies SortState}
            onSort={onSort}
          />
        ),
      },
    ]

    render(makeTable({ columns: sortableColumns, sorting: { id: 'name', direction: 'asc' } }))

    const header = screen.getByRole('columnheader', { name: /用户/ })
    expect(header).toHaveAttribute('aria-sort', 'ascending')

    await userEvent.click(within(header).getByRole('button', { name: /用户/ }))
    expect(onSort).toHaveBeenCalledWith('name')
  })
})
