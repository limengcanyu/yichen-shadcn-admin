import { z } from 'zod'

/**
 * 用户表单的校验规则。
 *
 * 单独成文件的原因：抽屉组件与测试都要用它，页面里还会用它推导类型。
 * 规则只描述「用户能不能这样填」，不掺请求逻辑——邮箱重复这类服务端校验
 * 在 `api/users.ts` 里做，前端只负责展示。
 */
export const userSchema = z.object({
  // 先 trim 再判长度：全空格的输入不能算 2 个字
  name: z.string().trim().min(2, '姓名至少 2 个字').max(20, '姓名最多 20 个字'),
  email: z.string().trim().min(1, '请输入邮箱').pipe(z.email('邮箱格式不正确')),
  role: z.string().min(1, '请选择角色'),
  status: z.enum(['active', 'pending', 'disabled']),
})

export type UserFormValues = z.infer<typeof userSchema>
