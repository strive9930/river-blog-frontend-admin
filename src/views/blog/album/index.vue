<template>
  <div class="app-container">
    <el-card class="box-card" shadow="hover" style="margin-bottom: 20px;">
      <AuthButton :auth="ApiPerms.Album.Add" type="primary" icon="Plus" @click="handleAdd">新增相册</AuthButton>
      <span class="hint">排序值越小越靠前；隐藏相册不在门户展示。点击「照片」进入相册管理照片。</span>
    </el-card>

    <el-card class="box-card" shadow="hover">
      <el-table v-loading="loading" :data="tableData" style="width: 100%" border>
        <el-table-column label="封面" width="110" align="center">
          <template #default="scope">
            <el-image v-if="scope.row.coverUrl" style="width:72px;height:48px;border-radius:4px" :src="scope.row.coverUrl" fit="cover" :preview-src-list="[scope.row.coverUrl]" preview-teleported />
            <span v-else style="color:#c0c4cc">无封面</span>
          </template>
        </el-table-column>
        <el-table-column label="相册名称" min-width="180" show-overflow-tooltip>
          <template #default="scope">{{ scope.row.title || scope.row.name }}</template>
        </el-table-column>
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
        <el-table-column label="操作" width="220" align="center" fixed="right">
          <template #default="scope">
            <el-button link type="success" size="small" icon="Picture" @click="openPhotos(scope.row)">照片</el-button>
            <AuthButton :auth="ApiPerms.Album.Edit" link type="primary" size="small" icon="Edit" @click="handleEdit(scope.row)">编辑</AuthButton>
            <AuthButton :auth="ApiPerms.Album.Delete" link type="danger" size="small" icon="Delete" @click="handleDelete(scope.row)">删除</AuthButton>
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

    <!-- 相册新增/编辑 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="600px" :close-on-click-modal="false" @close="resetForm">
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="formData.name" placeholder="如：旅行 / 日常" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="formData.description" type="textarea" :rows="3" placeholder="相册简介" maxlength="500" show-word-limit />
        </el-form-item>
        <el-form-item label="封面" prop="coverUrl">
          <ImageUploadField v-model="formData.coverUrl" placeholder="封面图 URL，或点击右侧上传" />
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

    <!-- 照片管理 -->
    <el-dialog
      :title="currentAlbum ? `照片管理 — ${currentAlbum.title || currentAlbum.name}` : '照片管理'"
      v-model="photosVisible"
      width="92%"
      top="4vh"
      :close-on-click-modal="false"
    >
      <div style="margin-bottom: 16px; display: flex; align-items: center; gap: 12px;">
        <AuthButton :auth="ApiPerms.Album.PhotoAdd" type="primary" icon="Upload" :loading="batchUploading" :disabled="batchUploading" @click="triggerBatchUpload">
          {{ batchUploading ? '上传中…' : '批量上传照片' }}
        </AuthButton>
        <input ref="batchInputRef" type="file" multiple accept=".jpg,.jpeg,.png,.gif,.webp,.svg" style="display: none" @change="handleBatchChange" />
        <AuthButton :auth="ApiPerms.Album.PhotoAdd" plain icon="Plus" :disabled="batchUploading" @click="handleAddPhoto">按 URL 添加</AuthButton>
        <span class="hint">批量上传走 file 服务，标题默认取文件名，排序自动递增，之后可逐张编辑。</span>
      </div>

      <div v-loading="photosLoading">
        <el-empty v-if="!photosLoading && photos.length === 0" description="暂无照片，点击上方按钮上传" />
        <el-row v-else :gutter="16">
          <el-col v-for="photo in photos" :key="photo.id" :xs="12" :sm="8" :md="6" :lg="4" style="margin-bottom: 16px;">
            <el-card shadow="hover" :body-style="{ padding: '10px' }">
              <el-image
                :src="photo.imageUrl"
                fit="cover"
                style="width: 100%; height: 140px; border-radius: 4px;"
                :preview-src-list="photos.map((p) => p.imageUrl)"
                :initial-index="photos.indexOf(photo)"
                preview-teleported
              />
              <div class="photo-title" :title="photo.title || ''">{{ photo.title || '未命名' }}</div>
              <div class="photo-meta">排序 {{ photo.sortOrder ?? 0 }}</div>
              <div style="margin-top: 6px; display: flex; justify-content: space-between;">
                <AuthButton :auth="ApiPerms.Album.PhotoEdit" link type="primary" size="small" icon="Edit" @click="handleEditPhoto(photo)">编辑</AuthButton>
                <AuthButton :auth="ApiPerms.Album.PhotoDelete" link type="danger" size="small" icon="Delete" :disabled="deletingPhotoId !== null" @click="handleDeletePhoto(photo)">删除</AuthButton>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </el-dialog>

    <!-- 照片新增/编辑 -->
    <el-dialog :title="photoDialogTitle" v-model="photoDialogVisible" width="600px" :close-on-click-modal="false" append-to-body @close="resetPhotoForm">
      <el-form ref="photoFormRef" :model="photoForm" :rules="photoRules" label-width="90px">
        <el-form-item label="图片" prop="imageUrl">
          <ImageUploadField v-model="photoForm.imageUrl" />
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="photoForm.title" placeholder="照片标题" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="photoForm.description" type="textarea" :rows="3" placeholder="拍摄地点、故事等" maxlength="500" show-word-limit />
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="photoForm.sortOrder" :min="0" :max="9999" controls-position="right" />
          <span class="hint">越小越靠前</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="photoSubmitLoading" @click="photoDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="photoSubmitLoading" :disabled="photoSubmitLoading" @click="submitPhotoForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'BlogAlbum' });

