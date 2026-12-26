// src/api/blog/staticPage.js
import request from '@/utils/request'

// 后台：静态页分页（含未发布）
export function getStaticPagesAdmin(params) {
  return request({ url: '/api/blog/static-page/admin/page', method: 'get', params })
}

// 后台：静态页详情（编辑时取完整 Markdown 内容）
export function getStaticPageAdmin(id) {
  return request({ url: `/api/blog/static-page/admin/${id}`, method: 'get' })
}

export function createStaticPage(data) {
  return request({ url: '/api/blog/static-page', method: 'post', data })
}

export function updateStaticPage(id, data) {
  return request({ url: `/api/blog/static-page/${id}`, method: 'put', data })
}

export function deleteStaticPage(id) {
  return request({ url: `/api/blog/static-page/${id}`, method: 'delete' })
}
