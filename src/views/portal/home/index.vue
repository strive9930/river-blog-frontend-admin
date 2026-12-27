<template>
  <div class="home-container">
    <!-- ====== 全屏 Hero：原创星空地球宇航员图，后台可换图/标题/副标题 ======
         突破 portal-main 的 1200px 容器全宽展示，并上移至透明导航之下；
         不改 layout/index.vue，避免与页脚趴边动物改动冲突。 -->
    <section class="home-hero" aria-label="首页主视觉">
      <img
        class="hero-img"
        :src="heroSrc"
        :srcset="heroSrcset"
        sizes="100vw"
        :alt="heroTitleText"
        fetchpriority="high"
        decoding="async"
        @error="onHeroError"
      />
      <div class="hero-overlay" aria-hidden="true" />
      <div class="hero-content">
        <p class="hero-eyebrow">{{ siteStore.authorName }}<span v-if="siteStore.authorTitle"> · {{ siteStore.authorTitle }}</span></p>
        <h1 class="hero-title">{{ heroTitleText }}</h1>
        <p class="hero-subtitle">{{ heroSubtitleText }}</p>
        <div class="hero-actions">
          <button type="button" class="hero-btn hero-btn-primary" @click="scrollToContent">开始阅读</button>
          <button type="button" class="hero-btn hero-btn-ghost" @click="router.push('/about')">关于我</button>
        </div>
      </div>
      <button type="button" class="hero-scroll-hint" aria-label="向下滚动查看文章" @click="scrollToContent">
        <span class="hero-scroll-mouse" aria-hidden="true"><span class="hero-scroll-dot" /></span>
        <span>向下滚动</span>
      </button>
      <!-- 底部波浪过渡到内容区底色（深浅色走门户变量） -->
      <svg class="hero-wave" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true">
        <path class="hero-wave-back" d="M0,64 C240,110 480,18 720,48 C960,78 1200,110 1440,54 L1440,110 L0,110 Z" />
        <path class="hero-wave-front" d="M0,84 C260,44 520,96 780,76 C1040,56 1240,88 1440,72 L1440,110 L0,110 Z" />
      </svg>
    </section>

    <div class="home-content">
    <div ref="contentTopRef" class="home-content-anchor" aria-hidden="true" />
    <el-row :gutter="30" class="home-row">
      <!-- ====== 左侧文章流 ====== -->
      <el-col :xs="24" :sm="24" :md="17" :lg="18" class="home-main-col">
        <div class="filter-status-bar" v-if="queryParams.categoryId || queryParams.tagId">
          <span class="filter-label">当前筛选：</span>
          <el-tag v-if="queryParams.categoryId" closable @close="clearFilter('category')" type="primary">
            {{ currentCategoryName }}
          </el-tag>
          <el-tag v-if="queryParams.tagId" closable @close="clearFilter('tag')" type="success">
            # {{ currentTagName }}
          </el-tag>
          <el-button link type="info" size="small" @click="clearAllFilters">清除全部</el-button>
        </div>

        <div
          ref="articleStreamRef"
          class="article-stream"
          :class="{ 'is-refreshing': loading && articles.length > 0 }"
          :aria-busy="loading"
        >
          <!-- 骨架屏仅首屏无数据时显示；翻页保留旧列表，避免高度塌陷出大片空白 -->
          <template v-if="loading && articles.length === 0">
            <div v-for="n in 6" :key="'skel'+n" class="article-card skeleton-card" :class="n % 2 === 0 ? 'cover-right' : 'cover-left'" aria-hidden="true">
              <div class="card-cover skeleton-cover" />
              <div class="card-body">
                <el-skeleton animated :rows="3" />
              </div>
            </div>
          </template>

          <el-empty v-else-if="!loading && articles.length === 0" description="暂无文章" />

          <template v-else>
          <article
            v-for="(item, index) in articles"
            :key="item.id"
            class="article-card"
            :class="cardSideClass(index)"
            @click="goToDetail(item.id)"
          >
            <div class="card-cover">
              <!-- 大封面斜切卡：后台封面优先，无封面按分类自动生成原创主题封面；原生懒加载 -->
              <img
                class="cover-img"
                :src="coverSrc(item)"
                :alt="item.title || ''"
                loading="lazy"
                decoding="async"
                @error="onCoverError($event, item)"
              />
              <span v-if="isPinned(item, index)" class="pin-badge">置顶</span>
              <span v-if="item.categoryName" class="cover-cat">{{ item.categoryName }}</span>
            </div>

            <div class="card-body">
              <div class="card-main">
                <h2 class="card-title">{{ item.title }}</h2>
                <p class="card-summary">{{ item.summary || '作者很懒，没有写摘要...' }}</p>
              </div>

              <div class="card-footer">
                <div class="footer-left">
                  <span class="footer-item">
                    <el-icon size="14"><Calendar /></el-icon>
                    {{ formatDate(item.createdTime || item.createTime) }}
                  </span>
                  <span v-if="item.categoryName" class="footer-item" @click.stop="handleCategorySelect(item.categoryId, item.categoryName)">
                    <el-icon size="14"><Folder /></el-icon>
                    {{ item.categoryName }}
                  </span>
                </div>
                <div class="footer-right">
                  <span class="stat-badge" title="阅读量">
                    <el-icon size="16"><View /></el-icon>
                    {{ formatCount(item.viewCount || 0) }}
                  </span>
                  <span class="stat-badge" title="评论数">
                    <el-icon size="16"><ChatDotSquare /></el-icon>
                    {{ formatCount(item.commentCount || 0) }}
                  </span>
                </div>
              </div>
            </div>
          </article>
          </template>

          <div class="pagination-wrapper" v-if="total > 0">
            <el-pagination
              v-model:current-page="queryParams.pageIndex"
              :page-size="queryParams.pageSize"
              :total="total"
              :page-sizes="[10, 20, 30]"
              :disabled="loading"
              layout="total, prev, pager, next"
              background
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </el-col>

      <!-- ====== 右侧侧边栏 ====== -->
      <el-col :xs="0" :sm="0" :md="7" :lg="6" class="home-sidebar-col">
        <aside class="home-sidebar">
          <!-- 博主卡片 -->
          <el-card class="sidebar-card profile-card" shadow="hover">
            <div class="profile-avatar">
              <el-avatar :size="64" :src="siteStore.authorAvatar || undefined" class="author-avatar">
                {{ siteStore.authorName.charAt(0).toUpperCase() }}
              </el-avatar>
            </div>
            <h3 class="profile-name">{{ siteStore.authorName }}</h3>
            <p v-if="siteStore.authorTitle" class="profile-title">{{ siteStore.authorTitle }}</p>
            <p v-if="siteStore.authorBio" class="profile-bio">{{ siteStore.authorBio }}</p>
            <div class="profile-stats">
              <div class="stat-box">
                <span class="stat-num">{{ siteArticleTotal || total }}</span>
                <span class="stat-lbl">文章</span>
              </div>
              <div class="stat-divider" />
              <div class="stat-box">
                <span class="stat-num">{{ categories.length }}</span>
                <span class="stat-lbl">分类</span>
              </div>
              <div class="stat-divider" />
              <div class="stat-box">
                <span class="stat-num">{{ tagTotal || tags.length }}</span>
                <span class="stat-lbl">标签</span>
              </div>
            </div>
            <div class="profile-links" v-if="siteStore.socialLinks.length > 0">
              <a
                v-for="link in siteStore.socialLinks"
                :key="link.platform"
                :href="link.url"
                target="_blank"
                class="social-link"
                :title="link.platform"
              >
                <svg v-if="link.platform === 'GitHub'" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
                <svg v-else-if="link.platform === 'RSS' || link.platform === 'Feed'" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19 7.38 20 6.18 20C5 20 4 19 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-3.83A11.73 11.73 0 0 0 4 8.27V4.44m0 7.83a7.73 7.73 0 0 1 7.73 7.73H7.95A3.95 3.95 0 0 0 4 16.05v-3.78z"/></svg>
                <span v-else>{{ link.platform }}</span>
              </a>
            </div>
          </el-card>

          <!-- 分类 -->
          <el-card class="sidebar-card category-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span class="card-header-main"><el-icon><FolderOpened /></el-icon><span>文章分类</span></span>
                <span class="card-header-count" v-if="categories.length > 0">{{ categories.length }} 个</span>
              </div>
            </template>
            <ul class="category-list">
              <li
                v-for="cat in categories"
                :key="cat.id"
                :class="['category-item', { active: queryParams.categoryId === cat.id }]"
                @click="handleCategorySelect(cat.id, cat.name)"
              >
                <span class="cat-name">{{ cat.name }}</span>
                <span class="cat-count" v-if="cat.articleCount != null">{{ cat.articleCount }} 篇</span>
              </li>
            </ul>
          </el-card>

          <!-- 标签云 -->
          <el-card class="sidebar-card tag-card" shadow="hover" v-if="tags.length > 0">
            <template #header>
              <div class="card-header">
                <span class="card-header-main"><el-icon><PriceTag /></el-icon><span>标签云</span></span>
                <span class="card-header-count">{{ tagTotal || tags.length }} 个</span>
              </div>
            </template>
            <div class="tag-cloud">
              <el-tag
                v-for="tag in visibleTags"
                :key="tag.id"
                :effect="queryParams.tagId === tag.id ? 'dark' : 'plain'"
                :type="queryParams.tagId === tag.id ? '' : 'info'"
                class="cloud-tag"
                @click="handleTagSelect(tag.id, tag.name)"
              >
                {{ tag.name }}
              </el-tag>
            </div>
            <button
              v-if="tags.length > TAG_COLLAPSED_COUNT"
              type="button"
              class="tag-toggle"
              :aria-expanded="tagsExpanded"
              @click="tagsExpanded = !tagsExpanded"
            >
              {{ tagsExpanded ? '收起标签' : `展开全部 ${tags.length} 个标签` }}
              <el-icon class="tag-toggle-icon" :class="{ expanded: tagsExpanded }"><ArrowDown /></el-icon>
            </button>
          </el-card>

          <!-- 随机推荐 -->
          <el-card class="sidebar-card random-card" shadow="hover" v-if="randomArticles.length > 0">
            <template #header>
              <div class="card-header"><el-icon><MagicStick /></el-icon><span>随机推荐</span></div>
            </template>
            <ul class="widget-list">
              <li
                v-for="item in randomArticles"
                :key="item.id"
                class="widget-list-item"
                @click="goToDetail(item.id)"
              >
                <span class="widget-title">{{ item.title }}</span>
                <span class="widget-meta">{{ formatDate(item.createdTime || item.createTime) }}</span>
              </li>
            </ul>
          </el-card>

          <!-- 最新评论 -->
          <el-card class="sidebar-card comment-card" shadow="hover" v-if="latestComments.length > 0">
            <template #header>
              <div class="card-header"><el-icon><ChatDotSquare /></el-icon><span>最新评论</span></div>
            </template>
            <ul class="widget-list">
              <li
                v-for="item in latestComments"
                :key="item.id"
                class="widget-list-item comment-item-widget"
                @click="item.articleId && goToDetail(item.articleId)" 
              >
                <div class="comment-widget-header">
                  <el-avatar :size="22" :src="`https://api.dicebear.com/7.x/identicon/svg?seed=${item.nickName}`" class="comment-widget-avatar" />
                  <span class="comment-widget-name">{{ item.nickName }}</span>
                </div>
                <span class="widget-title comment-widget-text">{{ item.content?.slice(0, 50) }}{{ item.content?.length > 50 ? '...' : '' }}</span>
              </li>
            </ul>
          </el-card>

          <!-- 站点信息：仅展示接口/store 能拿到的真实统计，拿不到的行不显示 -->
          <el-card class="sidebar-card site-info-card" shadow="hover" v-if="hasSiteInfo">
            <template #header>
              <div class="card-header"><el-icon><DataAnalysis /></el-icon><span>站点信息</span></div>
            </template>
            <ul class="site-info-list">
              <li v-if="siteArticleTotal > 0">
                <span>文章总数</span><span class="site-info-value">{{ siteArticleTotal }}</span>
              </li>
              <li v-if="categories.length > 0">
                <span>分类数</span><span class="site-info-value">{{ categories.length }}</span>
              </li>
              <li v-if="tagTotal > 0">
                <span>标签数</span><span class="site-info-value">{{ tagTotal }}</span>
              </li>
              <li v-if="commentTotal > 0">
                <span>评论数</span><span class="site-info-value">{{ commentTotal }}</span>
              </li>
              <li v-if="siteStore.runtimeDays > 0">
                <span>运行天数</span><span class="site-info-value">{{ siteStore.runtimeDays }} 天</span>
              </li>
              <li v-if="siteStore.icpNumber">
                <span>备案号</span><span class="site-info-value">{{ siteStore.icpNumber }}</span>
              </li>
            </ul>
          </el-card>
        </aside>
      </el-col>
    </el-row>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalHome' });

