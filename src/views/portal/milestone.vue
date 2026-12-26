<template>
  <div class="milestone-page">
    <h2 class="page-title">🚩 里程碑</h2>
    <p class="page-desc">站点与作者的重要节点</p>

    <div v-loading="loading">
      <el-empty v-if="!loading && loadError" description="里程碑加载失败" :image-size="80">
        <el-button type="primary" @click="fetchMilestones">重新加载</el-button>
      </el-empty>
      <el-empty v-else-if="!loading && milestones.length === 0" description="暂无里程碑" :image-size="80" />

      <!-- 纵向时间轴：桌面左右交错，移动端单列；无重动效 -->
      <ol class="timeline" v-else>
        <li
          class="timeline-row"
          :class="{ 'is-right': index % 2 === 1 }"
          v-for="(item, index) in milestones"
          :key="item.id ?? `${item.date}-${item.title}`"
        >
          <span class="timeline-dot" aria-hidden="true"></span>
          <article class="timeline-card">
            <time class="timeline-date" v-if="item.date" :datetime="item.date">{{ formatDate(item.date) }}</time>
            <h3 class="timeline-title">{{ item.title }}</h3>
            <p class="timeline-desc" v-if="item.description">{{ item.description }}</p>
            <el-image
              v-if="item.imageUrl"
              class="timeline-image"
              :src="item.imageUrl"
              fit="cover"
              lazy
              :preview-src-list="[item.imageUrl]"
              preview-teleported
              hide-on-click-modal
              :alt="item.title || '里程碑图片'"
            >
              <template #error>
                <div class="timeline-image-error">图片加载失败</div>
              </template>
            </el-image>
          </article>
        </li>
      </ol>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalMilestone' });

import { ref, onMounted } from 'vue';
import { getMilestones } from '@/api/portal';
import { unwrapList, formatDate } from './portal-utils';

const loading = ref(false);
const loadError = ref(false);
const milestones = ref<any[]>([]);

const fetchMilestones = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await getMilestones();
    milestones.value = unwrapList(res)
      .filter((item) => item && item.isVisible !== false)
      // 时间轴按日期升序（同日按 sortOrder），保证叙事顺序与日期一致
      .sort((a, b) => {
        const byDate = String(a.date || '').localeCompare(String(b.date || ''));
        return byDate !== 0 ? byDate : (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      });
  } catch {
    milestones.value = [];
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(fetchMilestones);
</script>

<style scoped>
.milestone-page { max-width: 900px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; text-align: center; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 32px; text-align: center; }

.timeline { position: relative; list-style: none; margin: 0; padding: 0; }
.timeline::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  margin-left: -1px;
  background: var(--portal-border, #eaecef);
}
.timeline-row {
  position: relative;
  width: 50%;
  box-sizing: border-box;
  padding: 0 36px 28px 0;
}
.timeline-row.is-right {
  margin-left: 50%;
  padding: 0 0 28px 36px;
}
.timeline-row:last-child { padding-bottom: 0; }
.timeline-dot {
  position: absolute;
  top: 22px;
  right: -7px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--portal-accent, #1e80ff);
  border: 2px solid var(--portal-bg, #f4f5f5);
  box-sizing: border-box;
  z-index: 1;
}
.timeline-row.is-right .timeline-dot { right: auto; left: -5px; }

.timeline-card {
  background: var(--portal-surface, #fff);
  border: 1px solid var(--portal-border, #f0f0f0);
  border-radius: 10px;
  padding: 20px 22px;
  transition: background-color .25s ease, border-color .25s ease;
}
.timeline-date { font-size: 13px; font-weight: 600; color: var(--portal-accent, #1e80ff); }
.timeline-title { font-size: 17px; color: var(--portal-text, #1d2129); margin: 6px 0 8px; line-height: 1.5; }
.timeline-desc {
  font-size: 14px;
  line-height: 1.8;
  color: var(--portal-text-secondary, #4e5969);
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}
.timeline-image {
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  margin-top: 14px;
  cursor: pointer;
  background: var(--portal-surface-muted, #f4f5f5);
}
.timeline-image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 100px;
  font-size: 12px;
  color: var(--portal-text-muted, #8a919f);
  background: var(--portal-surface-muted, #f4f5f5);
}

/* 移动端单列：轴线移到左侧 */
@media (max-width: 768px) {
  .page-title, .page-desc { text-align: left; }
  .timeline::before { left: 6px; }
  .timeline-row,
  .timeline-row.is-right {
    width: 100%;
    margin-left: 0;
    padding: 0 0 20px 28px;
  }
  .timeline-dot,
  .timeline-row.is-right .timeline-dot { left: 1px; right: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .timeline-card { transition: none; }
}
</style>
