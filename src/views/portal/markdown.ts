// src/views/portal/markdown.ts
// 门户 Markdown 渲染（静态页 / 关于页共用）：沿用现有 marked 配置（breaks + gfm），
// 渲染后做白名单净化再交给 v-html。项目未引入 DOMPurify 且三期不新增依赖，
// 故用 DOMParser + 标签/属性/协议白名单实现防 XSS：
// - 不在白名单的标签一律解包（保留文本子节点），危险标签连内容一起移除；
// - 属性只保留白名单，on* 事件、style 等全部丢弃；
// - href/src 只允许 http(s)/mailto/tel/站内相对路径，javascript:、data:text 等丢弃；
// - 外链补 target=_blank + rel=noopener noreferrer，图片补 loading=lazy。
import { Marked } from 'marked';

const marked = new Marked();
marked.setOptions({ breaks: true, gfm: true });

const ALLOWED_TAGS = new Set([
  'A', 'ABBR', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'DEL', 'DETAILS', 'DIV', 'EM',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'I', 'IMG', 'LI', 'OL', 'P', 'PRE',
  'S', 'SPAN', 'STRONG', 'SUB', 'SUMMARY', 'SUP', 'TABLE', 'TBODY', 'TD',
  'TFOOT', 'TH', 'THEAD', 'TR', 'U', 'UL',
]);

// 连内容一起移除的危险标签（其余非白名单标签仅解包保留文本）
const DROP_WITH_CONTENT = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON',
  'TEXTAREA', 'SELECT', 'OPTION', 'LINK', 'META', 'BASE', 'TITLE', 'NOSCRIPT',
  'TEMPLATE', 'SVG', 'MATH', 'VIDEO', 'AUDIO', 'SOURCE', 'CANVAS',
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  A: new Set(['href', 'title']),
  IMG: new Set(['src', 'alt', 'title']),
  CODE: new Set(['class']),
  TD: new Set(['align']),
  TH: new Set(['align']),
  OL: new Set(['start']),
  ABBR: new Set(['title']),
};

const isSafeUrl = (url: string, isImage: boolean): boolean => {
  const value = url.trim();
  if (!value) return false;
  // 站内相对路径 / 锚点
  if (value.startsWith('/') || value.startsWith('#') || value.startsWith('./') || value.startsWith('../')) {
    // 拒绝协议相对地址 //evil.com（会被当作外链协议继承）
    return !value.startsWith('//');
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return true;
    if (!isImage && (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:')) return true;
    if (isImage && parsed.protocol === 'data:' && /^data:image\//i.test(value)) return true;
    return false;
  } catch {
    return false;
  }
};

const sanitize = (html: string): string => {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (node: Node) => {
    // 先递归处理子节点快照，避免边遍历边改 DOM 漏检
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const el = child as HTMLElement;
      const tag = el.tagName.toUpperCase();
      if (DROP_WITH_CONTENT.has(tag)) {
        el.remove();
        return;
      }
      walk(el);
      if (!ALLOWED_TAGS.has(tag)) {
        // 解包：保留已净化的子节点，丢弃标签本身及其属性
        el.replaceWith(...Array.from(el.childNodes));
        return;
      }
      const allowed = ALLOWED_ATTRS[tag] || new Set<string>();
      Array.from(el.attributes).forEach((attr) => {
        if (!allowed.has(attr.name.toLowerCase())) el.removeAttribute(attr.name);
      });
      if (tag === 'A') {
        const href = el.getAttribute('href') || '';
        if (!isSafeUrl(href, false)) {
          el.removeAttribute('href');
        } else if (/^https?:\/\//i.test(href.trim())) {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      }
      if (tag === 'IMG') {
        const src = el.getAttribute('src') || '';
        if (!isSafeUrl(src, true)) {
          el.remove();
          return;
        }
        el.setAttribute('loading', 'lazy');
        el.setAttribute('referrerpolicy', 'no-referrer');
      }
      if (tag === 'CODE') {
        // 只保留 marked 生成的 language-* 类名
        const cls = (el.getAttribute('class') || '')
          .split(/\s+/)
          .filter((c) => /^language-[\w-]+$/.test(c))
          .join(' ');
        if (cls) el.setAttribute('class', cls);
        else el.removeAttribute('class');
      }
    });
  };
  walk(doc.body);
  return doc.body.innerHTML;
};

/** Markdown → 已净化 HTML，可直接 v-html。空内容返回空串。 */
export function renderMarkdown(content: string | null | undefined): string {
  if (!content || !String(content).trim()) return '';
  try {
    return sanitize(marked.parse(String(content)) as string);
  } catch {
    return '';
  }
}

/** Markdown → 纯文本节选（SEO description 等场景）。 */
export function markdownExcerpt(content: string | null | undefined, max = 140): string {
  if (!content) return '';
  const text = String(content)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^[#>*\-+\s]+/gm, '')
    .replace(/[`*_~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}
