<template>
  <div class="article-page">
    <!-- 阅读进度条 -->
    <div
      class="reading-progress"
      role="progressbar"
      aria-label="阅读进度"
      :aria-valuenow="Math.round(progressPercent)"
      aria-valuemin="0"
      aria-valuemax="100"
      :style="{ width: progressPercent + '%' }"
    />

    <div class="article-detail-container" v-loading="loading">
      <div class="back-bar">
        <el-button link icon="ArrowLeft" @click="$router.push('/')">返回首页</el-button>
      </div>

      <el-empty v-if="!loading && !article" description="文章不存在或加载失败">
        <el-button type="primary" @click="$router.push('/')">返回首页</el-button>
      </el-empty>

      <template v-if="article">
        <header class="article-header">
          <h1 class="title">{{ article.title }}</h1>
          <div class="meta-info">
            <span class="meta-item"><el-icon><Calendar /></el-icon>{{ formatDate(article.createdTime || article.createTime) }}</span>
            <span class="meta-item" v-if="article.categoryName"><el-icon><Folder /></el-icon>{{ article.categoryName }}</span>
            <span class="meta-item"><el-icon><View /></el-icon>{{ article.viewCount || 0 }} 阅读</span>
            <span class="meta-item" v-if="wordCount > 0"><el-icon><Document /></el-icon>约 {{ wordCount.toLocaleString() }} 字</span>
            <span class="meta-item" v-if="wordCount > 0"><el-icon><Timer /></el-icon>预计阅读 {{ readingMinutes }} 分钟</span>
          </div>
          <div class="tags-box" v-if="article.tags && article.tags.length">
            <el-tag
              v-for="tag in article.tags"
              :key="tag.id"
              size="small"
              type="info"
              class="tag-item tag-link"
              :title="`查看标签「${tag.name}」下的文章`"
              @click="$router.push({ path: '/', query: { tagId: String(tag.id), tagName: tag.name } })"
            ># {{ tag.name }}</el-tag>
          </div>
        </header>

        <!-- 摘要框：优先用文章 summary 字段，缺失时取正文节选 -->
        <div class="summary-box" v-if="summaryText">
          <span class="summary-label">摘要</span>
          <p class="summary-text">{{ summaryText }}</p>
        </div>

        <!-- 移动端 / 窄屏目录（宽屏用右侧粘性目录） -->
        <details class="toc-mobile" v-if="tocItems.length > 1">
          <summary>目录</summary>
          <nav class="toc-nav">
            <a
              v-for="item in tocItems"
              :key="item.id"
              :class="['toc-link', `toc-level-${item.level}`, { active: activeTocId === item.id }]"
              :href="`#${item.id}`"
              @click.prevent="scrollToHeading(item.id)"
            >{{ item.text }}</a>
          </nav>
        </details>

        <div class="article-banner" v-if="article.coverUrl">
          <el-image :src="article.coverUrl" fit="cover" />
        </div>

        <div class="article-body markdown-body" v-html="parsedContent" ref="bodyRef" />

        <!-- 版权声明 + 分享 -->
        <div class="copyright-box">
          <p class="copyright-line"><span class="copyright-label">作者</span>{{ siteStore.authorName }}</p>
          <p class="copyright-line"><span class="copyright-label">标题</span>{{ article.title }}</p>
          <p class="copyright-line copyright-link-line">
            <span class="copyright-label">链接</span>
            <a :href="currentUrl" class="copyright-link">{{ currentUrl }}</a>
          </p>
          <p class="copyright-note">本文为原创内容，转载请注明出处并保留原文链接。</p>
          <div class="share-bar">
            <el-button size="small" :icon="Share" @click="copyArticleLink">
              {{ linkCopied ? '链接已复制' : '复制链接分享' }}
            </el-button>
          </div>
        </div>
      </template>
    </div>

    <!-- 相关推荐：同分类优先，不足时用随机文章补齐 -->
    <section class="related-section" v-if="article && relatedArticles.length">
      <h2 class="related-title">相关推荐</h2>
      <div class="related-grid">
        <article
          v-for="item in relatedArticles"
          :key="item.id"
          class="related-card"
          @click="$router.push(`/article/${item.id}`)"
        >
          <div class="related-cover" v-if="item.coverUrl">
            <el-image :src="item.coverUrl" fit="cover" lazy />
          </div>
          <div class="related-body">
            <h3 class="related-card-title">{{ item.title }}</h3>
            <p class="related-meta">
              <span v-if="item.categoryName">{{ item.categoryName }}</span>
              <span>{{ formatDate(item.createdTime || item.createTime) }}</span>
            </p>
          </div>
        </article>
      </div>
    </section>

    <!-- 上一篇 / 下一篇 -->
    <div class="adjacent-nav" v-if="article && (prevArticle || nextArticle)">
      <div class="adjacent-item prev" v-if="prevArticle" @click="$router.push(`/article/${prevArticle.id}`)">
        <span class="adj-label">← 上一篇</span>
        <span class="adj-title">{{ prevArticle.title }}</span>
        <span class="adj-date" v-if="prevArticle.createdTime">{{ formatDate(prevArticle.createdTime) }}</span>
      </div>
      <div class="adjacent-item adjacent-spacer" v-else />
      <div class="adjacent-item next" v-if="nextArticle" @click="$router.push(`/article/${nextArticle.id}`)">
        <span class="adj-label">下一篇 →</span>
        <span class="adj-title">{{ nextArticle.title }}</span>
        <span class="adj-date" v-if="nextArticle.createdTime">{{ formatDate(nextArticle.createdTime) }}</span>
      </div>
      <div class="adjacent-item adjacent-spacer" v-else />
    </div>

    <!-- ====== 评论区 ====== -->
    <div class="comment-wrap" v-if="article">
      <CommentArea :article-id="article.id" />
    </div>

    <!-- 右侧粘性 TOC 目录 -->
    <aside class="toc-sidebar" v-if="tocItems.length > 1">
      <div class="toc-title">目录</div>
      <nav class="toc-nav">
        <a
          v-for="item in tocItems"
          :key="item.id"
          :class="['toc-link', `toc-level-${item.level}`, { active: activeTocId === item.id }]"
          :href="`#${item.id}`"
          @click.prevent="scrollToHeading(item.id)"
        >{{ item.text }}</a>
      </nav>
    </aside>

    <!-- 回到顶部 -->
    <transition name="fade">
      <div v-show="showBackTop" class="back-to-top" @click="scrollToTop">
        <el-icon :size="20"><ArrowUp /></el-icon>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Calendar, Folder, View, ArrowLeft, ArrowUp, Document, Timer, Share } from '@element-plus/icons-vue';
