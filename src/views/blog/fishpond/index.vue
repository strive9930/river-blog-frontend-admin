<template>
  <div class="app-container">
    <el-card class="box-card" shadow="hover" style="margin-bottom: 20px;">
      <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
        <AuthButton
          :auth="ApiPerms.Fishpond.Refresh"
          type="primary"
          icon="Refresh"
          :loading="refreshing"
          :disabled="refreshing"
          @click="handleRefresh"
        >
          {{ refreshing ? '正在聚合友链 RSS…' : '手动刷新聚合' }}
        </AuthButton>
        <el-button icon="Search" :disabled="refreshing" @click="fetchData">重新加载列表</el-button>
        <span class="hint">鱼塘聚合已通过审核友链的 RSS 文章；刷新需逐个抓取友站，可能耗时数十秒，请勿重复点击。</span>
      </div>
      <el-alert
        v-if="lastRefresh"
        :type="lastRefresh.type"
        :closable="true"
        show-icon
        style="margin-top: 16px;"
        :title="lastRefresh.message"
        @close="lastRefresh = null"
      />
    </el-card>

    <el-card class="box-card" shadow="hover">
      <el-table v-loading="loading" :data="tableData" style="width: 100%" border>
        <el-table-column label="文章" min-width="320">
          <template #default="scope">
            <el-link
              v-if="rowLink(scope.row)"
              type="primary"
              :href="rowLink(scope.row)"
              target="_blank"
              rel="noopener noreferrer"
              :underline="false"
            >
              {{ scope.row.title || '（无标题）' }}
            </el-link>
            <span v-else>{{ scope.row.title || '（无标题）' }}</span>
            <div v-if="rowSummary(scope.row)" class="summary">{{ rowSummary(scope.row) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="来源站点" width="180" align="center">
          <template #default="scope">
            <span v-if="rowSource(scope.row)">{{ rowSource(scope.row) }}</span>
            <span v-else style="color:#c0c4cc">—</span>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" width="170" align="center">
          <template #default="scope">{{ formatTime(rowTime(scope.row)) }}</template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && tableData.length === 0" description="暂无聚合结果，可点击上方「手动刷新聚合」（需友链已通过审核且填了 RSS 地址）" />

      <div style="margin-top: 20px; display: flex; justify-content: flex-end;">
        <el-pagination
          v-model:current-page="queryParams.pageIndex"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'BlogFishpond' });

import { ref, reactive, watch, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ApiPerms } from '@/constants/api-permissions';
import { getFishpondPage, refreshFishpond } from '@/api/blog/fishpond';

const loading = ref(false);
const refreshing = ref(false);
const total = ref(0);
const tableData = ref<any[]>([]);
const queryParams = reactive({ pageIndex: 1, pageSize: 20 });
const lastRefresh = ref<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);

const fetchData = async () => {
  loading.value = true;
  try {
    const res = await getFishpondPage({ pageIndex: queryParams.pageIndex, pageSize: queryParams.pageSize });
    tableData.value = res.data?.data || res.data || [];
    total.value = res.data?.totalCount || res?.totalCount || tableData.value.length;
  } catch {
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

watch(() => [queryParams.pageIndex, queryParams.pageSize], () => fetchData());

// 刷新结果兼容多种返回形态：数字（新增条数）/ 对象（含计数字段）/ 字符串 / 空
const describeRefreshResult = (data: any): string => {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  if (typeof data === 'number') return `刷新完成（${time}）：本次聚合新增 ${data} 条。`;
  if (typeof data === 'string' && data.trim()) return `刷新完成（${time}）：${data.trim()}`;
  if (data && typeof data === 'object') {
    const parts: string[] = [];
    const pick = (keys: string[], label: string) => {
      for (const key of keys) {
        if (typeof data[key] === 'number') { parts.push(`${label} ${data[key]}`); return; }
      }
    };
    pick(['addedCount', 'newCount', 'insertedCount', 'added'], '新增');
    pick(['updatedCount', 'updated'], '更新');
    pick(['totalCount', 'total', 'count'], '聚合总数');
    pick(['siteCount', 'feedCount', 'sourceCount'], '抓取站点');
    pick(['failedCount', 'failureCount', 'failed'], '失败');
    if (parts.length > 0) return `刷新完成（${time}）：${parts.join('，')}。`;
    if (typeof data.message === 'string' && data.message.trim()) return `刷新完成（${time}）：${data.message.trim()}`;
  }
  return `刷新完成（${time}），列表已更新。`;
};

const handleRefresh = async () => {
  if (refreshing.value) return;
  try {
    await ElMessageBox.confirm('将立即抓取全部已通过友链的 RSS 并更新聚合结果，可能耗时数十秒。确认刷新吗？', '手动刷新鱼塘', {
      confirmButtonText: '开始刷新', cancelButtonText: '取消', type: 'info',
    });
  } catch { return; }
  refreshing.value = true;
  lastRefresh.value = null;
  try {
    const res = await refreshFishpond();
    const message = describeRefreshResult(res.data);
    lastRefresh.value = { type: 'success', message };
    ElMessage.success('鱼塘刷新完成');
    queryParams.pageIndex = 1;
    await fetchData();
  } catch {
    // 拦截器已弹出具体错误；这里留一条持久提示便于回看
    lastRefresh.value = {
      type: 'error',
      message: `刷新失败（${new Date().toLocaleTimeString('zh-CN', { hour12: false })}）：请检查友链 RSS 地址是否可达、后端日志是否有抓取异常，稍后重试。`,
    };
  } finally {
    refreshing.value = false;
  }
};

// 聚合条目字段名以后端为准，这里做多候选兼容，避免单字段对不上整列空白
const rowLink = (row: any) => row.link || row.url || row.articleUrl || '';
const rowSource = (row: any) => row.sourceName || row.siteName || row.friendLinkName || row.author || row.source || '';
const rowSummary = (row: any) => {
  const text = row.summary || row.description || row.excerpt || '';
  return typeof text === 'string' ? text.replace(/<[^>]+>/g, '').trim().slice(0, 160) : '';
};
const rowTime = (row: any) => row.publishedAt || row.publishTime || row.publishedTime || row.createdTime || row.fetchedAt || '';

const formatTime = (iso: string) => {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? String(iso) : date.toLocaleString('zh-CN', { hour12: false });
};

onMounted(() => fetchData());
</script>

<style scoped>
.app-container { padding: 20px; background-color: #fff; border-radius: 4px; }
.hint { font-size: 12px; color: #909399; }
.summary {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
