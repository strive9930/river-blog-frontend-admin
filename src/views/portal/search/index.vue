<template>
  <div class="search-page">
    <div class="search-header">
      <h2>搜索结果</h2>
      <p v-if="keyword">
        关键词：<strong>{{ keyword }}</strong>，文章 {{ total }} 条<template v-if="recordTotal > 0">，动态 {{ recordTotal }} 条</template>
      </p>
      <p v-else>在顶部搜索框或按 Ctrl/⌘ + K 输入关键词开始搜索。</p>
    </div>

    <div v-if="loadError && !loading" class="state-box">
      <el-empty description="搜索暂时不可用，请稍后重试">
        <el-button type="primary" @click="fetchResults(keyword)">重新搜索</el-button>
      </el-empty>
    </div>

    <template v-else>
      <div v-loading="loading" class="result-list">
        <article
          v-for="item in list"
          :key="item.id"
          class="result-card"
          @click="$router.push(`/article/${item.id}`)"
        >
          <h3 class="result-title">
            <template v-for="(seg, i) in segments(item.title || '')" :key="i">
              <mark v-if="seg.hit">{{ seg.text }}</mark>
              <span v-else>{{ seg.text }}</span>
            </template>
          </h3>
          <p class="result-summary">
            <template v-for="(seg, i) in segments(item.summary || '')" :key="i">
              <mark v-if="seg.hit">{{ seg.text }}</mark>
              <span v-else>{{ seg.text }}</span>
            </template>
          </p>
          <div class="result-meta">
            <span>{{ formatDate(item.createdTime || item.createTime) }}</span>
            <span v-if="item.categoryName">{{ item.categoryName }}</span>
          </div>
        </article>
        <el-empty
          v-if="!loading && keyword && list.length === 0 && records.length === 0"
          description="未找到相关内容"
        />
      </div>

      <div class="pagination-wrapper" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="pageIndex"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          background
          @current-change="onPageChange"
        />
      </div>

      <!-- 动态分组（统一搜索 records） -->
      <section v-if="records.length > 0" class="record-section">
        <h3 class="record-heading">相关动态</h3>
        <article
          v-for="item in records"
          :key="item.id"
          class="result-card record-card"
          @click="$router.push('/record')"
        >
          <p class="result-summary record-content">
            <template v-for="(seg, i) in segments(String(item.content || ''))" :key="i">
              <mark v-if="seg.hit">{{ seg.text }}</mark>
              <span v-else>{{ seg.text }}</span>
            </template>
          </p>
          <div class="result-meta">
            <span>{{ formatDate(item.createdTime) }}</span>
            <span v-if="item.location">{{ item.location }}</span>
          </div>
        </article>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalSearch' });

import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getBlogSearch, getPublicArticles } from '@/api/portal';
import { setSeo } from '@/utils/seo';

const route = useRoute();
const loading = ref(false);
const loadError = ref(false);
const keyword = ref('');
const total = ref(0);
const recordTotal = ref(0);
const list = ref<any[]>([]);
const records = ref<any[]>([]);
const pageIndex = ref(1);
const pageSize = 10;

// 分段渲染高亮：不使用 v-html，避免摘要中的 HTML 被注入执行（旧实现未转义）
const segments = (text: string): Array<{ text: string; hit: boolean }> => {
  const q = keyword.value.trim();
  if (!q || !text) return [{ text: text || '', hit: false }];
  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const result: Array<{ text: string; hit: boolean }> = [];
  let start = 0;
  let pos = lowerText.indexOf(lowerQ, start);
  while (pos !== -1) {
    if (pos > start) result.push({ text: text.slice(start, pos), hit: false });
    result.push({ text: text.slice(pos, pos + q.length), hit: true });
    start = pos + q.length;
    pos = lowerText.indexOf(lowerQ, start);
  }
  if (start < text.length) result.push({ text: text.slice(start), hit: false });
  return result.length > 0 ? result : [{ text, hit: false }];
};

