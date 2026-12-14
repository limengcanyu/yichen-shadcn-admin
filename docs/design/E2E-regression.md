# E2E 回归设计（Playwright）

> 目标：把 M8.4 靠临时 CDP 脚本验收的「真实浏览器行为」固化成仓库内、CI 可复现的回归层。
>
> 范围覆盖登录/响应式/焦点三条功能路径，加上一层 axe 可访问性快照；不做全量业务 E2E，也不替代 Vitest。

## 1. 为什么需要这一层

现有 48 个测试文件 / 266 个用例已经把纯函数、API、表单、表格、页签、路由守卫覆盖住，但 jsdom 没有真实布局与焦点系统，测不到：

- 375/390 宽下页面是否被某个固定宽元素撑出横向滚动；
- Radix Dialog/Sheet 关闭后，焦点是否真的回到触发按钮；
- 构建产物在 SPA 路由下能否直接打开、懒加载 chunk 是否 404。

M8.4 修的就是前两类问题，但验收脚本放在 `/tmp`，依赖本机 Edge 路径与固定调试端口，团队和 CI 都不可复现。这一层就是补这个缺口。

## 2. 目标与非目标

**目标**

| 用例       | 断言                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| 登录主路径 | `/login` 输入示例账号 → 进入工作台 → 刷新仍登录 → 退出回 `/login`                                     |
| 响应式矩阵 | 375/390 × 侧边/顶部 × 明暗 × 6 路由，`scrollWidth <= clientWidth + 1`                                 |
| 弹层焦点   | 命令面板、设置抽屉、移动导航关闭后，焦点回到各自触发按钮；首 Tab 落跳过链接                           |
| 焦点遮挡   | 用户列表正向/反向各 60 次 Tab，内容区焦点 `top` 不低于 header + 页签条底边                            |
| 文本缩放   | 1280 宽下把根字号设为 200%，登录页与五个核心页面无页面级横向溢出，页签文字不被 `truncate` 截断        |
| 可访问性   | 登录、五个核心页面明暗、设置抽屉与命令面板/通知/用户菜单共 16 个 axe WCAG 2.1 A/AA + 2.2 快照，0 违规 |

**非目标（明确不做）**

- 全量 CRUD、角色授权、菜单树增删改的浏览器回归——这些由 Vitest 覆盖；
- 视觉快照（截图 diff）——字体与渲染环境差异会让它长期不稳定；
- Firefox/WebKit 双内核——先锁 Chromium，等骨架稳定再评估；
- Lighthouse 性能分与人工读屏——axe 自动扫描已进同一套 E2E，性能与人工审计仍独立；
- 真机测试——本地与 CI 都跑桌面 Chromium，窄屏用 viewport 模拟。

## 3. 运行方式

- 依赖：`@playwright/test`（devDependency），浏览器只装 Chromium。
- 被测对象：`pnpm build` 后的 `dist`，用 `vite preview --port 4173 --strictPort` 提供；不测 dev server，避免 HMR 与未压缩代码干扰。
- `baseURL`：`http://127.0.0.1:4173`；`base` 默认 `/`，与本地/CI 一致；GitHub Pages 子路径不在 E2E 范围。
- 脚本：
  - `pnpm test:e2e`：跑全部 E2E；
  - `pnpm test:e2e:a11y`：只跑 axe 可访问性快照；
  - `pnpm test:e2e:zoom`：只跑 200% 文本缩放；
  - `pnpm test:e2e:edge`：用本机 Microsoft Edge 跑同一套用例；
  - `pnpm test:e2e:ui`：本地调试；
  - `pnpm test:e2e:report`：打开上一次 HTML 报告。
- `webServer.reuseExistingServer` 仅在非 CI 为 true；CI 必须新起，避免误连旧构建。

## 4. 用例设计

### 4.1 登录与退出（`e2e/auth.spec.ts`）

