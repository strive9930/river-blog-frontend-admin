<template>
  <div class="static-page">
    <div v-loading="loading">
      <el-empty v-if="!loading && loadError" :description="emptyText" :image-size="80">
        <el-button type="primary" @click="fetchPage">重新加载</el-button>
        <el-button @click="$router.push('/')">返回首页</el-button>
      </el-empty>

      <article class="static-card" v-else-if="page">
        <h2 class="page-title">{{ page.title || fallbackTitle }}</h2>
        <p class="page-updated" v-if="page.updatedAt">更新于 {{ formatDate(page.updatedAt) }}</p>
        <!-- content 为后台配置 Markdown，经 renderMarkdown 白名单净化后渲染 -->
        <div class="static-body markdown-body" v-html="parsedContent" />
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalStaticPage' });

import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getStaticPage } from '@/api/portal';
import { setSeo } from '@/utils/seo';
import { renderMarkdown, markdownExcerpt } from './markdown';
import { unwrapObject, formatDate } from './portal-utils';

const route = useRoute();
const loading = ref(false);
const loadError = ref(false);
const page = ref<any>(null);

const slug = computed(() => String(route.params.slug || ''));
// 已知 slug 的兜底标题（后台未配置标题/加载失败时使用）
const fallbackTitle = computed(() => (slug.value === 'equipment' ? '我的设备' : '页面'));
const emptyText = computed(() =>
  slug.value === 'equipment'
    ? '设备页尚未配置，请在后台静态页中新建 slug 为 equipment 的页面'
    : '页面不存在、未发布或加载失败',
);
const parsedContent = computed(() => renderMarkdown(page.value?.content));

let requestSeq = 0;
const fetchPage = async () => {
  const currentSlug = slug.value;
  if (!currentSlug) {
    page.value = null;
    loadError.value = true;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  loadError.value = false;
  try {
    const res = await getStaticPage(currentSlug);
    if (seq !== requestSeq) return;
    const data = unwrapObject(res);
    // 未发布或内容为空视为不存在，走降级空态不白屏
    if (!data || data.isPublished === false || !String(data.content || '').trim()) {
      page.value = null;
      loadError.value = true;
      return;
    }
    page.value = data;
    // 复用二期 SEO 机制：以页面标题/正文节选覆盖路由默认 meta
    setSeo({
      title: data.title || fallbackTitle.value,
      description: markdownExcerpt(data.content) || undefined,
      path: route.path,
    });
  } catch {
    if (seq !== requestSeq) return;
    page.value = null;
    loadError.value = true;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

// 同组件内 slug 变化（如 /page/equipment → /page/other）需重新拉取
watch(slug, fetchPage, { immediate: true });
</script>

<style scoped>
.static-page { max-width: 760px; margin: 0 auto; }
.static-card {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #f0f0f0);
  border-radius: 10px;
  padding: 36px 40px;
  transition: background-color .25s ease, border-color .25s ease;
}
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-updated { font-size: 12px; color: var(--portal-text-muted, #8a919f); margin: 0 0 20px; }
.static-body { font-size: 15px; line-height: 1.8; color: var(--portal-text-secondary, #4e5969); word-break: break-word; }
:deep(.static-body) h1, :deep(.static-body) h2, :deep(.static-body) h3,
:deep(.static-body) h4 { color: var(--portal-text, #1d2129); margin: 24px 0 12px; line-height: 1.4; }
:deep(.static-body) p { margin: 0 0 14px; }
:deep(.static-body) ul, :deep(.static-body) ol { padding-left: 22px; margin: 0 0 14px; }
:deep(.static-body) a { color: var(--portal-accent, #1e80ff); text-decoration: none; }
:deep(.static-body) a:hover { text-decoration: underline; }
:deep(.static-body) img { max-width: 100%; height: auto; border-radius: 8px; }
:deep(.static-body) code {
  background: var(--portal-surface-muted, #f4f5f5);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 85%;
}
:deep(.static-body) pre {
  background: var(--portal-surface-muted, #f4f5f5);
  border: 1px solid var(--portal-border, #eaecef);
  border-radius: 8px;
  padding: 14px 16px;
  overflow-x: auto;
}
:deep(.static-body) pre code { background: transparent; padding: 0; }
:deep(.static-body) blockquote {
  margin: 0 0 14px;
  padding: 4px 16px;
  border-left: 3px solid var(--portal-border, #eaecef);
  color: var(--portal-text-muted, #8a919f);
}
:deep(.static-body) table { border-collapse: collapse; width: 100%; margin: 0 0 14px; overflow-x: auto; display: block; }
:deep(.static-body) th, :deep(.static-body) td {
  border: 1px solid var(--portal-border, #eaecef);
  padding: 8px 12px;
  text-align: left;
}
:deep(.static-body) hr { border: none; border-top: 1px solid var(--portal-border, #eaecef); margin: 24px 0; }
@media (max-width: 600px) {
  .static-card { padding: 24px 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .static-card { transition: none; }
}
</style>
