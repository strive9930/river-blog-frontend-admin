<template>
  <div class="links-page">
    <h2 class="page-title">🔗 友情链接</h2>
    <p class="page-desc">以下是我的朋友们和常逛的技术站点</p>

    <!-- 友链卡片 -->
    <div class="links-grid" v-loading="loading">
      <a
        v-for="link in linkList"
        :key="link.id || link.url"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        class="link-card"
      >
        <el-avatar :size="48" :src="link.avatarUrl || undefined" class="link-avatar">
          {{ (link.siteName || '?').charAt(0) }}
        </el-avatar>
        <div class="link-info">
          <span class="link-name">{{ link.siteName }}</span>
          <span class="link-desc">{{ link.siteDescription }}</span>
          <span class="link-owner" v-if="link.owner">站长：{{ link.owner }}</span>
        </div>
      </a>
    </div>

    <el-empty v-if="!loading && loadError" description="友链加载失败" :image-size="60">
      <el-button type="primary" @click="fetchLinks">重新加载</el-button>
    </el-empty>
    <el-empty v-else-if="!loading && linkList.length === 0" description="暂无友链" :image-size="60" />

    <!-- 申请友链 -->
    <div class="apply-section">
      <el-button type="primary" size="large" icon="Plus" @click="dialogVisible = true">申请友链</el-button>
      <p class="apply-hint">想要交换友链？提交申请后进入待审核队列，审核通过后即可展示</p>
    </div>

    <!-- 申请弹窗 -->
    <el-dialog
      title="📝 申请友链"
      v-model="dialogVisible"
      width="520px"
      :close-on-click-modal="!submitLoading"
      :close-on-press-escape="!submitLoading"
      :show-close="!submitLoading"
      @close="resetForm"
    >
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="90px" :disabled="submitLoading">
        <el-form-item label="站点名称" prop="siteName">
          <el-input v-model.trim="formData.siteName" maxlength="50" show-word-limit placeholder="你的网站叫什么？" />
        </el-form-item>
        <el-form-item label="站点链接" prop="url">
          <el-input v-model.trim="formData.url" maxlength="500" placeholder="https://your-site.com" />
        </el-form-item>
        <el-form-item label="站点描述" prop="siteDescription">
          <el-input
            v-model.trim="formData.siteDescription"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="一句话介绍一下你的站点"
          />
        </el-form-item>
        <el-form-item label="站长昵称" prop="owner">
          <el-input v-model.trim="formData.owner" maxlength="50" placeholder="选填，怎么称呼你？" />
        </el-form-item>
        <el-form-item label="头像 URL" prop="avatarUrl">
          <el-input v-model.trim="formData.avatarUrl" maxlength="500" placeholder="选填，站点头像图片地址" />
        </el-form-item>
        <el-form-item label="RSS 地址" prop="rssUrl">
          <el-input v-model.trim="formData.rssUrl" maxlength="500" placeholder="选填，RSS 订阅地址" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="submitLoading" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" :disabled="submitLoading" @click="submitApply">
          提交申请
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PortalLinks' });

import { ref, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { getFriendLinks, applyFriendLink } from '@/api/portal';

const loading = ref(false);
const loadError = ref(false);
const linkList = ref<any[]>([]);

const fetchLinks = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await getFriendLinks({ pageIndex: 1, pageSize: 100 });
    const data = res.data?.data ?? res.data;
    linkList.value = Array.isArray(data) ? data : [];
  } catch {
    // 错误提示由 request 拦截器统一弹出（含 400 纯文本 / 409 / 429 友好文案）
    linkList.value = [];
    loadError.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(fetchLinks);

// === 申请友链 ===
const dialogVisible = ref(false);
const submitLoading = ref(false);
const formRef = ref<any>(null);
const formData = reactive({
  siteName: '',
  url: '',
  siteDescription: '',
  owner: '',
  avatarUrl: '',
  rssUrl: '',
});

const httpUrlValidator = (label: string) => (_rule: any, value: string, callback: (err?: Error) => void) => {
  if (!value) return callback();
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return callback(new Error(`${label}须以 http:// 或 https:// 开头`));
    }
    callback();
  } catch {
    callback(new Error(`请输入合法的${label}`));
  }
};

