/**
 * 树形数据的纯函数。
 *
 * 菜单管理、权限树、树形表格三处都要「把扁平数组拼成树」，
 * 这类代码最容易在三个地方各写一遍，然后各自踩一遍环、孤儿、排序的坑。
 * 所以统一放这里：不依赖 React，也不认识具体业务字段，只要求最小形状。
 */

/** 建树只需要这三件事，任何带 id/parentId/order 的记录都能直接传进来 */
export interface TreeItem {
  id: string
  parentId: string | null
  /** 同级排序，缺失按 0 处理 */
  order?: number
}

export interface TreeNode<T extends TreeItem> {
  item: T
  children: TreeNode<T>[]
}

export interface FlatNode<T extends TreeItem> {
  item: T
  /** 层级从 0 开始，渲染缩进直接用 */
  depth: number
  /** 遍历时实际挂载的父节点，环被提升为根时会与 item.parentId 不一致 */
  parentId: string | null
}

export type CheckState = 'checked' | 'indeterminate' | 'unchecked'

function compareSiblings(a: TreeItem, b: TreeItem): number {
  const delta = (a.order ?? 0) - (b.order ?? 0)
  // order 相同时用 id 兜底，避免依赖数组顺序导致同一个数据渲染出两种次序
  return delta !== 0 ? delta : a.id.localeCompare(b.id)
}

/**
 * 扁平数组 → 树。
 *
 * 两种异常数据都在这里兜住，页面层不用各自防御：
 * - **孤儿节点**（parentId 指向不存在的记录）提升为根，不能让它凭空消失；
 * - **环**（A 的父是 B、B 的父是 A）不会死循环，遍历到已访问节点即停，
 *   环上的节点整体提升为根，且每条记录只出现一次。
 */
export function buildTree<T extends TreeItem>(items: T[]): TreeNode<T>[] {
  const ids = new Set(items.map((item) => item.id))
  const buckets = new Map<string | null, T[]>()

  for (const item of items) {
    // 父节点不存在时按根处理，等价于「挂不上就挂到最外层」
    const parentId = item.parentId !== null && ids.has(item.parentId) ? item.parentId : null
    const bucket = buckets.get(parentId)
    if (bucket) bucket.push(item)
    else buckets.set(parentId, [item])
  }
  for (const bucket of buckets.values()) bucket.sort(compareSiblings)

  const visited = new Set<string>()
  const attach = (parentId: string | null): TreeNode<T>[] => {
    const nodes: TreeNode<T>[] = []
    for (const item of buckets.get(parentId) ?? []) {
      if (visited.has(item.id)) continue
      visited.add(item.id)
      nodes.push({ item, children: attach(item.id) })
    }
    return nodes
  }

  const roots = attach(null)
  // 环上的节点没有入口，这里逐个提升为根；visited 保证不会重复也不会无限递归
  for (const item of items) {
    if (visited.has(item.id)) continue
    visited.add(item.id)
    roots.push({ item, children: attach(item.id) })
  }
  return roots
}

/** 先序遍历摊平，带 depth：树形表格渲染、默认展开层级都靠它 */
export function flattenTree<T extends TreeItem>(nodes: TreeNode<T>[]): FlatNode<T>[] {
  const flat: FlatNode<T>[] = []
  const walk = (list: TreeNode<T>[], depth: number, parentId: string | null) => {
    for (const node of list) {
      flat.push({ item: node.item, depth, parentId })
      walk(node.children, depth + 1, node.item.id)
    }
  }
  walk(nodes, 0, null)
  return flat
}

/** 直接子节点按 parentId 建索引，供「取后代」「取叶子」这类查询复用 */
function indexChildren<T extends TreeItem>(items: T[]): Map<string, T[]> {
  const index = new Map<string, T[]>()
  for (const item of items) {
    if (item.parentId === null) continue
    const bucket = index.get(item.parentId)
    if (bucket) bucket.push(item)
    else index.set(item.parentId, [item])
  }
  return index
}

/** 某节点的全部后代 id（不含自身）；删除前校验「有没有子菜单」用它 */
export function collectDescendantIds<T extends TreeItem>(items: T[], id: string): string[] {
  const index = indexChildren(items)
  const result: string[] = []
  const seen = new Set<string>([id])
  const walk = (current: string) => {
    for (const child of index.get(current) ?? []) {
      if (seen.has(child.id)) continue
      seen.add(child.id)
      result.push(child.id)
      walk(child.id)
    }
  }
  walk(id)
  return result
}

/** 某节点下的全部叶子 id（不含自身）；用来实现「勾父级 = 全选子级」 */
export function collectLeafIds<T extends TreeItem>(items: T[], id: string): string[] {
  const index = indexChildren(items)
  const result: string[] = []
  const seen = new Set<string>([id])
  const walk = (current: string) => {
    const children = index.get(current) ?? []
    if (children.length === 0) return
    for (const child of children) {
      if (seen.has(child.id)) continue
      seen.add(child.id)
      const grandchildren = index.get(child.id) ?? []
      if (grandchildren.length === 0) result.push(child.id)
      else walk(child.id)
    }
  }
  walk(id)
  return result
}

/**
 * 由「已勾选的叶子集合」推导每个节点的三态。
 *
 * 只存叶子是刻意的：父级是否勾选永远是算出来的，就不会出现
 * 「父级勾了、子级没勾」这种自相矛盾的状态，也就没有清理脏数据的问题。
 */
export function deriveCheckStates<T extends TreeItem>(
  nodes: TreeNode<T>[],
  checkedLeafIds: ReadonlySet<string>,
): Map<string, CheckState> {
  const states = new Map<string, CheckState>()

  const visit = (node: TreeNode<T>): { checked: number; total: number } => {
    if (node.children.length === 0) {
      const state: CheckState = checkedLeafIds.has(node.item.id) ? 'checked' : 'unchecked'
      states.set(node.item.id, state)
      return { checked: state === 'checked' ? 1 : 0, total: 1 }
    }

    let checked = 0
    let total = 0
    for (const child of node.children) {
      const summary = visit(child)
      checked += summary.checked
      total += summary.total
    }

    const state: CheckState =
      checked === 0 ? 'unchecked' : checked === total ? 'checked' : 'indeterminate'
    states.set(node.item.id, state)
    return { checked, total }
  }

  for (const node of nodes) visit(node)
  return states
}
