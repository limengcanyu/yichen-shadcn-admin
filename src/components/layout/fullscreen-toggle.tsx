import { Maximize, Minimize } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useFullscreen } from '@/hooks/use-fullscreen'

/** 顶栏全屏按钮；能力不支持时整块不渲染 */
export function FullscreenToggle() {
  const { supported, isFullscreen, toggle } = useFullscreen()

  if (!supported) return null

  const label = isFullscreen ? '退出全屏' : '进入全屏'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} onClick={() => void toggle()}>
          {isFullscreen ? (
            <Minimize className="size-4" aria-hidden="true" />
          ) : (
            <Maximize className="size-4" aria-hidden="true" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
