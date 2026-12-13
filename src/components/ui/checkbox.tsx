"use client"

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"
import { CheckIcon, MinusIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * shadcn 复选框（radix-nova 风格，与项目里其他 ui 组件同一套 token）。
 * 之所以手写而不是 CLI 拉取：CLI 需要访问 ui.shadcn.com，离线环境拿不到，
 * 且本项目只用到基础用法，保持与生成物一致的 API 即可。
 * 半选（indeterminate）用减号图标表达，表格全选依赖它。
 */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer size-4 shrink-0 rounded-[4px] border border-input bg-transparent transition-colors outline-none",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=checked]:border-[var(--accent-brand)] data-[state=checked]:bg-[var(--accent-brand)] data-[state=checked]:text-white",
        "data-[state=indeterminate]:border-[var(--accent-brand)] data-[state=indeterminate]:bg-[var(--accent-brand)] data-[state=indeterminate]:text-white",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current"
      >
        {props.checked === "indeterminate" ? (
          <MinusIcon className="size-3" aria-hidden="true" />
        ) : (
          <CheckIcon className="size-3" aria-hidden="true" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }