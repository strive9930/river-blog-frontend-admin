// src/api/blog/milestone.js
import request from '@/utils/request'

// 后台：里程碑分页（含隐藏项）
export function getMilestonesAdmin(params) {
  return request({ url: '/api/blog/milestone/admin/page', method: 'get', params })
}

export function createMilestone(data) {
  return request({ url: '/api/blog/milestone', method: 'post', data })
}

export function updateMilestone(id, data) {
  return request({ url: `/api/blog/milestone/${id}`, method: 'put', data })
}

export function deleteMilestone(id) {
  return request({ url: `/api/blog/milestone/${id}`, method: 'delete' })
}
