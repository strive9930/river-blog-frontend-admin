<template>
  <header class="portal-header" :class="{ 'is-hero-transparent': heroTransparent }">
    <div class="header-inner">
      <!-- 移动端汉堡菜单 -->
      <div class="mobile-toggle" @click="mobileMenuOpen = !mobileMenuOpen">
        <el-icon :size="22"><component :is="mobileMenuOpen ? 'Close' : 'Menu'" /></el-icon>
      </div>

      <div class="logo" @click="$router.push('/')">
        {{ siteStore.siteName }}
        <span class="logo-subtitle" v-if="siteStore.siteSubtitle">{{ siteStore.siteSubtitle }}</span>
      </div>

      <!-- 桌面端导航 -->
      <el-menu
        :default-active="activeIndex"
        class="nav-menu desktop-nav"
        mode="horizontal"
        :ellipsis="false"
      >
        <template v-for="nav in navList" :key="nav.id">
          <el-sub-menu v-if="nav.children && nav.children.length > 0" :index="nav.id">
            <template #title>
              <el-icon v-if="nav.icon"><component :is="nav.icon" /></el-icon>
              <span>{{ nav.title }}</span>
            </template>
            <el-menu-item
              v-for="child in nav.children"
              :key="child.id"
              :index="child.id"
              @click="handleNavigate(child)"
            >
              <el-icon v-if="child.icon"><component :is="child.icon" /></el-icon>
              {{ child.title }}
            </el-menu-item>
          </el-sub-menu>

          <el-menu-item v-else :index="nav.id" @click="handleNavigate(nav)">
            <el-icon v-if="nav.icon"><component :is="nav.icon" /></el-icon>
            {{ nav.title }}
          </el-menu-item>
        </template>
      </el-menu>

      <!-- 右侧操作区 -->
      <div class="header-actions">
        <!-- 搜索入口：打开 Ctrl/Cmd+K 命令面板 -->
        <button type="button" class="search-trigger" :title="`搜索（${shortcutLabel}）`" @click="emit('open-search')">
          <el-icon :size="15"><Search /></el-icon>
          <span class="search-trigger-text">搜索文章…</span>
          <kbd class="search-trigger-kbd">{{ shortcutLabel }}</kbd>
        </button>

        <!-- RSS 链接 -->
        <a
          v-if="feedUrl"
          :href="feedUrl"
          target="_blank"
          rel="noopener"
          class="rss-link"
          title="RSS 订阅"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19 7.38 20 6.18 20C5 20 4 19 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-3.83A11.73 11.73 0 0 0 4 8.27V4.44m0 7.83a7.73 7.73 0 0 1 7.73 7.73H7.95A3.95 3.95 0 0 0 4 16.05v-3.78z"/></svg>
        </a>

        <!-- Dark Mode 切换 -->
        <el-button class="dark-toggle" circle size="small" :title="isDark ? '切换到浅色模式' : '切换到深色模式'" :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'" @click="toggleTheme">
          <el-icon :size="16"><Moon v-if="!isDark" /><Sunny v-else /></el-icon>
        </el-button>

        <!-- 右侧用户区 -->
        <div class="user-area">
          <el-button v-if="!userStore.token" size="small" round @click="$router.push('/login')">
            登录
          </el-button>

          <el-dropdown v-else trigger="click" @command="handleUserCommand">
            <span class="user-trigger">
              <el-avatar :size="32" :src="userAvatar || undefined" class="user-avatar">
                {{ displayName.charAt(0).toUpperCase() }}
              </el-avatar>
              <span class="user-name" :title="displayName">{{ displayName }}</span>
              <el-icon class="arrow-icon"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled class="dropdown-info">
                  <span style="color:#909399;font-size:12px">{{ userStore.userInfo?.username || '' }}</span>
                </el-dropdown-item>
                <el-dropdown-item command="profile" divided>
                  <el-icon><User /></el-icon> 个人设置
                </el-dropdown-item>
                <el-dropdown-item v-if="isAdmin" command="admin">
                  <el-icon><Monitor /></el-icon> 管理后台
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon> 退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </div>

    <!-- 移动端下拉菜单 -->
    <transition name="slide-down">
      <div v-show="mobileMenuOpen" class="mobile-nav-dropdown">
        <template v-for="nav in navList" :key="nav.id">
          <div class="mobile-nav-item" @click="handleNavigate(nav); mobileMenuOpen = false">
            <el-icon v-if="nav.icon"><component :is="nav.icon" /></el-icon>
            <span>{{ nav.title }}</span>
          </div>
          <div
            v-for="child in (nav.children || [])"
            :key="child.id"
            class="mobile-nav-item mobile-nav-child"
            @click="handleNavigate(child); mobileMenuOpen = false"
          >
            <span>{{ child.title }}</span>
          </div>
        </template>
      </div>
    </transition>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ArrowDown, Monitor, SwitchButton, Search, Moon, Sunny, User } from '@element-plus/icons-vue';
