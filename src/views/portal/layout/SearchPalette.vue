<template>
  <transition name="palette-fade">
    <div v-if="visible" class="palette-overlay" @click.self="close">
      <div class="palette" role="dialog" aria-modal="true" aria-label="站内搜索">
        <div class="palette-input-row">
          <el-icon class="palette-search-icon" :size="18"><Search /></el-icon>
          <input
            ref="inputRef"
            v-model="keyword"
            class="palette-input"
            type="text"
            placeholder="搜索文章、动态，或跳转到页面…"
            autocomplete="off"
            spellcheck="false"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-listbox"
            :aria-activedescendant="flatItems[activeIndex] ? `palette-item-${activeIndex}` : undefined"
            @keydown.down.prevent="move(1)"
            @keydown.up.prevent="move(-1)"
            @keydown.enter="onEnter" 
            @keydown.esc.prevent="close"
          />
          <kbd class="palette-kbd">Esc</kbd>
        </div>

        <div id="palette-listbox" ref="listRef" class="palette-results" role="listbox">
          <p v-if="loading" class="palette-hint">搜索中…</p>
          <p v-else-if="searchError" class="palette-hint">文章搜索暂时不可用，可先通过下方页面入口跳转。</p>
          <p v-else-if="keyword.trim() && !loading && pageItems.length === 0 && articleItems.length === 0 && recordItems.length === 0" class="palette-hint">
            未找到与“{{ keyword.trim() }}”相关的内容，可查看全部搜索结果
          </p>
          <p v-else-if="!keyword.trim()" class="palette-hint">输入关键词搜索文章与动态，或直接选择页面入口</p>

          <template v-for="group in groups" :key="group.name">
            <div v-if="group.items.length > 0" class="palette-group">
              <div class="palette-group-title">{{ group.name }}</div>
              <div
                v-for="item in group.items"
                :id="`palette-item-${item.flatIndex}`"
                :key="item.key"
                class="palette-item"
                :class="{ active: item.flatIndex === activeIndex }"
                role="option"
                :aria-selected="item.flatIndex === activeIndex"
                @mouseenter="activeIndex = item.flatIndex"
                @click="go(item)"
              >
                <div class="palette-item-main">
                  <div class="palette-item-title">
                    <template v-for="(seg, i) in segments(item.title)" :key="i">
                      <mark v-if="seg.hit">{{ seg.text }}</mark>
                      <span v-else>{{ seg.text }}</span>
                    </template>
                  </div>
                  <div v-if="item.subtitle" class="palette-item-subtitle">
                    <template v-for="(seg, i) in segments(item.subtitle)" :key="i">
                      <mark v-if="seg.hit">{{ seg.text }}</mark>
                      <span v-else>{{ seg.text }}</span>
                    </template>
                  </div>
                </div>
                <span v-if="item.meta" class="palette-item-meta">{{ item.meta }}</span>
              </div>
            </div>
          </template>
        </div>

        <div class="palette-footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
          <span><kbd>Enter</kbd> 打开</span>
          <span><kbd>Esc</kbd> 关闭</span>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue';
import { getPublicArticles, getPublicRecords, getBlogSearch } from '@/api/portal';

interface PaletteItem {
  key: string;
  title: string;
  subtitle?: string;
  meta?: string;
  path: string;
}
type FlatItem = PaletteItem & { flatIndex: number };

const router = useRouter();
const visible = ref(false);
const keyword = ref('');
const loading = ref(false);
const searchError = ref(false);
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLElement | null>(null);
const articleItems = ref<PaletteItem[]>([]);
const recordItems = ref<PaletteItem[]>([]);

// 现有门户路由入口（与 src/router/index.ts 对应）
const pageEntries: Array<PaletteItem & { aliases: string }> = [
  { key: 'page-home', title: '首页', subtitle: '最新文章', path: '/', aliases: 'home shouye 首页' },
  { key: 'page-archives', title: '统计与归档', subtitle: '站点统计与按年归档', path: '/archives', aliases: 'archives statistics guidang tongji 归档 统计' },
  { key: 'page-tags', title: '标签墙', subtitle: '全部标签云', path: '/tags', aliases: 'tags biaoqian 标签 标签墙' },
  { key: 'page-friend', title: '友情链接', subtitle: '友链', path: '/friend', aliases: 'friend links youqing youLian 友情链接 友链' },
  { key: 'page-wall', title: '留言墙', subtitle: '留言', path: '/wall', aliases: 'wall message liuyan 留言墙 留言' },
  { key: 'page-record', title: '说说', subtitle: '日常动态', path: '/record', aliases: 'record shuoshuo dongtai 说说 动态' },
  { key: 'page-about', title: '关于我', subtitle: '关于', path: '/about', aliases: 'about guanyu 关于我 关于' },
  { key: 'page-fishpond', title: '鱼塘', subtitle: '友站聚合更新', path: '/fishpond', aliases: 'fishpond yutang rss 鱼塘 友站 聚合' },
  { key: 'page-milestone', title: '里程碑', subtitle: '重要节点时间轴', path: '/milestone', aliases: 'milestone lichengbei 里程碑 时间轴' },
  { key: 'page-album', title: '相册', subtitle: '照片', path: '/album', aliases: 'album photo xiangce zhaopian 相册 照片' },
  { key: 'page-equipment', title: '我的设备', subtitle: '设备', path: '/page/equipment', aliases: 'equipment device shebei 设备' },
];

