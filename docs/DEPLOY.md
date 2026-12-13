# 部署

## 在线 Demo

- 地址：https://limengcanyu.github.io/yichen-shadcn-admin/
- 托管：GitHub Pages（项目站点，子路径 `/<repo>/`）
- 流水线：`.github/workflows/deploy.yml`，push `main` 或手动触发
- 数据：内存 Mock，刷新重置；演示账号 `admin` / `admin123`

## 子路径部署要点

项目站点不是部署在域名根路径，三处必须一致，否则会出现白屏或静态资源 404：

| 位置                 | 处理                                                                  |
| -------------------- | --------------------------------------------------------------------- |
| `vite.config.ts`     | `base: process.env.VITE_BASE ?? '/'`，CI 注入 `/yichen-shadcn-admin/` |
| `src/app/router.tsx` | `createBrowserRouter` 的 `basename` 取 `import.meta.env.BASE_URL`     |
| `index.html`         | favicon 用 `%BASE_URL%favicon.svg`，不要写死 `/`                      |

## SPA 回退

GitHub Pages 没有 rewrite 规则。构建后把 `index.html` 复制成 `404.html`，直接访问 `/system/users` 这类深链接时由 404 页加载 SPA，再由路由器渲染目标页面。

## 首次启用 Pages

1. 仓库 Settings → Pages
2. Build and deployment → Source 选 **GitHub Actions**
3. Actions 里跑一次 `Deploy demo`（或 push 一次 `main`）
4. 部署完成后 `https://<user>.github.io/<repo>/` 可访问

## 部署到自有服务器

```bash
VITE_BASE=/admin/ pnpm build
# 把 dist 丢给 Nginx，并配置 history 回退
```

```nginx
location /admin/ {
  alias /var/www/yichen-admin/;
  try_files $uri $uri/ /admin/index.html;
}
```

根路径部署直接 `pnpm build`，`VITE_BASE` 不传即为 `/`。
