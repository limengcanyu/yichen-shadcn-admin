# 生产化体检报告 · 2026-12-14（v0.2 收尾）

> 对象：`yichen-shadcn-admin` @ `579a20c`（本报告随后提交，不改变代码结论）
> 方法：`pnpm verify` + 覆盖率 + Playwright 全量回归 + axe 快照 + 1440×900 一屏验收 + Lighthouse 13.8（移动 / 桌面，生产构建 preview）
> 结论：**工程门禁、浏览器回归与线上发布流程均健康；Lighthouse 移动 97 / 桌面 99，四类指标达到可交付水平。**

## 1. 结果总表

| 维度        | 方法                                                 | 结果                                                      |
| ----------- | ---------------------------------------------------- | --------------------------------------------------------- |
| 格式 / 规范 | `pnpm verify`（prettier + oxlint `--deny-warnings`） | 通过，0 error / 0 warning                                 |
| 类型        | `tsc -b`（strict + `noUncheckedIndexedAccess`）      | 通过                                                      |
| 单测        | `pnpm test:coverage`                                 | 48 文件 / 270 例全过                                      |
| 覆盖率      | v8                                                   | 语句 90.25%、分支 84.03%、函数 88.45%、行 91.73%          |
| 构建        | `pnpm build`                                         | 成功；JS 594.97 kB / gzip 187.10 kB；CSS 80.15 / 14.20 kB |
| E2E         | `pnpm test:e2e`                                      | 27/27 通过，含登录、焦点、响应式、缩放与分享元信息        |
| 可访问性    | axe（WCAG 2.1 A/AA + 2.2 target-size）               | 16 个快照 0 违规                                          |
| 桌面一屏    | 1440×900 用户管理                                    | 10 行 + 分页同屏，`scrollHeight = clientHeight = 900`     |
| 移动端      | 390 / 320 宽工作台                                   | KPI 两列、趋势图首屏可见、横向溢出 0                      |
| Lighthouse  | 移动（生产构建 `/login`）                            | 性能 97 / 可访问性 100 / 最佳实践 100 / SEO 100           |
| Lighthouse  | 桌面预设（生产构建 `/login`）                        | 性能 99 / 可访问性 100 / 最佳实践 100 / SEO 100           |
| 关键指标    | 移动 / 桌面                                          | FCP 0.8 / 0.2s，LCP 2.7 / 0.6s，TBT 10 / 90ms，CLS 0      |
| 线上发布    | GitHub Actions `CI` + `Deploy demo`                  | success；Demo 返回 200，静态资源可访问                    |

> 性能测量说明：Lighthouse 首轮曾出现单条 10s `Unattributable` 长任务（本机负载抖动），性能分 63；同一构建连续复跑稳定在 97，报告采用复跑值。复跑的长任务仅为主包 55ms / 51ms 两条。

## 2. 本轮处理

1. **用户列表无法一屏看完**：DataTable 表头与单元格上下内边距从 12px 收到 8px，行高 61 → 53px；1440×900 下 10 行与分页同屏，页面纵向滚动消失。新增 E2E 断言 10 行、分页在视口内、`scrollHeight <= clientHeight`。
2. **工作台来源渠道底部大片空白**：每个渠道补「占比 · 访问次数」，底部固定「本期合计」；`SectionCard` 改为可撑满高度的纵向 flex，右栏与趋势图底部对齐。趋势图副标题改为「近 7 天每日访问量」，避免总量重复。
3. **手机端 KPI 占满首屏**：KPI 网格默认两列，`xl` 才四列；迷你柱条在 `sm` 以下隐藏。390 / 320 宽实测无横向溢出，趋势图进入首屏。
4. **分享出去像半成品**：favicon / apple-touch-icon 换成品牌标；补 `theme-color`（跟随明暗，含首屏内联脚本）、canonical、OG/Twitter 标签与 1200×630 分享图。新增 E2E 锁住标题、描述、OG URL、图片尺寸与主题联动。
5. **Lighthouse SEO 92**：SPA fallback 把 `/robots.txt` 返回成 HTML，Lighthouse 解析出 68 个错误。新增 `public/robots.txt`，允许首页与登录页、禁止抓取 `/system/`，SEO 回到 100。
6. **体检报告过期**：`docs/HEALTHCHECK.md` 从 M10.1 的 `6821cfb` 更新到当前提交与实测数据，删除已过期的计数与依赖结论。

## 3. 仍需关注

1. **Lighthouse 只覆盖公开入口**：本次测的是 `/login`；登录后的工作台包含图表与更多 JS，性能可能低于 97，接真实后端后应再跑一次带登录态的审计。
2. **会话存储**：token 仍在 localStorage，是 SPA 骨架的通行做法，但接真实后端时要评估 XSS 面；更高安全等级应换 httpOnly Cookie + CSRF。
3. **axe 不等于全量审计**：读屏语义、键盘顺序、200% 缩放已做自动与部分人工检查，但 WCAG 2.2 其余条款仍需人工过一遍。
4. **部署地址是硬编码**：`og:url`、`og:image`、`canonical` 与 `robots.txt` 的路径按当前 GitHub Pages 地址写死；Fork 或换域名时要同步修改 `index.html`。
5. **仍无真实后端**：当前全部为内存 Mock，RBAC、表格、页签的行为已由单测与 E2E 锁住，但网络错误、并发与权限边界要在接后端时重测。
6. **GitHub Release 页面未创建**：仓库有 `v0.1.0` / `v0.2.0` tag，但没有 Release 说明页；本机没有 `gh` CLI，需要网页端补。

## 4. 一句话判断

**可以作为「生产级骨架 v0.2」对外演示，也可以作为接真实后端前的稳定基线。** 下一步优先评估登录态存储方案与接后端后的带登录 Lighthouse，而不是继续堆视觉细节。