const pageItems = computed<PaletteItem[]>(() => {
  const q = keyword.value.trim().toLowerCase();
  const matched = q
    ? pageEntries.filter((p) => p.aliases.toLowerCase().includes(q) || p.title.toLowerCase().includes(q))
    : pageEntries;
  return matched.map(({ aliases: _aliases, ...item }) => item);
});

const actionItems = computed<PaletteItem[]>(() => {
  const q = keyword.value.trim();
  if (!q) return [];
  return [{
    key: 'action-search-all',
    title: `查看“${q}”的全部搜索结果`,
    path: `/search?q=${encodeURIComponent(q)}`,
  }];
});

const groups = computed(() => {
  let index = 0;
  const withIndex = (items: PaletteItem[]): FlatItem[] =>
    items.map((item) => ({ ...item, flatIndex: index++ }));
  return [
    { name: '页面', items: withIndex(pageItems.value) },
    { name: '文章', items: withIndex(articleItems.value) },
    { name: '动态', items: withIndex(recordItems.value) },
    { name: '操作', items: withIndex(actionItems.value) },
  ];
});

const flatItems = computed<FlatItem[]>(() => groups.value.flatMap((g) => g.items));

watch(flatItems, () => { activeIndex.value = 0; });

// 分段渲染高亮：不使用 v-html，天然避免 XSS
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

const formatDate = (d?: string) => {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let requestSeq = 0;

const extractRows = (paged: any): any[] => {
  const rows = paged?.data ?? paged?.items ?? paged ?? [];
  return Array.isArray(rows) ? rows : [];
};

const toArticleItems = (rows: any[]): PaletteItem[] =>
  rows.slice(0, 6).map((item: any) => ({
    key: `article-${item.id}`,
    title: item.title || '无标题',
    subtitle: item.summary || '',
    meta: [formatDate(item.createdTime || item.createTime), item.categoryName].filter(Boolean).join(' · '),
    path: `/article/${item.id}`,
  }));

const toRecordItems = (rows: any[]): PaletteItem[] =>
  rows.slice(0, 5).map((item: any) => ({
    key: `record-${item.id}`,
    title: String(item.content || '').replace(/\s+/g, ' ').slice(0, 80),
    meta: [formatDate(item.createdTime), item.location].filter(Boolean).join(' · '),
    path: '/record',
  }));

const runSearch = async (q: string) => {
  const seq = ++requestSeq;
  loading.value = true;
  searchError.value = false;
  try {
    // 二期统一搜索：文章与动态一次返回，不再只过滤最近 20 条动态
    const res: any = await getBlogSearch({ keyword: q, pageIndex: 1, pageSize: 6, type: 'all' });
    if (seq !== requestSeq) return; // 已有更新的请求，丢弃过期结果
    articleItems.value = toArticleItems(extractRows(res?.data?.articles));
    recordItems.value = toRecordItems(extractRows(res?.data?.records));
  } catch {
    if (seq !== requestSeq) return;
    // 降级：一期旧逻辑（文章分页 keyword + 最近 20 条动态前端过滤）
    const [articleRes, recordRes] = await Promise.allSettled([
      getPublicArticles({ pageIndex: 1, pageSize: 6, keyword: q, status: 'Published' }),
      getPublicRecords({ pageIndex: 1, pageSize: 20, keyword: q }),
    ]);
    if (seq !== requestSeq) return;
    if (articleRes.status === 'fulfilled') {
      articleItems.value = toArticleItems(
        extractRows((articleRes.value as any)?.data),
      );
    } else {
      articleItems.value = [];
      searchError.value = true;
    }
    if (recordRes.status === 'fulfilled') {
      const lowerQ = q.toLowerCase();
      recordItems.value = toRecordItems(
        extractRows((recordRes.value as any)?.data).filter((item: any) =>
          String(item.content || '').toLowerCase().includes(lowerQ),
        ),
      );
    } else {
      recordItems.value = [];
    }
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch(keyword, (value) => {
  if (debounceTimer) clearTimeout(debounceTimer);
  const q = value.trim();
  if (!q) {
    requestSeq++;
    loading.value = false;
    searchError.value = false;
    articleItems.value = [];
    recordItems.value = [];
    return;
  }
  debounceTimer = setTimeout(() => runSearch(q), 250);
});

let previousOverflow = '';

const open = async () => {
  if (visible.value) return;
  visible.value = true;
  keyword.value = '';
  articleItems.value = [];
  recordItems.value = [];
  searchError.value = false;
  activeIndex.value = 0;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  await nextTick();
  inputRef.value?.focus();
};

const close = () => {
  visible.value = false;
  document.body.style.overflow = previousOverflow;
};

const go = (item: PaletteItem) => {
  close();
  router.push(item.path);
};

const move = (delta: number) => {
  const total = flatItems.value.length;
  if (total === 0) return;
  activeIndex.value = (activeIndex.value + delta + total) % total;
  nextTick(() => {
    listRef.value
      ?.querySelector(`#palette-item-${activeIndex.value}`)
      ?.scrollIntoView({ block: 'nearest' });
  });
};

const selectActive = () => {
  const item = flatItems.value[activeIndex.value];
  if (item) go(item);
};

const onEnter = (e: KeyboardEvent) => {
  if (e.isComposing) return; // 中文输入法组词确认不触发跳转
  e.preventDefault();
  selectActive();
};

const onGlobalKeydown = (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (visible.value) close();
    else open();
  } else if (e.key === 'Escape' && visible.value) {
    close();
  }
};

onMounted(() => window.addEventListener('keydown', onGlobalKeydown));
onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeydown);
  if (debounceTimer) clearTimeout(debounceTimer);
  requestSeq++;
  if (visible.value) document.body.style.overflow = previousOverflow;
});

