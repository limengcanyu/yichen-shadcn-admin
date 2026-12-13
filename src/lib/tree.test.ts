import { describe, expect, it } from 'vitest'

import {
  buildTree,
  collectDescendantIds,
  collectLeafIds,
  deriveCheckStates,
  flattenTree,
  type TreeItem,
} from '@/lib/tree'

interface Node extends TreeItem {
  title: string
}

function node(id: string, parentId: string | null, order = 0, title = id): Node {
  return { id, parentId, order, title }
}

describe('buildTree', () => {
  it('按 order 排序同级节点，order 相同时保持稳定', () => {
    const tree = buildTree([
      node('b', null, 2),
      node('a', null, 1),
      node('a2', null, 1),
      node('child', 'b', 1),
    ])

    expect(tree.map((item) => item.item.id)).toEqual(['a', 'a2', 'b'])
    expect(tree[2]?.children.map((item) => item.item.id)).toEqual(['child'])
  })

  it('孤儿节点提升为根，不会凭空消失', () => {
    const tree = buildTree([node('a', null), node('lost', 'missing-parent')])

    expect(tree.map((item) => item.item.id)).toEqual(['a', 'lost'])
  })

  it('父链成环时不死循环，且每条记录只出现一次', () => {
    const tree = buildTree([node('a', 'b'), node('b', 'a')])

    const ids = flattenTree(tree).map((flat) => flat.item.id)
    expect(ids).toEqual(['a', 'b'])
    expect(new Set(ids).size).toBe(2)
  })
})

describe('flattenTree', () => {
  it('先序遍历并给出正确 depth', () => {
    const tree = buildTree([
      node('g1', null, 1),
      node('m1', 'g1', 1),
      node('m2', 'g1', 2),
      node('leaf', 'm1', 1),
      node('g2', null, 2),
    ])

    expect(flattenTree(tree).map((flat) => [flat.item.id, flat.depth])).toEqual([
      ['g1', 0],
      ['m1', 1],
      ['leaf', 2],
      ['m2', 1],
      ['g2', 0],
    ])
  })

  it('空数组得到空结果', () => {
    expect(flattenTree(buildTree([]))).toEqual([])
  })
})

describe('collectDescendantIds', () => {
  it('多级后代全部返回，且不含自身', () => {
    const items = [node('g1', null), node('m1', 'g1'), node('leaf', 'm1'), node('g2', null)]

    expect(collectDescendantIds(items, 'g1')).toEqual(['m1', 'leaf'])
    expect(collectDescendantIds(items, 'leaf')).toEqual([])
  })
})

describe('collectLeafIds', () => {
  it('只返回叶子，中间节点不算', () => {
    const items = [
      node('g1', null),
      node('m1', 'g1'),
      node('leaf1', 'm1'),
      node('leaf2', 'm1'),
      node('g2', null),
      node('leaf3', 'g2'),
    ]

    expect(collectLeafIds(items, 'g1')).toEqual(['leaf1', 'leaf2'])
    expect(collectLeafIds(items, 'g2')).toEqual(['leaf3'])
  })
})

describe('deriveCheckStates', () => {
  const items = [
    node('g1', null),
    node('m1', 'g1'),
    node('leaf1', 'm1'),
    node('leaf2', 'm1'),
    node('g2', null),
    node('leaf3', 'g2'),
  ]
  const tree = buildTree(items)

  it('叶子全勾时父级为 checked', () => {
    const states = deriveCheckStates(tree, new Set(['leaf1', 'leaf2', 'leaf3']))

    expect(states.get('g1')).toBe('checked')
    expect(states.get('m1')).toBe('checked')
    expect(states.get('g2')).toBe('checked')
  })

  it('只勾一部分时父级为 indeterminate', () => {
    const states = deriveCheckStates(tree, new Set(['leaf1']))

    expect(states.get('leaf1')).toBe('checked')
    expect(states.get('leaf2')).toBe('unchecked')
    expect(states.get('m1')).toBe('indeterminate')
    expect(states.get('g1')).toBe('indeterminate')
    expect(states.get('g2')).toBe('unchecked')
  })

  it('空集合时全部 unchecked', () => {
    const states = deriveCheckStates(tree, new Set())

    for (const id of ['g1', 'm1', 'leaf1', 'leaf2', 'g2', 'leaf3']) {
      expect(states.get(id)).toBe('unchecked')
    }
  })
})