1. 清空 `localStorage`，打开 `/login`；
2. 填 `admin` / `admin123`，点「登录」；
3. 等 URL 到 `/`，断言「工作台」标题可见；
4. reload，仍看到工作台（持久化生效）；
5. 打开「用户菜单」→「退出登录」，URL 回 `/login`，再访问 `/system/users` 仍被守卫拦回登录页。

选择器全部用 role + name，不用 CSS 类名。

### 4.2 响应式矩阵（`e2e/responsive.spec.ts`）

- 宽度：375、390；
- 导航：`sidebar`、`top`（写 `yichen-admin.ui` 的 persist 结构）；
- 主题：`light`、`dark`（写 `yichen-admin.theme`）；
- 路由：`/`、`/styleguide`、`/system/users`、`/system/roles`、`/system/menus`、`/403`；
- 共 48 组。每组 `goto` 后等 `#main-content` 与懒加载标题出现，再量：

```js
document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
```

- 失败信息带上宽度、导航、主题、路由，定位到具体组合；不截图，避免报告体积。

### 4.3 弹层焦点（`e2e/focus.spec.ts`）

- 首 Tab：`/` 按一次 Tab，焦点在「跳到主内容」；
- 命令面板：点「搜索页面或命令（⌘K）」→ 搜索框聚焦 → Escape → 触发按钮聚焦；
- 设置抽屉：点「外观与布局设置」→ 标题可见 → Escape → 触发按钮聚焦；
- 移动导航：390 宽点「打开导航菜单」→ 面板可见 → Escape → 菜单按钮聚焦。

## 5. 数据与隔离

- 每条用例新建 context，`storageState` 为空；需要登录态的用例用 `page.addInitScript` 写入 `yichen-admin.auth` 的 persist 结构，避免每条都走 360ms 登录延迟。
- 登录用例本身不预置会话，必须走真实表单。
- 主题/导航偏好同样用 `addInitScript` 写 persist 结构，不改产品代码加测试开关。
- 所有用例只读 Mock 数据，不写业务数据；当前 E2E 不做 CRUD，避免污染。

## 6. CI 接入

新增独立 job `e2e`，与 `verify` 并行：

1. checkout / pnpm / node 22 / `pnpm install --frozen-lockfile`；
2. `pnpm exec playwright install --with-deps chromium`；
3. `pnpm build`；
4. `pnpm test:e2e`；
5. 失败时上传 `playwright-report/` 与 `test-results/`，保留 7 天。

预计增加 1–2 分钟。缓存 Playwright 浏览器可选，先不做，避免缓存 key 与版本漂移。

## 7. 验收标准

- 本地 `pnpm test:e2e` 全绿，连续跑 3 次无 flake；本机 Edge 再跑一轮 `pnpm test:e2e:edge`；
- 48 组响应式全部通过，且故意把某个容器改成 `w-[420px]` 时能红；
- CI 的 `e2e` job 在 PR 与 main 都执行；
- 报告失败时能直接看到「哪个宽度/导航/主题/路由」；
- `pnpm verify` 不包含 E2E，保持本地快速门禁；E2E 单独跑。

实际结果（2026-12-14）：功能回归 9 例 + axe 16 例，共 25 例 / 单 worker 约 2.4 分钟；48 组矩阵约 46 秒。M11 新增的焦点遮挡用例在移除 `scroll-padding-top` 时会失败，M13 的 200% 用例在页签仍用像素宽度时会抓到文字截断，确认都不是空跑。首轮还抓到一个真实问题——趋势图首帧按 640 宽绘制，窄屏在 ResizeObserver 回调前会撑出横向滚动，已改为 layout effect 先量容器宽度。

## 8. 风险与取舍

- **浏览器下载慢**：CI 首次约 1 分钟；先不做缓存，稳定后再加。
- **字体/渲染差异**：不做截图 diff，只做布局数值与焦点断言，避开像素级不稳定。
- **测试变慢**：48 组矩阵放在单文件串行跑，避免 48 个 worker 抢 CPU；实测矩阵约 45 秒，整套约 1.5 分钟。
- **选择器脆弱**：只用 role/name 与稳定的 `#main-content`、`aria-label`，不绑 class。