import { ref, reactive, onMounted, computed, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Calendar, Folder, FolderOpened, PriceTag, View, ChatDotSquare, MagicStick, DataAnalysis, ArrowDown } from '@element-plus/icons-vue'; 
import { getPublicArticles, getPublicCategories, getPublicTags, getLatestComments, getRandomArticles, getBlogStatistics } from '@/api/portal';
import { useSiteStore } from '@/store/modules/site';

const router = useRouter();
const route = useRoute();
const siteStore = useSiteStore();

const loading = ref(false);
const articles = ref<any[]>([]);
const total = ref(0);
const categories = ref<any[]>([]);
const tags = ref<any[]>([]);
const randomArticles = ref<any[]>([]);
const latestComments = ref<any[]>([]);
const currentCategoryName = ref('');
const currentTagName = ref('');
// 站点信息用：未筛选时的文章总数（筛选后 total 会变，不能拿来当全站统计）
const siteArticleTotal = ref(0);
const tagTotal = ref(0);
const commentTotal = ref(0); 

const articleStreamRef = ref<HTMLElement | null>(null);
const contentTopRef = ref<HTMLElement | null>(null);

// Hero 文案/图片：后台配置优先，空值回退原创默认；自定义图加载失败回退内置图
const heroTitleText = computed(() => siteStore.heroTitle?.trim() || '在星辰与代码之间，记录每一次探索');
const heroSubtitleText = computed(
  () => siteStore.heroSubtitle?.trim() || siteStore.authorBio?.trim() || '专注 .NET 微服务与 Vue 3 前端生态',
);
const heroCustomFailed = ref(false);
watch(() => siteStore.heroImageUrl, () => { heroCustomFailed.value = false; });
const useCustomHero = computed(() => !!siteStore.heroImageUrl?.trim() && !heroCustomFailed.value);
const heroSrc = computed(() => (useCustomHero.value ? siteStore.heroImageUrl : '/hero/hero-astronaut-1280.webp'));
const heroSrcset = computed(() =>
  useCustomHero.value
    ? undefined
    : '/hero/hero-astronaut-768.webp 768w, /hero/hero-astronaut-1280.webp 1280w, /hero/hero-astronaut-1920.webp 1920w',
);
const onHeroError = () => { if (useCustomHero.value) heroCustomFailed.value = true; };
const scrollToContent = () => {
  const el = contentTopRef.value;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 72;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: Math.max(top, 0), behavior: reduced ? 'auto' : 'smooth' });
};

