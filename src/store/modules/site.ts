// src/store/modules/site.ts
// 站点全局配置；作者头像由后端 author-profile 提供（Admin 账号头像），
// 未设置时为空，前端以作者名首字母占位，不再使用外部机器人图。
import { defineStore } from 'pinia';

export interface SiteConfig {
  siteName: string;
  siteSubtitle: string;
  authorName: string;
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
    // 匿名拉取作者头像；用原生 fetch 静默失败（旧后端未上线时不弹错误、不阻塞页面）
    async fetchAuthorProfile(force = false) {
      if (this.authorAvatarLoaded && !force) return this.config.authorAvatar;
      try {
        const res = await fetch('/api/identity/auth/author-profile', {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return this.config.authorAvatar;
        const body = await res.json();
        const avatar = body?.data?.avatar ?? body?.avatar ?? '';
        this.setAuthorAvatar(typeof avatar === 'string' ? avatar : '');
      } catch {
        // 网络异常时保持首字母占位
      }
      return this.config.authorAvatar;
    },
  },
});
