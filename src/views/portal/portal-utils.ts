// src/views/portal/portal-utils.ts
// 三期门户页共用小工具：响应解包与日期格式化。
// 现有接口经 request 拦截器后为 Result 包裹 { success, message, data }，
// 分页 data 形态在各模块不完全一致（data 数组 / data.items / data.data），
// 这里统一兼容，避免后端契约细节差异导致整页空白。

/** 列表接口解包：兼容 res.data 为数组 / res.data.data / res.data.items */
export function unwrapList(res: any): any[] {
  const payload = res?.data ?? res;
  const rows = Array.isArray(payload)
    ? payload
    : payload?.items ?? payload?.data?.items ?? payload?.data ?? [];
  return Array.isArray(rows) ? rows : [];
}

/** 分页接口解包：返回 { rows, total }，兼容 items/data 两种行字段与 totalCount/total */
export function unwrapPaged(res: any): { rows: any[]; total: number } {
  const payload = res?.data ?? res ?? {};
  const rows = unwrapList(res);
  const total =
    payload?.totalCount ?? payload?.data?.totalCount ?? payload?.total ?? res?.totalCount ?? rows.length;
  return { rows, total: Number(total) || rows.length };
}

/** 单对象接口解包：兼容 res.data / res.data.data */
export function unwrapObject(res: any): any {
  const payload = res?.data ?? res;
  if (payload && typeof payload === 'object' && !Array.isArray(payload) && payload.data && typeof payload.data === 'object') {
    return payload.data;
  }
  return payload && typeof payload === 'object' ? payload : null;
}

/** 按 sortOrder 升序（缺失视为 0），同序保持后端原顺序 */
export function sortByOrder<T extends { sortOrder?: number }>(rows: T[]): T[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => (a.row.sortOrder ?? 0) - (b.row.sortOrder ?? 0) || a.index - b.index)
    .map(({ row }) => row);
}

export function formatDate(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${formatDate(value)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 仅放行 http/https 外链，其余（javascript: 等）返回空串，模板据此降级为纯文本 */
export function safeHttpUrl(url?: string | null): string {
  if (!url) return '';
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}
