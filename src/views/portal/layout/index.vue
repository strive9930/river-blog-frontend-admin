<template>
  <div class="portal-wrapper" :class="{ 'portal-dark': isDark }">
    <PortalHeader @open-search="paletteRef?.open()" />
    <SearchPalette ref="paletteRef" />

    <main class="portal-main" :class="{ 'is-home': isHome }">
      <router-view v-slot="{ Component }">
        <transition name="fade-transform" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 页脚趴边动物：原创 SVG 装饰，异步懒加载（见 FooterAnimals.vue） -->
    <FooterAnimals />

    <footer class="portal-footer">
      <div class="footer-inner">
        <!-- 运行时间 + ICP备案号 -->
        <div class="footer-meta" v-if="siteStore.runtimeDays > 0 || siteStore.icpNumber">
          <span v-if="siteStore.runtimeDays > 0" class="footer-item runtime">
            🕐 站点已运行 <strong>{{ siteStore.runtimeDays }}</strong> 天
          </span>
          <span v-if="siteStore.runtimeDays > 0 && siteStore.icpNumber" class="footer-divider">·</span>
          <a
            v-if="siteStore.icpNumber"
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener"
            class="footer-item icp"
          >
            {{ siteStore.icpNumber }}
          </a>
        </div>

        <!-- 赞助商 -->
        <div class="footer-meta" v-if="siteStore.sponsorName">
          <a :href="siteStore.sponsorUrl || '#'" target="_blank" rel="noopener" class="footer-item sponsor">
            💎 {{ siteStore.sponsorName }} - 本站服务器赞助商
          </a>
        </div>

        <!-- ThriveX 品牌 -->
        <div class="footer-meta" v-if="siteStore.thrivexBranding">
          <span class="footer-item">
            基于开源项目 <a href="https://github.com/Liuyuyang007/ThriveX" target="_blank" rel="noopener">ThriveX</a> 构建
          </span>
        </div>

        <!-- 社交链接 -->
        <div class="footer-social" v-if="siteStore.socialLinks.length > 0">
          <a
            v-for="link in siteStore.socialLinks"
            :key="link.platform"
            :href="link.url"
            target="_blank"
            rel="noopener"
            :title="link.platform"
            class="social-icon"
          >
            <svg v-if="link.platform === 'GitHub'" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
            <svg v-else-if="link.platform === 'RSS' || link.platform === 'Feed'" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19 7.38 20 6.18 20C5 20 4 19 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-3.83A11.73 11.73 0 0 0 4 8.27V4.44m0 7.83a7.73 7.73 0 0 1 7.73 7.73H7.95A3.95 3.95 0 0 0 4 16.05v-3.78z"/></svg>
            <span v-else>{{ link.platform }}</span>
          </a>
        </div>

        <p class="footer-copy">© {{ new Date().getFullYear() }} {{ siteStore.siteName }}. All Rights Reserved.</p>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import PortalHeader from './Header.vue';
import SearchPalette from './SearchPalette.vue';
import { isDark, initTheme, disposeTheme } from './theme';
import { useSiteStore } from '@/store/modules/site';

// 趴边动物单独分包、异步加载，不阻塞门户首屏；组件内再以
// IntersectionObserver 接近页脚时才渲染 SVG。
const FooterAnimals = defineAsyncComponent(() => import('./FooterAnimals.vue'));

const siteStore = useSiteStore();
// 首页 Hero 需要真正全宽：首页时 main 取消 1200px 限宽与左右 padding，
// 文章区改由 home 页自带的 .home-content 限宽居中；其他页面保持原容器。
const route = useRoute();
const isHome = computed(() => route.path === '/');
const paletteRef = ref<InstanceType<typeof SearchPalette> | null>(null);

// 同步初始化主题（本地偏好优先，否则跟随系统），避免首屏闪烁；
// 离开门户（进入后台/登录页）时清理标记与监听，深色不外溢。
initTheme();
onUnmounted(disposeTheme);
</script>

