# 贡献指南

感谢愿意改这个项目。它不是一次性的 demo，目标是「能长期维护的通用后台骨架」，所以流程比代码量重要。

## 先读什么

| 文档                                     | 内容                                |
| ---------------------------------------- | ----------------------------------- |
| [README](README.md)                      | 定位、能力边界、快速开始            |
| [docs/ROADMAP.md](docs/ROADMAP.md)       | 里程碑、延后项、质量门禁            |
| [docs/CODE_STYLE.md](docs/CODE_STYLE.md) | 命名、目录、组件写法、表格/表单约定 |
| [docs/A11Y.md](docs/A11Y.md)             | 可访问性口径与新组件自查清单        |

## 环境

- Node ≥ 22（仓库带 `.nvmrc`，`nvm use`）
- pnpm ≥ 8.8（`packageManager` 已锁定 8.8.0）
- 推荐 macOS / Linux；Windows 下请用 WSL

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

示例账号：`admin` / `admin123`。数据全在内存 Mock，刷新即重置。

## 开发流程：一次只做一个组件

1. **设计**：在 `docs/design/` 写清范围、交互、边界与验收标准；不确定的方案先讨论，不直接写代码。
2. **开发**：按目录约定落地；`src/components/ui/**` 是 shadcn 生成物，默认不手改，定制走 wrapper 或 CSS 变量。
3. **测试**：交互逻辑补组件测试，纯函数补单测；分支/异常路径优先于快照。
4. **验收**：本地跑完下面四条，再在浏览器里手点一遍关键路径，缺一不可。

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm build
```

## 提交规范

Conventional Commits，subject 用**小写中文**开头，commitlint 会拦不合规的提交：

```text
feat(users): 新增批量停用（M4）
fix(storage): 写入降级后读取回落内存
docs: 对齐 M6 状态与截图
ci: 补格式检查与覆盖率阈值
```

- `type`：feat / fix / docs / style / refactor / perf / test / build / ci / chore
- `scope`：模块名，如 `users`、`layout`、`table`、`a11y`
- 一个提交只做一件事；格式化与逻辑改动分开

## 分支与 PR

1. 从 `main` 切 `feat/xxx`、`fix/xxx`
2. 提交前确保 CI 同款命令全绿
3. 按 PR 模板填写：变更内容、影响文件、验证方式、截图（涉及 UI 时）
4. CI 通过 + 至少一次自查后合并；合并方式用 squash

## 新增一个页面

1. `src/features/<domain>/pages/` 建页面，页面只组合组件，不直接写请求
2. `src/app/lazy-pages.tsx` 注册懒加载，`src/app/router.tsx` 加路由并写 `handle.title`
3. `src/components/layout/nav-config.ts` 加入口与 `permission` 码
4. `src/api/mock/menu-db.ts` 给角色补菜单权限，否则侧边栏看不到
5. 补路由/交互测试，`/styleguide` 有可复用示例就先抄

## 接入真实后端

页面不直接碰 Mock：替换 `src/api/*` 里的函数体即可，字段契约以 `src/api/types.ts` 为准；401 交给 `rethrowWithSessionCleanup` 清会话。详见 README 的「接入真实后端」。

## 报告问题

用 Issue 模板，附上：复现步骤、期望与实际、浏览器/系统、控制台报错或截图。安全问题请勿公开提交 Issue，直接联系维护者。
