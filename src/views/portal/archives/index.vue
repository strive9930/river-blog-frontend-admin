<template>
  <div class="archives-page">
    <h2 class="page-title">统计与归档</h2>
    <p class="page-desc">站点数据总览、分类占比与按年归档的文章时间线。</p>

    <!-- ===== 统计总览（数据全部来自 GET /api/blog/statistics） ===== -->
    <section aria-label="站点统计">
      <div v-if="statsLoading" class="stat-grid" aria-busy="true">
        <div v-for="n in 4" :key="'skel' + n" class="stat-card skeleton-card">
          <el-skeleton animated :rows="1" />
        </div>
      </div>

      <div v-else-if="statsError" class="state-box">
        <el-empty description="统计数据加载失败">
          <el-button type="primary" @click="fetchStatistics">重新加载</el-button>
        </el-empty>
      </div>

      <template v-else-if="stats">
        <div class="stat-grid">
          <div v-for="card in statCards" :key="card.label" class="stat-card">
            <span class="stat-value">{{ card.value }}</span>
            <span class="stat-label">{{ card.label }}</span>
          </div>
        </div>

        <!-- 分类占比：无图表依赖，纯 CSS 条形图；占比由接口返回的篇数计算 -->
        <div class="panel">
          <h3 class="panel-title">分类占比</h3>
          <el-empty v-if="categories.length === 0" description="暂无分类数据" />
          <ul v-else class="category-list">
            <li
              v-for="cat in categories"
              :key="cat.categoryId || cat.name"
              class="category-row"
              :title="`查看「${cat.name}」分类下的文章`"
              @click="goCategory(cat)"
            >
              <span class="category-name">{{ cat.name }}</span>
              <span class="category-bar-track">
                <span
                  class="category-bar"
                  :style="{ width: barWidth(cat) + '%', background: barColor(cat) }"
                />
              </span>
              <span class="category-meta">{{ cat.articleCount }} 篇 · {{ percentText(cat) }}</span>
            </li>
          </ul>
        </div>

        <!-- 按年归档计数：点击年份在下方时间线内过滤 -->
        <div class="panel" v-if="yearChips.length > 0">
          <h3 class="panel-title">按年归档</h3>
          <div class="year-chips">
            <button
              type="button"
              class="year-chip"
              :class="{ active: selectedYear === null }"
              @click="selectYear(null)"
            >全部年份</button>
            <button
              v-for="item in yearChips"
              :key="item.year"
              type="button"
              class="year-chip"
              :class="{ active: selectedYear === item.year }"
              @click="selectYear(selectedYear === item.year ? null : item.year)"
            >{{ item.year }} 年 · {{ item.articleCount }} 篇</button>
          </div>
        </div>
      </template>
    </section>

    <!-- ===== 文章时间线（现有文章分页接口，渐进加载） ===== -->
    <section ref="timelineRef" class="panel timeline-panel" aria-label="文章时间线">
      <h3 class="panel-title">
        文章时间线
        <span v-if="selectedYear" class="timeline-filter">（{{ selectedYear }} 年）</span>
      </h3>

      <div v-if="articlesLoading && articles.length === 0" aria-busy="true">
        <el-skeleton animated :rows="5" />
      </div>
      <div v-else-if="articlesError && articles.length === 0" class="state-box">
        <el-empty description="文章列表加载失败">
          <el-button type="primary" @click="fetchArticles(true)">重新加载</el-button>
        </el-empty>
      </div>
      <template v-else>
        <template v-for="group in timeline" :key="group.year">
          <h4 class="year-heading">{{ group.year }} 年</h4>
          <div class="timeline">
            <div
              v-for="item in group.items"
              :key="item.id"
              class="timeline-item"
              @click="$router.push(`/article/${item.id}`)"
            >
              <span class="timeline-dot" />
              <span class="tl-date">{{ formatMonth(item.createdTime || item.createTime) }}</span>
              <span class="tl-title">{{ item.title }}</span>
            </div>
          </div>
        </template>
        <el-empty
          v-if="!articlesLoading && timeline.length === 0"
          :description="selectedYear ? `${selectedYear} 年暂无已加载文章` : '暂无文章'"
        />
        <div class="load-more" v-if="hasMore">
          <el-button :loading="articlesLoading" @click="fetchArticles(false)">
            加载更多文章（已加载 {{ articles.length }} / {{ articleTotal }}）
          </el-button>
        </div>
        <p v-else-if="articleTotal > 0" class="loaded-hint">已加载全部 {{ articleTotal }} 篇文章</p>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalArchives' });

import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getBlogStatistics, getPublicArticles } from '@/api/portal';

interface CategoryStat {
  categoryId?: string;
  name: string;
  slug?: string;
  articleCount: number;
  percentage?: number;
}
interface YearStat { year: number; articleCount: number; }
interface Statistics {
  articleCount: number;
  categoryCount: number;
  tagCount: number;
  commentCount: number;
  categories: CategoryStat[];
  archives: YearStat[];
}

