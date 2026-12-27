<template>
  <div class="app-container">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
      title="预置 slug 说明：about = 门户「关于我」页（编辑时同屏可改作者姓名/头衔/简介/头像/社交链接、首页 Hero 标题/副标题/背景图与 Markdown 正文，保存后关于页、首页侧边栏与全屏 Hero 同步），equipment = 门户「设备」页内容。请保持这两个 slug 不变（改名或删除会导致对应门户页无内容）；其他 slug 为自定义静态页。"
    />

    <el-card class="box-card" shadow="hover" style="margin-bottom: 20px;">
      <AuthButton :auth="ApiPerms.StaticPage.Add" type="primary" icon="Plus" @click="handleAdd">新增静态页</AuthButton>
      <span class="hint">未发布的页面不在门户展示；排序值越小越靠前。</span>
    </el-card>

    <el-card class="box-card" shadow="hover">
      <el-table v-loading="loading" :data="tableData" style="width: 100%" border>
        <el-table-column label="Slug" min-width="160">
          <template #default="scope">
            <code>{{ scope.row.slug }}</code>
            <el-tag v-if="scope.row.slug === 'about'" size="small" type="success" style="margin-left: 8px;">关于我</el-tag>
            <el-tag v-else-if="scope.row.slug === 'equipment'" size="small" type="warning" style="margin-left: 8px;">设备</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.isPublished ? 'success' : 'info'" size="small">
              {{ scope.row.isPublished ? '已发布' : '未发布' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="scope">
            <AuthButton :auth="ApiPerms.StaticPage.Edit" link type="primary" size="small" icon="Edit" :loading="editingId === scope.row.id" :disabled="editingId !== null" @click="handleEdit(scope.row)">编辑</AuthButton>
            <AuthButton :auth="ApiPerms.StaticPage.Delete" link type="danger" size="small" icon="Delete" @click="handleDelete(scope.row)">删除</AuthButton>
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

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="92%" top="4vh" :close-on-click-modal="false" @close="resetForm">
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="90px">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="Slug" prop="slug">
              <el-input v-model="formData.slug" placeholder="如：about / equipment / now" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="标题" prop="title">
              <el-input v-model="formData.title" placeholder="页面标题" maxlength="100" show-word-limit />
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label="排序" prop="sortOrder">
              <el-input-number v-model="formData.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label="发布" prop="isPublished">
              <el-switch v-model="formData.isPublished" active-text="已发布" inactive-text="未发布" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-alert
          v-if="formData.slug === 'about' || formData.slug === 'equipment'"
          type="warning"
          :closable="false"
          show-icon
          style="margin-bottom: 12px;"
          :title="formData.slug === 'about' ? '该页为门户「关于我」的预置页，请勿修改 slug。' : '该页为门户「设备」页的预置页，请勿修改 slug。'"
        />
        <!-- 关于我：作者资料与正文同屏编辑（仅 about） -->
        <template v-if="formData.slug === 'about'">
          <el-divider content-position="left">作者资料（关于页头部与首页侧边栏同步）</el-divider>
          <el-row :gutter="16">
            <el-col :span="6">
              <el-form-item label="头像">
                <div class="author-avatar-edit">
                  <el-avatar :size="64" :src="authorForm.avatar || undefined">
                    {{ (authorForm.authorName || 'A').charAt(0).toUpperCase() }}
                  </el-avatar>
                  <div class="author-avatar-btns">
                    <el-button size="small" :loading="avatarUploading" :disabled="avatarUploading" @click="triggerAvatarUpload">
                      {{ authorForm.avatar ? '更换头像' : '上传头像' }}
                    </el-button>
                    <el-button v-if="authorForm.avatar" size="small" :disabled="avatarUploading" @click="handleClearAvatar">删除</el-button>
                  </div>
                  <input ref="avatarInputRef" type="file" accept=".jpg,.jpeg,.png,.gif,.webp" style="display: none" @change="handleAvatarChange" />
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="6">
              <el-form-item label="姓名" required>
                <el-input v-model="authorForm.authorName" placeholder="如：GuanWen Li" maxlength="50" show-word-limit />
              </el-form-item>
              <el-form-item label="头衔">
                <el-input v-model="authorForm.authorTitle" placeholder="如：全栈工程师" maxlength="100" show-word-limit />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="简介">
                <el-input v-model="authorForm.authorBio" type="textarea" :rows="3" placeholder="一句话简介，显示在侧边栏作者卡与关于页头部" maxlength="300" show-word-limit />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="社交链接">
            <div class="social-editor">
              <div v-for="(link, idx) in authorForm.socialLinks" :key="idx" class="social-row">
                <el-input v-model="link.platform" placeholder="平台，如 GitHub / Email / RSS" maxlength="30" class="social-platform" />
                <el-input v-model="link.url" placeholder="https://… 或 mailto:you@example.com" maxlength="500" class="social-url" />
                <el-button link type="danger" icon="Delete" @click="authorForm.socialLinks.splice(idx, 1)">删除</el-button>
              </div>
              <el-button v-if="authorForm.socialLinks.length < 10" size="small" icon="Plus" @click="authorForm.socialLinks.push({ platform: '', url: '' })">
                添加链接（最多 10 条，留空行保存时自动忽略）
              </el-button>
              <span v-else class="hint">已达 10 条上限</span>
            </div>
          </el-form-item>
          <el-divider content-position="left">首页全屏 Hero（标题 / 副标题 / 背景图）</el-divider>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="主标题">
                <el-input v-model="authorForm.heroTitle" placeholder="如：在星辰与代码之间，记录每一次探索（留空用默认）" maxlength="80" show-word-limit />
              </el-form-item>
              <el-form-item label="副标题">
                <el-input v-model="authorForm.heroSubtitle" type="textarea" :rows="2" placeholder="一句话副标题（留空用作者简介/默认）" maxlength="200" show-word-limit />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="背景图">
                <div class="hero-edit">
                  <img v-if="authorForm.heroImageUrl" :src="authorForm.heroImageUrl" alt="Hero 背景图预览" class="hero-preview" />
                  <div v-else class="hero-preview hero-preview-default">内置原创星空宇航员图</div>
                  <div class="hero-edit-actions">
                    <el-button size="small" :loading="heroUploading" :disabled="heroUploading" @click="triggerHeroUpload">
                      {{ authorForm.heroImageUrl ? '更换背景图' : '上传背景图' }}
                    </el-button>
                    <el-button v-if="authorForm.heroImageUrl" size="small" :disabled="heroUploading" @click="authorForm.heroImageUrl = ''">恢复内置图</el-button>
                    <input ref="heroInputRef" type="file" accept=".jpg,.jpeg,.png,.webp" style="display: none" @change="handleHeroChange" />
                  </div>
                </div>
              </el-form-item>
              <el-form-item label="图片地址">
                <el-input v-model="authorForm.heroImageUrl" placeholder="留空=内置图；或 /uploads/… / https://… 图片地址" maxlength="1000" />
              </el-form-item>
              <p class="hint hero-hint">建议 1920×1080 横图、WebP 且小于 500KB，左侧留白便于叠加标题；保存后首页立即同步。</p>
            </el-col>
          </el-row>
          <el-divider content-position="left">关于页正文（Markdown）</el-divider>
        </template>
        <el-form-item label="正文" prop="content">
          <div class="md-wrapper">
            <MdEditor
              v-model="formData.content"
              theme="light"
              :toolbars="toolbarConfig"
              :footers="['markdownTotal']"
              @onUploadImg="onUploadImg"
              style="height: 100%"
            />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="hint" style="float: left;">正文为 Markdown，图片可拖入编辑器经 file 服务上传。</span>
        <el-button :disabled="submitLoading" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" :disabled="submitLoading" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'BlogStaticPage' });

import { ref, reactive, watch, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ApiPerms } from '@/constants/api-permissions';
import { getStaticPagesAdmin, getStaticPageAdmin, createStaticPage, updateStaticPage, deleteStaticPage } from '@/api/blog/staticPage';
import { uploadImage as uploadImageApi, extractUploadUrl } from '@/api/file';
import { getAuthorProfile, updateAuthorProfile } from '@/api/authorProfile';
import { useUserStore } from '@/store/modules/user';
import { useSiteStore } from '@/store/modules/site';
import { MdEditor } from 'md-editor-v3';
import type { ToolbarNames } from 'md-editor-v3';
import 'md-editor-v3/lib/style.css';

// 与文章编辑器相同的工具栏配置
const toolbarConfig: ToolbarNames[] = [
  'bold', 'italic', 'strikeThrough', 'title', '-',
  'unorderedList', 'orderedList', 'task', '-',
  'code', 'quote', 'link', 'image', 'table', '-',
  'revoke', 'next', '=', 'preview', 'htmlPreview',
];

const loading = ref(false);
const total = ref(0);
const tableData = ref<any[]>([]);
const queryParams = reactive({ pageIndex: 1, pageSize: 10 });
const editingId = ref<string | number | null>(null);
const deletingId = ref<string | number | null>(null);

const fetchData = async () => {
  loading.value = true;
  try {
    const res = await getStaticPagesAdmin({ pageIndex: queryParams.pageIndex, pageSize: queryParams.pageSize });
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

const handleDelete = async (row: any) => {
  if (deletingId.value !== null) return;
  const presetTip = row.slug === 'about' || row.slug === 'equipment'
    ? `「${row.slug}」是门户预置页，删除后对应门户页面将无内容。`
    : '';
  try {
    await ElMessageBox.confirm(`${presetTip}确认永久删除静态页「${row.title}」(${row.slug}) 吗？`, '高危操作', { type: 'error' });
  } catch { return; }
  deletingId.value = row.id;
  try {
    await deleteStaticPage(row.id);
    ElMessage.success('已删除');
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
  slug: '',
  title: '',
  content: '',
  isPublished: false,
  sortOrder: 0,
});
const slugValidator = (_rule: any, value: string, callback: (err?: Error) => void) => {
  if (!value) return callback(new Error('请输入 slug'));
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim())) {
    return callback(new Error('slug 只能包含小写字母、数字和连字符，且不能以连字符开头或结尾'));
  }
  callback();
};
const rules = {
  slug: [{ required: true, validator: slugValidator, trigger: 'blur' }],
  title: [{ required: true, whitespace: true, message: '请输入标题', trigger: 'blur' }],
  content: [{ required: true, whitespace: true, message: '正文不能为空', trigger: 'blur' }],
};

// ---- 作者资料（仅 about 编辑时加载/保存） ----
const userStore = useUserStore();
const siteStore = useSiteStore();
const authorForm = reactive({
  avatar: '',
  authorName: '',
  authorTitle: '',
  authorBio: '',
  socialLinks: [] as { platform: string; url: string }[],
  heroTitle: '',
  heroSubtitle: '',
  heroImageUrl: '',
});
const avatarInputRef = ref<HTMLInputElement>();
const avatarUploading = ref(false);

const loadAuthorForm = async () => {
  try {
    const res = await getAuthorProfile();
    const d = res.data || {};
    authorForm.avatar = d.avatar || '';
    authorForm.authorName = d.authorName || '';
    authorForm.authorTitle = d.authorTitle || '';
    authorForm.authorBio = d.authorBio || '';
    authorForm.heroTitle = d.heroTitle || '';
    authorForm.heroSubtitle = d.heroSubtitle || '';
    authorForm.heroImageUrl = d.heroImageUrl || '';
    authorForm.socialLinks = Array.isArray(d.socialLinks)
      ? d.socialLinks.map((l: any) => ({ platform: l.platform || '', url: l.url || '' }))
      : [];
  } catch { /* 拦截器已提示；保留空表单，保存校验会拦姓名为空 */ }
};

const triggerAvatarUpload = () => {
  if (!avatarUploading.value) avatarInputRef.value?.click();
};

const handleAvatarChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || avatarUploading.value) return;
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowed.includes(file.type)) {
    ElMessage.warning(`不支持的格式: ${file.type || '未知'}，请选择 JPG/PNG/GIF/WebP 图片`);
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning(`图片过大 (${(file.size / 1024 / 1024).toFixed(1)}MB)，限制 5MB`);
    return;
  }
  avatarUploading.value = true;
  try {
    const res = await uploadImageApi(file);
    const url = extractUploadUrl(res);
    if (!url) { ElMessage.error('上传未返回图片地址，请重试'); return; }
    await userStore.updateMyAvatar(url);
    authorForm.avatar = userStore.userInfo?.avatar || url;
    siteStore.setAuthorAvatar(authorForm.avatar);
    ElMessage.success('头像已更新');
  } catch { /* 拦截器已提示 */ } finally {
    avatarUploading.value = false;
  }
};