<style scoped>
/* 门户主题变量：仅定义在 .portal-wrapper 内，后台/登录页不受影响 */
.portal-wrapper {
  --portal-bg: #f4f5f5;
  --portal-surface: #fff;
  --portal-surface-muted: #f4f5f5;
  --portal-header-bg: #fff;
  --portal-text: #1d2129;
  --portal-text-secondary: #4e5969;
  --portal-text-muted: #8a919f;
  --portal-border: #eaecef;
  --portal-hover: #f0f2f5;
  --portal-accent: #1e80ff;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  overflow-x: clip;
  background-color: var(--portal-bg);
  color: var(--portal-text);
  transition: background-color .25s ease, color .25s ease;
}
.portal-wrapper.portal-dark {
  --portal-bg: #1a1a2e;
  --portal-surface: #252540;
  --portal-surface-muted: #2a2a40;
  --portal-header-bg: #1e1e36;
  --portal-text: #e5e7eb;
  --portal-text-secondary: #9ca3af;
  --portal-text-muted: #6b7280;
  --portal-border: #333350;
  --portal-hover: #2a2a40;
  --portal-accent: #60a5fa;
  /* Element Plus 变量同样只在门户内覆盖（teleport 浮层除外，见下方全局块） */
  --el-bg-color: #252540;
  --el-bg-color-overlay: #252540;
  --el-fill-color-blank: #2a2a40;
  --el-fill-color-light: #2a2a40;
  --el-text-color-primary: #e5e7eb;
  --el-text-color-regular: #d1d5db;
  --el-text-color-secondary: #9ca3af;
  --el-text-color-placeholder: #6b7280;
  --el-border-color: #333350;
  --el-border-color-light: #333350;
  --el-border-color-lighter: #2a2a40;
  --el-menu-bg-color: #1e1e36;
  --el-menu-text-color: #e5e7eb;
  --el-menu-hover-bg-color: #2a2a40;
}
.portal-main {
  flex: 1;
  box-sizing: border-box;
  max-width: 1200px;
  margin: 20px auto;
  width: 100%;
  padding: 0 20px;
}
/* 首页：main 全宽无边距，Hero 以 100% 铺满视口宽（不含滚动条，无 100vw 溢出/白边） */
.portal-main.is-home {
  max-width: none;
  margin: 0 auto;
  padding: 0;
}
.portal-footer {
  text-align: center;
  padding: 24px 0;
  color: var(--portal-text-muted);
  font-size: 14px;
  border-top: 1px solid var(--portal-border);
  /* 上间距由趴边动物条承担（动物头在上、爪子垂过这条 border-top） */
  margin-top: 0;
  transition: border-color .25s ease, color .25s ease;
}
.footer-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.footer-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.footer-item {
  color: var(--portal-text-muted);
  font-size: 13px;
}
.footer-item.icp {
  text-decoration: none;
  transition: color .2s;
}
.footer-item.icp:hover { color: #1e80ff; }
.footer-item.sponsor {
  text-decoration: none;
  color: #f59e0b;
  font-weight: 500;
  transition: color .2s;
}
.footer-item.sponsor:hover { color: #d97706; }
.footer-item strong {
  color: var(--portal-text-secondary);
  font-weight: 600;
}
.footer-divider {
  color: var(--portal-border);
}
.footer-social {
  display: flex;
  gap: 12px;
  align-items: center;
}
.social-icon {
  color: #8a919f;
  transition: color .2s;
  display: flex;
  align-items: center;
}
.social-icon:hover {
  color: var(--portal-text);
}
.footer-copy {
  font-size: 12px;
  color: var(--portal-text-muted); opacity: .75;
  margin: 0;
  margin-top: 4px;
}
.fade-transform-leave-active,
.fade-transform-enter-active {
  transition: all 0.3s;
}
.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}
.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>

<style>
/*
 * 非 scoped：门户深色覆盖。所有选择器都以 .portal-wrapper.portal-dark 为前缀，
 * 只作用于门户子树，不影响后台管理与登录页（旧版 html.dark 全局覆盖已移除）。
 * article/home 等页面内的硬编码颜色靠这里的通用面覆盖；覆盖不到的见交付报告。
 */
.portal-wrapper.portal-dark .el-card { background: var(--portal-surface) !important; border-color: var(--portal-border) !important; color: var(--portal-text); }
.portal-wrapper.portal-dark .el-card .el-card__header { border-bottom-color: var(--portal-border) !important; }
.portal-wrapper.portal-dark .el-input__wrapper,
.portal-wrapper.portal-dark .el-textarea__inner { background: var(--portal-surface-muted) !important; box-shadow: 0 0 0 1px var(--portal-border) inset !important; }
.portal-wrapper.portal-dark .el-input__inner,
.portal-wrapper.portal-dark .el-textarea__inner { color: var(--portal-text) !important; }
.portal-wrapper.portal-dark .el-button:not(.el-button--primary):not(.is-text):not(.is-link) { background: var(--portal-surface-muted); border-color: var(--portal-border); color: var(--portal-text); }
.portal-wrapper.portal-dark .el-pagination button,
.portal-wrapper.portal-dark .el-pagination .el-pager li { background: var(--portal-surface-muted) !important; color: var(--portal-text-secondary) !important; }
.portal-wrapper.portal-dark .el-pagination .el-pager li.is-active { background: var(--portal-accent) !important; color: #fff !important; }
.portal-wrapper.portal-dark .el-empty__description p { color: var(--portal-text-muted); }
.portal-wrapper.portal-dark .el-divider { border-top-color: var(--portal-border); }
.portal-wrapper.portal-dark .article-card, .portal-wrapper.portal-dark .article-detail-container,
.portal-wrapper.portal-dark .result-card, .portal-wrapper.portal-dark .timeline-item,
.portal-wrapper.portal-dark .link-card, .portal-wrapper.portal-dark .about-card,
.portal-wrapper.portal-dark .record-item, .portal-wrapper.portal-dark .adjacent-item,
.portal-wrapper.portal-dark .back-to-top { background: var(--portal-surface) !important; border-color: var(--portal-border) !important; }
.portal-wrapper.portal-dark .card-title, .portal-wrapper.portal-dark .article-title,
.portal-wrapper.portal-dark .title, .portal-wrapper.portal-dark .page-title,
.portal-wrapper.portal-dark .profile-name, .portal-wrapper.portal-dark .stat-num,
.portal-wrapper.portal-dark .about-name, .portal-wrapper.portal-dark .result-title,
.portal-wrapper.portal-dark .search-header h2, .portal-wrapper.portal-dark .year-heading,
.portal-wrapper.portal-dark .comment-widget-name, .portal-wrapper.portal-dark .msg-nickname { color: var(--portal-text) !important; }
.portal-wrapper.portal-dark .card-summary, .portal-wrapper.portal-dark .article-summary,
.portal-wrapper.portal-dark .profile-bio, .portal-wrapper.portal-dark .about-role,
.portal-wrapper.portal-dark .result-summary, .portal-wrapper.portal-dark .stat-lbl,
.portal-wrapper.portal-dark .tl-title, .portal-wrapper.portal-dark .meta-item,
.portal-wrapper.portal-dark .link-desc, .portal-wrapper.portal-dark .link-name,
.portal-wrapper.portal-dark .adj-title, .portal-wrapper.portal-dark .cat-name,
.portal-wrapper.portal-dark .page-desc, .portal-wrapper.portal-dark .search-header p,
.portal-wrapper.portal-dark .record-content, .portal-wrapper.portal-dark .msg-content { color: var(--portal-text-secondary) !important; }
.portal-wrapper.portal-dark .result-meta, .portal-wrapper.portal-dark .record-time,
.portal-wrapper.portal-dark .record-location, .portal-wrapper.portal-dark .msg-time,
.portal-wrapper.portal-dark .widget-meta, .portal-wrapper.portal-dark .tl-date { color: var(--portal-text-muted) !important; }
.portal-wrapper.portal-dark .el-menu { background: var(--portal-header-bg) !important; }
.portal-wrapper.portal-dark .el-menu-item, .portal-wrapper.portal-dark .el-sub-menu__title { color: var(--portal-text) !important; }
.portal-wrapper.portal-dark .el-menu-item:hover, .portal-wrapper.portal-dark .el-sub-menu__title:hover { background: var(--portal-hover) !important; }
.portal-wrapper.portal-dark .article-body { color: #d1d5db; }
.portal-wrapper.portal-dark .back-bar .el-button { color: var(--portal-text-secondary); }
.portal-wrapper.portal-dark .pagination-wrapper { background: transparent; }
.portal-wrapper.portal-dark .timeline { border-color: var(--portal-border); }
.portal-wrapper.portal-dark .widget-list-item { border-bottom-color: var(--portal-surface-muted); }
.portal-wrapper.portal-dark .widget-list-item:hover { background: var(--portal-hover); }
.portal-wrapper.portal-dark .message-editor { background: var(--portal-header-bg) !important; }
.portal-wrapper.portal-dark .message-item { border-bottom-color: var(--portal-surface-muted); }
/* 主题切换的简洁过渡（通用面） */
.portal-wrapper .portal-header, .portal-wrapper .el-card, .portal-wrapper .article-card,
.portal-wrapper .result-card, .portal-wrapper .record-item, .portal-wrapper .link-card,
.portal-wrapper .about-card, .portal-wrapper .adjacent-item {
  transition: background-color .25s ease, border-color .25s ease, color .25s ease;
}
@media (prefers-reduced-motion: reduce) {
  .portal-wrapper, .portal-wrapper .portal-header, .portal-wrapper .portal-footer,
  .portal-wrapper .el-card, .portal-wrapper .article-card, .portal-wrapper .result-card,
  .portal-wrapper .record-item, .portal-wrapper .link-card, .portal-wrapper .about-card,
  .portal-wrapper .adjacent-item, .portal-wrapper .fade-transform-enter-active,
  .portal-wrapper .fade-transform-leave-active { transition: none !important; }
}
/*
 * Element Plus 浮层（用户下拉、子菜单）teleport 到 body，继承不到门户变量，
 * 靠 theme.ts 在门户挂载期间设置的 data-portal-theme 标记单独覆盖；
 * 门户卸载时标记清除，后台/登录页不受影响。
 */
html[data-portal-theme="dark"] body { background: #1a1a2e; }
html[data-portal-theme="dark"] .el-dropdown__popper .el-dropdown-menu,
html[data-portal-theme="dark"] .el-menu--popup { background: #252540 !important; border-color: #333350 !important; }
html[data-portal-theme="dark"] .el-dropdown-menu__item,
html[data-portal-theme="dark"] .el-menu--popup .el-menu-item { color: #e5e7eb !important; }
html[data-portal-theme="dark"] .el-dropdown-menu__item:hover,
html[data-portal-theme="dark"] .el-menu--popup .el-menu-item:hover { background: #2a2a40 !important; }
html[data-portal-theme="dark"] .el-popper__arrow::before { background: #252540 !important; border-color: #333350 !important; }
</style>
