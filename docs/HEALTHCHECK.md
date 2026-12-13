# 全量体检报告 · 2026-12-13

> 对象：`yichen-shadcn-admin` @ `68b5877`（main 与 origin 同步，CI success）
> 方法：本地跑全部脚本 + 依赖审计 + 代码/文档静态核对 + 生产构建逐路由冒烟 + 浏览器运行时检查
> 结论：**工程底子是健康的，没有阻塞性缺陷**；问题集中在「文档/配置说了但没做到」和「质量门禁缺口」，都属于可一次修完的类型。

## 1. 体检结果总表

| 维度       | 方法                                                              | 结果                                                                      |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 代码规范   | `pnpm lint`（oxlint `--deny-warnings`）                           | 0 error / 0 warning，129 文件                                             |
| 类型       | `pnpm typecheck`（`tsc -b`，strict + `noUncheckedIndexedAccess`） | 通过                                                                      |
| 单测       | `pnpm test`                                                       | 36 文件 / 202 例全过，约 59s                                              |
| 格式       | `pnpm format:check`                                               | 全部符合 Prettier                                                         |
| 构建       | `pnpm build`                                                      | 成功，1.2s；主包 583.67 kB / gzip 183.72 kB                               |
| 首屏预算   | index + schemas + login 的 gzip 之和                              | 224.87 kB（预算 230 kB，余量 2%）                                         |
| 依赖漏洞   | `pnpm audit --prod --registry=https://registry.npmjs.org`         | 0 个已知漏洞                                                              |
| 依赖新鲜度 | `pnpm outdated`                                                   | 仅 2 项：`@hookform/resolvers` 补丁版、`@tanstack/react-table` 8→9 大版本 |
| 路由冒烟   | 生产预览逐路由请求                                                | `/`、`/login`、`/system/*`、`/styleguide`、未知路径全部 200，SPA 回落正常 |
| 运行时     | 浏览器控制台 + 网络请求                                           | 无失败请求；控制台仅历史 HMR 报错（02:49 的旧会话），非当前缺陷           |
| 代码异味   | `any` / `ts-ignore` / `console.log` / `TODO`                      | 均 0 处（仅 1 条与 oxlint 混用的 eslint 注释）                            |
| 注入面     | `dangerouslySetInnerHTML` / `eval` / `_blank`                     | 均未使用                                                                  |
| 提交与 CI  | `git log` + Actions API                                           | Conventional Commits 规范；M6 五个提交已推送，CI success                  |

规模：非 `components/ui`、非测试源码 90 个文件约 11.9k 行，测试约 3.2k 行；最大文件是 `/styleguide`（505 行，展示页可接受）与用户列表（480 行）。

## 2. 发现的问题

### P0 · 会误导使用者（3 项）

1. **`.env.example` 是空头配置**：`VITE_API_MODE`、`VITE_API_BASE_URL` 全仓库没有任何代码读取（只有 `import.meta.env.DEV` 在用），注释还写「M2 起接入」。使用者照着配不会发生任何事。
2. **README 状态停在 M4**：开头仍写「M4 用户管理 CRUD 就绪」，而下方表格 M5、M6 已 ✅，自相矛盾。
3. **README 截图过期**：`dashboard-dark.jpg` 取自 12-12（M1.8 的 CSS 柱状图），M6.4 已换成手写 SVG 折线图。登录页截图未受 M6 影响。

### P1 · 质量门禁缺口（6 项）

4. **CI 不跑 `format:check`**：本地全绿，但协作者绕过 lint-staged（如网页端提交）的格式漂移不会被发现。
5. **覆盖率门禁只写在文档里**：ROADMAP 要求 `lib/`、`api/`、`features/auth` 行覆盖 ≥ 80%，但项目没有 `@vitest/coverage-v8`、没有 `test:coverage` 脚本、没有阈值、CI 也不算。
6. **`shadcn` CLI 在生产依赖里**：它是脚手架命令，代码零引用，应放 `devDependencies`，否则使用者 `pnpm install` 会多装一套 CLI。
7. **包元信息不全**：缺 `engines.node`、`repository`、`homepage`、`keywords`，也没有 `.nvmrc`。CI 固定 Node 22，但本地用 Node 18 的人会拿到难懂的构建错误。
8. **默认 registry 无法审计**：`pnpm audit` 在当前 npmmirror 配置下直接报 `AUDIT_ENDPOINT_NOT_EXISTS`；CI 也没跑审计，等于安全门禁不存在。
9. **GitHub 仓库元信息为空**：无 description、无 topics、无 homepage，搜索结果里只显示默认的 "Contribute to…"，对开源项目是硬伤。

