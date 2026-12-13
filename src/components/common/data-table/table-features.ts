import {
  columnVisibilityFeature,
  createExpandedRowModel,
  metaHelper,
  rowExpandingFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'

export interface DataTableColumnMeta {
  /** 列在「列设置」里的名字，缺省时用 header 字符串或列 id */
  label?: string
  /**
   * 把列固定在右侧：表格横向滚动时这一列不动。
   * 操作列用它在窄屏/多列时保持可点，不用拖到最后才看见。
   */
  sticky?: 'right'
  /**
   * 树形表格的「名称列」：按层级做缩进。
   * 展开箭头在独立的展开列里，这一列只负责把文字推到正确的缩进位置。
   */
  indent?: boolean
}

/**
 * 表格能力清单。
 *
 * v9 起 feature 必须显式注册，没有注册的能力在列/行/表实例上不存在。
 * 这里只登记 DataTable 真正用到的四项：
 * - 列显隐：列设置菜单
 * - 排序：表头 aria-sort 与可排序列判断（数据排序仍在服务端）
 * - 行选择：复选框列与批量操作
 * - 行展开：树形表格
 */
export const dataTableFeatures = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  rowSelectionFeature,
  rowExpandingFeature,
  expandedRowModel: createExpandedRowModel(),
  columnMeta: metaHelper<DataTableColumnMeta>(),
})

export type DataTableFeatures = typeof dataTableFeatures

/** 项目内列定义的统一别名：把 feature 泛型收在一处，页面层不用重复写 */
export type DataTableColumnDef<TData extends RowData> = ColumnDef<DataTableFeatures, TData, unknown>