import { getPublicNavigations } from '@/api/portal';
import { useUserStore } from '@/store/modules/user';
import { useSiteStore } from '@/store/modules/site';
import { isDark, toggleTheme } from './theme';

const emit = defineEmits<{ (e: 'open-search'): void }>();

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const siteStore = useSiteStore();

// 首页 Hero 顶部透明导航：仅首页且未滚动过 Hero（且移动菜单未展开）时透明叠加，
// 滚动后/其他页面/展开移动菜单时恢复实底，保证可读性。
const scrolledPastHero = ref(false);
const updateHeroScroll = () => {
  scrolledPastHero.value = window.scrollY > Math.max(window.innerHeight - 140, 320);
};
const heroTransparent = computed(
  () => route.path === '/' && !scrolledPastHero.value && !mobileMenuOpen.value,
);
watch(() => route.path, () => updateHeroScroll());

const navList = ref<any[]>([]);
const activeIndex = ref('');
const mobileMenuOpen = ref(false);

const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K';

// RSS Feed URL — 可通过站点配置的 socialLinks 中包含 RSS 平台来设置
const feedUrl = computed(() => {
  const rss = siteStore.socialLinks?.find((l: any) =>
    l.platform === 'RSS' || l.platform === 'Feed'
  );
  return rss?.url || '/api/blog/seo/rss';
});

// 深色模式状态见 ./theme（门户作用域，首次跟随系统，手动切换后持久化）

const isAdmin = computed(() =>
  userStore.roles?.some((r: string) => r.toLowerCase() === 'admin')
);

const displayName = computed(() =>
  userStore.userInfo?.realName || userStore.userInfo?.username || '用户'
);

const userAvatar = computed(() => userStore.userInfo?.avatar || '');

// 统计归档 / 标签墙为二期固定入口：后台导航未配置时前端补齐，已配置则不重复添加
// 三期入口（鱼塘/里程碑/相册/设备）归入「探索」下拉：后台已有探索菜单则补进其子项，
// 否则前端新建探索下拉；任一入口已在后台导航任意层级配置过则不重复添加。
// 后台导航 linkUrl 归一：补前导斜杠、去尾斜杠、别名映射到规范路由，防菜单链接落入 404
const navAliases: Record<string, string> = {
  '/links': '/friend', '/friends': '/friend', '/friend-links': '/friend',
  '/messages': '/wall', '/message': '/wall', '/records': '/record',
  '/shuoshuo': '/record', '/albums': '/album', '/photos': '/album',
  '/milestones': '/milestone', '/fish-pond': '/fishpond',
  '/equipment': '/page/equipment', '/devices': '/page/equipment',
  '/archive': '/archives', '/tag': '/tags', '/about-me': '/about',
};
const normalizeLink = (url: unknown): string => {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  let path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return navAliases[path] || path;
};
const normalizeNavTree = (list: any[]): any[] =>
  (Array.isArray(list) ? list : []).map((nav) => ({
    ...nav,
    linkUrl: normalizeLink(nav?.linkUrl),
    children: Array.isArray(nav?.children) ? normalizeNavTree(nav.children) : nav?.children,
  }));

const ensurePortalEntries = (list: any[]): any[] => {
  const result = normalizeNavTree(list);
  const hasLink = (path: string) =>
    result.some(
      (nav) =>
        nav.linkUrl === path ||
        (nav.children || []).some((child: any) => child.linkUrl === path),
    );
  if (!hasLink('/archives')) {
    result.push({ id: 'portal-archives', title: '归档', linkUrl: '/archives', icon: 'Calendar' });
  }
  if (!hasLink('/tags')) {
    result.push({ id: 'portal-tags', title: '标签', linkUrl: '/tags', icon: 'PriceTag' });
  }
  const exploreEntries = [
    { id: 'portal-fishpond', title: '鱼塘', linkUrl: '/fishpond', icon: 'Connection' },
    { id: 'portal-milestone', title: '里程碑', linkUrl: '/milestone', icon: 'Flag' },
    { id: 'portal-album', title: '相册', linkUrl: '/album', icon: 'Picture' },
    { id: 'portal-equipment', title: '设备', linkUrl: '/page/equipment', icon: 'Monitor' },
  ].filter((entry) => !hasLink(entry.linkUrl));
  if (exploreEntries.length > 0) {
    const exploreNav = result.find(
      (nav) => typeof nav.title === 'string' && nav.title.includes('探索'),
    );
    if (exploreNav) {
      exploreNav.children = [...(exploreNav.children || []), ...exploreEntries];
    } else {
      result.push({ id: 'portal-explore', title: '探索', icon: 'Compass', children: exploreEntries });
    }
  }
  return result;
};

