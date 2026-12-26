# river-blog-frontend-admin

个人博客的**唯一前端**：Portal 门户（公开阅读）+ Admin 后台（管理员发文/审核/管理）一体，
Vue 3 + TypeScript + Vite + Element Plus + Pinia + Vue Router，接真实接口（经网关同源 `/api/...`）。
旧前端 `river-blog-frontend` 已归档，不再开发（见该仓库 README 顶部标注）。

## 常用命令

```bash
npm install        # 安装依赖（新增 eslint 相关 devDependencies 后需重新执行）
npm run dev        # 本地开发
npm run typecheck  # 类型检查：vue-tsc --noEmit -p tsconfig.app.json
npm run lint       # ESLint（见下方说明，首次需先 npm install）
npm run build      # 生产构建：先跑 typecheck，通过后才 vite build（类型错误会阻断构建）
npm run preview    # 预览生产构建
```

- `vue-tsc` 已在 `devDependencies` 中，`typecheck` 可直接运行，无需额外安装。
- ESLint 为 2026-12-27 新增的最小配置（`eslint.config.mjs`：Vue essential + TypeScript 推荐规则，
  不强制代码风格）；`eslint` / `eslint-plugin-vue` / `@vue/eslint-config-typescript` 已写入
  `devDependencies`，但**尚未安装**，首次运行 `npm run lint` 前必须先 `npm install`。

## 部署要求（nginx SPA fallback）

本项目是 SPA（history 路由），部署侧 nginx 必须配置 SPA fallback，否则刷新或直达
`/admin`、`/article/:id` 等子路径会 404。要求（由部署仓库 `wenstonfy-blog-deploy` 落地，
本仓库只记录要求）：

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

注意：`/api/` 等接口路径应先由各自的 `location` 代理到网关，不要被 SPA fallback 吞掉；
静态资源（`/assets/`）应正常按文件返回并可长缓存，`index.html` 不应长缓存。

## 后台仪表盘

`src/views/dashboard/index.vue` 数据全部来自真实接口：统计卡片/分类占比/按年归档复用
`GET /api/blog/statistics`（与门户统计页同一口径），最新文章/最新评论复用文章、评论分页接口；
单区块失败只影响该区块并可重试。`src/views/system/{user,role,menu}.vue` 为兼容入口，
转发到同名目录下的真实管理页（后端菜单 `component` 两种写法均可）。