const extractPaged = (paged: any): { rows: any[]; total: number } => {
  const rows = paged?.data ?? paged?.items ?? paged ?? [];
  const listRows = Array.isArray(rows) ? rows : [];
  const totalCount = Number(paged?.totalCount);
  return {
    rows: listRows,
    total: Number.isFinite(totalCount) && totalCount > 0 ? totalCount : listRows.length,
  };
};

let requestSeq = 0;

const fetchResults = async (q: string) => {
  const seq = ++requestSeq;
  keyword.value = q;
  loadError.value = false;
  if (!q) {
    list.value = [];
    records.value = [];
    total.value = 0;
    recordTotal.value = 0;
    loading.value = false;
    return;
  }
  setSeo({
    title: `搜索「${q}」`,
    description: `在 RiverLi.Blog 中搜索「${q}」的文章与动态结果。`,
    path: '/search',
  });
  loading.value = true;
  try {
    // 二期统一搜索：文章分页 + 动态分组一次返回
    const res: any = await getBlogSearch({
      keyword: q,
      pageIndex: pageIndex.value,
      pageSize,
      type: 'all',
    });
    if (seq !== requestSeq) return;
    const articles = extractPaged(res?.data?.articles);
    const recs = extractPaged(res?.data?.records);
    list.value = articles.rows;
    total.value = articles.total;
    records.value = recs.rows;
    recordTotal.value = recs.total;
  } catch {
    if (seq !== requestSeq) return;
    // 降级：一期旧逻辑，仅文章分页 keyword 搜索（无动态分组）
    try {
      const res: any = await getPublicArticles({
        pageIndex: pageIndex.value,
        pageSize,
        keyword: q,
        status: 'Published',
      });
      if (seq !== requestSeq) return;
      const articles = extractPaged(res?.data);
      list.value = articles.rows;
      total.value = articles.total;
      records.value = [];
      recordTotal.value = 0;
    } catch {
      if (seq !== requestSeq) return;
      list.value = [];
      records.value = [];
      total.value = 0;
      recordTotal.value = 0;
      loadError.value = true;
    }
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

const onPageChange = () => {
  fetchResults(keyword.value);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// 监听 query 变化：在搜索页内通过命令面板再次搜索时也能刷新结果
watch(
  () => route.query.q,
  (q) => {
    pageIndex.value = 1;
    fetchResults(typeof q === 'string' ? q : '');
  },
  { immediate: true },
);

const formatDate = (d: string) => {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};
</script>

<style scoped>
.search-page { max-width: 800px; margin: 0 auto; }
.search-header { margin-bottom: 24px; }
.search-header h2 { font-size: 22px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.search-header p { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0; }
.result-card {
  background: var(--portal-surface, #fff);
  border-radius: 8px;
  padding: 20px 24px;
  margin-bottom: 12px;
  cursor: pointer;
  border: 1px solid var(--portal-border, #f0f0f0);
  transition: border-color .2s, background-color .25s ease;
}
.result-card:hover { border-color: var(--portal-accent, #1e80ff); box-shadow: 0 2px 8px rgba(30,128,255,.08); }
.result-title { font-size: 17px; color: var(--portal-text, #1d2129); margin: 0 0 8px; }
.result-summary { font-size: 13px; color: var(--portal-text-muted, #8a919f); margin: 0 0 10px; line-height: 1.6; }
.result-meta { font-size: 12px; color: var(--portal-text-muted, #c0c4cc); display: flex; gap: 14px; }
.result-title mark, .result-summary mark { background: transparent; color: #e6a23c; font-weight: 600; }
.pagination-wrapper { display: flex; justify-content: center; margin: 20px 0 8px; }
.record-section { margin-top: 28px; }
.record-heading { font-size: 17px; color: var(--portal-text, #1d2129); margin: 0 0 14px; }
.record-content { color: var(--portal-text-secondary, #4e5969); font-size: 14px; }
@media (prefers-reduced-motion: reduce) {
  .result-card { transition: none; }
}
</style>