const queryParams = reactive({
  pageIndex: 1,
  // 每页 10 条：旧值 5 条时主列远矮于侧栏，分页下方留大片空白（33 篇共 7 页）
  pageSize: 10,
  categoryId: null as string | null,
  tagId: null as string | null,
});

// 标签云默认只露前 16 个（48 个全展开会把侧栏撑得远高于文章列），点按钮展开/收起；
// 当前筛选的标签即使排在折叠区也要露出来，避免选中态看不见。
const TAG_COLLAPSED_COUNT = 16;
const tagsExpanded = ref(false);
const visibleTags = computed(() => {
  if (tagsExpanded.value || tags.value.length <= TAG_COLLAPSED_COUNT) return tags.value;
  const head = tags.value.slice(0, TAG_COLLAPSED_COUNT);
  const selected = tags.value.find((t: any) => t.id === queryParams.tagId);
  return selected && !head.some((t: any) => t.id === selected.id) ? [...head, selected] : head;
});

const hasSiteInfo = computed(() =>
  siteArticleTotal.value > 0 || categories.value.length > 0 || tagTotal.value > 0
  || siteStore.runtimeDays > 0 || !!siteStore.icpNumber,
);

// 封面：后台 coverUrl 优先；无封面时按分类自动配原创主题封面（public/covers，
// 每类 3 个变体按文章 id 哈希稳定选取），33 篇存量文章无需改库即全部有封面。
const COVER_BY_CATEGORY: Record<string, string> = {
  '后端开发': 'backend', '前端开发': 'frontend', '运维部署': 'ops',
  '博客运营': 'blog', '随笔杂谈': 'essay',
};
const coverVariant = (item: any) => {
  const seed = String(item?.id || item?.title || '');
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (h % 3) + 1;
};
const autoCover = (item: any) =>
  `/covers/${COVER_BY_CATEGORY[item?.categoryName] || 'default'}-${coverVariant(item)}.svg`;