import { getPublicArticleDetail, getPublicArticles, getRandomArticles, getArticleNeighbors } from '@/api/portal';
import { setSeo } from '@/utils/seo';
import { useSiteStore } from '@/store/modules/site';
import CommentArea from './components/CommentArea.vue';
import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';

defineOptions({ name: 'PortalArticle' });

const route = useRoute();
const siteStore = useSiteStore();
const bodyRef = ref<HTMLElement>();

const loading = ref(false);
const article = ref<any>(null);
const prevArticle = ref<any>(null);
const nextArticle = ref<any>(null);
const relatedArticles = ref<any[]>([]);
const currentUrl = ref('');
const linkCopied = ref(false);

// === Marked ===
const marked = new Marked(markedHighlight({
  emptyLangClass: 'hljs', langPrefix: 'hljs language-',
  highlight(code: string, lang: string) {
    return hljs.highlight(code, { language: hljs.getLanguage(lang) ? lang : 'plaintext' }).value;
  },
}));
marked.setOptions({ breaks: true, gfm: true });

const parsedContent = computed(() => {
  if (!article.value?.content) return '';
  return marked.parse(article.value.content) as string;
});

// === 纯文本提取（摘要节选 / 字数统计共用） ===
const plainText = computed(() => {
  const raw: string = article.value?.content || '';
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^[#>*\-+\s]+/gm, '')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
});

const summaryText = computed(() => {
  const summary = typeof article.value?.summary === 'string' ? article.value.summary.trim() : '';
  if (summary) return summary;
  if (!plainText.value) return '';
  return plainText.value.length > 140 ? plainText.value.slice(0, 140) + '…' : plainText.value;
});

// 字数：中文按字计，英文按词计（不含代码块）；阅读时长按约 400 字/分估算
const wordCount = computed(() => {
  const text = plainText.value;
  if (!text) return 0;
  const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const words = (text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  return cjk + words;
});

const readingMinutes = computed(() => Math.max(1, Math.ceil(wordCount.value / 400)));

// === TOC：以渲染后 DOM 标题为准，补 id 后生成目录 ===
interface TocItem { id: string; text: string; level: number; }
const tocItems = ref<TocItem[]>([]);
const activeTocId = ref('');
let observer: IntersectionObserver | null = null;

const slugify = (text: string) =>
  'h-' + (text.trim().toLowerCase().replace(/[^\w\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '') || 'section');

const buildTOC = () => {
  tocItems.value = [];
  activeTocId.value = '';
  observer?.disconnect();
  observer = null;
  const headings = bodyRef.value?.querySelectorAll('h1, h2, h3');
  if (!headings || headings.length === 0) return;
  const used = new Set<string>();
  const items: TocItem[] = [];
  headings.forEach((h) => {
    const text = (h.textContent || '').trim();
    if (!text) return;
    let id = h.id || slugify(text);
    if (used.has(id)) {
      let n = 2;
      while (used.has(`${id}-${n}`)) n++;
      id = `${id}-${n}`;
    }
    used.add(id);
    h.id = id;
    items.push({ id, text, level: Number(h.tagName.slice(1)) });
  });
  tocItems.value = items;
  if (items.length === 0) return;
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { activeTocId.value = e.target.id; break; }
      }
    },
    { rootMargin: '-60px 0px -70% 0px', threshold: 0 },
  );
  headings.forEach(h => { if (h.id) observer!.observe(h); });
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const scrollToHeading = (id: string) => {
  document.getElementById(id)?.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
  activeTocId.value = id;
};

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
};

