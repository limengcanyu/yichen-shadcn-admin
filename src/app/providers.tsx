import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { queryClient } from '@/app/query-client'

interface AppProvidersProps {
  children: ReactNode
}

/** 全局 Provider 栈。以后加 Toaster、主题 Provider 也挂这里，main.tsx 不再变长 */
export function AppProviders({ children }: AppProvidersProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
