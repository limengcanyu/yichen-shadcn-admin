import { z } from 'zod'

/**
 * 菜单表单。
 *
 * 目录可以没有路径（它只是分组），菜单页必须有以 `/` 开头的路径——
 * 这条差异用 `superRefine` 表达，而不是做两套 schema。
 * `order` 走输入框的 `valueAsNumber`，拿到的就是数字。
 */
export const menuSchema = z
  .object({
    parentId: z.string().nullable(),
    type: z.enum(['dir', 'menu']),
    title: z.string().trim().min(2, '名称至少 2 个字').max(20, '名称最多 20 个字'),
    path: z.string().trim().max(60, '路径最多 60 个字符'),
    icon: z.string().nullable(),
    order: z
      .number({ error: '排序要填数字' })
      .int('排序要是整数')
      .min(0, '排序不能小于 0')
      .max(999, '排序不能大于 999'),
  })
  .superRefine((values, ctx) => {
    if (values.type !== 'menu') return
    if (!values.path) {
      ctx.addIssue({ code: 'custom', path: ['path'], message: '菜单页必须填路径' })
      return
    }
    if (!values.path.startsWith('/')) {
      ctx.addIssue({ code: 'custom', path: ['path'], message: '路径要以 / 开头' })
    }
  })

export type MenuFormValues = z.infer<typeof menuSchema>