defineExpose({ open, close });
</script>

<style scoped>
.palette-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 10vh 16px 16px;
  box-sizing: border-box;
}
.palette {
  width: 100%;
  max-width: 620px;
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  background: var(--portal-surface, #fff);
  color: var(--portal-text, #1d2129);
  border: 1px solid var(--portal-border, #eaecef);
  border-radius: 12px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.22);
  overflow: hidden;
}
.palette-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--portal-border, #eaecef);
}
.palette-search-icon { color: var(--portal-text-muted, #8a919f); flex-shrink: 0; }
.palette-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-size: 16px;
  color: var(--portal-text, #1d2129);
}
.palette-input::placeholder { color: var(--portal-text-muted, #8a919f); }
.palette-kbd,
.palette-footer kbd {
  font-family: inherit;
  font-size: 11px;
  line-height: 1;
  padding: 3px 6px;
  border: 1px solid var(--portal-border, #dcdfe6);
  border-bottom-width: 2px;
  border-radius: 4px;
  color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
}
.palette-results { overflow-y: auto; padding: 8px; }
.palette-hint {
  margin: 0;
  padding: 10px 12px;
  font-size: 13px;
  color: var(--portal-text-muted, #8a919f);
}
.palette-group-title {
  padding: 10px 12px 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--portal-text-muted, #8a919f);
}
.palette-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border-radius: 8px;
  cursor: pointer;
}
.palette-item.active { background: var(--portal-hover, #f0f2f5); }
.palette-item-main { flex: 1; min-width: 0; }
.palette-item-title {
  font-size: 15px;
  color: var(--portal-text, #1d2129);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.palette-item-subtitle {
  margin-top: 2px;
  font-size: 13px;
  color: var(--portal-text-secondary, #4e5969);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.palette-item-meta {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--portal-text-muted, #8a919f);
}
.palette-item mark {
  background: transparent;
  color: var(--portal-accent, #1e80ff);
  font-weight: 600;
}
.palette-footer {
  display: flex;
  gap: 16px;
  padding: 10px 16px;
  border-top: 1px solid var(--portal-border, #eaecef);
  font-size: 12px;
  color: var(--portal-text-muted, #8a919f);
}
.palette-footer kbd { margin-right: 4px; }
.palette-fade-enter-active,
.palette-fade-leave-active { transition: opacity 0.18s ease; }
.palette-fade-enter-from,
.palette-fade-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .palette-fade-enter-active,
  .palette-fade-leave-active { transition: none; }
}
</style>
