<template>
  <div class="tags-page">
    <h2 class="page-title">标签墙</h2>
    <p class="page-desc">
      <template v-if="total > 0">共 {{ total }} 个标签，点击标签浏览对应文章。</template>
      <template v-else>点击标签浏览对应文章。</template>
    </p>

    <div class="tags-toolbar">
      <el-input
        v-model="keyword"
        class="tags-search"
        placeholder="搜索标签…"
        clearable
        @keyup.enter="fetchTags(true)"
        @clear="fetchTags(true)"
      >
        <template #append>
          <el-button @click="fetchTags(true)">搜索</el-button>
        </template>
      </el-input>
    </div>

    <div class="tags-panel">
      <div v-if="loading && tags.length === 0" aria-busy="true">
        <el-skeleton animated :rows="4" />
      </div>
      <div v-else-if="loadError && tags.length === 0" class="state-box">
        <el-empty description="标签加载失败">
          <el-button type="primary" @click="fetchTags(true)">重新加载</el-button>
        </el-empty>
      </div>
      <template v-else>
        <div v-if="tags.length > 0" class="tag-cloud">
          <button
            v-for="tag in tags"
            :key="tag.id"
            type="button"
            class="tag-chip"
            :style="tagStyle(tag)"
            :title="tagTitle(tag)"
            @click="goTag(tag)"
          >
            <span class="tag-name"># {{ tag.name }}</span>
            <span v-if="typeof tag.articleCount === 'number'" class="tag-count">{{ tag.articleCount }}</span>
          </button>
        </div>
        <el-empty
          v-else-if="!loading"
          :description="keyword.trim() ? `未找到包含「${keyword.trim()}」的标签` : '暂无标签'"
        />
        <div class="load-more" v-if="hasMore">
          <el-button :loading="loading" @click="fetchTags(false)">
            加载更多标签（已加载 {{ tags.length }} / {{ total }}）
          </el-button>
        </div>
        <p v-else-if="total > 0 && tags.length >= total" class="loaded-hint">已加载全部标签</p>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalTags' });

import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getPublicTags } from '@/api/portal';

interface TagItem {
  id: string;
  name: string;
  slug?: string;
  articleCount?: number;
}

const router = useRouter();
const PAGE_SIZE = 60;

const tags = ref<TagItem[]>([]);
const total = ref(0);
const pageIndex = ref(1);
const loading = ref(false);
const loadError = ref(false);
const keyword = ref('');

const hasMore = computed(() => tags.value.length < total.value);
const maxCount = computed(() =>
  tags.value.reduce((m, t) => Math.max(m, t.articleCount || 0), 0),
);

const fetchTags = async (reset: boolean) => {
  if (loading.value) return;
  if (reset) {
    pageIndex.value = 1;
    tags.value = [];
    total.value = 0;
  }
  loading.value = true;
  loadError.value = false;
  try {
    const params: Record<string, unknown> = {
      pageIndex: pageIndex.value,
      pageSize: PAGE_SIZE,
    };
    if (keyword.value.trim()) params.keyword = keyword.value.trim();
    const res: any = await getPublicTags(params);
    const rows = res?.data?.data ?? res?.data?.items ?? res?.data ?? [];
    const list: TagItem[] = (Array.isArray(rows) ? rows : [])
      .filter((t: any) => t && t.id != null && t.name)
      .map((t: any) => ({
        id: String(t.id),
        name: String(t.name),
        slug: t.slug,
        articleCount: typeof t.articleCount === 'number' ? t.articleCount : undefined,
      }));
    const seen = new Set(tags.value.map((t) => t.id));
    tags.value = [...tags.value, ...list.filter((t) => !seen.has(t.id))];
    const totalCount = Number(res?.data?.totalCount ?? res?.totalCount);
    total.value = Number.isFinite(totalCount) && totalCount > 0 ? totalCount : tags.value.length;
    pageIndex.value += 1;
  } catch {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

// 稳定哈希取色：以标签名为种子，同一标签每次渲染颜色一致，不随机闪烁。
// 只注入色相变量，深浅色模式的明度在样式中分别定义。
const hashHue = (text: string): number => {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h % 360;
};

const tagStyle = (tag: TagItem) => {
  // 字号随文章数渐进放大（对数缩放，避免热门标签过大）
  let fontSize = 14;
  if (tag.articleCount && maxCount.value > 1) {
    const ratio = Math.log1p(tag.articleCount) / Math.log1p(maxCount.value);
    fontSize = 13 + Math.round(ratio * 7);
  }
  return {
    '--tag-h': String(hashHue(tag.name)),
    fontSize: `${fontSize}px`,
  } as Record<string, string>;
};

const tagTitle = (tag: TagItem) =>
  typeof tag.articleCount === 'number'
    ? `${tag.name}（${tag.articleCount} 篇文章）`
    : tag.name;

const goTag = (tag: TagItem) => {
  router.push({ path: '/', query: { tagId: tag.id, tagName: tag.name } });
};

onMounted(() => fetchTags(true));
</script>

<style scoped>
.tags-page { max-width: 820px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 20px; }
.tags-toolbar { margin-bottom: 16px; max-width: 420px; }
.tags-panel {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #eaecef);
  border-radius: 10px;
  padding: 28px 24px;
  transition: background-color .25s ease, border-color .25s ease;
}
.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid hsl(var(--tag-h) 65% 72%);
  background: hsl(var(--tag-h) 80% 95%);
  color: hsl(var(--tag-h) 60% 34%);
  border-radius: 999px;
  padding: 6px 14px;
  line-height: 1.4;
  cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease, background-color .25s ease;
}
.tag-chip:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px hsl(var(--tag-h) 65% 50% / .25);
}
.tag-count {
  font-size: 11px;
  line-height: 1;
  padding: 2px 6px;
  border-radius: 999px;
  background: hsl(var(--tag-h) 65% 50% / .16);
}
/* 深色模式：同一色相，提高文字明度、降低背景明度 */
:global(.portal-wrapper.portal-dark) .tag-chip {
  border-color: hsl(var(--tag-h) 45% 42%);
  background: hsl(var(--tag-h) 45% 20%);
  color: hsl(var(--tag-h) 80% 78%);
}
:global(.portal-wrapper.portal-dark) .tag-count {
  background: hsl(var(--tag-h) 60% 55% / .22);
}
.load-more { display: flex; justify-content: center; margin-top: 24px; }
.loaded-hint {
  text-align: center;
  font-size: 13px;
  color: var(--portal-text-muted, #8a919f);
  margin: 20px 0 0;
}
@media (max-width: 640px) {
  .tags-panel { padding: 20px 16px; }
  .tags-toolbar { max-width: none; }
}
@media (prefers-reduced-motion: reduce) {
  .tags-panel, .tag-chip { transition: none; }
  .tag-chip:hover { transform: none; }
}
</style>