// === 代码块增强：语言标签 + 复制按钮（注入文本一律 textContent） ===
let codeCleanups: Array<() => void> = [];
const cleanupCodeBlocks = () => {
  codeCleanups.forEach(fn => fn());
  codeCleanups = [];
};

const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error('clipboard unavailable');
  } catch {
    // 非安全上下文等场景的降级复制
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
};

const enhanceCodeBlocks = () => {
  cleanupCodeBlocks();
  const pres = bodyRef.value?.querySelectorAll('pre');
  if (!pres) return;
  pres.forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-block-wrap')) return;
    const code = pre.querySelector('code');
    const langClass = code ? Array.from(code.classList).find(c => c.startsWith('language-')) : '';
    const lang = langClass ? langClass.replace('language-', '') : 'text';

    const wrap = document.createElement('div');
    wrap.className = 'code-block-wrap';
    const header = document.createElement('div');
    header.className = 'code-block-header';
    const label = document.createElement('span');
    label.className = 'code-block-lang';
    label.textContent = lang;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = '复制';
    header.appendChild(label);
    header.appendChild(btn);

    pre.parentNode?.insertBefore(wrap, pre);
    wrap.appendChild(header);
    wrap.appendChild(pre);

    let timer = 0;
    const onClick = async () => {
      const ok = await copyText(code?.textContent || pre.textContent || '');
      btn.textContent = ok ? '已复制' : '复制失败';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { btn.textContent = '复制'; }, 2000);
    };
    btn.addEventListener('click', onClick);
    codeCleanups.push(() => {
      btn.removeEventListener('click', onClick);
      window.clearTimeout(timer);
    });
  });
};

