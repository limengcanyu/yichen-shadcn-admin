# M0 · 骨架设计文档

状态：已确认，进入开发

## 1. 目标

得到一个**能跑、能查、能构建**的空骨架，为 M1 布局壳提供干净的起点。M0 结束时应满足：

- `pnpm dev` 起本地服务，首页是一个 shadcn Card 占位页
- `pnpm lint`、`pnpm typecheck`、`pnpm build` 三条命令全绿
- 提交时 husky 自动跑 lint-staged，commit message 受 commitlint 约束
- CI 能在 PR 上跑同样的四道门

## 2. 决策

| 项         | 决定                                                                          | 理由                                                 |
| ---------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| 脚手架     | `create-vite` 的 `react-ts` 模板，先落到临时目录再搬入                        | 项目目录已有 `docs/`，避免交互式覆盖提示             |
| TypeScript | 保持模板默认，额外显式设置 `strict`、`noUncheckedIndexedAccess`               | 索引越界是最常见的低级错误                           |
| 样式       | Tailwind 4 + `@tailwindcss/vite`，shadcn `new-york`、色板 `neutral`、CSS 变量 | 与 ROADMAP 一致，暗色模式靠变量切换                  |
| 路径别名   | `@/*` → `src/*`，同时配 tsconfig 与 vite                                      | 避免 `../../..`                                      |
| Lint       | oxlint（模板自带），`--deny-warnings`                                         | 模板已不再附带 ESLint；oxlint 更快、零配置，规则够用 |
| 格式化     | Prettier + `prettier-plugin-tailwindcss`                                      | 类名顺序自动排序，减少 diff 噪音                     |
| 提交       | husky + lint-staged（仅暂存文件）+ commitlint                                 | 拦截成本最低的时机                                   |
| CI         | GitHub Actions：install → lint → typecheck → test → build                     | `test` 此时为空跑，M2 起接真实用例                   |

本轮**不引入**路由、请求库、状态库、表格库——它们分别属于 M1、M2、M3，提前装会让骨架带着未使用的依赖发布。

## 3. 文件清单

新增：

```
package.json                 # name 改为 yichen-shadcn-admin，补 lint/typecheck 脚本
vite.config.ts               # 加 tailwindcss 插件与 @ 别名
tsconfig.json / tsconfig.app.json  # 别名 + 严格选项
index.html                   # 标题改为 yichen-shadcn-admin
components.json              # shadcn 配置（CLI 生成）
eslint.config.js             # warning 升级为 error
.prettierrc.json / .prettierignore
.env.example                 # VITE_API_MODE=mock, VITE_API_BASE_URL
.gitignore                   # 模板自带，补 .env.local
LICENSE                      # Apache-2.0
README.md                    # 最小可用版，M7 再扩写
.github/workflows/ci.yml
.husky/pre-commit
commitlint.config.js
src/main.tsx                 # 挂载
src/App.tsx                  # 占位首页（Card + Button）
src/index.css                # Tailwind 入口 + 主题变量（shadcn 指向此文件）
src/components/ui/*          # shadcn 生成物（button/card）
src/app/、src/api/mock/、src/lib/、src/hooks/、src/components/{layout,common}/  # 占位 .gitkeep
docs/design/M0-scaffold.md   # 本文件
```

删除：模板自带的 `src/App.css`、`src/assets/react.svg`、`public/vite.svg`（占位无用，避免误导）。

## 4. 验收

1. `pnpm install` 后 `pnpm dev` 可访问，页面显示项目名与一句定位
2. `pnpm lint` 0 warning、`pnpm typecheck` 0 error、`pnpm build` 产出 `dist/`
3. 故意写一个 `let a` 未使用变量，`git commit` 被 lint-staged 拦下（验证后复原）
4. 改一次 `src/App.tsx` 并提交，commit message 用 `feat: xxx` 通过，用 `随便写` 被 commitlint 拒绝
5. `dist` 体积记录在 README「构建体积」一节，作为 M6 包体预算的基线

## 5. 风险

- `create-vite` 模板与 shadcn CLI 的版本组合可能变化：以实际生成的 `components.json` 为准，若 CLI 报错则退回「手动配置 Tailwind + 手写 components.json」路径
- husky 在非 git 仓库下初始化会失败：先 `git init` 再装 husky
- CI 首次运行可能因 pnpm 版本不一致失败：`packageManager` 字段写死版本，用 `pnpm/action-setup` 读取

## 6. 落地记录（实际与设计的差异）

| 项          | 设计                         | 实际                                                                | 原因                                                        |
| ----------- | ---------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------- |
| 脚手架版本  | 未指定                       | create-vite 9.4 / Vite 8.4 / React 19.3 / TS 7.0                    | 模板默认，不降级                                            |
| Lint        | ESLint 9 flat                | oxlint 1.97                                                         | 模板已改用 oxlint，强行换回 ESLint 收益低                   |
| 路径别名    | tsconfig `baseUrl` + `paths` | 仅 `paths`                                                          | TS 7 移除 `baseUrl`（TS5102），paths 现在相对 tsconfig 解析 |
| shadcn 风格 | new-york                     | `radix-nova`（shadcn v4 命名）                                      | CLI 4.x 的 preset 体系已替换旧 style                        |
| shadcn 依赖 | 无额外运行时                 | 新增 `shadcn`、`cn`、`tw-animate-css`、`@fontsource-variable/geist` | CLI 自动注入，用于 `shadcn/tailwind.css` 与 `cn()`          |
| 测试        | 无（CI 空跑）                | Vitest + 一条 App 冒烟用例                                          | 空跑的门禁没有意义，提前验证测试链路                        |
| 主题        | 后续再接                     | M0 已带明暗 CSS 变量                                                | shadcn 初始化自带，无需额外工作                             |

## 7. 验收结果

| 检查项           | 结果                                       |
| ---------------- | ------------------------------------------ |
| `pnpm dev`       | 通过（首页渲染占位卡片）                   |
| `pnpm lint`      | 0 warning / 0 error                        |
| `pnpm typecheck` | 0 error                                    |
| `pnpm test`      | 1 passed                                   |
| `pnpm build`     | 通过，JS 82.9 kB (gzip)、CSS 6.0 kB (gzip) |
| husky pre-commit | lint-staged 拦截未使用变量，验证后复原     |
| husky commit-msg | commitlint 拒绝非规范 message              |