const router = useRouter();
const timelineRef = ref<HTMLElement | null>(null);

// ===== 统计 =====
const stats = ref<Statistics | null>(null);
const statsLoading = ref(false);
const statsError = ref(false);

const toCount = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const fetchStatistics = async () => {
  statsLoading.value = true;
  statsError.value = false;
  try {
    const res: any = await getBlogStatistics();
    const data = res?.data ?? {};
    stats.value = {
      articleCount: toCount(data.articleCount),
      categoryCount: toCount(data.categoryCount),
      tagCount: toCount(data.tagCount),
      commentCount: toCount(data.commentCount),
      categories: (Array.isArray(data.categories) ? data.categories : [])
        .map((c: any) => ({
          categoryId: c.categoryId ?? c.id,
          name: c.name || '未命名分类',
          slug: c.slug,
          articleCount: toCount(c.articleCount),
          percentage: typeof c.percentage === 'number' ? c.percentage : undefined,
        }))
        .sort((a: CategoryStat, b: CategoryStat) => b.articleCount - a.articleCount),
      archives: (Array.isArray(data.archives) ? data.archives : [])
        .map((a: any) => ({ year: Number(a.year), articleCount: toCount(a.articleCount) }))
        .filter((a: YearStat) => Number.isFinite(a.year))
        .sort((a: YearStat, b: YearStat) => b.year - a.year),
    };
  } catch {
    stats.value = null;
    statsError.value = true;
  } finally {
    statsLoading.value = false;
  }
};

const statCards = computed(() => [
  { label: '文章', value: stats.value?.articleCount ?? 0 },
  { label: '分类', value: stats.value?.categoryCount ?? 0 },
  { label: '标签', value: stats.value?.tagCount ?? 0 },
  { label: '评论', value: stats.value?.commentCount ?? 0 },
]);

const categories = computed<CategoryStat[]>(() => stats.value?.categories ?? []);

// 占比口径：分类篇数 / 文章总数。接口 percentage 字段量纲未在契约中注明（0-1 或 0-100），
// 故不直接展示该字段，用接口返回的篇数计算，避免量纲猜测导致错误百分比。
const percentOf = (cat: CategoryStat): number => {
  const total = stats.value?.articleCount ?? 0;
  if (total > 0) return (cat.articleCount / total) * 100;
  if (typeof cat.percentage === 'number') {
    return cat.percentage <= 1 ? cat.percentage * 100 : cat.percentage;
  }
  return 0;
};
const percentText = (cat: CategoryStat) => `${percentOf(cat).toFixed(1)}%`;
const barWidth = (cat: CategoryStat) =>
  cat.articleCount > 0 ? Math.max(2, Math.min(100, percentOf(cat))) : 0;

// 稳定哈希取色：同一分类每次渲染颜色一致，不随机闪烁
const hashHue = (text: string): number => {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h % 360;
};
const barColor = (cat: CategoryStat) => `hsl(${hashHue(cat.name)} 65% 52%)`;

const goCategory = (cat: CategoryStat) => {
  if (!cat.categoryId) return;
  router.push({ path: '/', query: { categoryId: String(cat.categoryId), categoryName: cat.name } });
};

// ===== 文章时间线 =====
const PAGE_SIZE = 100;
const articles = ref<any[]>([]);
const articleTotal = ref(0);
const pageIndex = ref(1);
const articlesLoading = ref(false);
const articlesError = ref(false);
const selectedYear = ref<number | null>(null);

const hasMore = computed(() => articles.value.length < articleTotal.value);

const fetchArticles = async (reset: boolean) => {
  if (articlesLoading.value) return;
  if (reset) {
    pageIndex.value = 1;
    articles.value = [];
    articleTotal.value = 0;
  }
  articlesLoading.value = true;
  articlesError.value = false;
  try {
    const res: any = await getPublicArticles({
      pageIndex: pageIndex.value,
      pageSize: PAGE_SIZE,
      status: 'Published',
    });
    const rows = res?.data?.data ?? res?.data?.items ?? res?.data ?? [];
    const list = Array.isArray(rows) ? rows : [];
    const seen = new Set(articles.value.map((a) => String(a.id)));
    articles.value = [...articles.value, ...list.filter((a: any) => !seen.has(String(a.id)))];
    articleTotal.value =
      toCount(res?.data?.totalCount) || toCount(res?.totalCount) || articles.value.length;
    pageIndex.value += 1;
  } catch {
    articlesError.value = true;
  } finally {
    articlesLoading.value = false;
  }
};

const yearOf = (item: any): number =>
  new Date(item.createdTime || item.createTime).getFullYear();