onMounted(async () => {
  updateHeroScroll();
  window.addEventListener('scroll', updateHeroScroll, { passive: true });
  window.addEventListener('resize', updateHeroScroll, { passive: true });
  try {
    const res = await getPublicNavigations();
    navList.value = ensurePortalEntries(res.data);
  } catch {
    console.error('获取导航失败');
    navList.value = ensurePortalEntries([]);
  }
});

onUnmounted(() => {
  window.removeEventListener('scroll', updateHeroScroll);
  window.removeEventListener('resize', updateHeroScroll);
});

const handleNavigate = (nav: any) => {
  // 下拉父项（如「探索」）无 linkUrl：移动端点父项不跳转，只展开其子项列表
  const link = normalizeLink(nav?.linkUrl);
  if (!link) return;
  if (/^https?:\/\//i.test(link) || nav.target === '_blank') {
    window.open(link, nav.target);
    return;
  }
  router.push(link);
};

const handleUserCommand = (cmd: string) => {
  if (cmd === 'profile') {
    router.push('/admin/profile');
  } else if (cmd === 'admin') {
    router.push('/admin/dashboard');
  } else if (cmd === 'logout') {
    localStorage.removeItem('token');
    userStore.resetToken();
    router.push('/');
  }
};
</script>

<style scoped>
.portal-header {
  height: 60px;
  background-color: var(--portal-header-bg, #fff);
  border-bottom: 1px solid var(--portal-border, #eaecef);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 1px 3px rgba(18, 18, 18, 0.1);
  transition: background-color .3s ease, border-color .3s ease, box-shadow .3s ease, color .3s ease;
}
/* 首页 Hero 顶部：透明叠加在星空图上，文字转白；滚动过 Hero 后恢复上方实底 */
.portal-header.is-hero-transparent {
  background-color: transparent;
  border-bottom-color: transparent;
  box-shadow: none;
  color: #fff;
}
.portal-header.is-hero-transparent .logo,
.portal-header.is-hero-transparent .logo-subtitle,
.portal-header.is-hero-transparent .mobile-toggle,
.portal-header.is-hero-transparent .user-name { color: #fff; }
.portal-header.is-hero-transparent .logo-subtitle { color: rgba(226, 238, 255, .82); }
.portal-header.is-hero-transparent .desktop-nav :deep(.el-menu-item),
.portal-header.is-hero-transparent .desktop-nav :deep(.el-sub-menu__title) { color: rgba(255,255,255,.92) !important; }
.portal-header.is-hero-transparent .desktop-nav :deep(.el-menu-item:hover),
.portal-header.is-hero-transparent .desktop-nav :deep(.el-sub-menu__title:hover) { background: rgba(255,255,255,.14) !important; color: #fff !important; }
.portal-header.is-hero-transparent .desktop-nav :deep(.el-menu-item.is-active) { color: #7dd3fc !important; }
.portal-header.is-hero-transparent .search-trigger {
  background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.38); color: rgba(255,255,255,.9);
  backdrop-filter: blur(8px);
}
.portal-header.is-hero-transparent .search-trigger-kbd {
  background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.38); color: #fff;
}
.portal-header.is-hero-transparent .dark-toggle {
  background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.38); color: #fff;
}
.portal-header.is-hero-transparent .user-trigger:hover,
.portal-header.is-hero-transparent .mobile-toggle:hover { background: rgba(255,255,255,.14); }
.header-inner {
  box-sizing: border-box;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
}

/* 移动端切换按钮 — 默认隐藏 */
.mobile-toggle {
  display: none;
  cursor: pointer;
  color: var(--portal-text-secondary, #4e5969);
  padding: 4px;
  margin-right: 8px;
  border-radius: 4px;
  transition: background .2s;
}
.mobile-toggle:hover { background: var(--portal-hover, #f0f2f5); }

.logo {
  font-size: 21px;
  font-weight: bold;
  color: var(--portal-text, #2c3e50);
  cursor: pointer;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 34vw;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.logo-subtitle {
  font-size: 12px;
  font-weight: 400;
  color: var(--portal-text-muted, #8a919f);
  white-space: nowrap;
}

/* 桌面导航 */
.desktop-nav {
  flex: 1 1 auto;
  min-width: 0;
  border-bottom: none !important;
  background: transparent;
}
/* 菜单项默认左右 20px padding 是导航挤压主因，收敛并允许收缩 */
.desktop-nav :deep(.el-menu-item),
.desktop-nav :deep(.el-sub-menu__title) {
  padding: 0 13px;
  font-size: 14.5px;
}

/* 右侧操作区 */
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  flex: 0 1 auto;
  min-width: 0;
}

/* 搜索入口（命令面板触发器） */
.search-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  width: clamp(118px, 13vw, 176px);
  flex: 0 1 auto;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--portal-border, #dcdfe6);
  border-radius: 16px;
  background: var(--portal-surface-muted, #f4f5f5);
  color: var(--portal-text-muted, #8a919f);
  font-size: 13px;
  cursor: pointer;
  transition: border-color .2s, background-color .25s ease, color .25s ease;
}
.search-trigger:hover { border-color: var(--portal-accent, #1e80ff); }
.search-trigger-text { flex: 1; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.search-trigger-kbd {
  font-family: inherit;
  font-size: 11px;
  line-height: 1;
  padding: 2px 5px;
  border: 1px solid var(--portal-border, #dcdfe6);
  border-radius: 4px;
  background: var(--portal-surface, #fff);
}

/* RSS 链接 */
.rss-link {
  display: flex;
  align-items: center;
  color: #f59e0b;
  transition: color .2s, transform .2s;
  padding: 4px;
  border-radius: 4px;
}
.rss-link:hover { color: #d97706; transform: scale(1.1); }

/* 用户区 */
.user-area { flex-shrink: 0; }
.user-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 20px;
  transition: background 0.2s;
}
.user-trigger:hover { background: var(--portal-hover, #f0f2f5); }
.user-avatar { flex-shrink: 0; }
.user-name {
  font-size: 14px;
  color: var(--portal-text, #303133);
  max-width: clamp(44px, 7vw, 84px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.arrow-icon { font-size: 12px; color: #909399; }
.dropdown-info { cursor: default !important; }

/* 移动端下拉导航 */
.mobile-nav-dropdown {
  display: none;
  background: var(--portal-header-bg, #fff);
  border-top: 1px solid var(--portal-border, #f0f0f0);
  box-shadow: 0 4px 12px rgba(0,0,0,.08);
  padding: 8px 0;
}
.mobile-nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  font-size: 15px;
  color: var(--portal-text, #1d2129);
  cursor: pointer;
  transition: background .15s;
}
.mobile-nav-item:hover { background: var(--portal-hover, #f4f5f5); color: var(--portal-accent, #1e80ff); }
.mobile-nav-child {
  padding-left: 48px;
  font-size: 14px;
  color: var(--portal-text-secondary, #4e5969);
}

/* 下拉过渡动画 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all .25s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* ========== 响应式（分级收敛，避免导航挤压）========== */
@media (max-width: 1280px) {
  .logo-subtitle { display: none; }
  .desktop-nav :deep(.el-menu-item),
  .desktop-nav :deep(.el-sub-menu__title) { padding: 0 10px; }
}
@media (max-width: 1150px) {
  .desktop-nav :deep(.el-menu-item),
  .desktop-nav :deep(.el-sub-menu__title) { padding: 0 8px; font-size: 14px; }
  /* 搜索框收成圆形图标按钮，把横向空间还给菜单 */
  .search-trigger { width: 32px; padding: 0; justify-content: center; border-radius: 50%; }
  .search-trigger-text, .search-trigger-kbd { display: none; }
}
@media (max-width: 1024px) {
  .desktop-nav { display: none !important; }
  .search-trigger { width: 150px; padding: 0 10px; justify-content: flex-start; border-radius: 16px; }
  .search-trigger-text { display: block; }
  .logo { font-size: 18px; max-width: 44vw; }
  .mobile-toggle { display: flex; flex: 0 0 auto; }
  .mobile-nav-dropdown { display: block; }
}
@media (max-width: 600px) {
  .search-trigger { width: 32px; padding: 0; justify-content: center; border-radius: 50%; }
  .search-trigger-text { display: none; }
  .header-inner { padding: 0 12px; gap: 6px; }
  .logo { font-size: 16px; max-width: 46vw; }
  .user-name { max-width: 52px; }
}
@media (max-width: 420px) {
  .rss-link { display: none; }
  .user-name, .arrow-icon { display: none; }
  .user-trigger { padding: 4px; }
}
@media (prefers-reduced-motion: reduce) {
  .slide-down-enter-active, .slide-down-leave-active,
  .portal-header, .mobile-toggle, .search-trigger, .rss-link, .user-trigger { transition: none; }
}
</style>
