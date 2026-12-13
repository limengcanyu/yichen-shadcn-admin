import { Toaster as SonnerToaster } from "sonner"

import { useAppearanceStore } from "@/hooks/use-appearance-store"

/**
 * 全局提示条（toast）。
 *
 * 为什么用 sonner 而不是自己写：堆叠、自动消失、键盘可达、`aria-live` 都已经处理好，
 * 自己实现最容易漏掉的就是读屏播报。主题直接跟随明暗三态，`system` 交给它自己判断。
 */
function Toaster() {
  const mode = useAppearanceStore((state) => state.mode)

  return (
    <SonnerToaster
      theme={mode}
      position="bottom-right"
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast: "rounded-lg text-sm",
          description: "text-muted-foreground",
        },
      }}
    />
  )
}

export { Toaster }