### P2 · 文档漂移与技术债（6 项）

10. **ROADMAP 口径过期**：§7 仍写「ESLint 零 warning」「首屏 ≤ 300KB」「导入顺序为 error」（实际是 oxlint，且未启用 import 排序规则）；§9 延后项里标「M6」的标签栏、固定头部并未做，M6 已收尾但表没结账；§10 仍叫「下一步（M0 第一批改动）」，对读者已是死内容。
11. **构建配置注释过期**：`vite.config.ts` 注释写「gzip 178 kB」，实际 183.72；`chunkSizeWarningLimit: 600` 距主包 583.67 只剩 16 kB，M7 再加依赖就会触发警告。
12. **`recent-pages.ts` 绕过 `safeStorage`**：直接读 `window.localStorage`（有 try/catch，功能正确），与「所有存储走安全封装」的约定不一致。
13. **eslint 注释混用**：`data-table.tsx:28` 的 `// eslint-disable-next-line @typescript-eslint/no-unused-vars` 在 oxlint 项目里风格错位，规则名也是 ESLint 命名空间。
14. **关键防御逻辑无测试**：`lib/storage.ts`（隐私模式/配额满降级）是防白屏的核心，却没有单测；`app/error-boundary.tsx`（500 页）、`hooks/use-media-query.ts`、`settings-drawer` 同样无直接测试。
15. **依赖大版本待评估**：`@tanstack/react-table` 已到 9.x，`DataTable` 封装层需要一次专门升级评估（不是缺陷，是决策项）。

### P3 · 已知边界（不算缺陷，但要知道）

16. 可访问性仍有 4 个已知缺口（表格横向滚动键盘不可达、图表无等价数据表、无高对比主题、`muted-foreground` 约 4.6:1），已记录在 `docs/A11Y.md` §3。
17. `index.html` 缺 `theme-color` 与 OG 标签，演示站分享出去没有卡片。
18. 会话 token 存 localStorage，是 SPA 骨架的通行做法，但生产接入时要注意 XSS 面；需要更高安全等级可换 httpOnly Cookie + CSRF。
19. 移动端只做过 884px 逻辑验证，没在真机跑过；Lighthouse/axe 未实跑（无头视口 0 宽，分数不可信）。

## 3. 建议修复批次

### 批次 A：文档与配置对齐（低风险，约 8 个文件）

| 文件                 | 改什么                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `README.md`          | 状态句改成 M6 完成；截图重拍；补「运行要求（Node 22 / pnpm 8.8）」与「如何接后端（改 `src/api/*`，mock 开关在哪）」两节 |
| `.env.example`       | 要么删掉两个没人读的变量，要么真正接进 `api/http.ts`；二选一，不能留空头                                                |
| `package.json`       | 补 `engines`、`repository`、`homepage`、`keywords`；`shadcn` 移到 devDependencies                                       |
| `.nvmrc`             | 写 `22`                                                                                                                 |
| `vite.config.ts`     | 注释改成 184 kB；阈值提到 650 或写明「超了就拆 vendor」                                                                 |
| `docs/ROADMAP.md`    | §7 改 oxlint / 230 kB / 覆盖口径；§9 给 M6 项结账；§10 改成 M7 待办                                                     |
| `docs/screenshots/*` | 重拍工作台（暗/亮各一张，含新折线图）                                                                                   |
| GitHub 仓库设置      | 填 description、topics（react, admin, shadcn-ui, tailwindcss, typescript）、homepage                                    |

### 批次 B：门禁补齐（3 个文件）