const handleClearAvatar = async () => {
  if (avatarUploading.value) return;
  avatarUploading.value = true;
  try {
    await userStore.clearMyAvatar();
    authorForm.avatar = '';
    siteStore.setAuthorAvatar('');
    ElMessage.success('头像已删除');
  } catch { /* 拦截器已提示 */ } finally {
    avatarUploading.value = false;
  }
};

const heroInputRef = ref<HTMLInputElement>();
const heroUploading = ref(false);
const triggerHeroUpload = () => {
  if (!heroUploading.value) heroInputRef.value?.click();
};
const handleHeroChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || heroUploading.value) return;
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    ElMessage.warning(`不支持的格式: ${file.type || '未知'}，请选择 JPG/PNG/WebP 图片`);
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning(`图片过大 (${(file.size / 1024 / 1024).toFixed(1)}MB)，限制 5MB；建议压缩为 WebP 小于 500KB`);
    return;
  }
  heroUploading.value = true;
  try {
    const res = await uploadImageApi(file);
    const url = extractUploadUrl(res);
    if (!url) { ElMessage.error('上传未返回图片地址，请重试'); return; }
    authorForm.heroImageUrl = url;
    ElMessage.success('Hero 背景图已上传，点击保存后首页同步');
  } catch { /* 拦截器已提示 */ } finally {
    heroUploading.value = false;
  }
};