// 年份入口优先用统计接口的 archives；统计不可用时用已加载文章推导，保证时间线仍可过滤
const yearChips = computed<YearStat[]>(() => {
  if (stats.value && stats.value.archives.length > 0) return stats.value.archives;
  const map = new Map<number, number>();
  articles.value.forEach((a) => {
    const y = yearOf(a);
    if (Number.isFinite(y)) map.set(y, (map.get(y) || 0) + 1);
  });
  return [...map.entries()]
    .map(([year, articleCount]) => ({ year, articleCount }))
    .sort((a, b) => b.year - a.year);
});

const timeline = computed(() => {
  const map = new Map<number, any[]>();
  articles.value.forEach((a) => {
    const y = yearOf(a);
    if (!Number.isFinite(y)) return;
    if (selectedYear.value !== null && y !== selectedYear.value) return;
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(a);
  });
  return [...map.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, items]) => ({ year, items }));
});

const selectYear = (year: number | null) => {
  selectedYear.value = year;
  timelineRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const formatMonth = (d: string) => {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getMonth() + 1}月${dt.getDate()}日`;
};

onMounted(() => {
  fetchStatistics();
  fetchArticles(true);
});
</script>

<style scoped>
.archives-page { max-width: 820px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 24px; }

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 16px;
}
.stat-card {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #eaecef);
  border-radius: 10px;
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  transition: background-color .25s ease, border-color .25s ease;
}
.stat-value { font-size: 28px; font-weight: 700; color: var(--portal-text, #1d2129); line-height: 1.2; }
.stat-label { font-size: 13px; color: var(--portal-text-muted, #8a919f); }
.skeleton-card { min-height: 86px; justify-content: center; }

.panel {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #eaecef);
  border-radius: 10px;
  padding: 20px 24px;
  margin-bottom: 16px;
  transition: background-color .25s ease, border-color .25s ease;
}
.panel-title { font-size: 17px; color: var(--portal-text, #1d2129); margin: 0 0 16px; }
.state-box { margin-bottom: 16px; }

.category-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.category-row {
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
  transition: background-color .15s;
}
.category-row:hover { background: var(--portal-hover, #f0f2f5); }
.category-name {
  flex: 0 0 120px;
  font-size: 14px;
  color: var(--portal-text-secondary, #4e5969);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.category-bar-track {
  flex: 1;
  height: 12px;
  border-radius: 6px;
  background: var(--portal-surface-muted, #f4f5f5);
  overflow: hidden;
}
.category-bar { display: block; height: 100%; border-radius: 6px; transition: width .4s ease; }
.category-meta { flex: 0 0 110px; text-align: right; font-size: 13px; color: var(--portal-text-muted, #8a919f); }

.year-chips { display: flex; flex-wrap: wrap; gap: 10px; }
.year-chip {
  border: 1px solid var(--portal-border, #eaecef);
  background: var(--portal-surface-muted, #f4f5f5);
  color: var(--portal-text-secondary, #4e5969);
  border-radius: 16px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  transition: border-color .15s, color .15s, background-color .15s;
}
.year-chip:hover { border-color: var(--portal-accent, #1e80ff); color: var(--portal-accent, #1e80ff); }
.year-chip.active {
  background: var(--portal-accent, #1e80ff);
  border-color: var(--portal-accent, #1e80ff);
  color: #fff;
}

.timeline-filter { font-size: 14px; font-weight: 400; color: var(--portal-text-muted, #8a919f); }
.year-heading {
  font-size: 18px;
  color: var(--portal-text, #1d2129);
  margin: 24px 0 12px;
  padding-left: 8px;
  border-left: 3px solid var(--portal-accent, #1e80ff);
}
.year-heading:first-of-type { margin-top: 4px; }
.timeline {
  position: relative;
  padding-left: 20px;
  border-left: 1px solid var(--portal-border, #e5e6eb);
  margin-left: 8px;
}
.timeline-item { display: flex; align-items: baseline; gap: 14px; padding: 8px 0; cursor: pointer; }
.timeline-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--portal-text-muted, #c0c4cc);
  flex-shrink: 0; margin-left: -24px; align-self: center;
  transition: background-color .15s;
}
.timeline-item:hover .timeline-dot { background: var(--portal-accent, #1e80ff); }
.timeline-item:hover .tl-title { color: var(--portal-accent, #1e80ff); }
.tl-date { font-size: 12px; color: var(--portal-text-muted, #c0c4cc); min-width: 56px; flex-shrink: 0; }
.tl-title { font-size: 15px; color: var(--portal-text-secondary, #4e5969); transition: color .15s; }
.load-more { display: flex; justify-content: center; margin-top: 20px; }
.loaded-hint { text-align: center; font-size: 13px; color: var(--portal-text-muted, #8a919f); margin: 18px 0 0; }

@media (max-width: 640px) {
  .stat-grid { grid-template-columns: repeat(2, 1fr); }
  .category-name { flex-basis: 84px; }
  .category-meta { flex-basis: 92px; }
  .panel { padding: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .stat-card, .panel, .category-bar, .category-row, .year-chip, .tl-title { transition: none; }
}
</style>
