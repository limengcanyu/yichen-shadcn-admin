import { describe, expect, it } from 'vitest'

import {
  DEFAULT_TABLE_QUERY,
  parseTableQuery,
  writeTableQuery,
  type TableQueryState,
} from '@/lib/table-params'

describe('parseTableQuery', () => {
  it('空地址回落默认值', () => {
    expect(parseTableQuery(new URLSearchParams())).toEqual(DEFAULT_TABLE_QUERY)
  })

  it('读取页码、每页条数与排序', () => {
    const state = parseTableQuery(new URLSearchParams('page=3&size=20&sort=lastLoginAt.desc'))
    expect(state).toEqual({
      page: 3,
      pageSize: 20,
      sorting: { id: 'lastLoginAt', direction: 'desc' },
    })
  })

  it('非法页码、条数与排序方向都回默认', () => {
    expect(parseTableQuery(new URLSearchParams('page=0&size=15&sort=name.up'))).toEqual(
      DEFAULT_TABLE_QUERY,
    )
    expect(parseTableQuery(new URLSearchParams('page=abc&size=-1&sort=.desc'))).toEqual(
      DEFAULT_TABLE_QUERY,
    )
  })

  it('列 id 里带点时按最后一个点切分', () => {
    expect(parseTableQuery(new URLSearchParams('sort=profile.name.asc')).sorting).toEqual({
      id: 'profile.name',
      direction: 'asc',
    })
  })
})

describe('writeTableQuery', () => {
  it('默认值不写进地址，保留 keyword 与 status', () => {
    const next = writeTableQuery(
      new URLSearchParams('keyword=林&status=disabled'),
      DEFAULT_TABLE_QUERY,
    )
    expect(next.toString()).toBe('keyword=%E6%9E%97&status=disabled')
  })

  it('写入非默认值并删除旧的默认值', () => {
    const state: TableQueryState = {
      page: 2,
      pageSize: 50,
      sorting: { id: 'name', direction: 'asc' },
    }
    const next = writeTableQuery(new URLSearchParams('keyword=user'), state)
    expect(next.get('page')).toBe('2')
    expect(next.get('size')).toBe('50')
    expect(next.get('sort')).toBe('name.asc')
    expect(next.get('keyword')).toBe('user')
  })

  it('与解析互为逆运算', () => {
    const state = parseTableQuery(new URLSearchParams('page=4&size=50&sort=role.desc'))
    const roundTrip = parseTableQuery(writeTableQuery(new URLSearchParams(), state))
    expect(roundTrip).toEqual(state)
  })
})
