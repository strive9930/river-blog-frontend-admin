<template>
  <div class="record-page">
    <h2 class="page-title">💬 说说</h2>
    <p class="page-desc">一些碎碎念和日常动态</p>

    <!-- 关键词搜索（后端 GET /api/blog/record/page?keyword=） -->
    <div class="record-toolbar">
      <el-input
        v-model.trim="keyword"
        class="record-search"
        placeholder="搜索动态内容，回车确认"
        prefix-icon="Search"
        clearable
        maxlength="50"
        @keyup.enter="handleSearch"
        @clear="handleSearch"
      />
      <el-button type="primary" :loading="loading" @click="handleSearch">搜索</el-button>
    </div>

    <div class="record-list" v-loading="loading">
      <el-empty v-if="!loading && loadError" description="动态加载失败" :image-size="80">
        <el-button type="primary" @click="fetchRecords">重新加载</el-button>
      </el-empty>
      <el-empty
        v-else-if="!loading && records.length === 0"
        :description="appliedKeyword ? `没有找到包含「${appliedKeyword}」的动态` : '暂无动态'"
        :image-size="80"
      />

      <!-- 时间线：后端暂无点赞/评论字段与接口，不放假按钮 -->
      <div class="record-timeline" v-else>
        <div class="record-timeline-item" v-for="item in records" :key="item.id">
          <span class="record-timeline-dot" aria-hidden="true"></span>
          <article class="record-item">
            <div class="record-header">
              <time class="record-time" :datetime="item.createdTime" :title="formatTime(item.createdTime)">
                📅 {{ relativeTime(item.createdTime) }}
              </time>
              <span class="record-location" v-if="item.location">📍 {{ item.location }}</span>
            </div>
            <div class="record-body">
              <p class="record-content">{{ item.content }}</p>
              <div
                class="record-images"
                :class="{ 'is-single': imageList(item.imageUrls).length === 1 }"
                v-if="imageList(item.imageUrls).length > 0"
              >
                <el-image
                  v-for="(img, idx) in imageList(item.imageUrls)"
                  :key="`${img}-${idx}`"
                  :src="img"
                  fit="cover"
                  lazy
                  class="record-image"
                  :preview-src-list="imageList(item.imageUrls)"
                  :initial-index="idx"
                  preview-teleported
                  hide-on-click-modal
                  :alt="`动态图片 ${idx + 1}`"
                >
                  <template #error>
                    <div class="record-image-error">图片加载失败</div>
                  </template>
                </el-image>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="queryParams.pageIndex"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[10, 20]"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="fetchRecords"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalRecords' });

import { ref, reactive, onMounted } from 'vue';
import { getPublicRecords } from '@/api/portal';

const loading = ref(false);
const loadError = ref(false);
const records = ref<any[]>([]);
const total = ref(0);
const keyword = ref('');
const appliedKeyword = ref('');
const queryParams = reactive({ pageIndex: 1, pageSize: 10 });

const fetchRecords = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const params: any = { pageIndex: queryParams.pageIndex, pageSize: queryParams.pageSize };
    if (appliedKeyword.value) params.keyword = appliedKeyword.value;
    const res = await getPublicRecords(params);
    const data = res.data?.data ?? res.data;
    records.value = Array.isArray(data) ? data : [];
    total.value = res.data?.totalCount ?? res?.totalCount ?? records.value.length;
  } catch {
    records.value = [];
    total.value = 0;
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  appliedKeyword.value = keyword.value.trim();
  queryParams.pageIndex = 1;
  fetchRecords();
};

const handleSizeChange = () => {
  queryParams.pageIndex = 1;
  fetchRecords();
};

// imageUrls 后台为逗号分隔字符串；兼容数组形态，避免接口调整时图片整片消失
const imageList = (urls: string | string[] | null | undefined): string[] => {
  if (!urls) return [];
  const list = Array.isArray(urls) ? urls : urls.split(',');
  return list.map((s) => String(s).trim()).filter(Boolean);
};

const formatTime = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const relativeTime = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diffMs < minute) return '刚刚';
  if (diffMs < hour) return `${Math.floor(diffMs / minute)} 分钟前`;
  if (diffMs < day) return `${Math.floor(diffMs / hour)} 小时前`;
  if (diffMs < 30 * day) return `${Math.floor(diffMs / day)} 天前`;
  return formatTime(iso);
};

onMounted(fetchRecords);
</script>

<style scoped>
.record-page { max-width: 700px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 20px; }

.record-toolbar { display: flex; gap: 10px; margin-bottom: 24px; }
.record-search { flex: 1; }

/* 时间线 */
.record-timeline {
  position: relative;
  margin-left: 8px;
  padding-left: 24px;
  border-left: 2px solid var(--portal-border, #eaecef);
}
.record-timeline-item { position: relative; margin-bottom: 16px; }
.record-timeline-item:last-child { margin-bottom: 0; }
.record-timeline-dot {
  position: absolute;
  left: -31px;
  top: 24px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--portal-accent, #1e80ff);
  border: 2px solid var(--portal-bg, #f4f5f5);
  box-sizing: border-box;
}

.record-item {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #f0f0f0);
  border-radius: 10px;
  padding: 20px 24px;
  transition: box-shadow .2s, background-color .25s ease, border-color .25s ease;
}
.record-item:hover { box-shadow: 0 4px 12px rgba(0,0,0,.04); }

.record-header {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--portal-text-muted, #8a919f);
}
.record-content {
  font-size: 15px;
  color: var(--portal-text-secondary, #4e5969);
  line-height: 1.7;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.record-images {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 8px;
  margin-top: 12px;
}
.record-images.is-single { grid-template-columns: minmax(0, 360px); }
.record-image {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 6px;
  cursor: pointer;
  background: var(--portal-surface-muted, #f4f5f5);
}
.record-images.is-single .record-image { aspect-ratio: 4 / 3; }
.record-image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 80px;
  font-size: 12px;
  color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
}

.pagination-wrapper { margin-top: 24px; display: flex; justify-content: center; }
@media (prefers-reduced-motion: reduce) {
  .record-item { transition: none; }
}
</style>