| 文件                                | 改什么                                                                           |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`          | 加 `pnpm format:check`；加 npm registry 的 `pnpm audit --prod`；加 coverage 步骤 |
| `package.json` + `vitest.config.ts` | 装 `@vitest/coverage-v8`，加 `test:coverage`，对 `lib/`、`api/` 设 80% 阈值      |
| `src/lib/recent-pages.ts`           | 改用 `safeStorage`，与其它存储统一                                               |

### 批次 C：测试补强（2 个新文件）

| 文件                              | 补什么                                                          |
| --------------------------------- | --------------------------------------------------------------- |
| `src/lib/storage.test.ts`         | localStorage 读写抛异常时回落内存；`getItem` 缺失返回 null      |
| `src/app/error-boundary.test.tsx` | 404 路由错误 → 404 页；普通异常 → 500 页；生产环境不泄露 detail |

## 4. 这次没覆盖的

- Lighthouse / axe 自动扫描（环境只有无头浏览器，视口 0，分数不可信）
- 真机移动端与 Safari/Firefox 兼容性
- 真实后端联调（当前全是内存 Mock）
- 依赖许可证清单（Apache-2.0 项目对外分发前建议跑一次 license 汇总）

## 5. 一句话判断

**可以对外说「M6 完成」，但不建议现在就把仓库当「生产级骨架」推给陌生人**——先把批次 A 的文档与配置对齐（半天内），再补批次 B 的门禁，这个项目才配得上 README 里的定位。

## 6. 修复记录（同日）

按批次 A/B/C 处理，并额外补了体检中新发现的缺陷。

| 项                | 处理                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| P0-1 空头环境变量 | 删除 `.env.example` 与 `.gitignore` 例外；README 新增「接入真实后端」一节，讲清 `src/api/*` 才是改造点            |
| P0-2 README 状态  | 改为「M6 体验层完成」，补运行要求（Node ≥22 / pnpm ≥8.8 / `.nvmrc`）                                              |
| P0-3 截图过期     | 用无头 Edge 以 1440×900 重拍工作台与登录页，工作台已含 M6.4 折线图                                                |
| P1-4 CI 格式      | CI 增加 `pnpm format:check`                                                                                       |
| P1-5 覆盖率门禁   | 装 `@vitest/coverage-v8`，`pnpm test:coverage`；阈值：全局行 80%、`src/lib` 90%、`src/api` 85%，CI 执行并上传报告 |
| P1-6 shadcn CLI   | 从 `dependencies` 移到 `devDependencies`                                                                          |
| P1-7 包元信息     | 补 `engines` / `repository` / `homepage` / `keywords` 与 `.nvmrc`                                                 |
| P1-8 审计         | CI 增加 npm 官方 registry 的 `pnpm audit --prod`                                                                  |
| P1-9 仓库元信息   | GitHub 已填 description 与 topics（react / admin-template / shadcn-ui / tailwindcss / typescript / rbac / vite）  |
| P2-10 文档口径    | ROADMAP §7 改 oxlint/230KB/真实覆盖阈值；§9 给 M6 项结账；§10 改为 M7 待办                                        |
| P2-11 构建注释    | `vite.config.ts` 注释改为实测体积，阈值 600 → 650 并写明「再涨先拆 vendor」                                       |
| P2-12 存储一致性  | `recent-pages.ts` 改用 `safeStorage`                                                                              |
| P2-14 测试盲区    | 新增 `storage.test.ts`（含配额/读取异常降级）与 `error-boundary.test.tsx`（404/500）                              |

**体检中发现并修复的真实缺陷**：`safeStorage.setItem` 在 localStorage 抛异常时写进内存，但 `getItem` 先读 localStorage，读到 `null` 就直接返回，**内存里的值永远读不到**——也就是说“隐私模式下降级”实际只在写入那一刻成立。已改为「localStorage 有值用值，没有值回落内存」，并在写入成功后清掉内存副本；单测覆盖了配额满与读取异常两条路径。

复查结果：`format:check` / `lint` / `typecheck` / `build` 全绿；测试 38 文件 208 例；覆盖率全局行 87.31%，`src/lib` 行 99.36%、`src/api` 行 91.5%，阈值生效。
