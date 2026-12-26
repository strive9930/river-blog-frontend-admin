<script setup lang="ts">
defineOptions({ name: 'Dashboard' });

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getBlogStatistics, getLatestComments, getPublicArticles } from '@/api/portal';

// 后台仪表盘：数据全部来自真实接口，不使用占位/mock 数据。
// - 统计卡片 / 分类占比 / 按年归档：GET /api/blog/statistics（与门户统计页同一口径）
// - 最新文章：GET /api/blog/article/page（已发布）
// - 最新评论：GET /api/blog/comment/page（已通过）
// 任一接口失败只影响对应区块，并提供重试，不阻断整页。

interface CategoryStat { categoryId?: string; name: string; articleCount: number }
interface YearStat { year: number; articleCount: number }
interface Statistics {
  articleCount: number;
  categoryCount: number;
  tagCount: number;
  commentCount: number;
  categories: CategoryStat[];
  archives: YearStat[];
}
interface ArticleItem { id: string | number; title: string; createdTime?: string; createTime?: string }
interface CommentItem { id: string | number; content?: string; nickname?: string; userName?: string; createdTime?: string; createTime?: string }

const router = useRouter();
const loading = ref(false);
const statsError = ref(false);
const stats = ref<Statistics | null>(null);
const latestArticles = ref<ArticleItem[]>([]);
const articlesError = ref(false);
const latestComments = ref<CommentItem[]>([]);
const commentsError = ref(false);

const toCount = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const cards = computed(() => [
  { label: '文章总数', value: stats.value?.articleCount ?? 0 },
  { label: '分类', value: stats.value?.categoryCount ?? 0 },
  { label: '标签', value: stats.value?.tagCount ?? 0 },
  { label: '评论', value: stats.value?.commentCount ?? 0 },
]);

const categories = computed<CategoryStat[]>(() => stats.value?.categories ?? []);
const archives = computed<YearStat[]>(() => stats.value?.archives ?? []);
const maxYearCount = computed(() => Math.max(1, ...archives.value.map((a) => a.articleCount)));

const percentOf = (cat: CategoryStat): number => {
  const total = stats.value?.articleCount ?? 0;
  return total > 0 ? (cat.articleCount / total) * 100 : 0;
};
const barWidth = (cat: CategoryStat) =>
  cat.articleCount > 0 ? Math.max(2, Math.min(100, percentOf(cat))) : 0;
const hashHue = (text: string): number => {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h % 360;
};
const barColor = (cat: CategoryStat) => `hsl(${hashHue(cat.name)} 65% 52%)`;

const formatDate = (d?: string): string => {
  if (!d) return '';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('zh-CN');
};

async function fetchStatistics() {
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
          articleCount: toCount(c.articleCount),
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
  }
}

async function fetchLatestArticles() {
  articlesError.value = false;
  try {
    const res: any = await getPublicArticles({ pageIndex: 1, pageSize: 5, status: 'Published' });
    const rows = res?.data?.data ?? res?.data?.items ?? res?.data ?? [];
    latestArticles.value = Array.isArray(rows) ? rows : [];
  } catch {
    latestArticles.value = [];
    articlesError.value = true;
  }
}

async function fetchLatestComments() {
  commentsError.value = false;
  try {
    const res: any = await getLatestComments(5);
    const rows = res?.data?.data ?? res?.data?.items ?? res?.data ?? [];
    latestComments.value = Array.isArray(rows) ? rows : [];
  } catch {
    latestComments.value = [];
    commentsError.value = true;
  }
}

async function loadAll() {
  loading.value = true;
  try {
    await Promise.allSettled([fetchStatistics(), fetchLatestArticles(), fetchLatestComments()]);
  } finally {
    loading.value = false;
  }
}

onMounted(loadAll);
</script>

