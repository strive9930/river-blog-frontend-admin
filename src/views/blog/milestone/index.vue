<template>
  <div class="app-container">
    <el-card class="box-card" shadow="hover" style="margin-bottom: 20px;">
      <AuthButton :auth="ApiPerms.Milestone.Add" type="primary" icon="Plus" @click="handleAdd">新增里程碑</AuthButton>
      <span class="hint">门户里程碑时间轴的数据来源；排序值越小越靠前，隐藏项不在门户展示。</span>
    </el-card>

    <el-card class="box-card" shadow="hover">
      <el-table v-loading="loading" :data="tableData" style="width: 100%" border>
        <el-table-column label="图片" width="100" align="center">
          <template #default="scope">
            <el-image v-if="scope.row.imageUrl" style="width:60px;height:40px;border-radius:4px" :src="scope.row.imageUrl" fit="cover" :preview-src-list="[scope.row.imageUrl]" preview-teleported />
            <span v-else style="color:#c0c4cc">—</span>
          </template>
        </el-table-column>
        <el-table-column label="日期" width="120" align="center">
          <template #default="scope">{{ formatDate(scope.row.date) }}</template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
        <el-table-column label="可见" width="90" align="center">
          <template #default="scope">
            <el-switch
              v-model="scope.row.isVisible"
              :loading="togglingId === scope.row.id"
              :disabled="togglingId !== null"
              @change="handleToggleVisible(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="scope">
            <AuthButton :auth="ApiPerms.Milestone.Edit" link type="primary" size="small" icon="Edit" @click="handleEdit(scope.row)">编辑</AuthButton>
            <AuthButton :auth="ApiPerms.Milestone.Delete" link type="danger" size="small" icon="Delete" @click="handleDelete(scope.row)">删除</AuthButton>
          </template>
        </el-table-column>
      </el-table>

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

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="600px" :close-on-click-modal="false" @close="resetForm">
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="90px">
        <el-form-item label="日期" prop="date">
          <el-date-picker v-model="formData.date" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="formData.title" placeholder="如：博客正式上线" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="formData.description" type="textarea" :rows="4" placeholder="这一天发生了什么" maxlength="1000" show-word-limit />
        </el-form-item>
        <el-form-item label="图片" prop="imageUrl">
          <ImageUploadField v-model="formData.imageUrl" />
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="formData.sortOrder" :min="0" :max="9999" controls-position="right" />
          <span class="hint">越小越靠前</span>
        </el-form-item>
        <el-form-item label="可见" prop="isVisible">
          <el-switch v-model="formData.isVisible" active-text="门户展示" inactive-text="隐藏" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="submitLoading" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" :disabled="submitLoading" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'BlogMilestone' });

import { ref, reactive, watch, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ApiPerms } from '@/constants/api-permissions';
import { getMilestonesAdmin, createMilestone, updateMilestone, deleteMilestone } from '@/api/blog/milestone';
import ImageUploadField from '../components/ImageUploadField.vue';

const loading = ref(false);
const total = ref(0);
const tableData = ref<any[]>([]);
const queryParams = reactive({ pageIndex: 1, pageSize: 10 });
const togglingId = ref<string | number | null>(null);
const deletingId = ref<string | number | null>(null);

const fetchData = async () => {
  loading.value = true;
  try {
    const res = await getMilestonesAdmin({ pageIndex: queryParams.pageIndex, pageSize: queryParams.pageSize });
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

const toPayload = (row: any) => ({
  date: row.date,
  title: (row.title || '').trim(),
  description: (row.description || '').trim(),
  imageUrl: (row.imageUrl || '').trim() || null,
  sortOrder: row.sortOrder ?? 0,
  isVisible: !!row.isVisible,
});

// 显隐开关：无专用切换接口，走 PUT 全量更新，失败回滚开关状态
const handleToggleVisible = async (row: any) => {
  if (togglingId.value !== null) return;
  togglingId.value = row.id;
  try {
    await updateMilestone(row.id, { id: row.id, ...toPayload(row) });
    ElMessage.success(row.isVisible ? '已设为可见' : '已隐藏');
  } catch {
    row.isVisible = !row.isVisible;
  } finally {
    togglingId.value = null;
  }
};

const handleDelete = async (row: any) => {
  if (deletingId.value !== null) return;
  try {
    await ElMessageBox.confirm(`确认永久删除里程碑「${row.title}」吗？`, '高危操作', { type: 'error' });
  } catch { return; }
  deletingId.value = row.id;
  try {
    await deleteMilestone(row.id);
    ElMessage.success('已删除');
    // 删掉本页最后一条时回退一页，避免停在空页
    if (tableData.value.length === 1 && queryParams.pageIndex > 1) queryParams.pageIndex--;
    else fetchData();
  } catch { /* 拦截器已提示 */ } finally {
    deletingId.value = null;
  }
};

const dialogVisible = ref(false);
const dialogTitle = ref('');
const submitLoading = ref(false);
const formRef = ref<any>(null);
const formData = reactive({
  id: null as string | number | null,
  date: '',
  title: '',
  description: '',
  imageUrl: '',
  sortOrder: 0,
  isVisible: true,
});
const rules = {
  date: [{ required: true, message: '请选择日期', trigger: 'change' }],
  title: [{ required: true, whitespace: true, message: '请输入标题', trigger: 'blur' }],
  description: [{ required: true, whitespace: true, message: '请输入描述', trigger: 'blur' }],
};

const handleAdd = () => {
  resetForm();
  dialogTitle.value = '新增里程碑';
  dialogVisible.value = true;
};

const handleEdit = (row: any) => {
  dialogTitle.value = '编辑里程碑';
  formData.id = row.id;
  formData.date = formatDate(row.date) === '—' ? '' : formatDate(row.date);
  formData.title = row.title || '';
  formData.description = row.description || '';
  formData.imageUrl = row.imageUrl || '';
  formData.sortOrder = row.sortOrder ?? 0;
  formData.isVisible = !!row.isVisible;
  dialogVisible.value = true;
};

const resetForm = () => {
  formRef.value?.clearValidate();
  formData.id = null;
  formData.date = '';
  formData.title = '';
  formData.description = '';
  formData.imageUrl = '';
  formData.sortOrder = 0;
  formData.isVisible = true;
};

const submitForm = async () => {
  if (submitLoading.value || !formRef.value) return;
  try { await formRef.value.validate(); } catch { return; }
  submitLoading.value = true;
  try {
    if (formData.id) {
      await updateMilestone(formData.id, { id: formData.id, ...toPayload(formData) });
      ElMessage.success('更新成功');
    } else {
      await createMilestone(toPayload(formData));
      ElMessage.success('创建成功');
    }
    dialogVisible.value = false;
    fetchData();
  } catch { /* 拦截器已提示，保留弹窗内容可重试 */ } finally {
    submitLoading.value = false;
  }
};

const formatDate = (value: string) => {
  if (!value) return '—';
  // 后端可能返回 YYYY-MM-DD 或完整 ISO 时间，统一截取日期部分
  const datePart = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : '—';
};

onMounted(() => fetchData());
</script>

<style scoped>
.app-container { padding: 20px; background-color: #fff; border-radius: 4px; }
.hint { margin-left: 12px; font-size: 12px; color: #909399; }
</style>
