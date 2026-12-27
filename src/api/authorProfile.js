// src/api/authorProfile.js
import request from '@/utils/request'

// 站点作者公开资料（匿名可读）：姓名/头衔/简介/头像/社交链接
export function getAuthorProfile() {
  return request({ url: '/api/identity/auth/author-profile', method: 'get' })
}

// 更新作者公开资料（仅 Admin，控制器内校验角色）
export function updateAuthorProfile(data) {
  return request({ url: '/api/identity/auth/my-author-profile', method: 'put', data })
}
