import { ElMessage } from 'element-plus'
import request from '@/utils/request'

const BASE = '/api/file/File'

// 上传单独放宽超时：全局 15 秒在慢上行或连接抖动时容易误杀大图。
const UPLOAD_TIMEOUT_MS = 120000
const UPLOAD_MAX_ATTEMPTS = 3

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function isRetryableUploadError(error: any): boolean {
  const status = error?.response?.status
  // 无响应通常是 TLS/网络断连或超时；408/429/5xx 也值得重试。
  // 400/401/403 等确定性错误不重试，避免重复提交与掩盖真实原因。
  return !status || status === 408 || status === 429 || status >= 500
}

function toChineseUploadError(error: any): Error {
  const status = error?.response?.status
  const serverMessage = error?.response?.data?.message
  let message = '图片上传失败，请稍后重试'
  if (error?.code === 'ECONNABORTED' || /timeout/i.test(error?.message || '')) {
    message = '图片上传超时，请检查网络后重试'
  } else if (!status) {
    message = '网络连接不稳定，图片上传失败，请稍后重试'
  } else if (status === 401) {
    message = '登录状态已过期，请重新登录后上传'
  } else if (status === 403) {
    message = '没有上传图片的权限'
  } else if (status === 413) {
    message = '图片过大，请压缩后重试'
  } else if (status === 429) {
    message = '上传太频繁，请稍后再试'
  } else if (status >= 500) {
    message = '服务器异常，图片上传失败，请稍后重试'
  } else if (typeof serverMessage === 'string' && serverMessage.trim()) {
    message = serverMessage.trim()
  }
  const wrapped = new Error(message) as Error & { response?: unknown; code?: string }
  wrapped.response = error?.response
  wrapped.code = error?.code
  return wrapped
}

async function uploadWithRetry(makeFormData: () => FormData, url: string) {
  let lastError: unknown
  for (let attempt = 1; attempt <= UPLOAD_MAX_ATTEMPTS; attempt++) {
    try {
      return await request({
        url,
        method: 'post',
        data: makeFormData(),
        timeout: UPLOAD_TIMEOUT_MS,
        // 中间失败不弹英文错误；最终由调用方展示这里转换后的中文提示。
        suppressErrorMessage: true,
      } as any)
    } catch (error) {
      lastError = error
      if (attempt >= UPLOAD_MAX_ATTEMPTS || !isRetryableUploadError(error)) break
      await sleep(attempt * 1000)
    }
  }
  const finalError = toChineseUploadError(lastError)
  ElMessage.error(finalError.message)
  throw finalError
}

/**
 * 统一解析上传响应中的图片地址（全入口共用，勿再各写一份取 url 逻辑）。
 *
 * 根源：axios 拦截器解包后返回的是 response.data 本体。后端 upload-image
 * 有时返回纯 URL 字符串、有时返回 JSON，解包结果形态随之不同：
 *   纯文本 URL   -> "https://.../x.jpg"（字符串，res.data 为 undefined）
 *   JSON 字符串  -> "\"https://.../x.jpg\""，或 axios 已解析为字符串
 *   JSON 文本    -> "{\"data\":\"https://...\"}"
 *   { data: url } / { data: { url } } / { url } / 更深的 data 嵌套
 *   Url / URL / fileUrl / imageUrl 等大小写变体亦兼容。
 * 旧入口多按 res.data 是字符串或对象来三元取址，
 * 纯字符串时 res.data 是 undefined，于是误报“上传未返回图片地址”，
 * 实际图片已上传成功。只认 URL 形态的字符串，避免把错误文案当地址。
 */
export function extractUploadUrl(response: unknown, depth = 0): string {
  if (depth > 6 || response == null) return ''
  if (typeof response === 'string') {
    const text = response.trim()
    if (!text) return ''
    if (text.startsWith('"') || text.startsWith('{') || text.startsWith('[')) {
      try {
        return extractUploadUrl(JSON.parse(text), depth + 1)
      } catch {
        // 解析失败再按纯文本判断（例如带引号的 URL）
      }
    }
    const unquoted = text.replace(/^["']+|["']+$/g, '').trim()
    return /^(https?:\/\/\S+|\/\S+|uploads\/\S+)$/i.test(unquoted) ? unquoted : ''
  }
  if (Array.isArray(response)) {
    for (const item of response) {
      const url = extractUploadUrl(item, depth + 1)
      if (url) return url
    }
    return ''
  }
  if (typeof response === 'object') {
    const record = response as Record<string, unknown>
    // 先直取地址字段，再下钻 data/result 等包裹层
    const keys = [
      'url', 'Url', 'URL', 'fileUrl', 'FileUrl', 'imageUrl', 'ImageUrl',
      'path', 'Path', 'data', 'Data', 'result', 'Result', 'value', 'Value',
    ]
    for (const key of keys) {
      if (key in record) {
        const url = extractUploadUrl(record[key], depth + 1)
        if (url) return url
      }
    }
  }
  return ''
}

/**
 * 上传图片。返回值已归一化为 { data: url, url }（解析不出地址时原样返回，
 * 由调用方用 extractUploadUrl 复核并提示）；调用方统一用 extractUploadUrl 取址，
 * 这样即使漏改某个入口，res.data 也不会再是 undefined。
 */
export async function uploadImage(file: File) {
  const res = await uploadWithRetry(() => {
    const fd = new FormData()
    fd.append('file', file)
    return fd
  }, `${BASE}/upload-image`)
  const url = extractUploadUrl(res)
  return url ? { data: url, url } : res
}

/** 上传通用文件（返回文件 ID） */
export function uploadFile(file: File, options?: { directoryId?: string; description?: string }) {
  return uploadWithRetry(() => {
    const fd = new FormData()
    fd.append('file', file)
    if (options?.directoryId) fd.append('DirectoryId', options.directoryId)
    if (options?.description) fd.append('Description', options.description)
    return fd
  }, `${BASE}/upload`)
}

/** 获取文件列表（分页） */
export function getFileList(params: {
  pageIndex?: number
  pageSize?: number
  keyword?: string
  contentType?: string
  directoryId?: string
  tagId?: string
}) {
  return request({ url: `${BASE}/list`, method: 'get', params })
}

/** 获取文件详情 */
export function getFile(id: string) {
  return request({ url: `${BASE}/${id}`, method: 'get' })
}

/** 删除文件 */
export function deleteFile(id: string) {
  return request({ url: `${BASE}/${id}`, method: 'delete' })
}
