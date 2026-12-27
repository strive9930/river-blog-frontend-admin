<template>
  <div class="about-page">
    <h2 class="page-title">🙋 {{ pageTitle }}</h2>
    <div class="about-card">
      <div class="about-avatar">
        <el-avatar :size="96" :src="siteStore.authorAvatar || undefined" class="author-avatar">
          {{ siteStore.authorName.charAt(0).toUpperCase() }}
        </el-avatar>
      </div>
      <h3 class="about-name">{{ siteStore.authorName }}</h3>
      <p v-if="siteStore.authorTitle" class="about-role">{{ siteStore.authorTitle }}</p>
      <p v-if="siteStore.authorBio" class="about-intro">{{ siteStore.authorBio }}</p>
      <div v-if="siteStore.socialLinks.length > 0" class="about-social">
        <a
          v-for="link in siteStore.socialLinks"
          :key="link.platform"
          :href="link.url"
          :target="link.url.startsWith('mailto:') ? undefined : '_blank'"
          rel="noopener noreferrer"
          class="social-chip"
        >{{ link.platform }}</a>
      </div>
      <!-- 优先渲染后台静态页 about 的 Markdown（已净化），失败/未配置时降级为下方内置内容 -->
      <div class="about-bio markdown-body" v-html="parsedBio" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalAbout' });

import { ref, computed, onMounted } from 'vue';
import { useSiteStore } from '@/store/modules/site';
import { getStaticPage } from '@/api/portal';
import { setSeo } from '@/utils/seo';
import { renderMarkdown, markdownExcerpt } from '../markdown';
import { unwrapObject } from '../portal-utils';

const siteStore = useSiteStore();

// 内置兜底内容：后台静态页 about 未配置/未发布/接口失败时展示，不要删除
const bio = `## 👋 你好！

我是一名热爱技术的全栈工程师，目前专注于 **.NET 微服务架构** 与 **Vue 3 前端生态**。

### 🛠 技术栈
- **后端**: .NET 9, ASP.NET Core, Entity Framework Core, Redis, RabbitMQ
- **前端**: Vue 3, TypeScript, Element Plus, Vite
- **数据库**: PostgreSQL, SQL Server, MongoDB
- **DevOps**: Docker, Kubernetes, GitHub Actions, YARP

### 📬 联系方式
- **Email**: riverli@example.com
- **GitHub**: [github.com/riverli](https://github.com)

### 📝 关于本站
本站基于 **整洁架构 (Clean Architecture)** 构建，采用微服务拆分：
- Identity 服务 — 认证与权限
- Blog 服务 — 文章与内容管理
- OSS 存储 — 阿里云对象存储

前端使用 Vue 3 + Element Plus，支持 Dark Mode 与 Markdown 实时渲染。
`;

const remoteTitle = ref('');
const remoteContent = ref('');
const pageTitle = computed(() => remoteTitle.value || '关于我');
const parsedBio = computed(() => renderMarkdown(remoteContent.value || bio));

onMounted(async () => {
  try {
    const res = await getStaticPage('about');
    const data = unwrapObject(res);
    if (data && data.isPublished !== false && String(data.content || '').trim()) {
      remoteContent.value = data.content;
      remoteTitle.value = typeof data.title === 'string' ? data.title.trim() : '';
      setSeo({
        title: remoteTitle.value || '关于我',
        description: markdownExcerpt(data.content) || undefined,
        path: '/about',
      });
    }
  } catch {
    // 静态页接口未上线/未配置：降级为内置内容不白屏（拦截器仍会弹一次错误提示，
    // 如需完全静默需给 request 拦截器加 silent 选项，超出门户改动范围，见交付报告）
  }
});
</script>

<style scoped>
.about-page { max-width: 700px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 24px; }
.about-card {
  background: var(--portal-surface, #fff);
  border-radius: 10px;
  border: 1px solid var(--portal-border, #f0f0f0);
  padding: 36px 40px;
  text-align: center;
  transition: background-color .25s ease, border-color .25s ease;
}
.about-avatar { margin-bottom: 16px; }
.author-avatar { font-size: 36px; }
.about-name { font-size: 22px; color: var(--portal-text, #1d2129); margin: 0 0 4px; }
.about-role { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 8px; }
.about-intro { font-size: 14px; line-height: 1.7; color: var(--portal-text-secondary, #4e5969); margin: 0 auto 16px; max-width: 520px; }
.about-social { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; margin: 0 0 24px; }
.social-chip {
  font-size: 13px; color: var(--portal-text-secondary, #4e5969); text-decoration: none;
  border: 1px solid var(--portal-border, #eaecef); border-radius: 999px; padding: 5px 14px;
  background: var(--portal-surface-muted, #f4f5f5); transition: color .2s, border-color .2s;
}
.social-chip:hover { color: var(--portal-accent, #1e80ff); border-color: var(--portal-accent, #1e80ff); }
.about-bio { text-align: left; font-size: 15px; line-height: 1.8; color: var(--portal-text-secondary, #4e5969); word-break: break-word; }
:deep(.about-bio) h1, :deep(.about-bio) h2, :deep(.about-bio) h3,
:deep(.about-bio) h4 { color: var(--portal-text, #1d2129); margin: 20px 0 10px; line-height: 1.4; }
:deep(.about-bio) p { margin: 0 0 14px; }
:deep(.about-bio) ul, :deep(.about-bio) ol { padding-left: 20px; margin: 0 0 14px; }
:deep(.about-bio) a { color: var(--portal-accent, #1e80ff); text-decoration: none; }
:deep(.about-bio) a:hover { text-decoration: underline; }
:deep(.about-bio) img { max-width: 100%; height: auto; border-radius: 8px; }
:deep(.about-bio) code {
  background: var(--portal-surface-muted, #f4f5f5);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 85%;
}
:deep(.about-bio) pre {
  background: var(--portal-surface-muted, #f4f5f5);
  border: 1px solid var(--portal-border, #eaecef);
  border-radius: 8px;
  padding: 14px 16px;
  overflow-x: auto;
}
:deep(.about-bio) pre code { background: transparent; padding: 0; }
:deep(.about-bio) blockquote {
  margin: 0 0 14px;
  padding: 4px 16px;
  border-left: 3px solid var(--portal-border, #eaecef);
  color: var(--portal-text-muted, #8a919f);
}
:deep(.about-bio) table { border-collapse: collapse; width: 100%; margin: 0 0 14px; display: block; overflow-x: auto; }
:deep(.about-bio) th, :deep(.about-bio) td { border: 1px solid var(--portal-border, #eaecef); padding: 8px 12px; text-align: left; }
@media (max-width: 600px) {
  .about-card { padding: 28px 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .about-card { transition: none; }
}
</style>
