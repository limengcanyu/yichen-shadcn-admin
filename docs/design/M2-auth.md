# M2 鉴权（登录 · 守卫 · 401 · 登出）

> 状态：已实现（2026-12-12）· 依赖 M1 布局壳
> 一句话：把"任何人打开就是工作台"改成"必须先登录"，并把 token 存储、路由守卫、401 处理、登出四件事一次定死。

## 1. 为什么做

M1 的壳层没有任何访问控制，刷新即进入，这是骨架最容易被诟病的地方：接手的人第一件事就是加登录，加得不规范后面每一页都要返工。所以 M2 先把**入口**收口，M3 之后的表格、表单才有地方挂"当前登录用户"与"权限"。

同时这一步要定一个可替换的边界：**登录逻辑走 `api/auth.ts`，页面只认 `signIn(result)`**。将来接真后端，只改 `api/` 一个文件，路由、页面、store 都不动。

## 2. 范围

做：

- 登录页（账号 + 密码，`react-hook-form` + `zod` 校验）
- token 与用户信息持久化（刷新保持登录）
- 路由守卫（未登录直访任何页面 → 回登录页，登录后回跳原地址）
- 401 处理（token 失效 → 清理会话 → 回登录页）
- 登出（顶栏用户菜单），登出后回登录页
- 顶栏用户菜单显示当前用户

不做（留在后面的里程碑）：

- 注册、找回密码、验证码、短信登录
- 多角色权限判定（RBAC 菜单/按钮级）→ M5
- refresh token 与静默续期（真后端接入时按需加，属于 `api/http.ts` 的事）
- TanStack Query（M3 表格底座时统一引入，登录是一次性 mutation，先用 `useState` 管好 loading / error）

## 3. 数据契约（`src/api/types.ts`）

```ts
interface AuthUser {
  id: string
  name: string
  email: string
  role: string
}
interface LoginPayload {
  account: string
  password: string
}
interface LoginResult {
  token: string
  user: AuthUser
}
class ApiError extends Error {
  status: number
  code?: number
}
```

约定：

- 所有 `api/` 函数的失败一律抛 `ApiError`，页面只读 `error.message` 给用户看，不读堆栈
- `status: 401` 表示「会话无效」，由 `api/` 层统一触发 `onUnauthorized()` 清理会话，页面不需要自己判断

Mock 账号：`admin / admin123`（登录页底部直接写明，避免拿到项目的人猜密码）。

## 4. 状态与存储（`hooks/use-auth-store.ts`）

- key：`yichen-admin.auth`，只持久化 `token` 与 `user`，不存密码、不存"是否记住我"
- `signIn(result)` / `signOut()` 两个动作，store 里不放派生值（是否登录由 `token` 判定）
- 读存储走 `lib/storage.ts` 的 `safeStorage`（`try/catch` 包住，Safari 隐私模式或配额满时降级为内存，不白屏）
- `merge` 兜底：存储被改坏（缺 `user`、`token` 不是字符串）时整份丢弃，回到未登录态

## 5. 路由守卫（`app/require-auth.tsx`）

- 守卫放在**壳层外层**：`<RequireAuth><AppShell /></RequireAuth>`，一次拦住所有业务页，不用每页加
- 未登录：`<Navigate to="/login" replace state={{ from }} />`，`from` 只取 `pathname + search`，不带 hash
- 已登录访问 `/login`：直接 `<Navigate to="/" replace />`，避免登录后按返回键又回到登录页
- 登录成功回跳 `from`，没有 `from` 就回 `/`

## 6. 登录页（`features/auth/pages/login.tsx`）