// === 分享：复制链接 ===
let shareTimer = 0;
const copyArticleLink = async () => {
  const ok = await copyText(currentUrl.value || window.location.href);
  if (ok) {
    linkCopied.value = true;
    ElMessage.success('链接已复制，去分享吧');
    window.clearTimeout(shareTimer);
    shareTimer = window.setTimeout(() => { linkCopied.value = false; }, 2000);
  } else {
    ElMessage.error('复制失败，请手动复制地址栏链接');
  }
};

// === 滚动监听 (进度条 + 回到顶部)，只注册一次 ===
const progressPercent = ref(0);
const showBackTop = ref(false);

const onScroll = () => {
  const st = document.documentElement.scrollTop;
  showBackTop.value = st > 400;
  const body = bodyRef.value;
  if (body) {
    // 以正文区域为基准计算阅读进度
    const rect = body.getBoundingClientRect();
    const total = rect.height - window.innerHeight + 80;
    progressPercent.value = total > 0
      ? Math.min(100, Math.max(0, ((-rect.top + 80) / total) * 100))
      : (rect.top <= 80 ? 100 : 0);
  } else {
    const ch = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    progressPercent.value = ch > 0 ? Math.min((st / ch) * 100, 100) : 0;
  }
};

// === 上下篇（二期 neighbors 接口优先，失败降级一期分页推算）+ 相关推荐 ===
const extractList = (res: any): any[] => {
  const list = res?.data?.data ?? res?.data?.items ?? res?.data ?? [];
  return Array.isArray(list) ? list : [];
};

const fetchAdjacentAndRelated = async (token: number) => {
  prevArticle.value = null;
  nextArticle.value = null;
  relatedArticles.value = [];
  const currentId = article.value?.id;
  if (!currentId) return;

  // 上下篇优先走二期 neighbors 接口（previous=更早，next=更新，与模板上一篇/下一篇一致），
  // 与相关推荐所需的分页请求并行发出；接口失败时降级为一期前 100 篇推算。
  const neighborsPromise = getArticleNeighbors(currentId)
    .then((res: any) => res?.data ?? null)
    .catch(() => null);

  let list: any[] = [];
  try {
    const res = await getPublicArticles({ pageIndex: 1, pageSize: 100, status: 'Published' });
    list = extractList(res);
  } catch { /* 降级：无相关推荐，不编造数据 */ }
  if (token !== loadToken) return;

  const dated = list.filter(a => !Number.isNaN(Date.parse(a.createdTime || a.createTime || '')));
  const sorted = dated.length === list.length && list.length > 0
    ? [...list].sort((a, b) => Date.parse(b.createdTime || b.createTime) - Date.parse(a.createdTime || a.createTime))
    : list;

  const neighbors = await neighborsPromise;
  if (token !== loadToken) return;
  if (neighbors && ('previous' in neighbors || 'next' in neighbors)) {
    prevArticle.value = neighbors.previous || null;
    nextArticle.value = neighbors.next || null;
  } else {
    // 降级推算：按发布时间排序后，上一篇=更早一篇，下一篇=更新一篇。
    // 当前文章不在前 100 篇内时上下篇不可用（降级隐藏）。
    const idx = sorted.findIndex((a: any) => String(a.id) === String(currentId));
    if (idx >= 0) {
      if (sorted === list && dated.length !== list.length) {
        // 无可靠日期时沿用原有顺序映射
        if (idx > 0) prevArticle.value = sorted[idx - 1];
        if (idx < sorted.length - 1) nextArticle.value = sorted[idx + 1];
      } else {
        if (idx < sorted.length - 1) prevArticle.value = sorted[idx + 1];
        if (idx > 0) nextArticle.value = sorted[idx - 1];
      }
    }
  }

  // 相关推荐：同分类优先
  const categoryId = article.value?.categoryId;
  const categoryName = article.value?.categoryName;
  const seen = new Set<string>([String(currentId)]);
  const related: any[] = [];
  for (const item of sorted) {
    if (related.length >= 4) break;
    const sameCategory = categoryId
      ? String(item.categoryId) === String(categoryId)
      : !!categoryName && item.categoryName === categoryName;
    if (sameCategory && !seen.has(String(item.id))) {
      seen.add(String(item.id));
      related.push(item);
    }
  }
  // 同分类不足时用随机文章补齐（现有 /article/random 接口）
  if (related.length < 4) {
    try {
      const res = await getRandomArticles(8);
      for (const item of extractList(res)) {
        if (related.length >= 4) break;
        if (!seen.has(String(item.id))) {
          seen.add(String(item.id));
          related.push(item);
        }
      }
    } catch { /* 降级：只展示同分类结果 */ }
  }
  if (token !== loadToken) return;
  relatedArticles.value = related;
};

