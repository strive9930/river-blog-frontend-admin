<template>
  <div class="profile-page">
    <el-card class="profile-card" shadow="never">
      <template #header>
        <span class="card-title">个人设置</span>
      </template>

      <div class="avatar-row">
        <el-avatar :size="96" :src="avatarUrl || undefined" class="profile-avatar">
          {{ initial }}
        </el-avatar>
        <div class="avatar-actions">
          <div class="display-name">{{ displayName }}</div>
          <div class="username">@{{ userStore.userInfo?.username || '' }}</div>
          <div class="buttons">
            <el-button type="primary" :loading="uploading" :disabled="uploading || clearing" @click="triggerUpload">
              {{ avatarUrl ? '更换头像' : '上传头像' }}
            </el-button>
            <el-button v-if="avatarUrl" :loading="clearing" :disabled="uploading || clearing" @click="handleClear">
              删除头像
            </el-button>
          </div>
          <p class="hint">支持 JPG / PNG / GIF / WebP，大小不超过 5MB。删除后恢复为姓名首字母占位。</p>
          <p v-if="isAdmin" class="hint admin-hint">您是管理员，此头像同时作为站点作者头像，显示在首页侧边栏与关于页。</p>
          <input
            ref="fileInputRef"
            type="file"
            accept=".jpg,.jpeg,.png,.gif,.webp"
            style="display: none"
            @change="handleFileChange"
          />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'ProfileSettings' });

import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useUserStore } from '@/store/modules/user';
import { useSiteStore } from '@/store/modules/site';
import { uploadImage } from '@/api/file';

const userStore = useUserStore();
const siteStore = useSiteStore();

const fileInputRef = ref<HTMLInputElement>();
const uploading = ref(false);
const clearing = ref(false);

const avatarUrl = computed(() => userStore.userInfo?.avatar || '');
const displayName = computed(() => userStore.userInfo?.realName || userStore.userInfo?.username || '用户');
const initial = computed(() => displayName.value.charAt(0).toUpperCase());
const isAdmin = computed(() => userStore.roles?.some((r: string) => r.toLowerCase() === 'admin'));

onMounted(() => {
  userStore.fetchMyProfile();
});

const triggerUpload = () => {
  if (uploading.value) return;
  fileInputRef.value?.click();
};

// 文件服务 upload-image 返回形态兼容：纯 URL 字符串 / { data: url } / { data: { url } }
const extractUrl = (res: any): string => {
  if (typeof res === 'string') return res;
  if (typeof res?.data === 'string') return res.data;
  return res?.data?.url || res?.url || '';
};

const syncAuthorAvatar = (avatar: string) => {
  if (isAdmin.value) siteStore.setAuthorAvatar(avatar);
};

const handleFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;

  // 与文件服务一致的校验：图片白名单（头像不含 svg）+ 5MB 上限，后端再校验扩展名/MIME 配对
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowed.includes(file.type)) {
    ElMessage.warning(`不支持的格式: ${file.type || '未知'}，请选择 JPG/PNG/GIF/WebP 图片`);
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning(`图片过大 (${(file.size / 1024 / 1024).toFixed(1)}MB)，限制 5MB`);
    return;
  }

  uploading.value = true;
  try {
    const res = await uploadImage(file);
    const url = extractUrl(res);
    if (!url) {
      ElMessage.error('上传未返回图片地址，请重试');
      return;
    }
    await userStore.updateMyAvatar(url);
    syncAuthorAvatar(userStore.userInfo?.avatar || url);
    ElMessage.success('头像已更新');
  } catch {
    // 错误提示由 request 拦截器统一弹出
  } finally {
    uploading.value = false;
  }
};

const handleClear = async () => {
  try {
    await ElMessageBox.confirm('删除后将恢复为姓名首字母占位，确定删除头像吗？', '删除头像', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch {
    return;
  }
  clearing.value = true;
  try {
    await userStore.clearMyAvatar();
    syncAuthorAvatar('');
    ElMessage.success('头像已删除');
  } catch {
    // 错误提示由 request 拦截器统一弹出
  } finally {
    clearing.value = false;
  }
};
</script>

<style scoped>
.profile-page { max-width: 720px; }
.card-title { font-weight: 600; }
.avatar-row { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; }
.profile-avatar { flex-shrink: 0; font-size: 36px; }
.avatar-actions { flex: 1; min-width: 240px; }
.display-name { font-size: 18px; font-weight: 600; color: #303133; }
.username { font-size: 13px; color: #909399; margin: 4px 0 16px; }
.buttons { display: flex; gap: 10px; flex-wrap: wrap; }
.hint { font-size: 13px; color: #909399; margin: 14px 0 0; line-height: 1.6; }
.admin-hint { color: #409eff; }
</style>