<template>
  <div class="dashboard" v-loading="loading">
    <div class="dashboard-head">
      <h2>仪表盘</h2>
      <el-button :loading="loading" @click="loadAll">刷新</el-button>
    </div>

    <el-alert
      v-if="statsError"
      type="error"
      :closable="false"
      title="统计数据加载失败（GET /api/blog/statistics），请确认网关已放行该路由后重试。"
      class="block-alert"
    >
      <el-button size="small" type="primary" @click="fetchStatistics">重新加载统计</el-button>
    </el-alert>

    <el-row :gutter="16" class="stat-row">
      <el-col v-for="card in cards" :key="card.label" :xs="12" :sm="6">
        <el-card shadow="never" class="stat-card">
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="panel">
          <template #header>分类占比</template>
          <el-empty v-if="categories.length === 0" description="暂无分类数据" />
          <ul v-else class="bar-list">
            <li v-for="cat in categories" :key="cat.categoryId || cat.name" class="bar-row">
              <span class="bar-name">{{ cat.name }}</span>
              <span class="bar-track">
                <span class="bar" :style="{ width: barWidth(cat) + '%', background: barColor(cat) }" />
              </span>
              <span class="bar-meta">{{ cat.articleCount }} 篇 · {{ percentOf(cat).toFixed(1) }}%</span>
            </li>
          </ul>
        </el-card>

        <el-card shadow="never" class="panel">
          <template #header>按年归档</template>
          <el-empty v-if="archives.length === 0" description="暂无归档数据" />
          <ul v-else class="bar-list">
            <li v-for="item in archives" :key="item.year" class="bar-row">
              <span class="bar-name">{{ item.year }} 年</span>
              <span class="bar-track">
                <span class="bar year-bar" :style="{ width: Math.max(2, (item.articleCount / maxYearCount) * 100) + '%' }" />
              </span>
              <span class="bar-meta">{{ item.articleCount }} 篇</span>
            </li>
          </ul>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="panel">
          <template #header>最新文章</template>
          <el-empty v-if="articlesError" description="最新文章加载失败">
            <el-button type="primary" @click="fetchLatestArticles">重试</el-button>
          </el-empty>
          <el-empty v-else-if="latestArticles.length === 0" description="暂无已发布文章" />
          <ul v-else class="plain-list">
            <li
              v-for="item in latestArticles"
              :key="item.id"
              class="plain-row clickable"
              @click="router.push(`/article/${item.id}`)"
            >
              <span class="plain-title">{{ item.title }}</span>
              <span class="plain-date">{{ formatDate(item.createdTime || item.createTime) }}</span>
            </li>
          </ul>
        </el-card>

        <el-card shadow="never" class="panel">
          <template #header>最新评论</template>
          <el-empty v-if="commentsError" description="最新评论加载失败">
            <el-button type="primary" @click="fetchLatestComments">重试</el-button>
          </el-empty>
          <el-empty v-else-if="latestComments.length === 0" description="暂无已通过评论" />
          <ul v-else class="plain-list">
            <li v-for="item in latestComments" :key="item.id" class="plain-row">
              <span class="plain-title">
                <strong>{{ item.nickname || item.userName || '访客' }}</strong>：{{ item.content || '' }}
              </span>
              <span class="plain-date">{{ formatDate(item.createdTime || item.createTime) }}</span>
            </li>
          </ul>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.dashboard { padding: 4px; }
.dashboard-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.dashboard-head h2 { margin: 0; font-size: 20px; }
.block-alert { margin-bottom: 16px; }
.stat-row { margin-bottom: 16px; row-gap: 16px; }
.stat-card { text-align: center; }
.stat-value { font-size: 28px; font-weight: 700; line-height: 1.2; }
.stat-label { margin-top: 4px; font-size: 13px; color: var(--el-text-color-secondary); }
.panel { margin-bottom: 16px; }
.bar-list, .plain-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.bar-row { display: flex; align-items: center; gap: 12px; }
.bar-name { flex: 0 0 110px; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar-track { flex: 1; height: 12px; border-radius: 6px; background: var(--el-fill-color-light); overflow: hidden; }
.bar { display: block; height: 100%; border-radius: 6px; transition: width .4s ease; }
.year-bar { background: var(--el-color-primary); }
.bar-meta { flex: 0 0 100px; text-align: right; font-size: 13px; color: var(--el-text-color-secondary); }
.plain-row { display: flex; align-items: baseline; gap: 12px; font-size: 14px; }
.plain-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plain-date { flex-shrink: 0; font-size: 12px; color: var(--el-text-color-secondary); }
.clickable { cursor: pointer; }
.clickable:hover .plain-title { color: var(--el-color-primary); }
@media (prefers-reduced-motion: reduce) { .bar { transition: none; } }
</style>