const coverSrc = (item: any) => item?.coverUrl?.trim() || autoCover(item);
// 封面加载失败回退自动主题封面（只回退一次），不留破图、不引发布局抖动
const onCoverError = (e: Event, item: any) => {
  const img = e.target as HTMLImageElement;
  if (img.dataset.fallback) { img.style.display = 'none'; return; }
  img.dataset.fallback = '1';
  img.src = autoCover(item);
};
// 左右交替：按全站序号（含分页偏移）决定封面侧，翻页后交替节奏连续
const cardSideClass = (index: number) =>
  ((queryParams.pageIndex - 1) * queryParams.pageSize + index) % 2 === 0 ? 'cover-left' : 'cover-right';
// 置顶：模型暂无置顶字段，先兼容 isTop/isPinned 字段，并把无筛选时首篇标为置顶
const isPinned = (item: any, index: number) =>
  !!(item?.isTop || item?.isPinned || item?.pinned)
  || (queryParams.pageIndex === 1 && index === 0 && !queryParams.categoryId && !queryParams.tagId);

const fetchArticles = async () => {
  loading.value = true;
  try {
    const res = await getPublicArticles(queryParams);
    articles.value = res.data?.data || res.data || [];
    total.value = res.data?.totalCount || res?.totalCount || 0;
    if (!queryParams.categoryId && !queryParams.tagId) siteArticleTotal.value = total.value; 
  } catch {
    articles.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleCategorySelect = (id: string, name: string) => {
  if (queryParams.categoryId === id) { clearFilter('category'); return; }
  queryParams.categoryId = id;
  currentCategoryName.value = name;
  queryParams.pageIndex = 1;
  fetchArticles();
};

const handleTagSelect = (id: string, name: string) => {
  if (queryParams.tagId === id) { clearFilter('tag'); return; }
  queryParams.tagId = id;
  currentTagName.value = name;
  queryParams.pageIndex = 1;
  fetchArticles();
};

const clearFilter = (type: string) => {
  if (type === 'category') { queryParams.categoryId = null; currentCategoryName.value = ''; }
  if (type === 'tag') { queryParams.tagId = null; currentTagName.value = ''; }
  queryParams.pageIndex = 1;
  fetchArticles();
};

const clearAllFilters = () => { queryParams.categoryId = null; queryParams.tagId = null; currentCategoryName.value = ''; currentTagName.value = ''; queryParams.pageIndex = 1; fetchArticles(); };

// 翻页后滚回列表顶部（避开 60px 粘性顶栏）；数据回来后再滚，避免骨架高度塌陷时位置被钳制
const scrollToListTop = () => {
  const el = articleStreamRef.value;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 76;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: Math.max(top, 0), behavior: reduced ? 'auto' : 'smooth' });
};
const handlePageChange = async () => {
  await fetchArticles();
  await nextTick();
  scrollToListTop();
};
const goToDetail = (id: string) => router.push(`/article/${id}`);
const formatDate = (d: string) => { if (!d) return ''; const dt = new Date(d); return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`; };
const formatCount = (n: number) => { if (n >= 10000) return (n / 10000).toFixed(1) + 'w'; if (n >= 1000) return (n / 1000).toFixed(1) + 'k'; return String(n); };

// 深链筛选：标签墙 / 统计归档页点击后以 ?tagId=&tagName= / ?categoryId=&categoryName= 进入
const applyRouteQuery = () => {
  const q = route.query;
  queryParams.categoryId = typeof q.categoryId === 'string' && q.categoryId ? q.categoryId : null;
  queryParams.tagId = typeof q.tagId === 'string' && q.tagId ? q.tagId : null;
  currentCategoryName.value = typeof q.categoryName === 'string' ? q.categoryName : '';
  currentTagName.value = typeof q.tagName === 'string' ? q.tagName : '';
  queryParams.pageIndex = 1;
};

// 已在首页时再次通过标签/分类深链进入（query 变化）也要刷新列表
watch(
  () => [route.query.categoryId, route.query.tagId],
  () => {
    if (route.path !== '/') return;
    applyRouteQuery();
    fetchArticles();
  },
);

onMounted(async () => {
  applyRouteQuery();
  fetchArticles();
  try {
    // 分类 options 本身不带文章数，用统计接口的分类占比补计数；统计失败不影响分类/标签展示
    const [catRes, tagRes, statsRes] = await Promise.all([
      getPublicCategories().catch(() => null),
      getPublicTags().catch(() => null),
      getBlogStatistics().catch(() => null),
    ]);
    const stats = statsRes?.data?.data || statsRes?.data || null;
    const countById = new Map<string, number>();
    const countByName = new Map<string, number>();
    for (const c of stats?.categories || []) {
      const n = Number(c.articleCount);
      if (!Number.isFinite(n)) continue;
      if (c.categoryId ?? c.id) countById.set(String(c.categoryId ?? c.id), n);
      if (c.name) countByName.set(String(c.name), n);
    }
    const rawCats = catRes?.data?.data || catRes?.data || [];
    categories.value = (Array.isArray(rawCats) ? rawCats : []).map((cat: any) => ({
      ...cat,
      articleCount: cat.articleCount ?? countById.get(String(cat.id)) ?? countByName.get(String(cat.name)) ?? null,
    }));
    // options 拿不到时用统计接口的分类兜底（仍可点击筛选）
    if (categories.value.length === 0 && Array.isArray(stats?.categories)) {
      categories.value = stats.categories.map((c: any) => ({
        id: c.categoryId ?? c.id, name: c.name, articleCount: Number(c.articleCount) || 0,
      })).filter((c: any) => c.id && c.name);
    }
    tags.value = tagRes?.data?.data || tagRes?.data || [];
    // 标签接口为分页拉取，优先用接口返回的总数，拿不到再用已拉取条数
    tagTotal.value = tagRes?.data?.totalCount || tagRes?.totalCount || Number(stats?.tagCount) || tags.value.length;
    if (!siteArticleTotal.value && Number(stats?.articleCount) > 0) siteArticleTotal.value = Number(stats.articleCount);
    if (Number(stats?.commentCount) > 0) commentTotal.value = Number(stats.commentCount);
  } catch { /* */ }
  // 随机推荐 & 最新评论
  try {
    const [randRes, commRes] = await Promise.all([getRandomArticles(4), getLatestComments(4)]);
    randomArticles.value = randRes.data?.data || randRes.data || [];
    latestComments.value = commRes.data?.data || commRes.data || [];
  } catch { /* */ }
});
</script>

<style scoped>
.home-container { width: 100%; }

/* ====== 全屏 Hero（美观优化版）======
   根因回顾：旧版 Hero 在 1200px 容器内用 100vw+负边距突破，
   但 .home-container 的 overflow-x:clip 把它裁回容器宽，左右露出门户底色白边；
   且全局无 border-box，portal-main 实际宽 1240px 进一步偏移。
   现版：layout 首页 main 全宽，Hero width:100% 真铺满（不含滚动条、无溢出），
   文章区 .home-content 自带 1200px 限宽居中，横向裁剪只在全宽 wrapper 层。 */
.home-hero {
  position: relative;
  width: 100%;
  margin-top: -60px; /* 垫到 60px 粘性透明导航之下 */
  margin-bottom: 30px;
  height: 100svh;
  min-height: 600px;
  max-height: 1080px;
  overflow: hidden;
  background: #050b24;
  color: #fff;
  isolation: isolate;
}
.hero-img {
  position: absolute; inset: 0; width: 100%; height: 100%;
  /* 宇航员在原图约 73% 横向位置：桌面完整保留右侧构图，缓慢缩放幅度收敛防裁切 */
  object-fit: cover; object-position: 66% 42%; display: block;
  animation: hero-zoom 30s ease-in-out infinite alternate;
}
@keyframes hero-zoom { from { transform: scale(1); } to { transform: scale(1.03); } }
.hero-overlay {
  position: absolute; inset: 0;
  background:
    linear-gradient(90deg, rgba(3, 8, 28, .66) 0%, rgba(3, 8, 28, .34) 44%, rgba(3, 8, 28, .02) 74%),
    linear-gradient(180deg, rgba(3, 8, 28, .42) 0%, transparent 24%, transparent 64%, rgba(3, 8, 28, .30) 100%);
}
.hero-content {
  position: relative; z-index: 2;
  box-sizing: border-box;
  width: 100%; max-width: 1200px; margin: 0 auto; height: 100%;
  padding: 116px 24px 132px;
  display: flex; flex-direction: column; justify-content: center;
}
.hero-eyebrow {
  margin: 0 0 16px; font-size: 13px; letter-spacing: .16em;
  color: #a5d8ff; font-weight: 600; text-shadow: 0 2px 12px rgba(0,0,0,.5);
}
.hero-title {
  margin: 0; max-width: 640px;
  font-size: clamp(30px, 3.8vw, 48px); line-height: 1.24; font-weight: 800;
  letter-spacing: .01em; text-wrap: balance; text-shadow: 0 4px 28px rgba(0,0,0,.55);
}
.hero-subtitle {
  margin: 20px 0 0; max-width: 560px;
  font-size: clamp(15px, 1.35vw, 17px); line-height: 1.75; color: rgba(226, 238, 255, .92);
  text-shadow: 0 2px 16px rgba(0,0,0,.55);
}
.hero-actions { display: flex; gap: 14px; margin-top: 32px; flex-wrap: wrap; }
.hero-btn {
  padding: 11px 28px; border-radius: 999px; font-size: 15px; font-weight: 600;
  cursor: pointer; transition: transform .2s ease, background .2s ease, border-color .2s ease;
}
.hero-btn-primary { border: 1px solid transparent; background: #1e80ff; color: #fff; box-shadow: 0 10px 28px rgba(30, 128, 255, .42); }
.hero-btn-primary:hover { background: #3b93ff; transform: translateY(-2px); }
.hero-btn-ghost {
  border: 1px solid rgba(255,255,255,.55); color: #fff;
  background: rgba(255,255,255,.10); backdrop-filter: blur(8px);
}
.hero-btn-ghost:hover { background: rgba(255,255,255,.22); transform: translateY(-2px); }
.hero-scroll-hint {
  position: absolute; z-index: 3; left: 50%; bottom: 76px; transform: translateX(-50%);
  display: flex; flex-direction: column; align-items: center; gap: 7px;
  background: none; border: none; cursor: pointer; color: rgba(226,238,255,.9);
  font-size: 12px; letter-spacing: .22em; text-shadow: 0 2px 10px rgba(0,0,0,.6);
}
.hero-scroll-mouse {
  width: 23px; height: 36px; border: 2px solid rgba(255,255,255,.75); border-radius: 14px;
  display: flex; justify-content: center; padding-top: 7px; box-sizing: border-box;
}
.hero-scroll-dot {
  width: 4px; height: 8px; border-radius: 4px; background: #fff;
  animation: hero-scroll-dot 1.9s ease-in-out infinite;
}
@keyframes hero-scroll-dot {
  0% { transform: translateY(0); opacity: 1; }
  70% { transform: translateY(12px); opacity: 0; }
  100% { transform: translateY(0); opacity: 0; }
}
.hero-wave {
  position: absolute; z-index: 2; left: 0; right: 0; bottom: -1px;
  width: 100%; height: clamp(42px, 5.5vw, 80px); display: block; pointer-events: none;
}
.hero-wave-back { fill: var(--portal-bg, #f4f5f5); opacity: .35; }
.hero-wave-front { fill: var(--portal-bg, #f4f5f5); }
/* 文章区限宽居中（与导航/页脚 1200px 对齐，含 border-box） */
.home-content {
  box-sizing: border-box;
  width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 20px;
}
.home-content-anchor { height: 1px; }


/* 主列与侧栏顶部对齐、互不拉伸：行高由较高一列决定，矮列不被 stretch 撑高 */
.home-row { align-items: flex-start; }
.home-main-col, .home-sidebar-col { align-self: flex-start; min-width: 0; }

/* Filter bar */
.filter-status-bar { background: #fff; padding: 10px 16px; border-radius: 8px; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; font-size: 13px; color: #86909c; border: 1px solid #f0f0f0; }

/* ====== 文章卡片 ====== */ 
.article-stream { display: flex; flex-direction: column; gap: 22px; scroll-margin-top: 76px; transition: opacity .2s ease; }
/* 翻页刷新中保留旧列表并弱化，避免高度塌陷与误点 */
.article-stream.is-refreshing { opacity: .55; pointer-events: none; }
/* ====== 大封面斜切图文卡（左右交替）======
   封面占卡片约 46% 并以 clip-path 斜切靠文字一侧；颜色走门户变量适配深色。 */
.article-card {
  display: flex; align-items: stretch; min-height: 216px;
  background: var(--portal-surface, #fff); border-radius: 16px; overflow: hidden;
  cursor: pointer; transition: transform .28s ease, box-shadow .28s ease;
  border: 1px solid var(--portal-border, #eef0f3);
  box-shadow: 0 2px 10px rgba(29, 33, 41, .04);
}
.article-card.cover-right { flex-direction: row-reverse; }
.article-card:hover { transform: translateY(-4px); box-shadow: 0 16px 36px rgba(29, 33, 41, .13); }
.article-card:hover .card-title { color: var(--portal-accent, #1e80ff); }
.card-cover {
  position: relative; flex: 0 0 46%; min-height: 216px; overflow: hidden;
  background: linear-gradient(135deg, var(--portal-surface-muted, #f0f2f5), var(--portal-hover, #e8eaed));
}
.article-card.cover-left .card-cover { clip-path: polygon(0 0, 100% 0, 88% 100%, 0 100%); }
.article-card.cover-right .card-cover { clip-path: polygon(12% 0, 100% 0, 100% 100%, 0 100%); }
.cover-img {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; display: block; transition: transform .55s ease;
}
.article-card:hover .cover-img { transform: scale(1.07); }
.pin-badge {
  position: absolute; top: 14px; left: 14px; z-index: 2;
  padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700;
  color: #fff; background: linear-gradient(135deg, #f59e0b, #ef4444);
  box-shadow: 0 4px 12px rgba(239, 68, 68, .35);
}
.article-card.cover-right .pin-badge { left: auto; right: 14px; }
.cover-cat {
  position: absolute; bottom: 14px; left: 14px; z-index: 2;
  padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600;
  color: #fff; background: rgba(10, 18, 38, .45); backdrop-filter: blur(6px);
}
.article-card.cover-right .cover-cat { left: auto; right: 14px; }
/* 骨架卡与真实卡同尺寸同斜切 */
.skeleton-card { cursor: default; }
.skeleton-card:hover { transform: none; box-shadow: none; }
.skeleton-cover { animation: skeleton-pulse 1.4s ease-in-out infinite; }
@keyframes skeleton-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }

.card-body { flex: 1; padding: 24px 26px 20px; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
.card-main { flex: 1; }
.card-title { font-size: 20px; font-weight: 700; color: var(--portal-text, #1d2129); margin: 0 0 10px; line-height: 1.45; transition: color .2s;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.card-summary { font-size: 14px; color: var(--portal-text-muted, #86909c); line-height: 1.7; margin: 0;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }

/* 底部信息栏 */
.card-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; flex-wrap: wrap; gap: 8px; }
.footer-left { display: flex; gap: 14px; font-size: 12px; color: var(--portal-text-muted, #8a919f); flex-wrap: wrap; }
.footer-item { display: flex; align-items: center; gap: 3px; cursor: default; }
.footer-item:hover { color: var(--portal-accent, #1e80ff); }
.footer-right { display: flex; gap: 10px; }

.stat-badge { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--portal-text-muted, #8a919f); font-weight: 500; }
.stat-badge:hover { color: var(--portal-accent, #1e80ff); }

/* Pagination：紧跟列表，不设 min-height，不留空白带 */
.pagination-wrapper { margin-top: 8px; display: flex; justify-content: center; max-width: 100%; }
.pagination-wrapper :deep(.el-pagination) { flex-wrap: wrap; justify-content: center; row-gap: 8px; }

/* ====== 侧边栏 ====== */
/* 自然流布局，不再 sticky 限高内滚：旧写法 max-height + overflow-y:auto 时
   flex 子项（各卡片）默认 flex-shrink:1 被压缩到限高以内，分类只露一行、
   标签云/推荐被截断、评论/站点信息只剩标题。现在每张卡片自然高度完整显示，
   靠紧凑内边距 + 标签云折叠 + 推荐/评论各 4 条，把侧栏总高控制在与
   每页 10 条文章列接近的量级，分页下方不留大片空白。
   颜色全部走门户变量，深色模式自动适配。 */
.home-sidebar {
  display: flex; flex-direction: column; gap: 16px;
  box-sizing: border-box; width: 100%;
}

.sidebar-card {
  flex: 0 0 auto; width: 100%; box-sizing: border-box;
  border-radius: 14px;
  border: 1px solid var(--portal-border, #eaecef) !important;
  background: var(--portal-surface, #fff);
  box-shadow: 0 2px 10px rgba(29, 33, 41, .04);
  overflow: hidden;
  transition: box-shadow .25s ease, transform .25s ease;
}
.sidebar-card:hover { box-shadow: 0 8px 24px rgba(29, 33, 41, .08); transform: translateY(-2px); }
.sidebar-card :deep(.el-card__header) {
  padding: 13px 18px 11px;
  border-bottom: 1px solid var(--portal-border, #eaecef);
}
.sidebar-card :deep(.el-card__body) { padding: 14px 18px 16px; }
.profile-card :deep(.el-card__body) { padding: 20px 18px 16px; }

.card-header {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 14px; font-weight: 600; color: var(--portal-text, #1d2129);
}
.card-header-main { display: inline-flex; align-items: center; gap: 7px; }
.card-header-main .el-icon { color: var(--portal-accent, #1e80ff); font-size: 16px; }
.card-header-count {
  font-size: 11px; font-weight: 500; color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
  padding: 2px 8px; border-radius: 999px; white-space: nowrap;
}

/* 博主卡片 */
.profile-card { text-align: center; }
.profile-avatar { margin-bottom: 10px; }
.author-avatar {
  font-size: 26px;
  box-shadow: 0 0 0 3px var(--portal-surface, #fff), 0 0 0 5px var(--portal-border, #eaecef), 0 6px 16px rgba(29, 33, 41, .12);
}
.profile-name { margin: 0 0 4px; font-size: 17px; font-weight: 600; color: var(--portal-text, #1d2129); }
.profile-title {
  font-size: 12px; line-height: 1.5; color: var(--portal-accent, #1e80ff);
  margin: 0 0 6px; padding: 0 6px;
}
.profile-bio {
  font-size: 12px; line-height: 1.6; color: var(--portal-text-muted, #8a919f);
  margin: 0 0 14px; padding: 0 6px;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.profile-stats {
  display: flex; justify-content: center; align-items: center;
  background: var(--portal-surface-muted, #f4f5f5);
  border-radius: 10px; padding: 10px 4px; margin-bottom: 12px;
}
.stat-box { flex: 1; display: flex; flex-direction: column; align-items: center; }
.stat-num { font-size: 19px; font-weight: 700; line-height: 1.2; color: var(--portal-text, #1d2129); }
.stat-lbl { font-size: 11px; color: var(--portal-text-muted, #8a919f); margin-top: 2px; }
.stat-divider { width: 1px; height: 26px; background: var(--portal-border, #eaecef); flex: 0 0 auto; }
.profile-links { display: flex; justify-content: center; gap: 10px; }
.social-link {
  color: var(--portal-text-muted, #8a919f); display: flex;
  width: 32px; height: 32px; align-items: center; justify-content: center;
  border-radius: 50%; background: var(--portal-surface-muted, #f4f5f5);
  transition: color .2s, background .2s, transform .2s;
}
.social-link:hover { color: var(--portal-accent, #1e80ff); transform: translateY(-2px); }

/* 分类列表：全部完整显示，右侧文章数徽标 */
.category-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 2px; }
.category-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 10px; border-radius: 8px; cursor: pointer;
  font-size: 13px; color: var(--portal-text-secondary, #4e5969); transition: background .15s, color .15s;
}
.category-item:hover { background: var(--portal-hover, #f0f2f5); color: var(--portal-accent, #1e80ff); }
.category-item.active { background: var(--portal-hover, #e8f3ff); color: var(--portal-accent, #1e80ff); font-weight: 600; }
.cat-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cat-count {
  flex: 0 0 auto; font-size: 11px; color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
  padding: 1px 8px; border-radius: 999px;
}
.category-item:hover .cat-count, .category-item.active .cat-count { color: var(--portal-accent, #1e80ff); }

/* 标签云：默认 16 个 + 展开全部/收起 */
.tag-cloud { display: flex; flex-wrap: wrap; gap: 7px; }
.cloud-tag { cursor: pointer; border-radius: 999px; padding: 0 11px; transition: transform .15s, color .15s, border-color .15s; }
.cloud-tag:hover { transform: translateY(-1px); color: var(--portal-accent, #1e80ff); border-color: var(--portal-accent, #1e80ff); }
.tag-toggle {
  width: 100%; margin-top: 12px; padding: 7px 0;
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  font-size: 12px; color: var(--portal-text-muted, #8a919f);
  background: transparent; border: 1px dashed var(--portal-border, #dcdfe6); border-radius: 8px;
  cursor: pointer; transition: color .15s, border-color .15s, background .15s;
}
.tag-toggle:hover { color: var(--portal-accent, #1e80ff); border-color: var(--portal-accent, #1e80ff); background: var(--portal-surface-muted, #f4f5f5); }
.tag-toggle-icon { transition: transform .2s ease; }
.tag-toggle-icon.expanded { transform: rotate(180deg); }

/* 通用 Widget 列表（随机推荐 / 最新评论）：标题最多两行，不再单行截断 */
.widget-list { list-style: none; padding: 0; margin: 0; }
.widget-list-item {
  padding: 8px 8px; cursor: pointer; border-radius: 8px;
  border-bottom: 1px solid var(--portal-border, #f5f6f8);
  transition: background .15s; display: flex; flex-direction: column; gap: 3px;
}
.widget-list-item:last-child { border-bottom: none; }
.widget-list-item:hover { background: var(--portal-hover, #f0f2f5); }
.widget-title {
  font-size: 13px; color: var(--portal-text-secondary, #4e5969); line-height: 1.5;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.widget-list-item:hover .widget-title { color: var(--portal-accent, #1e80ff); }
.widget-meta { font-size: 11px; color: var(--portal-text-muted, #b0b5be); }

/* 最新评论 Widget */
.comment-item-widget { gap: 5px; }
.comment-widget-header { display: flex; align-items: center; gap: 7px; min-width: 0; }
.comment-widget-avatar { flex-shrink: 0; }
.comment-widget-name {
  font-size: 12px; color: var(--portal-text, #1d2129); font-weight: 500;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.comment-widget-text { color: var(--portal-text-muted, #86909c); font-size: 12px; }

/* 站点信息 */
.site-info-list { list-style: none; padding: 0; margin: 0; }
.site-info-list li {
  display: flex; justify-content: space-between; align-items: center;
  padding: 7px 4px; font-size: 13px; color: var(--portal-text-muted, #86909c);
  border-bottom: 1px solid var(--portal-border, #f5f6f8);
}
.site-info-list li:last-child { border-bottom: none; }
.site-info-value { color: var(--portal-text, #1d2129); font-weight: 600; }

@media (max-width: 768px) {
  .home-hero { height: 92svh; min-height: 540px; margin-bottom: 20px; }
  .hero-img { object-position: 70% 38%; }
  .hero-overlay {
    background:
      linear-gradient(180deg, rgba(3, 8, 28, .38) 0%, transparent 30%, rgba(3, 8, 28, .58) 78%, rgba(3, 8, 28, .72) 100%);
  }
  .hero-content { padding: 100px 20px 118px; justify-content: flex-end; }
  .hero-eyebrow { font-size: 12px; margin-bottom: 12px; }
  .hero-title { font-size: clamp(27px, 7.6vw, 36px); line-height: 1.3; }
  .hero-subtitle { font-size: 14.5px; margin-top: 14px; }
  .hero-actions { margin-top: 24px; gap: 10px; }
  .hero-btn { padding: 10px 22px; font-size: 14px; }
  .hero-scroll-hint { bottom: 58px; }
  .home-content { padding: 0 14px; }
  /* 移动端侧栏本就隐藏，主列单列自然高度，分页紧跟列表 */
  .pagination-wrapper { margin-top: 4px; }
  /* 移动端上下布局：封面全宽 16:9，底部斜切，左右交替在此统一为上图下文 */
  .article-card, .article-card.cover-right { flex-direction: column; min-height: 0; }
  .card-cover { flex: none; width: 100%; min-height: 0; aspect-ratio: 16 / 9; }
  .article-card.cover-left .card-cover, .article-card.cover-right .card-cover {
    clip-path: polygon(0 0, 100% 0, 100% 92%, 0 100%);
  }
  .article-card.cover-right .pin-badge { left: 14px; right: auto; }
  .article-card.cover-right .cover-cat { left: 14px; right: auto; }
  .card-body { padding: 16px 18px 14px; }
  .card-title { font-size: 17px; }
  .card-summary { -webkit-line-clamp: 2; }
}

@media (prefers-reduced-motion: reduce) {
  .article-card, .cover-img, .cloud-tag, .article-stream, .sidebar-card, .social-link, .tag-toggle-icon { transition: none; }
  .article-card:hover, .article-card:hover .cover-img, .cloud-tag:hover, .sidebar-card:hover, .social-link:hover { transform: none; }
  .skeleton-cover { animation: none; }
  .hero-img, .hero-scroll-dot { animation: none; }
  .hero-btn { transition: none; }
  .hero-btn:hover { transform: none; }
} 
</style>
