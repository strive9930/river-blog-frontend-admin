// src/api/blog/fishpond.js
import request from '@/utils/request'

// 鱼塘聚合结果分页
export function getFishpondPage(params) {
  return request({ url: '/api/blog/fishpond/page', method: 'get', params })
}

// 手动刷新：拉取已通过友链的 RSS 并聚合（可能耗时，单独放宽超时）
export function refreshFishpond() {
  return request({ url: '/api/blog/fishpond/refresh', method: 'post', timeout: 120000 })
}
