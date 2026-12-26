<template>
  <div class="fishpond-page">
    <h2 class="page-title">🐟 鱼塘</h2>
    <p class="page-desc">聚合订阅的友站更新，看看朋友们最近在写什么</p>

    <!-- 分组筛选：契约无分组列表接口，分组从已加载数据中累积发现 -->
    <div class="group-filter" v-if="groups.length > 0" role="group" aria-label="鱼塘分组筛选">
      <button
        type="button"
        class="group-chip"
        :class="{ active: !activeGroup }"
        @click="selectGroup('')"
      >全部</button>
      <button
        v-for="group in groups"
        :key="group"
        type="button"
        class="group-chip"
        :class="{ active: activeGroup === group }"
        @click="selectGroup(group)"
      >{{ group }}</button>
    </div>

    <div v-loading="loading">
      <el-empty v-if="!loading && loadError" description="鱼塘加载失败，可能是聚合服务暂时不可用" :image-size="80">
        <el-button type="primary" @click="fetchFishpond">重新加载</el-button>
      </el-empty>
      <el-empty
        v-else-if="!loading && items.length === 0"
        :description="activeGroup ? `「${activeGroup}」分组暂无更新` : '鱼塘暂无聚合内容'"
        :image-size="80"
      />

      <div class="fish-grid" v-else>
        <article class="fish-card" v-for="item in items" :key="item.id ?? item.link">
          <div class="fish-meta">
            <a
              v-if="safeHttpUrl(item.sourceUrl)"
              class="fish-source"
              :href="safeHttpUrl(item.sourceUrl)"
              target="_blank"
              rel="noopener noreferrer"
            >{{ item.sourceName || '未知来源' }}</a>
            <span class="fish-source" v-else>{{ item.sourceName || '未知来源' }}</span>
            <span class="fish-group" v-if="item.group">{{ item.group }}</span>
            <time class="fish-time" v-if="item.publishedAt" :datetime="item.publishedAt" :title="formatDateTime(item.publishedAt)">
              {{ formatDate(item.publishedAt) }}
            </time>
          </div>
          <h3 class="fish-title">
            <a
              v-if="safeHttpUrl(item.link)"
              :href="safeHttpUrl(item.link)"
              target="_blank"
              rel="noopener noreferrer"
            >{{ item.title || '无标题' }}</a>
            <span v-else>{{ item.title || '无标题' }}</span>
          </h3>
          <p class="fish-summary" v-if="item.summary">{{ item.summary }}</p>
        </article>
      </div>

      <div class="pagination-wrapper" v-if="total > queryParams.pageSize">
        <el-pagination
          v-model:current-page="queryParams.pageIndex"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[12, 24]"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="fetchFishpond"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalFishpond' });

import { ref, reactive, onMounted } from 'vue';
import { getFishpondPage } from '@/api/portal';
import { unwrapPaged, formatDate, formatDateTime, safeHttpUrl } from './portal-utils';

const loading = ref(false);
const loadError = ref(false);
const items = ref<any[]>([]);
const total = ref(0);
const activeGroup = ref('');
const groups = ref<string[]>([]);
const queryParams = reactive({ pageIndex: 1, pageSize: 12 });

const rememberGroups = (rows: any[]) => {
  rows.forEach((row) => {
    const group = typeof row?.group === 'string' ? row.group.trim() : '';
    if (group && !groups.value.includes(group)) groups.value.push(group);
  });
};

const fetchFishpond = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const params: any = { pageIndex: queryParams.pageIndex, pageSize: queryParams.pageSize };
    if (activeGroup.value) params.group = activeGroup.value;
    const res = await getFishpondPage(params);
    const { rows, total: count } = unwrapPaged(res);
    items.value = rows;
    total.value = count;
    rememberGroups(rows);
  } catch {
    // 接口未上线/聚合失败时降级为空态+重试，不白屏（错误提示由拦截器统一弹出）
    items.value = [];
    total.value = 0;
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

const selectGroup = (group: string) => {
  if (activeGroup.value === group) return;
  activeGroup.value = group;
  queryParams.pageIndex = 1;
  fetchFishpond();
};

const handleSizeChange = () => {
  queryParams.pageIndex = 1;
  fetchFishpond();
};

onMounted(fetchFishpond);
</script>

<style scoped>
.fishpond-page { max-width: 960px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 20px; }

.group-filter { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
.group-chip {
  border: 1px solid var(--portal-border, #eaecef);
  background: var(--portal-surface, #fff);
  color: var(--portal-text-secondary, #4e5969);
  border-radius: 16px;
  padding: 5px 14px;
  font-size: 13px;
  cursor: pointer;
  transition: border-color .2s, color .2s, background-color .25s ease;
}
.group-chip:hover { border-color: var(--portal-accent, #1e80ff); color: var(--portal-accent, #1e80ff); }
.group-chip.active {
  background: var(--portal-accent, #1e80ff);
  border-color: var(--portal-accent, #1e80ff);
  color: #fff;
}

.fish-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
.fish-card {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #f0f0f0);
  border-radius: 10px;
  padding: 18px 20px;
  transition: border-color .2s, box-shadow .2s, background-color .25s ease;
}
.fish-card:hover { border-color: var(--portal-accent, #1e80ff); box-shadow: 0 4px 12px rgba(30,128,255,.08); }
.fish-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; font-size: 12px; }
.fish-source { color: var(--portal-accent, #1e80ff); text-decoration: none; font-weight: 600; }
a.fish-source:hover { text-decoration: underline; }
.fish-group {
  color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
  border-radius: 4px;
  padding: 1px 6px;
}
.fish-time { color: var(--portal-text-muted, #8a919f); margin-left: auto; }
.fish-title { font-size: 16px; line-height: 1.5; margin: 0 0 8px; color: var(--portal-text, #1d2129); }
.fish-title a { color: inherit; text-decoration: none; }
.fish-title a:hover { color: var(--portal-accent, #1e80ff); }
.fish-summary {
  font-size: 13px;
  line-height: 1.7;
  color: var(--portal-text-secondary, #4e5969);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.pagination-wrapper { margin-top: 24px; display: flex; justify-content: center; }
@media (prefers-reduced-motion: reduce) {
  .group-chip, .fish-card { transition: none; }
}
</style>
