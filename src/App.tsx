import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const stack = ['React 19', 'Vite 8', 'TypeScript', 'Tailwind CSS 4', 'shadcn/ui']

export default function App() {
  return (
    <main className="grid min-h-svh place-items-center bg-muted/40 p-6">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">M0</Badge>
            <span className="text-xs text-muted-foreground">骨架就绪</span>
          </div>
          <CardTitle className="mt-2 text-2xl">yichen-shadcn-admin</CardTitle>
          <CardDescription>易宸 · 基于 shadcn/ui 的开源通用管理后台骨架</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-wrap gap-2">
            {stack.map((item) => (
              <li
                key={item}
                className="rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground"
              >
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter className="justify-between gap-3">
          <p className="text-xs text-muted-foreground">下一步：M1 布局壳</p>
          <Button asChild size="sm" variant="outline">
            <a href="https://ui.shadcn.com" target="_blank" rel="noreferrer">
              shadcn/ui 文档
            </a>
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}
