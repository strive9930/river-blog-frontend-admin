// src/api/portal.js
import request from '@/utils/request'

// 获取公开的站点导航
export function getPublicNavigations() {
  return request({ url: '/api/blog/sitenavigations', method: 'get' })
}

// 公开分页获取文章列表
export function getPublicArticles(params) {
  return request({ url: '/api/blog/article/page', method: 'get', params })
}

// 获取文章详情
export function getPublicArticleDetail(id) {
  return request({ url: `/api/blog/article/${id}`, method: 'get' })
}

// 评论字段适配：后端 CommentDto 为 reviewerName / createdTime，
// 门户组件沿用 nickName / createTime，在此统一映射，组件无需改字段名。
function normalizeComment(item) {
  if (!item || typeof item !== 'object') return item
  return {
    ...item,
    nickName: item.nickName ?? item.reviewerName ?? '',
    createTime: item.createTime ?? item.createdTime ?? null,
  }
}

// 兼容分页 { data: [...], totalCount } 与嵌套 { data: { data: [...], totalCount } }
// 以及最新评论的 Result<List> { data: [...] } 三种包裹，统一把数组内元素做字段映射。
function normalizeCommentResponse(res) {
  if (Array.isArray(res?.data)) {
    return { ...res, data: res.data.map(normalizeComment) }
  }
  if (Array.isArray(res?.data?.data)) {
    return { ...res, data: { ...res.data, data: res.data.data.map(normalizeComment) } }
  }
  return res
}

// 获取文章评论列表（匿名公开接口，服务端强制仅已审核 Approved）
// 注意：不要改回 /api/blog/comment/page，那是后台审核分页（Authorize，匿名 401）。
export function getPublicComments(params) {
  const { articleId, ...rest } = params || {}
  return request({
    url: `/api/blog/comment/article/${encodeURIComponent(articleId)}`,
    method: 'get',
    params: rest,
  }).then(normalizeCommentResponse)
}

// 提交评论
export function submitPublicComment(data) {
  return request({ url: '/api/blog/comment', method: 'post', data })
}

// 获取分类 (options 端点)
export function getPublicCategories() {
  return request({ url: '/api/blog/category/options', method: 'get' })
}

// 获取标签 (默认用 page 端点拉全量；标签墙传分页参数渐进加载)
export function getPublicTags(params) {
  return request({ url: '/api/blog/tag/page', method: 'get', params: params || { pageSize: 200 } })
}

// 博客统计汇总 (匿名)：总数 / 分类占比 / 按年归档计数
export function getBlogStatistics() {
  return request({ url: '/api/blog/statistics', method: 'get' })
}

// 文章上下篇 (匿名)：previous=更早一篇，next=更新一篇，可为 null
export function getArticleNeighbors(id) {
  return request({ url: `/api/blog/article/${id}/neighbors`, method: 'get' })
}

// 统一搜索 (匿名)：type = all | article | record，返回 { keyword, articles, records }
export function getBlogSearch(params) {
  return request({ url: '/api/blog/search', method: 'get', params })
}

// 获取最新评论（匿名公开接口，仅已审核；后端参数名为 count，返回 Result<List<CommentDto>>）
// 注意：不要改回 /api/blog/comment/page，那是后台审核分页（Authorize，匿名 401）。
export function getLatestComments(limit = 5) {
  return request({
    url: '/api/blog/article/latest-comments',
    method: 'get',
    params: { count: limit },
  }).then(normalizeCommentResponse)
}

// 获取随机推荐文章
export function getRandomArticles(limit = 5) {
  return request({ url: '/api/blog/article/random', method: 'get', params: { limit } })
}

// 获取友链列表（公开分页，仅已通过）
export function getFriendLinks(params) {
  return request({ url: '/api/blog/friendlink/page', method: 'get', params })
}

// 申请友链
export function applyFriendLink(data) {
  return request({ url: '/api/blog/friendlink', method: 'post', data })
}

// 获取公开留言
export function getPublicMessages(params) {
  return request({ url: '/api/blog/message/page', method: 'get', params })
}

// 提交留言
export function submitPublicMessage(data) {
  return request({ url: '/api/blog/message', method: 'post', data })
}

// 获取公开动态
export function getPublicRecords(params) {
  return request({ url: '/api/blog/record/page', method: 'get', params })
}

// === 三期：鱼塘 / 里程碑 / 静态页 / 相册（均为匿名公开接口） ===

// 鱼塘 RSS 聚合分页：params { pageIndex, pageSize, group? }
// 返回分页 items[{ id, sourceName, sourceUrl, title, summary, link, publishedAt, group }]
export function getFishpondPage(params) {
  return request({ url: '/api/blog/fishpond/page', method: 'get', params })
}

// 里程碑列表：[{ id, date, title, description, imageUrl, sortOrder, isVisible }]
export function getMilestones() {
  return request({ url: '/api/blog/milestone/list', method: 'get' })
}

// 后台可配置静态页（content 为 Markdown）：{ id, slug, title, content, isPublished, sortOrder, updatedAt }
// slug 如 about / equipment；未发布或不存在时后端应返回 404，前端走降级空态
export function getStaticPage(slug) {
  return request({ url: `/api/blog/static-page/${encodeURIComponent(slug)}`, method: 'get' })
}

// 相册列表：[{ id, name, description, coverUrl, photoCount, sortOrder, isVisible }]
export function getAlbums() {
  return request({ url: '/api/blog/album/list', method: 'get' })
}

// 相册照片：[{ id, albumId, imageUrl, title, description, sortOrder }]
export function getAlbumPhotos(albumId) {
  return request({ url: `/api/blog/album/${encodeURIComponent(albumId)}/photos`, method: 'get' })
}
