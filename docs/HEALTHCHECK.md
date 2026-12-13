# 全量体检报告 · 2026-12-13（M8.4 后）

> 对象：`yichen-shadcn-admin` @ `8c5afb2`（main 与 origin 同步）
> 方法：全量脚本 + 依赖审计 + 生产构建 + 8 条路由运行时冒烟 + 48 组响应式矩阵 + 键盘焦点审计
> 结论：**工程底子健康，没有阻塞性缺陷**；发现 1 个测试稳定性问题（已修）、2 个发布口径问题（已修）、1 个首屏预算风险；浏览器回归已在本次补齐。

## 1. 结果总表

| 维度       | 方法                                                              | 结果                                                     |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------- |
| 格式       | `pnpm format:check`                                               | 全部通过                                                 |
| 代码规范   | `pnpm lint`（oxlint `--deny-warnings`）                           | 0 error / 0 warning，149 文件                            |
| 类型       | `pnpm typecheck`（strict + `noUncheckedIndexedAccess`）           | 通过                                                     |
| 单测       | `pnpm test:coverage` / `pnpm test` 各跑一次                       | 48 文件 / 265 例，两次全过                               |
| 覆盖率     | v8                                                                | 语句 90.24%、分支 84.22%、函数 88.43%、行 91.64%         |
| 构建       | `pnpm build`                                                      | 成功；主包 593.83 kB / gzip 186.81 kB                    |
| 首屏预算   | 入口 + 登录页 + 共享 `schemas` 的 gzip 之和                       | 227.96 kB / 230 kB，余量 2.04 kB（99.1%）                |
| 依赖漏洞   | `pnpm audit --prod --registry=https://registry.npmjs.org`         | 0 个已知漏洞                                             |
| 依赖新鲜度 | `pnpm outdated`                                                   | 仅 2 项：`@hookform/resolvers` 补丁版、`react-table` 8→9 |
| 路由冒烟   | 开发服务逐路由加载 `/`、`/styleguide`、`/system/*`、`/403`、404   | 8 条路由无异常、无控制台 error、无失败请求               |
| 响应式     | 375/390 × 侧边/顶部导航 × 明暗 × 6 路由                           | 48 次测量，页面级横向溢出全部为 0                        |
| 键盘       | Tab 顺序 + 命令面板/设置抽屉/移动导航关闭焦点                     | 首焦点为跳过链接；三类弹层关闭后均回到触发按钮           |
| 浏览器回归 | `pnpm test:e2e`（Playwright + Chromium）                          | 7 例全过；48 组响应式矩阵 0 横向溢出                     |
| 代码异味   | `any` / `ts-ignore` / `TODO` / `dangerouslySetInnerHTML` / `eval` | 均 0 处；仅错误边界有 1 处 `console.error`               |
| 提交与 CI  | `git log` + Actions API                                           | `8c5afb2` 的 CI 与 Deploy 均 success；线上 Demo 返回 200 |

## 2. 发现与处理

### 已处理

1. **全量测试偶发超时**：`src/app/router.test.tsx` 的「已登录访问 `/login` 会被送回工作台」在全量并行时等不到懒加载标题。单测文件里已有两处局部 `asyncUtilTimeout: 3000`，但路由测试没配。已把 `configure({ asyncUtilTimeout: 3000 })` 收到 `src/test/setup.ts`，删除两处重复配置；随后 `test:coverage` 与 `test` 各跑一次，265 例均全过。
2. **README 状态停在 M7**：状态句、里程碑表、构建体积表都没有 M8。已更新为 M8 完成，并补 M8 首屏 228.0 kB 的实测行。
3. **ROADMAP 口径过期**：M7 未标完成、没有 M8 行、§10 仍叫「下一步（M8 多页签）」。已补 M7/M8 ✅，改为「下一步（v0.2）」。
4. **缺少一键门禁**：新增 `pnpm verify`，串起格式、lint、类型、覆盖率与构建；CI 仍保留分步，便于定位失败项。
5. **浏览器回归未入仓**：新增 Playwright + Chromium 回归，覆盖登录/刷新/退出、48 组响应式矩阵、三类弹层焦点；CI 增加独立 `e2e` job，失败上传报告。
6. **趋势图首帧撑宽页面**：E2E 在 375/390 抓到 `scrollWidth=677`，根因是 SVG 初始宽度 640、ResizeObserver 回调前先绘制。改为 layout effect 同步量容器宽度，量到前只渲染等高占位；连续 3 次矩阵复跑通过。

### 仍需关注

1. **首屏预算只剩约 2 kB**：227.96 / 230 kB。主包本身 186.81 kB，`schemas` 38.62 kB 是登录页也会加载的共享 chunk。再加一个中等依赖就会越线，下一步应优先拆 vendor 或把登录页校验从共享 `schemas` 里拆开，而不是抬预算。
2. **可访问性自动扫描仍缺位**：axe / Lighthouse 未进 CI；`docs/A11Y.md` §3 的已知项（图表无等价数据表、无高对比主题、`muted-foreground` 约 4.6:1）还在。
3. **分享元信息**：`index.html` 只有 `description`，没有 `theme-color` 与 OG/Twitter 卡片；演示站分享出去只有默认标题。
4. **会话存储**：token 在 localStorage，是 SPA 骨架的通行做法，但接真实后端时要评估 XSS 面；更高安全等级应换 httpOnly Cookie + CSRF。

## 3. 需要写回归测试脚本吗

**需要，但不是继续堆单测。** 现有 265 例已经把纯函数、API、表单、表格、页签、路由守卫覆盖得比较完整；再写同层用例边际收益很低。真正缺的是两层：

### 第一层：发布门禁（零依赖，已落地）

`pnpm verify` 已加到 `package.json`。本地提 PR 前跑一次，等价于 CI 的格式 + lint + 类型 + 覆盖率 + 构建。这一层不引入新依赖，先保证「同一套门禁在本地和 CI 都能跑」。

### 第二层：浏览器回归（已落地）

已用 Playwright 只跑 Chromium，针对三类 jsdom 测不到的行为：

1. 登录 → 工作台 → 退出登录；
2. 375/390 × 侧边/顶部 × 明暗 × 6 路由，断言 `document.documentElement.scrollWidth <= innerWidth`；
3. 命令面板、设置抽屉、移动导航打开/关闭后的焦点落点。

已作为独立 CI job：构建后起 `vite preview` 再跑，约增加 1–2 分钟；失败上传 HTML 报告与 trace。没有直接把 `/tmp` 的 CDP 脚本搬进仓库——它绑定 macOS Edge 路径、固定调试端口和本机 profile，团队与 CI 都不可复现。

## 4. 这次没覆盖的

- 真机 iOS/Android 与 Safari/Firefox 兼容性
- Lighthouse 性能分数与 axe 全量规则
- 真实后端联调（当前全是内存 Mock）
- 依赖许可证清单

## 5. 一句话判断

**可以按「生产级骨架 v0.1」继续用，也可以对外展示 M8 完成**；浏览器回归已从 `/tmp` 搬进 CI。但在加下一个功能依赖前，先把首屏共享 chunk 拆一刀，否则 2 kB 的余量很快会被吃掉。
