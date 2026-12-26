<template>
  <div class="image-upload-field">
    <el-input
      :model-value="modelValue"
      :placeholder="placeholder"
      clearable
      @update:model-value="$emit('update:modelValue', $event)"
    >
      <template #append>
        <el-button :loading="uploading" :disabled="uploading" @click="triggerUpload">
          {{ uploading ? '上传中' : '上传图片' }}
        </el-button>
      </template>
    </el-input>
    <input
      ref="fileInputRef"
      type="file"
      accept=".jpg,.jpeg,.png,.gif,.webp,.svg"
      style="display: none"
      @change="handleFileChange"
    />
    <el-image
      v-if="modelValue"
      class="preview"
      :src="modelValue"
      fit="cover"
      :preview-src-list="[modelValue]"
      preview-teleported
    />
  </div>
</template>

<script setup lang="ts">
// 后台图片字段：手动填 URL 或经 file 服务上传（复用 @/api/file 的 uploadImage，
// 模式与媒体管理页一致；项目此前无现成图片上传组件，故抽此共享字段供三期页面复用）。
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { uploadImage } from '@/api/file';

withDefaults(defineProps<{ modelValue: string; placeholder?: string }>(), {
  placeholder: '图片 URL，或点击右侧上传',
});
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const fileInputRef = ref<HTMLInputElement>();
const uploading = ref(false);

const triggerUpload = () => {
  if (uploading.value) return;
  fileInputRef.value?.click();
};

const handleFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;

  // 校验与文章编辑器一致：格式白名单 + 5MB 上限
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
  if (!allowed.includes(file.type)) {
    ElMessage.warning(`不支持的格式: ${file.type || '未知'}`);
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning(`图片过大 (${(file.size / 1024 / 1024).toFixed(1)}MB)，限制 5MB`);
    return;
  }

  uploading.value = true;
  try {
    const res = await uploadImage(file);
    const url = typeof res.data === 'string' ? res.data : res.data?.url;
    if (!url) { ElMessage.error('上传未返回图片地址，请重试'); return; }
    emit('update:modelValue', url);
    ElMessage.success('图片已上传');
  } catch {
    // 错误提示由 request 拦截器统一弹出
  } finally {
    uploading.value = false;
  }
};
</script>

<style scoped>
.image-upload-field { width: 100%; }
.preview {
  width: 120px;
  height: 80px;
  margin-top: 8px;
  border-radius: 4px;
  display: block;
}
</style>
