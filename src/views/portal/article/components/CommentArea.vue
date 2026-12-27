<template>
  <div class="comment-area-container">
    <div class="area-header">
      <h3>全部评论 <span class="comment-count">({{ total }})</span></h3>
    </div>

    <div class="comment-editor">
      <div class="editor-avatar">
        <el-avatar :size="48" :src="userStore.userInfo?.avatar || undefined">
          {{ (userStore.userInfo?.realName || userStore.userInfo?.username || '?').charAt(0).toUpperCase() }}
        </el-avatar>
      </div>
      <div class="editor-main">
        <!-- 评论提交需登录（后端 POST /api/blog/comment 为 Authorize）：
             无 token 时禁用游客表单并提示登录，不再让匿名提交撞 401 -->
        <el-alert
          v-if="!hasToken"
          type="info"
          :closable="false"
          show-icon
          title="登录后即可发表评论"
          description="阅读与浏览评论无需登录；发表评论需要先登录，评论将以您的账号名义提交并等待审核。"
          style="margin-bottom: 15px;"
        >
          <template #default>
            <el-button type="primary" size="small" @click="goLogin">去登录</el-button>
          </template>
        </el-alert>
        <!-- 评论者昵称由后端取登录账号（JWT），不再收集游客昵称/邮箱 -->
        <el-form ref="formRef" :model="formData" :rules="rules" :disabled="!hasToken">

          <el-form-item prop="content" style="margin-bottom: 15px;">
            <el-input
              v-model="formData.content"
              type="textarea"
              :rows="4"
              :placeholder="hasToken ? '分享您的真知灼见...' : '登录后即可发表评论'" 
              maxlength="500"
              show-word-limit
              resize="none"
            />
          </el-form-item>
          
          <div class="editor-footer">
            <span class="tip">{{ hasToken ? '评论提交后将等待审核' : '阅读评论无需登录' }}</span>
            <el-button type="primary" :loading="submitLoading" :disabled="!hasToken" @click="onSubmit">发表评论</el-button>
          </div>
        </el-form>
      </div>
    </div>

    <div class="comment-list" v-loading="loading">
      <el-empty v-if="comments.length === 0" description="还没有人评论，快来抢沙发吧！" />
      
      <div class="comment-item" v-for="item in comments" :key="item.id">
        <div class="item-avatar">
          <el-avatar :size="40" :src="`https://api.dicebear.com/7.x/identicon/svg?seed=${item.nickName}`" />
        </div>
        <div class="item-main">
          <div class="item-header">
            <span class="nickname">{{ item.nickName }}</span>
            <span class="time">{{ formatTime(item.createTime) }}</span>
          </div>
          <div class="item-content">{{ item.content }}</div>
        </div>
      </div>

      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="queryParams.pageIndex"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          layout="prev, pager, next"
          background
          @current-change="fetchComments"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getPublicComments, submitPublicComment } from '@/api/portal'
import { useUserStore } from '@/store/modules/user'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()

// 评论提交维持登录评论：无 token 禁用表单并提示登录（阅读评论仍匿名公开）。
// token 键名与 request.ts / user store 一致；每次进入文章页时重新判定。
const hasToken = ref(!!localStorage.getItem('token'))
const refreshHasToken = () => { hasToken.value = !!localStorage.getItem('token') }

const goLogin = () => {
  router.push(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
}

// 接收外部传入的 articleId
const props = defineProps({
  articleId: {
    type: String,
    required: true
  }
})

// === 状态定义 ===
const loading = ref(false)
const submitLoading = ref(false)
const comments = ref([])
const total = ref(0)
const formRef = ref(null)

// === 列表查询参数 ===
const queryParams = reactive({
  articleId: props.articleId,
  pageIndex: 1,
  pageSize: 10
})

// === 提交表单数据（后端 CreateCommentCommand 仅 articleId + content，昵称取登录账号） ===
const formData = reactive({
  articleId: props.articleId,
  content: ''
})

const rules = {
  content: [{ required: true, message: '评论内容不能为空', trigger: 'blur' }]
}

// === 拉取评论列表 ===
const fetchComments = async () => {
  loading.value = true
  try {
    const res = await getPublicComments(queryParams)
    // 兼容分页 { data: [...], totalCount } 与嵌套 { data: { data: [...], totalCount } }
    const payload = res?.data
    comments.value = Array.isArray(payload) ? payload : (payload?.data || [])
    total.value = res?.totalCount ?? payload?.totalCount ?? comments.value.length
  } catch (error) {
    console.error('获取评论失败', error)
  } finally {
    loading.value = false
  }
}

// === 提交评论 ===
const onSubmit = async () => {
  refreshHasToken()
  if (!hasToken.value) {
    ElMessage.warning('请先登录后再发表评论')
    return
  }
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        await submitPublicComment({ articleId: formData.articleId, content: formData.content })
        ElMessage.success('评论已提交，待审核后展示')
        formData.content = ''
        // 刷新列表，看自己的最新评论
        queryParams.pageIndex = 1
        fetchComments()
      } catch (error) {
        console.error('提交评论失败', error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 初始化加载
onMounted(() => {
  refreshHasToken()
  fetchComments()
})

// 监听 articleId 变化（SPA 内导航到其他文章时）
watch(() => props.articleId, (newId) => {
  refreshHasToken()
  formData.articleId = newId
  queryParams.articleId = newId
  queryParams.pageIndex = 1
  fetchComments()
})

// 简单的时间格式化（可以换成 dayjs 获取 "刚刚", "2小时前" 的效果）
const formatTime = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.comment-area-container {
  margin-top: 50px;
  padding-top: 30px;
  border-top: 1px solid #f0f2f5;
}

.area-header h3 {
  font-size: 20px;
  color: #1d2129;
  margin-bottom: 24px;
}

.comment-count {
  color: #86909c;
  font-weight: normal;
  font-size: 16px;
}

/* 编辑器区域 */
.comment-editor {
  display: flex;
  gap: 16px;
  margin-bottom: 40px;
  background-color: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
}

.editor-main {
  flex: 1;
}

.editor-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.editor-footer .tip {
  font-size: 13px;
  color: #86909c;
}

/* 评论列表区域 */
.comment-list {
  display: flex;
  flex-direction: column;
}

.comment-item {
  display: flex;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid #f0f2f5;
}

.item-main {
  flex: 1;
}

.item-header {
  margin-bottom: 8px;
}

.item-header .nickname {
  font-size: 15px;
  font-weight: 600;
  color: #1d2129;
  margin-right: 12px;
}

.item-header .time {
  font-size: 13px;
  color: #86909c;
}

.item-content {
  font-size: 15px;
  color: #4e5969;
  line-height: 1.6;
  white-space: pre-wrap; /* 保留换行符 */
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>