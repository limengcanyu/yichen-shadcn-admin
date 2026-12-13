import { z } from 'zod'

/**
 * 角色表单规则。
 *
 * 和 `api/` 里的服务端校验是**两份**，职责不同：
 * 这里为了让用户即时看到错误，服务端那份负责真正的兜底（code 唯一、内置保护）。
 * 两边规则要一起改，别只在其中一边放宽。
 */
export const roleSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_]{1,19}$/, '小写字母开头，2–20 位小写字母、数字或下划线'),
  name: z.string().trim().min(2, '名称至少 2 个字').max(12, '名称最多 12 个字'),
  status: z.enum(['active', 'disabled']),
  description: z.string().trim().max(50, '说明最多 50 个字'),
  /** 只包含叶子菜单 id，目录由权限树自己推导，不进表单值 */
  menuIds: z.array(z.string()),
})

export type RoleFormValues = z.infer<typeof roleSchema>