const rules = {
  siteName: [{ required: true, whitespace: true, message: '请输入站点名称', trigger: 'blur' }],
  url: [
    { required: true, whitespace: true, message: '请输入站点链接', trigger: 'blur' },
    { validator: httpUrlValidator('站点链接'), trigger: 'blur' },
  ],
  siteDescription: [{ required: true, whitespace: true, message: '请输入站点描述', trigger: 'blur' }],
  // owner / avatarUrl / rssUrl 为选填（与后端契约一致），填了才校验格式
  avatarUrl: [{ validator: httpUrlValidator('头像 URL'), trigger: 'blur' }],
  rssUrl: [{ validator: httpUrlValidator('RSS 地址'), trigger: 'blur' }],
};

const resetForm = () => {
  formRef.value?.resetFields();
  formData.siteName = '';
  formData.url = '';
  formData.siteDescription = '';
  formData.owner = '';
  formData.avatarUrl = '';
  formData.rssUrl = '';
};

const submitApply = async () => {
  if (!formRef.value || submitLoading.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  submitLoading.value = true;
  try {
    const res = await applyFriendLink({
      siteName: formData.siteName.trim(),
      url: formData.url.trim(),
      siteDescription: formData.siteDescription.trim(),
      owner: formData.owner.trim() || undefined,
      avatarUrl: formData.avatarUrl.trim() || undefined,
      rssUrl: formData.rssUrl.trim() || undefined,
    });
    ElMessage.success(res?.message || '申请已提交，待审核');
    dialogVisible.value = false;
    resetForm();
  } catch {
    // 409 重复 / 429 限流 / 400 校验失败的友好提示由拦截器统一处理，保留表单内容方便修正
  } finally {
    submitLoading.value = false;
  }
};
</script>

<style scoped>
.links-page { max-width: 760px; margin: 0 auto; }
.page-title { font-size: 24px; color: var(--portal-text, #1d2129); margin: 0 0 6px; }
.page-desc { font-size: 14px; color: var(--portal-text-muted, #8a919f); margin: 0 0 28px; }
.links-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.link-card { display: flex; align-items: center; gap: 14px; background: var(--portal-surface, #fff); border: 1px solid var(--portal-border, #f0f0f0); border-radius: 10px; padding: 16px 18px; text-decoration: none; transition: all .2s; }
.link-card:hover { border-color: var(--portal-accent, #1e80ff); box-shadow: 0 4px 12px rgba(30,128,255,.1); transform: translateY(-2px); }
.link-avatar { flex-shrink: 0; }
.link-info { display: flex; flex-direction: column; min-width: 0; }
.link-name { font-size: 15px; font-weight: 600; color: var(--portal-text, #1d2129); }
.link-desc { font-size: 12px; color: var(--portal-text-muted, #8a919f); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.link-owner { font-size: 12px; color: var(--portal-text-muted, #8a919f); margin-top: 2px; }

/* 申请友链区域 */
.apply-section {
  margin-top: 40px;
  padding-top: 32px;
  border-top: 1px solid var(--portal-border, #f0f0f0);
  text-align: center;
}
.apply-hint {
  margin-top: 12px;
  font-size: 13px;
  color: var(--portal-text-muted, #b0b5be);
}
@media (prefers-reduced-motion: reduce) {
  .link-card { transition: none; }
  .link-card:hover { transform: none; }
}
</style>

<style>
/* 申请弹窗 teleport 到 body，继承不到门户变量；靠 theme.ts 的 data-portal-theme 标记适配深色（与 layout 浮层覆盖同机制） */
html[data-portal-theme="dark"] .el-dialog { background: #252540; }
html[data-portal-theme="dark"] .el-dialog__title { color: #e5e7eb; }
html[data-portal-theme="dark"] .el-dialog .el-form-item__label { color: #d1d5db; }
html[data-portal-theme="dark"] .el-dialog .el-input__wrapper,
html[data-portal-theme="dark"] .el-dialog .el-textarea__inner { background: #2a2a40; box-shadow: 0 0 0 1px #333350 inset; }
html[data-portal-theme="dark"] .el-dialog .el-input__inner,
html[data-portal-theme="dark"] .el-dialog .el-textarea__inner { color: #e5e7eb; }
html[data-portal-theme="dark"] .el-dialog .el-input__count { background: transparent; color: #6b7280; }
</style>