- 整屏画布 `bg-canvas`，居中一张 `Surface solid` 卡片（480px 上限），上方品牌字标
- 字段：账号（`autoComplete="username"`）、密码（`autoComplete="current-password"`，带明文切换按钮，`aria-label` 中文）
- 校验：两个必填，错误文案挂在字段下方（`aria-describedby`），提交失败用一条 `role="alert"` 的提示条
- 提交中：按钮 `disabled` + `aria-busy`，文案换「登录中…」，防重复提交
- 示例账号放在 `Surface inset` 区块里，写明"示例环境，接后端后删除"
- 视觉：背景有两种风格，靠 `login.tsx` 的 `LOGIN_BACKGROUND` 一行切换
  - `gradient`（当前）：`auth-canvas` 工具类生成「纯渐变 + 细噪点」，光晕由 `--brand-*` 派生，换主题色自动跟随，零图片请求
  - `photo`：整屏氛围图（`src/assets/login/login-bg-{light,dark}.jpg`，`dark:hidden` / `dark:block` 切换）+ 主题色遮罩（亮 `/40`、暗 `/60`）
  - 两种都保留：图片版审美更"有故事"，渐变版更克制且不依赖资源，可按需切
- 宽屏左侧一栏说清骨架能力，窄屏只留卡片；卡片走 `Surface solid` + `shadow-md`，不额外加 `backdrop-filter`（与规范 11.2 一致）
- 背景图是装饰层：`aria-hidden` + `pointer-events-none`，读屏与命中测试都不受影响；接后端时可整块删除，不影响表单逻辑

## 7. 401 与登出

- `api/http.ts` 暴露 `handleUnauthorized()`：清空 `useAuthStore` → 由守卫把用户送回登录页（不在这里 `navigate`，避免 api 层依赖路由）
- 登出：`await logout()`（失败也继续清理本地会话，避免"退不出去"）→ `signOut()` → `navigate('/login', { replace: true })`
- 用户菜单元数据（姓名/邮箱/头像字）从 store 的 `user` 读，未登录时为 `null`，组件不假设一定有值

## 8. 文件清单

新增：

- `src/api/types.ts`、`src/api/auth.ts`、`src/api/http.ts`
- `src/lib/storage.ts`
- `src/hooks/use-auth-store.ts`
- `src/app/require-auth.tsx`
- `src/features/auth/pages/login.tsx`、`src/assets/login/login-bg-{light,dark}.jpg`

修改：

- `src/app/router.tsx`（`/login` 路由 + 壳层包守卫）
- `src/components/layout/user-menu.tsx`（真实用户信息 + 登出）
- `src/components/layout/brand-mark.tsx`（字标改用 `--accent-brand`，与按钮品牌色同源）
- `src/lib/appearance.ts`、`index.html`（默认主题色由 `indigo` 改为 `teal`，内联防闪烁脚本同步，测试断言已跟改）
- `README.md`、`docs/ROADMAP.md`、`docs/CODE_STYLE.md`（鉴权相关约定）

## 9. 测试

- `hooks/use-auth-store.test.ts`：`signIn` 写入 token 与用户；`signOut` 清空；存储缺字段时丢弃
- `features/auth/pages/login.test.tsx`：空提交显示两条必填错误；错误密码显示「账号或密码不正确」；正确密码进入工作台
- `app/router.test.tsx`：未登录直访业务页落到登录页；登录态正常渲染壳层

## 10. 验收

1. 未登录打开 `/` 或 `/system/users` → 登录页，地址栏带 `from`
2. 登录成功 → 回到 `from`，顶栏头像/姓名是当前用户
3. 刷新仍在登录态；登出后刷新不回弹
4. 手工把 `localStorage['yichen-admin.auth']` 改成坏值 → 刷新落到登录页，不白屏
5. `lint` / `typecheck` / `test` / `build` 全绿

## 11. 风险

| 风险                                   | 处理                                                        |
| -------------------------------------- | ----------------------------------------------------------- |
| Mock token 被当成真实安全机制          | 文档与代码注释都写明"演示用，接后端后由 `api/auth.ts` 替换" |
| 守卫包住壳层后，`/403`、`/404` 也被拦  | 这两个页面留在壳层内（登录后才需要），未登录直访即登录页    |
| React 19 StrictMode 下登录请求触发两次 | 提交走按钮点击事件，不放 effect，天然不会重复               |
| 以后加 refresh token 会改动 store 结构 | `token` 位置不变，只在 `api/http.ts` 内部续期，store 不动   |
