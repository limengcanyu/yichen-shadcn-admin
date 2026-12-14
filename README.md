# yichen-shadcn-admin

[![CI](https://github.com/limengcanyu/yichen-shadcn-admin/actions/workflows/ci.yml/badge.svg)](https://github.com/limengcanyu/yichen-shadcn-admin/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-online-0d9488)](https://limengcanyu.github.io/yichen-shadcn-admin/)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

易宸 · 基于 **shadcn/ui** 的开源通用管理后台骨架。

一套开箱即用的后台起点：布局、登录鉴权、RBAC 权限、数据表格底座、明暗主题、品牌换色、侧边/顶部两套导航，全部按「能删、能换、能扩」的方式组织，不绑定任何后端。

**在线 Demo**：https://limengcanyu.github.io/yichen-shadcn-admin/ （内存 Mock，`admin` / `admin123`）

## 预览

| 工作台                                         | 登录                                     |
| ---------------------------------------------- | ---------------------------------------- |
| ![工作台](docs/screenshots/dashboard-dark.jpg) | ![登录](docs/screenshots/login-dark.jpg) |

截图 1440×900，暗色 + 默认 teal；趋势图为 M6.4 的手写 SVG 折线。亮色、侧边/顶部两套导航、六档品牌色都在右上角「外观与布局」里切换。

## 状态

**M8 多页签 + M9 首屏拆包 + M10–M13 可访问性收口 + react-table v9 升级完成**：M0–M13 的布局、鉴权、RBAC、表格底座、工作台、命令面板、顶栏工具组、多页签、首屏预算、axe 门禁、图表数据表与 200% 文本缩放回归已就绪；贡献指南、Issue/PR 模板、Dependabot、GitHub Pages 部署已落地。浏览器回归（Playwright）已落地。v0.2.0 已完成 react-table v9 升级与 WCAG 2.2 收口；剩余人工读屏抽查、弹层 200% 抽查与 Lighthouse 报告。

规划见 [docs/ROADMAP.md](docs/ROADMAP.md)，写法约定见 [docs/CODE_STYLE.md](docs/CODE_STYLE.md)，可访问性口径见 [docs/A11Y.md](docs/A11Y.md)，部署见 [docs/DEPLOY.md](docs/DEPLOY.md)，贡献流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

| 阶段            | 状态 |
| --------------- | ---- |
| M0 骨架         | ✅   |
| M1 布局壳       | ✅   |
| M1.5 视觉层     | ✅   |
| M1.6 外观       | ✅   |
| M1.7 导航布局   | ✅   |
| M1.8 样板页     | ✅   |
| M2 鉴权         | ✅   |
| M3 表格底座     | ✅   |
| M4 用户管理     | ✅   |
| M5 角色与菜单   | ✅   |
| M6 仪表盘与体验 | ✅   |
| M7 开源化       | ✅   |
| M8 多页签       | ✅   |
| M9 首屏拆包     | ✅   |
| M10 可访问性    | ✅   |
| M10.1 目标尺寸  | ✅   |
| M11 WCAG 2.2    | ✅   |
| M12 图表数据表  | ✅   |
| M13 200% 缩放   | ✅   |

## 快速开始

```bash
pnpm install
pnpm dev
```

运行要求：Node ≥ 22（仓库带 `.nvmrc`，`nvm use` 即可）、pnpm ≥ 8.8（`packageManager` 已锁定版本）。示例账号 `admin` / `admin123`。

## 接入真实后端

骨架默认跑内存 Mock，但页面不直接碰 Mock：替换 `src/api/*` 里的函数体即可，页面与 react-query 层不用改。

| 位置               | 作用                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| `src/api/types.ts` | 字段契约（`AuthUser` / 列表查询参数 / `ApiError`），接后端时按它对齐 |
| `src/api/*.ts`     | 一个函数对应一个接口；现在内部是 `delay()` + 内存数据                |
| `src/api/mock/*`   | Mock 数据与失败开关，接后端后整体删除                                |
| `src/api/http.ts`  | 401 统一清会话；接后端后在这里加 fetch 封装与 token 头               |

失败一律抛 `ApiError`，页面只读 `message`；401 会让 `RequireAuth` 把用户送回登录页并保留原地址。

## 常用命令

| 命令                 | 说明                                       |
| -------------------- | ------------------------------------------ |
| `pnpm dev`           | 本地开发                                   |
| `pnpm build`         | 类型检查 + 生产构建                        |
| `pnpm preview`       | 预览构建产物                               |
| `pnpm lint`          | oxlint，warning 视为错误                   |
| `pnpm typecheck`     | `tsc -b`                                   |
| `pnpm test`          | Vitest 单测                                |
| `pnpm test:coverage` | 单测 + 覆盖率阈值（全局行 ≥ 80%）          |
| `pnpm test:e2e`      | Playwright 浏览器回归（需先 `pnpm build`） |
| `pnpm test:e2e:ui`   | Playwright 交互调试                        |
| `pnpm test:e2e:a11y` | 只跑 axe 可访问性扫描                      |
| `pnpm test:e2e:edge` | 用本机 Microsoft Edge 跑同一套回归         |
| `pnpm verify`        | 一条命令跑完格式、lint、类型、覆盖率与构建 |
| `pnpm format`        | Prettier 格式化                            |

## 浏览器回归

先构建，再跑 Playwright；首次需要装一次 Chromium。本机有 Edge 时也可以直接跑 `pnpm test:e2e:edge`：

```bash
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

共 25 例：登录主路径、375/390 全路由横向溢出（48 组矩阵）、1280 宽下 200% 文本缩放（登录页 + 五个核心页面 + 页签不裁切）、命令面板/设置抽屉/移动导航的焦点归还、焦点不被吸顶栏遮挡，以及 16 个 axe WCAG 2.1 A/AA + 2.2 快照。范围与取舍见 [docs/design/E2E-regression.md](docs/design/E2E-regression.md) 、[docs/design/M11-wcag22-remaining.md](docs/design/M11-wcag22-remaining.md) 与 [docs/design/M10-axe-a11y.md](docs/design/M10-axe-a11y.md)。国内网络下载慢时可加 `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright`。

## 技术栈

React 19 · Vite 8 · TypeScript 7（strict）· Tailwind CSS 4 · shadcn/ui（radix-nova）· React Router 8 · Zustand 5 · Vitest · oxlint · Prettier

## 目录结构

```
src/
├── app/            # 路由表、错误边界、路由元信息类型
├── components/
│   ├── ui/         # shadcn 生成物，默认不手改（button 视觉变体例外）
│   ├── layout/     # 布局壳：侧边栏、抽屉、顶栏、面包屑、主题切换
│   └── common/     # 页头、空状态、错误页等通用件
├── features/       # 按领域划分的页面
├── api/            # 数据访问层，页面不直接写请求
├── lib/            # 纯函数（主题、格式化、权限）
├── hooks/          # store 与跨域 hooks
└── test/           # 测试初始化
```

## 构建体积

首屏预算 gzip ≤ 230 kB（M6 按路由拆包后重定，原 300 kB 是单包口径）。M9 实测 189.83 kB，余量约 40 kB；登录页已不再加载 `schemas` 与 RHF。

| 版本 | JS (gzip) | CSS (gzip) | dist 总大小 |
| ---- | --------- | ---------- | ----------- |
| M0   | 82.9 kB   | 6.0 kB     | 384 KB      |
| M1   | 154.2 kB  | 9.3 kB     | 620 KB      |
| M1.5 | 155.7 kB  | 10.5 kB    | 640 KB      |
| M6   | 224.8 kB  | 13.7 kB    | 1.5 MB      |
| M8   | 228.0 kB  | 13.8 kB    | 1.5 MB      |
| M9   | 189.8 kB  | 13.8 kB    | 1.5 MB      |

## 许可

[Apache-2.0](LICENSE)
