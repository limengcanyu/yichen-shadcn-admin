# 全量体检报告 · 2026-12-13（M10.1 WCAG 2.2 目标尺寸后）

> 对象：`yichen-shadcn-admin` @ `6821cfb`（M10.1 功能提交；后续文档同步不改变结论）
> v9 复查（2026-12-13）：`@tanstack/react-table` 已升到 9.3.1（`64ac8b1`），`pnpm verify` 与 20 例 E2E 复跑通过；主包 593.85 kB / gzip 186.81 kB。下文「依赖新鲜度」中的 react-table 一项已处理。
> M11 复查（2026-12-13）：WCAG 2.2 收口完成，axe 16 个快照、E2E 24 例通过；主包 gzip 186.84 kB（+0.03 kB）。
> M12 复查（2026-12-13）：趋势图补等价数据表，工作台逐点数值可读；axe 16/16、E2E 24/24 通过；主包 gzip 186.85 kB（+0.01 kB）。
> M13 复查（2026-12-14）：补 200% 文本缩放回归，页签改 rem、色板名称可断词；E2E 25/25、axe 16/16；主包 gzip 186.85 kB。
> 方法：全量脚本 + 依赖审计 + 生产构建 + 8 条路由运行时冒烟 + 48 组响应式矩阵 + 键盘焦点审计 + 13 个 axe WCAG 2.1 A/AA + 2.2 target-size 快照
> 结论：**工程底子健康，没有阻塞性缺陷**；测试稳定性、发布口径与首屏预算问题均已处理，axe 可访问性扫描已进入 CI，浏览器回归用本机 Edge 复跑通过。

## 1. 结果总表

| 维度       | 方法                                                              | 结果                                                     |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------- |
| 格式       | `pnpm format:check`                                               | 全部通过                                                 |
| 代码规范   | `pnpm lint`（oxlint `--deny-warnings`）                           | 0 error / 0 warning，149 文件                            |
| 类型       | `pnpm typecheck`（strict + `noUncheckedIndexedAccess`）           | 通过                                                     |
| 单测       | `pnpm test:coverage` / `pnpm test` 各跑一次                       | 48 文件 / 266 例，两次全过                               |
| 覆盖率     | v8                                                                | 语句 90.25%、分支 84.26%、函数 88.39%、行 91.72%         |
| 构建       | `pnpm build`                                                      | 成功；主包 593.79 kB / gzip 186.78 kB                    |
| 首屏预算   | 入口 + 登录页 + 两个小组件 chunk 的 gzip 之和                     | 189.83 kB / 230 kB，余量 40.17 kB（82.5%）               |
| 依赖漏洞   | `pnpm audit --prod --registry=https://registry.npmjs.org`         | 0 个已知漏洞                                             |
| 依赖新鲜度 | `pnpm outdated`                                                   | 仅 2 项：`@hookform/resolvers` 补丁版、`react-table` 8→9 |
| 路由冒烟   | 开发服务逐路由加载 `/`、`/styleguide`、`/system/*`、`/403`、404   | 8 条路由无异常、无控制台 error、无失败请求               |
| 响应式     | 375/390 × 侧边/顶部导航 × 明暗 × 6 路由                           | 48 次测量，页面级横向溢出全部为 0                        |
| 键盘       | Tab 顺序 + 命令面板/设置抽屉/移动导航关闭焦点                     | 首焦点为跳过链接；三类弹层关闭后均回到触发按钮           |
| 浏览器回归 | `pnpm test:e2e` / `pnpm test:e2e:edge`（Chromium + Edge）         | 两轮均 20 例全过；48 组响应式矩阵 0 横向溢出             |
| 可访问性   | `pnpm test:e2e:a11y`（axe，WCAG 2.1 A/AA + 2.2 target-size）      | 13 个快照 0 违规；两轮均通过                             |
| 代码异味   | `any` / `ts-ignore` / `TODO` / `dangerouslySetInnerHTML` / `eval` | 均 0 处；仅错误边界有 1 处 `console.error`               |
| 提交与 CI  | `git log` + Actions 页面                                          | `6821cfb` 的 CI success；线上 Demo 返回 200              |

## 2. 发现与处理

### 已处理

