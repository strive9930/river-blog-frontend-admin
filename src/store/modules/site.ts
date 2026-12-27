// src/store/modules/site.ts
// 站点全局配置；作者资料（姓名/头衔/简介/头像/社交链接）由后端
// identity author-profile 提供，后台静态页编辑 about 时同屏可改；
// 下方 defaults 仅为接口未上线/失败时的兜底，与后端迁移默认值一致。
import { defineStore } from 'pinia';

export interface SiteConfig {
  siteName: string;
  siteSubtitle: string;
  authorName: string;
  authorTitle: string;
  authorBio: string;
  authorAvatar: string;
  icpNumber: string;
  siteStartDate: string;
  socialLinks: { platform: string; url: string }[];
  thrivexBranding: boolean;
  sponsorName: string;
  sponsorUrl: string;
}

const defaults: SiteConfig = {
  siteName: 'RiverLi.Blog',
  siteSubtitle: '',
  authorName: 'GuanWen Li',
  authorTitle: '全栈工程师 / .NET & Vue 技术爱好者',
  authorBio: '专注 .NET 微服务与 Vue 3 前端生态',
  authorAvatar: '',
  icpNumber: '',
  siteStartDate: '',
  socialLinks: [
    { platform: 'GitHub', url: 'https://github.com' }
  ],
  thrivexBranding: false,
  sponsorName: '',
  sponsorUrl: ''
};

export const useSiteStore = defineStore('site', {
  state: () => ({
    config: { ...defaults } as SiteConfig,
    authorAvatarLoaded: false,
  }),

  getters: {
    siteName: (state) => state.config.siteName,
    siteSubtitle: (state) => state.config.siteSubtitle,
    authorName: (state) => state.config.authorName,
    authorTitle: (state) => state.config.authorTitle,
    authorBio: (state) => state.config.authorBio,
    authorAvatar: (state) => state.config.authorAvatar,
    icpNumber: (state) => state.config.icpNumber,
    siteStartDate: (state) => state.config.siteStartDate,
    socialLinks: (state) => state.config.socialLinks,
    thrivexBranding: (state) => state.config.thrivexBranding,
    sponsorName: (state) => state.config.sponsorName,
    sponsorUrl: (state) => state.config.sponsorUrl,
    runtimeDays: (state) => {
      if (!state.config.siteStartDate) return 0;
      const start = new Date(state.config.siteStartDate);
      const now = new Date();
      return Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    }
  },

  actions: {
    setAuthorAvatar(avatar: string) {
      this.config.authorAvatar = avatar || '';
      this.authorAvatarLoaded = true;
    },
    // 后台保存作者资料后即时同步（关于页/侧边栏/页脚共用同一 store）
    setAuthorProfile(profile: Partial<SiteConfig>) {
      if (typeof profile.authorName === 'string' && profile.authorName.trim()) {
        this.config.authorName = profile.authorName.trim();
      }
      if (typeof profile.authorTitle === 'string') this.config.authorTitle = profile.authorTitle;
      if (typeof profile.authorBio === 'string') this.config.authorBio = profile.authorBio;
      if (typeof profile.authorAvatar === 'string') this.config.authorAvatar = profile.authorAvatar;
      if (Array.isArray(profile.socialLinks)) {
        this.config.socialLinks = profile.socialLinks.filter(
          (l) => l && typeof l.platform === 'string' && typeof l.url === 'string' && l.platform && l.url,
        );
      }
      this.authorAvatarLoaded = true;
    },
    // 匿名拉取作者头像；用原生 fetch 静默失败（旧后端未上线时不弹错误、不阻塞页面）
    async fetchAuthorProfile(force = false) {
      if (this.authorAvatarLoaded && !force) return this.config.authorAvatar;
      try {
        const res = await fetch('/api/identity/auth/author-profile', {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return this.config.authorAvatar;
        const body = await res.json();
        const data = body?.data ?? body ?? {};
        // 旧后端只返回 avatar/authorName：缺失字段保留兜底默认；
        // socialLinks 为数组时以服务端为准（含空数组=后台已清空）
        this.setAuthorProfile({
          authorAvatar: typeof data.avatar === 'string' ? data.avatar : '',
          authorName: typeof data.authorName === 'string' ? data.authorName : undefined,
          authorTitle: typeof data.authorTitle === 'string' ? data.authorTitle : undefined,
          authorBio: typeof data.authorBio === 'string' ? data.authorBio : undefined,
          socialLinks: Array.isArray(data.socialLinks) ? data.socialLinks : undefined,
        });
      } catch {
        // 网络异常时保持首字母占位
      }
      return this.config.authorAvatar;
    },
  },
});
