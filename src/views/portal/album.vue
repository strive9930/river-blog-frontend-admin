<template>
  <div class="album-page">
    <h2 class="page-title">📷 相册</h2>
    <p class="page-desc">用照片记录生活与远方</p>

    <div v-loading="loading">
      <el-empty v-if="!loading && loadError" description="相册加载失败" :image-size="80">
        <el-button type="primary" @click="fetchAlbums">重新加载</el-button>
      </el-empty>
      <el-empty v-else-if="!loading && albums.length === 0" description="暂无相册" :image-size="80" />

      <div class="album-grid" v-else>
        <article
          class="album-card"
          v-for="album in albums"
          :key="album.id"
          @click="$router.push(`/album/${album.id}`)"
        >
          <div class="album-cover">
            <el-image v-if="album.coverUrl" :src="album.coverUrl" fit="cover" lazy :alt="album.title || album.name || '相册封面'">
              <template #error>
                <div class="album-cover-error">封面加载失败</div>
              </template>
            </el-image>
            <div class="album-cover-error" v-else>暂无封面</div>
          </div>
          <div class="album-info">
            <h3 class="album-name">{{ album.title || album.name || '未命名相册' }}</h3>
            <p class="album-desc" v-if="album.description">{{ album.description }}</p>
            <p class="album-count">{{ album.photoCount ?? 0 }} 张照片</p>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalAlbum' });

import { ref, onMounted } from 'vue';
import { getAlbums } from '@/api/portal';
import { unwrapList, sortByOrder } from './portal-utils';

const loading = ref(false);
const loadError = ref(false);
const albums = ref<any[]>([]);

const fetchAlbums = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await getAlbums();
    albums.value = sortByOrder(unwrapList(res).filter((item) => item && item.isVisible !== false));
  } catch {
    albums.value = [];
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(fetchAlbums);
</script>

<style scoped>
.album-page { max-width: 960px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 24px; }
.album-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.album-card {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #f0f0f0);
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  transition: border-color .2s, box-shadow .2s, transform .2s, background-color .25s ease;
}
.album-card:hover {
  border-color: var(--portal-accent, #1e80ff);
  box-shadow: 0 6px 16px rgba(30,128,255,.1);
  transform: translateY(-2px);
}
.album-cover { aspect-ratio: 4 / 3; background: var(--portal-surface-muted, #f4f5f5); }
.album-cover :deep(.el-image) { width: 100%; height: 100%; display: block; }
.album-cover-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 120px;
  font-size: 13px;
  color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
}
.album-info { padding: 16px 18px; }
.album-name { font-size: 16px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.album-desc {
  font-size: 13px;
  line-height: 1.6;
  color: var(--portal-text-secondary, #4e5969);
  margin: 0 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.album-count { font-size: 12px; color: var(--portal-text-muted, #8a919f); margin: 0; }
@media (prefers-reduced-motion: reduce) {
  .album-card { transition: none; }
  .album-card:hover { transform: none; }
}
</style>