// === 加载 ===
let loadToken = 0;
const loadArticle = async (id: string) => {
  const token = ++loadToken;
  loading.value = true;
  article.value = null;
  tocItems.value = [];
  activeTocId.value = '';
  prevArticle.value = null;
  nextArticle.value = null;
  relatedArticles.value = [];
  linkCopied.value = false;
  progressPercent.value = 0;
  cleanupCodeBlocks();
  observer?.disconnect();
  observer = null;
  try {
    const res = await getPublicArticleDetail(id);
    if (token !== loadToken) return;
    article.value = res.data?.data || res.data;
    currentUrl.value = window.location.href;
    // 文章级 SEO：标题 / 摘要（summary 优先，正文节选兜底）/ 封面 OG 图
    if (article.value) {
      setSeo({
        title: article.value.title || '文章详情',
        description: summaryText.value || undefined,
        image: article.value.coverUrl || undefined,
        type: 'article',
        path: `/article/${article.value.id ?? id}`,
      });
    }
    await nextTick();
    if (token !== loadToken) return;
    buildTOC();
    enhanceCodeBlocks();
    onScroll();
    fetchAdjacentAndRelated(token);
  } catch { /* article 保持 null，模板展示空状态 */ } finally {
    if (token === loadToken) loading.value = false;
  }
};

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  const id = route.params.id as string;
  if (id) loadArticle(id);
});

onUnmounted(() => {
  loadToken++;
  window.removeEventListener('scroll', onScroll);
  observer?.disconnect();
  observer = null;
  cleanupCodeBlocks();
  window.clearTimeout(shareTimer);
});

// 监听路由参数变化（SPA 内导航到其他文章）
watch(() => route.params.id, (newId, oldId) => {
  if (!newId || newId === oldId) return;
  window.scrollTo({ top: 0 });
  loadArticle(newId as string);
});

const formatDate = (d: string) => {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};
</script>

