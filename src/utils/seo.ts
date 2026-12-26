// src/utils/seo.ts
// 门户 SEO：路由切换 / 文章加载后统一更新 title、meta description、OG 与 canonical。
// 纯 DOM 操作，不引入依赖；爬虫不执行 JS 时只能看到 index.html 的基础 meta，
// 文章级 meta 需预渲染/服务端注入才能被抓取（见交付报告评估）。

export const SITE_NAME = 'RiverLi.Blog';
export const DEFAULT_DESCRIPTION =
  'RiverLi.Blog — 专注 .NET 微服务与 Vue 3 前端生态，记录全栈开发实践与技术思考。';

export interface SeoOptions {
  /** 页面标题（不含站点名后缀）；传空或与站点名相同则只显示站点名 */
  title?: string;
  description?: string;
  /** OG 图片，可为相对路径，会按当前 origin 补全为绝对地址 */
  image?: string;
  /** OG 类型，文章页传 'article'，其余默认 'website' */
  type?: string;
  /** canonical 路径，默认取当前 location.pathname（不含 query，避免筛选参数产生重复页） */
  path?: string;
}

const truncate = (text: string, max = 160): string => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean;
};

const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const upsertCanonical = (href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

const toAbsolute = (url: string): string => {
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return url;
  }
};

export function setSeo(options: SeoOptions = {}) {
  if (typeof document === 'undefined') return;
  const pageTitle = (options.title || '').trim();
  const fullTitle =
    !pageTitle || pageTitle === SITE_NAME ? SITE_NAME : `${pageTitle} | ${SITE_NAME}`;
  const description = truncate(options.description || DEFAULT_DESCRIPTION);
  const image = options.image ? toAbsolute(options.image) : '';
  const url = toAbsolute(options.path || window.location.pathname);

  document.title = fullTitle;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:type', options.type || 'website');
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:image', image);
  upsertMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);
  upsertCanonical(url);
}