1. **全量测试偶发超时**：`src/app/router.test.tsx` 的「已登录访问 `/login` 会被送回工作台」在全量并行时等不到懒加载标题。单测文件里已有两处局部 `asyncUtilTimeout`，但路由测试没配。已把全局配置收到 `src/test/setup.ts`（当前 `asyncUtilTimeout: 5000`），删除局部重复配置；随后 `test:coverage` 与 `test` 各跑一次，266 例均全过。
2. **README 状态停在 M7**：状态句、里程碑表、构建体积表都没有 M8。已更新为 M8 完成；M9 后再补 M9 首屏 189.8 kB 的实测行与 `test:e2e:edge` 命令。
3. **ROADMAP 口径过期**：M7 未标完成、没有 M8 行、§10 仍叫「下一步（M8 多页签）」。已补 M7/M8/M9 ✅，改为「下一步（v0.2）」。
4. **缺少一键门禁**：新增 `pnpm verify`，串起格式、lint、类型、覆盖率与构建；CI 仍保留分步，便于定位失败项。
5. **浏览器回归未入仓**：新增 Playwright + Chromium 回归，覆盖登录/刷新/退出、48 组响应式矩阵、三类弹层焦点；CI 增加独立 `e2e` job，失败上传报告。
6. **趋势图首帧撑宽页面**：E2E 在 375/390 抓到 `scrollWidth=677`，根因是 SVG 初始宽度 640、ResizeObserver 回调前先绘制。改为 layout effect 同步量容器宽度，量到前只渲染等高占位；连续 3 次矩阵复跑通过。
7. **首屏预算只剩 2 kB**：登录页改用受控表单 + 原生校验，不再加载 `schemas` 与 RHF；首屏从 227.96 kB 降到 189.83 kB，余量 40.17 kB。登录行为由单测与两轮 E2E 锁住。
8. **可访问性自动扫描缺位**：接入 `@axe-core/playwright`，13 个快照覆盖登录、五个核心页面明暗与设置抽屉。首次扫描发现 `muted-foreground` 4.34:1、`destructive` 4.0:1 与搜索按钮可访问名不匹配，已修到 0 违规。
9. **WCAG 2.2 目标尺寸**：补 `wcag22aa` 后 8 个含页签的快照失败，节点都是 16×16 的页签关闭按钮；扩大到 24×24 后 13/13 通过，页签宽度与 48 组响应式矩阵未回归。

### 仍需关注

1. **自动扫描不等于全量审计**：axe 只覆盖 WCAG 2.1 A/AA 与 2.2 `target-size` 的可机器判定部分；读屏语义、键盘顺序、200% 缩放与 2.2 其余条款仍需人工检查。`docs/A11Y.md` §3 的图表等价数据表、无高对比主题也还在。
2. **分享元信息**：`index.html` 只有 `description`，没有 `theme-color` 与 OG/Twitter 卡片；演示站分享出去只有默认标题。
3. **会话存储**：token 在 localStorage，是 SPA 骨架的通行做法，但接真实后端时要评估 XSS 面；更高安全等级应换 httpOnly Cookie + CSRF。

## 3. 需要写回归测试脚本吗

**需要，但不是继续堆单测。** 现有 266 例已经把纯函数、API、表单、表格、页签、路由守卫覆盖得比较完整；再写同层用例边际收益很低。真正缺的是两层：

### 第一层：发布门禁（零依赖，已落地）

`pnpm verify` 已加到 `package.json`。本地提 PR 前跑一次，等价于 CI 的格式 + lint + 类型 + 覆盖率 + 构建。这一层不引入新依赖，先保证「同一套门禁在本地和 CI 都能跑」。

### 第二层：浏览器回归（已落地）

CI 用 Playwright 自带 Chromium，本机可加跑 Edge，针对四类 jsdom 测不到的行为：

1. 登录 → 工作台 → 退出登录；
2. 375/390 × 侧边/顶部 × 明暗 × 6 路由，断言 `document.documentElement.scrollWidth <= innerWidth`；
3. 命令面板、设置抽屉、移动导航打开/关闭后的焦点落点；
4. 登录、五个核心页面明暗共 13 个 axe WCAG 2.1 A/AA + 2.2 target-size 快照。

已作为独立 CI job：构建后起 `vite preview` 再跑，约增加 2–3 分钟；失败上传 HTML 报告与 trace。没有直接把 `/tmp` 的 CDP 脚本搬进仓库——它绑定 macOS Edge 路径、固定调试端口和本机 profile，团队与 CI 都不可复现。

## 4. 这次没覆盖的

- 真机 iOS/Android 与 Safari/Firefox 兼容性
- WCAG 2.2 其余条款、axe best-practice 规则、人工读屏与 200% 缩放
- Lighthouse 性能分数（只做报告，不做分数门禁）
- 真实后端联调（当前全是内存 Mock）
- 依赖许可证清单

## 5. 一句话判断

**可以按「生产级骨架 v0.1」继续用，也可以对外展示 M10.1 完成**；首屏余量 40 kB，浏览器回归与 axe 门禁都已进入 CI，并用本机 Edge 复跑通过。下一步评估 `react-table` 大版本、WCAG 2.2 其余条款与人工读屏。
