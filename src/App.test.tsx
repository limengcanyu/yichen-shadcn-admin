import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'

describe('App', () => {
  it('渲染项目名与技术栈占位信息', () => {
    render(<App />)

    expect(screen.getByText('yichen-shadcn-admin')).toBeInTheDocument()
    expect(screen.getByText('React 19')).toBeInTheDocument()
  })
})
