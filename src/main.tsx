import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'

import './index.css'
import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'

const container = document.getElementById('root')
if (!container) {
  // 正常情况下 index.html 一定包含 #root，这里显式报错，避免出现空白页却查不出原因
  throw new Error('根节点 #root 不存在')
}

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)
