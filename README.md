# yichen-shadcn-admin

易宸 · 基于 **shadcn/ui** 的开源通用管理后台骨架。

一套开箱即用的后台起点：布局、登录鉴权、RBAC 权限、数据表格底座、明暗主题、品牌换色、侧边/顶部两套导航，全部按「能删、能换、能扩」的方式组织，不绑定任何后端。

## 预览

| 工作台                                         | 登录                                     |
| ---------------------------------------------- | ---------------------------------------- |
| ![工作台](docs/screenshots/dashboard-dark.jpg) | ![登录](docs/screenshots/login-dark.jpg) |

截图取自带示例数据的暗色主题；亮色、侧边/顶部两套导航、六档品牌色都在右上角「外观与布局」里切换。

## 状态

**M3 数据表格底座就绪**（DataTable + 搜索 + 排序 + 分页 + 列显隐 + 加载/空/错三态 + 批量选择）（规划见 [docs/ROADMAP.md](docs/ROADMAP.md)，写法约定见 [docs/CODE_STYLE.md](docs/CODE_STYLE.md)）

| 阶段            | 状态   |
| --------------- | ------ |
| M0 骨架         | ✅     |
| M1 布局壳       | ✅     |
| M1.5 视觉层     | ✅     |
| M1.6 外观       | ✅     |
| M1.7 导航布局   | ✅     |
| M1.8 样板页     | ✅     |
| M2 鉴权         | ✅     |
| M3 表格底座     | ✅     |
| M4 用户管理     | 待开始 |
| M5 角色与菜单   | 待开始 |
| M6 仪表盘与体验 | 待开始 |
| M7 开源化       | 待开始 |

## 快速开始

```bash
pnpm install
pnpm dev
```

## 常用命令

| 命令             | 说明                     |
| ---------------- | ------------------------ |
| `pnpm dev`       | 本地开发                 |
| `pnpm build`     | 类型检查 + 生产构建      |
| `pnpm preview`   | 预览构建产物             |
| `pnpm lint`      | oxlint，warning 视为错误 |
| `pnpm typecheck` | `tsc -b`                 |
| `pnpm test`      | Vitest 单测              |
| `pnpm format`    | Prettier 格式化          |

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

基线记录于 M0，M6 会以它为准做包体预算（首屏 gzip ≤ 300KB）。

| 版本 | JS (gzip) | CSS (gzip) | dist 总大小 |
| ---- | --------- | ---------- | ----------- |
| M0   | 82.9 kB   | 6.0 kB     | 384 KB      |
| M1   | 154.2 kB  | 9.3 kB     | 620 KB      |
| M1.5 | 155.7 kB  | 10.5 kB    | 640 KB      |

## 许可

[Apache-2.0](LICENSE)