const validateAuthorForm = (): string => {
  if (!authorForm.authorName.trim()) return '作者姓名不能为空';
  const heroImageUrl = authorForm.heroImageUrl.trim();
  if (heroImageUrl && !/^(\/uploads\/|https?:\/\/)/i.test(heroImageUrl)) {
    return 'Hero 图片地址须为上传图片地址（/uploads/…）或 http/https 图片地址，留空使用内置图';
  }
  if (heroImageUrl && /\.(svg|html?|js)(\?|#|$)/i.test(heroImageUrl)) {
    return 'Hero 图片只支持 jpg/png/webp 等位图格式';
  }
  for (const link of authorForm.socialLinks) {
    const platform = link.platform.trim();
    const url = link.url.trim();
    if (!platform && !url) continue;
    if (!platform) return '社交链接平台名不能为空';
    if (!/^(https?:\/\/|mailto:)/i.test(url)) return `社交链接「${platform}」须为 http/https 或 mailto: 地址`;
  }
  return '';
};

const handleAdd = () => {
  resetForm();
  dialogTitle.value = '新增静态页';
  dialogVisible.value = true;
};

const handleEdit = async (row: any) => {
  if (editingId.value !== null) return;
  editingId.value = row.id;
  try {
    // 列表可能不带正文，编辑前取详情拿完整 Markdown
    const res = await getStaticPageAdmin(row.id);
    const d = res.data || row;
    dialogTitle.value = '编辑静态页';
    formData.id = d.id ?? row.id;
    formData.slug = d.slug || '';
    formData.title = d.title || '';
    formData.content = d.content || '';
    formData.isPublished = !!d.isPublished;
    formData.sortOrder = d.sortOrder ?? 0;
    if (formData.slug === 'about') await loadAuthorForm();
    dialogVisible.value = true;
  } catch {
    // 拦截器已提示，不打开空弹窗避免误覆盖正文
  } finally {
    editingId.value = null;
  }
};

const resetForm = () => {
  formRef.value?.clearValidate();
  formData.id = null;
  formData.slug = '';
  formData.title = '';
  formData.content = '';
  formData.isPublished = false;
  formData.sortOrder = 0;
};

const submitForm = async () => {
  if (submitLoading.value || !formRef.value) return;
  try { await formRef.value.validate(); } catch { return; }
  const isAbout = formData.slug.trim() === 'about';
  if (isAbout) {
    const err = validateAuthorForm();
    if (err) { ElMessage.warning(err); return; }
  }
  submitLoading.value = true;
  try {
    const payload = {
      slug: formData.slug.trim(),
      title: formData.title.trim(),
      content: formData.content,
      isPublished: formData.isPublished,
      sortOrder: formData.sortOrder ?? 0,
    };
    if (isAbout) {
      // 作者资料先保存；失败则中止（弹窗保留），避免正文已改资料未改的不一致
      const socialLinks = authorForm.socialLinks
        .map((l) => ({ platform: l.platform.trim(), url: l.url.trim() }))
        .filter((l) => l.platform && l.url);
      await updateAuthorProfile({
        authorName: authorForm.authorName.trim(),
        authorTitle: authorForm.authorTitle.trim(),
        authorBio: authorForm.authorBio.trim(),
        socialLinks,
        heroTitle: authorForm.heroTitle.trim(),
        heroSubtitle: authorForm.heroSubtitle.trim(),
        heroImageUrl: authorForm.heroImageUrl.trim(),
      });
      siteStore.setAuthorProfile({
        authorName: authorForm.authorName.trim(),
        authorTitle: authorForm.authorTitle.trim(),
        authorBio: authorForm.authorBio.trim(),
        socialLinks,
        heroTitle: authorForm.heroTitle.trim(),
        heroSubtitle: authorForm.heroSubtitle.trim(),
        heroImageUrl: authorForm.heroImageUrl.trim(),
      });
    }
    if (formData.id) {
      await updateStaticPage(formData.id, { id: formData.id, ...payload });
      ElMessage.success('更新成功');
    } else {
      await createStaticPage(payload);
      ElMessage.success('创建成功');
    }
    dialogVisible.value = false;
    fetchData();
  } catch { /* 拦截器已提示，保留弹窗内容可重试 */ } finally {
    submitLoading.value = false;
  }
};

// 编辑器图片上传：复用 file 服务，校验与文章编辑器一致
const onUploadImg = async (files: Array<File>, callback: (urls: Array<string>) => void) => {
  const urls: string[] = [];
  for (const file of files) {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.type)) { ElMessage.warning(`不支持的格式: ${file.type || '未知'}`); continue; }
    if (file.size > 5 * 1024 * 1024) { ElMessage.warning(`图片过大 (${(file.size / 1024 / 1024).toFixed(1)}MB)，限制 5MB`); continue; }
    try {
      const res = await uploadImageApi(file);
      const url = extractUploadUrl(res);
      if (url) urls.push(url);
    } catch { /* 拦截器已提示 */ }
  }
  if (urls.length > 0) callback(urls);
};

onMounted(() => fetchData());
</script>

<style scoped>
.app-container { padding: 20px; background-color: #fff; border-radius: 4px; }
.hint { margin-left: 12px; font-size: 12px; color: #909399; }
.author-avatar-edit { display: flex; align-items: center; gap: 12px; }
.author-avatar-btns { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.social-editor { width: 100%; }
.social-row { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
.social-platform { width: 200px; flex-shrink: 0; }
.social-url { flex: 1; }
.hero-edit { display: flex; gap: 12px; align-items: flex-start; flex-wrap: wrap; }
.hero-preview {
  width: 240px; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 8px;
  border: 1px solid #dcdfe6; background: #050b24;
}
.hero-preview-default {
  display: flex; align-items: center; justify-content: center;
  color: #a5d8ff; font-size: 13px;
  background: linear-gradient(135deg, #050b24, #12306e);
}
.hero-edit-actions { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.hero-hint { margin: -6px 0 12px 90px; line-height: 1.6; }
.md-wrapper {
  width: 100%;
  height: 52vh;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}
</style>
