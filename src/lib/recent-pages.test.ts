import { beforeEach, describe, expect, it } from 'vitest'

import { pushRecentPage, readRecentPages } from '@/lib/recent-pages'

const KEY = 'yichen-admin.recent-pages'

beforeEach(() => {
  window.localStorage.clear()
})

describe('最近访问', () => {
  it('最新的排最前，同一页面不重复，最多留 5 条', () => {
    for (const path of ['/a', '/b', '/c', '/d', '/e', '/f']) pushRecentPage(path)
    pushRecentPage('/c')

    expect(readRecentPages()).toEqual(['/c', '/f', '/e', '/d', '/b'])
  })

  it('忽略非站内路径', () => {
    pushRecentPage('https://evil.example')
    pushRecentPage('/system/users')

    expect(readRecentPages()).toEqual(['/system/users'])
  })

  it('存储被写坏时当作没有历史，不抛错', () => {
    window.localStorage.setItem(KEY, '{not json')
    expect(readRecentPages()).toEqual([])

    window.localStorage.setItem(KEY, JSON.stringify({ path: '/' }))
    expect(readRecentPages()).toEqual([])
  })
})
