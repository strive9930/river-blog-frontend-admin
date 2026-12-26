// src/api/blog/album.js
import request from '@/utils/request'

// 后台：相册分页（含隐藏相册）
export function getAlbumsAdmin(params) {
  return request({ url: '/api/blog/album/admin/page', method: 'get', params })
}

export function createAlbum(data) {
  return request({ url: '/api/blog/album', method: 'post', data })
}

export function updateAlbum(id, data) {
  return request({ url: `/api/blog/album/${id}`, method: 'put', data })
}

export function deleteAlbum(id) {
  return request({ url: `/api/blog/album/${id}`, method: 'delete' })
}

// 某相册的照片列表
export function getAlbumPhotos(albumId) {
  return request({ url: `/api/blog/album/${albumId}/photos`, method: 'get' })
}

export function createAlbumPhoto(data) {
  return request({ url: '/api/blog/album/photo', method: 'post', data })
}

export function updateAlbumPhoto(id, data) {
  return request({ url: `/api/blog/album/photo/${id}`, method: 'put', data })
}

export function deleteAlbumPhoto(id) {
  return request({ url: `/api/blog/album/photo/${id}`, method: 'delete' })
}
