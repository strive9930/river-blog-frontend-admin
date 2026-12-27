import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';
import PortalLayout from '@/views/portal/layout/index.vue';

export const constantRoutes: Array<RouteRecordRaw> = [
  // ==========================================
  // 🌟 前台 Portal (公开访问)
  // ==========================================
  {
    path: '/',
    component: PortalLayout,
    children: [
      {
        path: '',
        name: 'Home',
        component: () => import('@/views/portal/home/index.vue'),
        meta: { title: '首页', description: 'RiverLi.Blog — 专注 .NET 微服务与 Vue 3 前端生态，记录全栈开发实践与技术思考。' }
      },
      {
        path: 'article/:id',
        name: 'ArticleDetail',
        component: () => import('@/views/portal/article/index.vue'),
        // 文章加载后由文章页用文章标题/摘要/封面覆盖（见 article/index.vue 的 setSeo）
        meta: { title: '文章详情', description: 'RiverLi.Blog 文章详情' }
      },
      {
        path: 'search',
        name: 'Search',
        component: () => import('@/views/portal/search/index.vue'),
        meta: { title: '搜索', description: '在 RiverLi.Blog 中搜索文章与动态。' }
      },
      {
        path: 'archives',
        name: 'Archives',
        component: () => import('@/views/portal/archives/index.vue'),
        meta: { title: '统计与归档', description: 'RiverLi.Blog 站点统计、分类占比与按年归档的文章时间线。' }
      },
      {
        path: 'tags',
        name: 'Tags',
        // 注：tags 目录创建审批未通过，暂放 portal/tags.vue，后续可移入 tags/index.vue 并改此引用
        component: () => import('@/views/portal/tags.vue'),
        meta: { title: '标签墙', description: 'RiverLi.Blog 全部标签云，点击标签浏览对应文章。' }
      },
      {
        path: 'friend',
        name: 'Links',
        component: () => import('@/views/portal/links/index.vue'),
        meta: { title: '友情链接', description: 'RiverLi.Blog 的友情链接。' }
      },
      {
        path: 'wall',
        name: 'MessageWall',
        component: () => import('@/views/portal/wall/index.vue'),
        meta: { title: '留言墙', description: '在 RiverLi.Blog 留言墙留下你的足迹。' }
      },
      {
        path: 'record',
        name: 'Records',
        component: () => import('@/views/portal/record/index.vue'),
        meta: { title: '说说', description: 'RiverLi.Blog 的日常动态与闪念记录。' }
      },
      {
        path: 'about',
        name: 'About',
        component: () => import('@/views/portal/about/index.vue'),
        meta: { title: '关于我', description: '关于 RiverLi.Blog 作者：全栈工程师，专注 .NET 微服务与 Vue 3 前端生态。' }
      },
      // === 三期：鱼塘 / 里程碑 / 静态页 / 相册 ===
      // 注：新页面暂放 portal/*.vue 平铺（与 tags.vue 先例一致，避免新建目录）
      {
        path: 'fishpond',
        name: 'Fishpond',
        component: () => import('@/views/portal/fishpond.vue'),
        meta: { title: '鱼塘', description: 'RiverLi.Blog 鱼塘：聚合订阅友站的最新文章。' }
      },
      {
        path: 'milestone',
        name: 'Milestone',
        component: () => import('@/views/portal/milestone.vue'),
        meta: { title: '里程碑', description: 'RiverLi.Blog 里程碑：站点与作者的重要节点时间轴。' }
      },
      {
        path: 'page/:slug',
        name: 'StaticPage',
        component: () => import('@/views/portal/static-page.vue'),
        // 标题/描述加载后由静态页用后台配置覆盖（见 static-page.vue 的 setSeo），如 /page/equipment
        meta: { title: '页面', description: 'RiverLi.Blog 静态页面。' }
      },
      {
        path: 'album',
        name: 'Album',
        component: () => import('@/views/portal/album.vue'),
        meta: { title: '相册', description: 'RiverLi.Blog 相册：用照片记录生活与远方。' }
      },
      {
        path: 'album/:id',
        name: 'AlbumDetail',
        component: () => import('@/views/portal/album-detail.vue'),
        // 标题/描述/封面加载后由相册详情页覆盖（见 album-detail.vue 的 setSeo）
        meta: { title: '相册详情', description: 'RiverLi.Blog 相册照片。' }
      }
    ]
  },

  // ==========================================
  // 🛡️ 后台 Admin (需登录)
  // ==========================================
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { hidden: true }
  },
  {
    path: '/admin',
    name: 'Layout', // permission.ts 全靠它来挂载子菜单！
    component: Layout,
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '仪表盘', icon: 'Odometer' }
      },
      {
        // 个人设置（头像上传）：静态路由，任何已登录用户可达，不依赖动态菜单分配
        path: 'profile',
        name: 'ProfileSettings',
        component: () => import('@/views/system/profile/index.vue'),
        meta: { title: '个人设置', icon: 'User' }
      }
    ]
  },
  // ==========================================
  // 🔗 门户别名/旧链接重定向（防探索子项、外部深链落入 404）
  // ==========================================
  { path: '/explore', redirect: '/fishpond' },
  { path: '/links', redirect: '/friend' },
  { path: '/friends', redirect: '/friend' },
  { path: '/friend-links', redirect: '/friend' },
  { path: '/messages', redirect: '/wall' },
  { path: '/message', redirect: '/wall' },
  { path: '/records', redirect: '/record' },
  { path: '/shuoshuo', redirect: '/record' },
  { path: '/moments', redirect: '/record' },
  { path: '/albums', redirect: '/album' },
  { path: '/photos', redirect: '/album' },
  { path: '/gallery', redirect: '/album' },
  { path: '/milestones', redirect: '/milestone' },
  { path: '/timeline', redirect: '/milestone' },
  { path: '/fish-pond', redirect: '/fishpond' },
  { path: '/equipment', redirect: '/page/equipment' },
  { path: '/devices', redirect: '/page/equipment' },
  { path: '/archive', redirect: '/archives' },
  { path: '/tag', redirect: '/tags' },
  { path: '/about-me', redirect: '/about' },
  { path: '/articles', redirect: '/' },
  { path: '/blog', redirect: '/' },
  { path: '/categories', redirect: '/archives' },
  { path: '/category', redirect: '/archives' },
  {
    path: '/category/:id',
    redirect: (to) => ({ path: '/', query: { categoryId: String(to.params.id) } }),
  },
  {
    path: '/tag/:id',
    redirect: (to) => ({ path: '/', query: { tagId: String(to.params.id) } }),
  },
  {
    path: '/tags/:id',
    redirect: (to) => ({ path: '/', query: { tagId: String(to.params.id) } }),
  },
  {
    path: '/static/:slug',
    redirect: (to) => ({ path: `/page/${String(to.params.slug)}` }),
  },
  {
    path: '/post/:id',
    redirect: (to) => ({ path: `/article/${String(to.params.id)}` }),
  },
  {
    path: '/posts/:id',
    redirect: (to) => ({ path: `/article/${String(to.params.id)}` }),
  },
  {
    path: '/404',
    name: '404', 
    component: () => import('@/views/error/404.vue'),
    meta: { hidden: true }
  },
  {
    path: '/redirect/:path(.*)',
    name: 'Redirect',
    component: () => import('@/views/redirect/index.vue'),
    meta: { hidden: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/404.vue'),
    meta: { hidden: true }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes: constantRoutes
});

export default router;