<style scoped>
/* 进度条 */
.reading-progress {
  position: fixed; top: 0; left: 0; height: 3px; background: linear-gradient(90deg, #1e80ff, #67c23a);
  z-index: 200; transition: width .15s linear;
}

.article-page { position: relative; }

/* 正文容器 */
.article-detail-container {
  max-width: 760px; margin: 0 auto; background: #fff; padding: 40px 48px;
  border-radius: 10px; border: 1px solid #f0f0f0;
}
.back-bar { margin-bottom: 24px; }
.article-header { margin-bottom: 28px; text-align: center; }
.title { font-size: 30px; font-weight: 700; color: #1d2129; line-height: 1.4; margin: 0 0 16px; }
.meta-info { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px 18px; font-size: 13px; color: #8a919f; margin-bottom: 12px; }
.meta-item { display: flex; align-items: center; gap: 4px; }
.tags-box { display: flex; justify-content: center; flex-wrap: wrap; gap: 6px; }
.tag-item { border: none; background: #f4f5f5; }
.tag-link { cursor: pointer; }
.tag-link:hover { color: #1e80ff; }
.article-banner { width: 100%; height: 340px; border-radius: 8px; overflow: hidden; margin-bottom: 32px; }
.article-banner .el-image { width: 100%; height: 100%; }

/* 摘要框 */
.summary-box {
  display: flex; gap: 12px; align-items: flex-start;
  background: #f4f8ff; border: 1px solid #e1ecff; border-left: 4px solid #1e80ff;
  border-radius: 6px; padding: 14px 16px; margin-bottom: 28px;
}
.summary-label {
  flex-shrink: 0; font-size: 12px; font-weight: 600; color: #fff;
  background: #1e80ff; border-radius: 4px; padding: 2px 8px; margin-top: 2px;
}
.summary-text { margin: 0; font-size: 14px; line-height: 1.75; color: #4e5969; }

/* Markdown 渲染 */
.article-body { color: #2c3e50; font-size: 16px; line-height: 1.85; word-wrap: break-word; }
:deep(.markdown-body) h1, :deep(.markdown-body) h2, :deep(.markdown-body) h3 { color: #1d2129; font-weight: 600; margin-top: 32px; margin-bottom: 14px; scroll-margin-top: 70px; }
:deep(.markdown-body) h1 { font-size: 24px; border-bottom: 1px solid #eef2f5; padding-bottom: 8px; }
:deep(.markdown-body) h2 { font-size: 20px; border-bottom: 1px solid #eef2f5; padding-bottom: 6px; }
:deep(.markdown-body) h3 { font-size: 17px; }
:deep(.markdown-body) p { margin-bottom: 18px; }
:deep(.markdown-body) img { max-width: 100%; height: auto; display: block; margin: 14px auto; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,.06); }
:deep(.markdown-body) pre { background: #1e1e1e; padding: 16px; overflow: auto; font-size: 14px; line-height: 1.6; border-radius: 6px; margin-bottom: 18px; }
:deep(.markdown-body) blockquote { margin: 16px 0; padding: 0 14px; color: #57606a; border-left: 4px solid #e1e4e6; background: #f8f9fa; border-radius: 0 4px 4px 0; }
:deep(.markdown-body) code:not([class]) { background: rgba(175,184,193,.2); padding: 2px 5px; font-size: 85%; border-radius: 4px; }

/* 代码块增强（DOM 注入节点） */
:deep(.code-block-wrap) { margin-bottom: 18px; border-radius: 6px; overflow: hidden; background: #1e1e1e; }
:deep(.code-block-wrap) pre { margin-bottom: 0; border-radius: 0; }
:deep(.code-block-header) {
  display: flex; align-items: center; justify-content: space-between;
  padding: 6px 12px; background: #2d2d2d; border-bottom: 1px solid #3a3a3a;
}
:deep(.code-block-lang) { font-size: 12px; color: #9da5b4; font-family: monospace; text-transform: lowercase; }
:deep(.code-copy-btn) {
  font-size: 12px; color: #c9d1d9; background: transparent; border: 1px solid #4a4a4a;
  border-radius: 4px; padding: 2px 10px; cursor: pointer; transition: all .15s;
}
:deep(.code-copy-btn:hover) { color: #fff; border-color: #1e80ff; background: rgba(30,128,255,.25); }

/* 版权声明 + 分享 */
.copyright-box {
  margin-top: 40px; background: #f8f9fa; border: 1px solid #eef2f5;
  border-radius: 8px; padding: 18px 20px; font-size: 13px; color: #4e5969;
}
.copyright-line { margin: 0 0 6px; display: flex; gap: 10px; }
.copyright-label { flex-shrink: 0; font-weight: 600; color: #1d2129; }
.copyright-link { color: #1e80ff; text-decoration: none; word-break: break-all; }
.copyright-link:hover { text-decoration: underline; }
.copyright-note { margin: 10px 0 0; color: #8a919f; }
.share-bar { margin-top: 14px; }

/* 相关推荐 */
.related-section { max-width: 760px; margin: 32px auto 0; }
.related-title { font-size: 18px; font-weight: 600; color: #1d2129; margin: 0 0 16px; }
.related-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.related-card {
  display: flex; gap: 14px; background: #fff; border: 1px solid #f0f0f0;
  border-radius: 8px; padding: 14px; cursor: pointer; transition: all .2s; min-width: 0;
}
.related-card:hover { border-color: #1e80ff; box-shadow: 0 2px 8px rgba(30,128,255,.1); }
.related-cover { width: 96px; height: 72px; flex-shrink: 0; border-radius: 6px; overflow: hidden; }
.related-cover .el-image { width: 100%; height: 100%; }
.related-body { min-width: 0; display: flex; flex-direction: column; justify-content: center; }
.related-card-title {
  font-size: 14px; font-weight: 500; color: #1d2129; margin: 0 0 6px; line-height: 1.5;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.related-meta { margin: 0; font-size: 12px; color: #8a919f; display: flex; gap: 10px; }

/* 评论区与正文同宽 */
.comment-wrap { max-width: 760px; margin: 0 auto; }

/* 上下篇 */
.adjacent-nav { display: flex; max-width: 760px; margin: 32px auto 0; gap: 16px; }
.adjacent-item { flex: 1; background: #fff; border: 1px solid #f0f0f0; border-radius: 8px; padding: 16px 20px; cursor: pointer; transition: all .2s; }
.adjacent-item:hover { border-color: #1e80ff; box-shadow: 0 2px 8px rgba(30,128,255,.1); }
.adjacent-item.next { text-align: right; }
.adjacent-spacer { visibility: hidden; cursor: default; }
.adj-label { font-size: 12px; color: #8a919f; display: block; margin-bottom: 4px; }
.adj-title { font-size: 14px; color: #1d2129; font-weight: 500; }
.adj-date { font-size: 12px; color: #8a919f; display: block; margin-top: 4px; }

/* TOC 侧边栏（粘性固定） */
.toc-sidebar {
  position: fixed; left: calc(50% + 400px); top: 100px; width: 220px;
  max-height: calc(100vh - 140px); overflow-y: auto; z-index: 50;
  background: #fff; border: 1px solid #f0f0f0; border-radius: 8px; padding: 14px 12px;
}
.toc-title { font-size: 14px; font-weight: 600; color: #1d2129; margin-bottom: 10px; }
.toc-nav { display: flex; flex-direction: column; gap: 2px; }
.toc-link { font-size: 13px; color: #8a919f; text-decoration: none; padding: 4px 8px; border-radius: 4px; transition: all .15s; border-left: 2px solid transparent; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.toc-link:hover { color: #1e80ff; background: #f4f5f5; }
.toc-link.active { color: #1e80ff; font-weight: 500; border-left-color: #1e80ff; background: #e8f3ff; }
.toc-level-1 { font-weight: 500; }
.toc-level-2 { padding-left: 18px; font-size: 12px; }
.toc-level-3 { padding-left: 30px; font-size: 12px; }

/* 窄屏目录 */
.toc-mobile { display: none; }

/* 回到顶部 */
.back-to-top { position: fixed; right: 28px; bottom: 40px; width: 40px; height: 40px; background: #fff; border: 1px solid #e5e6eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.08); z-index: 100; transition: all .2s; }
.back-to-top:hover { border-color: #1e80ff; color: #1e80ff; transform: translateY(-2px); }
.fade-enter-active, .fade-leave-active { transition: opacity .3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 1200px) {
  .toc-sidebar { display: none; }
  .toc-mobile {
    display: block; background: #f8f9fa; border: 1px solid #eef2f5;
    border-radius: 6px; padding: 10px 14px; margin-bottom: 24px;
  }
  .toc-mobile summary { cursor: pointer; font-size: 14px; font-weight: 600; color: #1d2129; }
  .toc-mobile .toc-nav { margin-top: 8px; }
  .toc-mobile .toc-link { white-space: normal; }
}
@media (max-width: 768px) {
  .article-detail-container { padding: 20px 16px; }
  .title { font-size: 22px; }
  .article-banner { height: 200px; }
  .adjacent-nav { flex-direction: column; }
  .adjacent-spacer { display: none; }
  .related-grid { grid-template-columns: 1fr; }
  .summary-box { flex-direction: column; gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .reading-progress, .toc-link, .adjacent-item, .related-card, .back-to-top { transition: none; }
}
</style>
