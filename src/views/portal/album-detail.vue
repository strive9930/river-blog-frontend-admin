<template>
  <div class="album-detail-page">
    <div class="back-bar">
      <el-button link icon="ArrowLeft" @click="$router.push('/album')">返回相册</el-button>
    </div>
    <h2 class="page-title">{{ album?.title || album?.name || '相册详情' }}</h2>
    <p class="page-desc" v-if="album?.description">{{ album.description }}</p>

    <div v-loading="loading">
      <el-empty v-if="!loading && loadError" description="照片加载失败，相册可能不存在" :image-size="80">
        <el-button type="primary" @click="fetchPhotos">重新加载</el-button>
        <el-button @click="$router.push('/album')">返回相册</el-button>
      </el-empty>
      <el-empty v-else-if="!loading && photos.length === 0" description="这个相册还没有照片" :image-size="80" />

      <!-- 照片网格：复用现有 el-image 预览（与动态页一致），懒加载 -->
      <div class="photo-grid" v-else>
        <figure class="photo-item" v-for="(photo, index) in photos" :key="photo.id ?? photo.imageUrl">
          <el-image
            class="photo-image"
            :src="photo.imageUrl"
            fit="cover"
            lazy
            :preview-src-list="previewList"
            :initial-index="index"
            preview-teleported
            hide-on-click-modal
            :alt="photo.title || `照片 ${index + 1}`"
          >
            <template #error>
              <div class="photo-error">图片加载失败</div>
            </template>
          </el-image>
          <figcaption class="photo-caption" v-if="photo.title || photo.description">
            <span class="photo-title" v-if="photo.title">{{ photo.title }}</span>
            <span class="photo-desc" v-if="photo.description">{{ photo.description }}</span>
          </figcaption>
        </figure>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalAlbumDetail' });

import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getAlbumPhotos, getAlbums } from '@/api/portal';
import { setSeo } from '@/utils/seo';
import { unwrapList, sortByOrder } from './portal-utils';

const route = useRoute();
const loading = ref(false);
const loadError = ref(false);
const photos = ref<any[]>([]);
const album = ref<any>(null);

const albumId = computed(() => String(route.params.id || ''));
const previewList = computed(() => photos.value.map((p) => p.imageUrl).filter(Boolean));

let requestSeq = 0;
const fetchPhotos = async () => {
  const currentId = albumId.value;
  if (!currentId) {
    photos.value = [];
    loadError.value = true;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  loadError.value = false;
  // 契约无相册详情接口：并行拉列表匹配名称/描述，失败不影响照片展示
  const albumPromise = getAlbums()
    .then((res: any) => unwrapList(res).find((item: any) => String(item?.id) === currentId) || null)
    .catch(() => null);
  try {
    const res = await getAlbumPhotos(currentId);
    if (seq !== requestSeq) return;
    photos.value = sortByOrder(unwrapList(res).filter((item) => item?.imageUrl));
  } catch {
    if (seq !== requestSeq) return;
    photos.value = [];
    loadError.value = true;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
  const matched = await albumPromise;
  if (seq !== requestSeq) return;
  album.value = matched;
  if (matched?.title || matched?.name) {
    setSeo({
      title: matched.title || matched.name,
      description: matched.description || undefined,
      image: matched.coverUrl || undefined,
      path: route.path,
    });
  }
};

watch(albumId, fetchPhotos, { immediate: true });
</script>

<style scoped>
.album-detail-page { max-width: 960px; margin: 0 auto; }
.back-bar { margin-bottom: 12px; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 24px; line-height: 1.7; }
.photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.photo-item {
  margin: 0;
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #f0f0f0);
  border-radius: 10px;
  overflow: hidden;
  transition: background-color .25s ease, border-color .25s ease;
}
.photo-image {
  width: 100%;
  aspect-ratio: 4 / 3;
  display: block;
  cursor: pointer;
  background: var(--portal-surface-muted, #f4f5f5);
}
.photo-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 120px;
  font-size: 12px;
  color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
}
.photo-caption { padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; }
.photo-title { font-size: 14px; font-weight: 600; color: var(--portal-text, #1d2129); }
.photo-desc { font-size: 12px; line-height: 1.6; color: var(--portal-text-muted, #8a919f); }
@media (max-width: 600px) {
  .photo-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .photo-item { transition: none; }
}
</style>
