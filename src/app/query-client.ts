import { QueryClient } from '@tanstack/react-query'

/**
 * 服务端状态的统一入口。
 *
 * 默认值的选择理由：
 * - `staleTime: 30s`：后台列表页来回切换很频繁，30 秒内不重复打请求，翻页仍按 key 变化重新取；
 * - `retry: 1`：检索类请求失败重试一次就够，再多只会让用户多等；
 * - `refetchOnWindowFocus: false`：后台常开着多个标签页，切回来就刷新会打断阅读。
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