import { ref, reactive, watch, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ApiPerms } from '@/constants/api-permissions';
import {
  getAlbumsAdmin, createAlbum, updateAlbum, deleteAlbum,
  getAlbumPhotos, createAlbumPhoto, updateAlbumPhoto, deleteAlbumPhoto,
} from '@/api/blog/album';
import { uploadImage } from '@/api/file';
import ImageUploadField from '../components/ImageUploadField.vue';

// ---------- 相册列表 ----------
const loading = ref(false);
const total = ref(0);
const tableData = ref<any[]>([]);
const queryParams = reactive({ pageIndex: 1, pageSize: 10 });
const togglingId = ref<string | number | null>(null);
const deletingId = ref<string | number | null>(null);

const fetchData = async () => {
  loading.value = true;
  try {
    const res = await getAlbumsAdmin({ pageIndex: queryParams.pageIndex, pageSize: queryParams.pageSize });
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

const toAlbumPayload = (row: any) => ({
  name: (row.title || row.name || '').trim(),
  description: (row.description || '').trim() || null,
  coverUrl: (row.coverUrl || '').trim() || null,
  sortOrder: row.sortOrder ?? 0,
  isVisible: !!row.isVisible,
});

// 显隐开关：无专用切换接口，走 PUT 全量更新，失败回滚
const handleToggleVisible = async (row: any) => {
  if (togglingId.value !== null) return;
  togglingId.value = row.id;
  try {
    await updateAlbum(row.id, { id: row.id, ...toAlbumPayload(row) });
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
    await ElMessageBox.confirm(`确认永久删除相册「${row.title || row.name}」吗？相册内照片记录将一并删除（已上传的图片文件不自动清理）。`, '高危操作', { type: 'error' });
  } catch { return; }
  deletingId.value = row.id;
  try {
    await deleteAlbum(row.id);
    ElMessage.success('已删除');
    if (tableData.value.length === 1 && queryParams.pageIndex > 1) queryParams.pageIndex--;
    else fetchData();
  } catch { /* 拦截器已提示 */ } finally {
    deletingId.value = null;
  }
};

// ---------- 相册表单 ----------
const dialogVisible = ref(false);
const dialogTitle = ref('');
const submitLoading = ref(false);
const formRef = ref<any>(null);
const formData = reactive({
  id: null as string | number | null,
  name: '',
  description: '',
  coverUrl: '',
  sortOrder: 0,
  isVisible: true,
});
const rules = {
  name: [{ required: true, whitespace: true, message: '请输入相册名称', trigger: 'blur' }],
};

const handleAdd = () => {
  resetForm();
  dialogTitle.value = '新增相册';
  dialogVisible.value = true;
};

const handleEdit = (row: any) => {
  dialogTitle.value = '编辑相册';
  formData.id = row.id;
  formData.name = row.title || row.name || '';
  formData.description = row.description || '';
  formData.coverUrl = row.coverUrl || '';
  formData.sortOrder = row.sortOrder ?? 0;
  formData.isVisible = !!row.isVisible;
  dialogVisible.value = true;
};

const resetForm = () => {
  formRef.value?.clearValidate();
  formData.id = null;
  formData.name = '';
  formData.description = '';
  formData.coverUrl = '';
  formData.sortOrder = 0;
  formData.isVisible = true;
};

const submitForm = async () => {
  if (submitLoading.value || !formRef.value) return;
  try { await formRef.value.validate(); } catch { return; }
  submitLoading.value = true;
  try {
    if (formData.id) {
      await updateAlbum(formData.id, { id: formData.id, ...toAlbumPayload(formData) });
      ElMessage.success('更新成功');
    } else {
      await createAlbum(toAlbumPayload(formData));
      ElMessage.success('创建成功');
    }
    dialogVisible.value = false;
    fetchData();
  } catch { /* 拦截器已提示，保留弹窗内容可重试 */ } finally {
    submitLoading.value = false;
  }
};

// ---------- 照片管理 ----------
const photosVisible = ref(false);
const photosLoading = ref(false);
const photos = ref<any[]>([]);
const currentAlbum = ref<any>(null);
const batchUploading = ref(false);
const batchInputRef = ref<HTMLInputElement>();
const deletingPhotoId = ref<string | number | null>(null);

const fetchPhotos = async () => {
  if (!currentAlbum.value) return;
  photosLoading.value = true;
  try {
    const res = await getAlbumPhotos(currentAlbum.value.id);
    const list = res.data?.data || res.data || [];
    photos.value = [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch {
    photos.value = [];
  } finally {
    photosLoading.value = false;
  }
};

const openPhotos = (row: any) => {
  currentAlbum.value = row;
  photos.value = [];
  photosVisible.value = true;
  fetchPhotos();
};

const nextSortOrder = () =>
  photos.value.reduce((max, p) => Math.max(max, p.sortOrder ?? 0), -1) + 1;

const triggerBatchUpload = () => {
  if (batchUploading.value) return;
  batchInputRef.value?.click();
};

// 批量上传：逐张经 file 服务上传后建照片记录，单张失败不中断其余
const handleBatchChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  input.value = '';
  if (files.length === 0 || batchUploading.value || !currentAlbum.value) return;

  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
  batchUploading.value = true;
  let sortOrder = nextSortOrder();
  let success = 0;
  let failed = 0;
  try {
    for (const file of files) {
      if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
        failed++;
        ElMessage.warning(`已跳过「${file.name}」：格式不支持或超过 5MB`);
        continue;
      }
      try {
        const res = await uploadImage(file);
        const url = typeof res.data === 'string' ? res.data : res.data?.url;
        if (!url) throw new Error('no url');
        await createAlbumPhoto({
          albumId: currentAlbum.value.id,
          imageUrl: url,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: null,
          sortOrder: sortOrder++,
        });
        success++;
      } catch {
        failed++;
      }
    }
    if (success > 0) ElMessage.success(`已添加 ${success} 张照片${failed ? `，失败 ${failed} 张` : ''}`);
    else if (failed > 0) ElMessage.error('上传失败，请检查后重试');
    await fetchPhotos();
  } finally {
    batchUploading.value = false;
  }
};

const handleDeletePhoto = async (photo: any) => {
  if (deletingPhotoId.value !== null) return;
  try {
    await ElMessageBox.confirm(`确认删除照片「${photo.title || '未命名'}」吗？（图片文件本身不自动清理）`, '高危操作', { type: 'error' });
  } catch { return; }
  deletingPhotoId.value = photo.id;
  try {
    await deleteAlbumPhoto(photo.id);
    ElMessage.success('已删除');
    await fetchPhotos();
  } catch { /* 拦截器已提示 */ } finally {
    deletingPhotoId.value = null;
  }
};

// ---------- 照片表单 ----------
const photoDialogVisible = ref(false);
const photoDialogTitle = ref('');
const photoSubmitLoading = ref(false);
const photoFormRef = ref<any>(null);
const photoForm = reactive({
  id: null as string | number | null,
  imageUrl: '',
  title: '',
  description: '',
  sortOrder: 0,
});
const photoRules = {
  imageUrl: [{ required: true, whitespace: true, message: '请上传图片或填写图片 URL', trigger: 'change' }],
  title: [{ required: true, whitespace: true, message: '请输入照片标题', trigger: 'blur' }],
};

const handleAddPhoto = () => {
  resetPhotoForm();
  photoForm.sortOrder = nextSortOrder();
  photoDialogTitle.value = '添加照片';
  photoDialogVisible.value = true;
};

const handleEditPhoto = (photo: any) => {
  photoDialogTitle.value = '编辑照片';
  photoForm.id = photo.id;
  photoForm.imageUrl = photo.imageUrl || '';
  photoForm.title = photo.title || '';
  photoForm.description = photo.description || '';
  photoForm.sortOrder = photo.sortOrder ?? 0;
  photoDialogVisible.value = true;
};

const resetPhotoForm = () => {
  photoFormRef.value?.clearValidate();
  photoForm.id = null;
  photoForm.imageUrl = '';
  photoForm.title = '';
  photoForm.description = '';
  photoForm.sortOrder = 0;
};

const submitPhotoForm = async () => {
  if (photoSubmitLoading.value || !photoFormRef.value || !currentAlbum.value) return;
  try { await photoFormRef.value.validate(); } catch { return; }
  photoSubmitLoading.value = true;
  try {
    const payload = {
      albumId: currentAlbum.value.id,
      imageUrl: photoForm.imageUrl.trim(),
      title: photoForm.title.trim(),
      description: photoForm.description.trim() || null,
      sortOrder: photoForm.sortOrder ?? 0,
    };
    if (photoForm.id) {
      await updateAlbumPhoto(photoForm.id, { id: photoForm.id, ...payload });
      ElMessage.success('更新成功');
    } else {
      await createAlbumPhoto(payload);
      ElMessage.success('添加成功');
    }
    photoDialogVisible.value = false;
    await fetchPhotos();
  } catch { /* 拦截器已提示，保留弹窗内容可重试 */ } finally {
    photoSubmitLoading.value = false;
  }
};

onMounted(() => fetchData());
</script>

<style scoped>
.app-container { padding: 20px; background-color: #fff; border-radius: 4px; }
.hint { margin-left: 12px; font-size: 12px; color: #909399; }
.photo-title {
  margin-top: 8px;
  font-size: 13px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.photo-meta { font-size: 12px; color: #909399; margin-top: 2px; }
</style>
