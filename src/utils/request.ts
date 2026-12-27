import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig } from 'axios';
import { ElMessage } from 'element-plus';
import router from '@/router'; // 引入 Vue Router 进行无刷新跳转

// 响应拦截器已解包返回 body（{ data, totalCount, message, ... }），
// 故 get/post/put/delete 的返回类型不是 AxiosResponse，而是解包后的数据。
type ApiClient = Omit<AxiosInstance, 'get' | 'post' | 'put' | 'delete'> & {
  (config: AxiosRequestConfig): Promise<any>;
  (url: string, config?: AxiosRequestConfig): Promise<any>;
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
};

// Portal 前台公开路径（与 permission.ts 的 isPublicPortal 保持一致；
// 此处单独一份，避免 request -> permission -> store 的循环依赖）。
// 公开页上出现 401（匿名访问、或本地存有过期 token）时只降级：
// 不跳登录、不清 token、不弹“登录过期”，由调用方空态兜底；后台仍走原逻辑。
const isPublicPortalPath = (path: string): boolean => {
  if (path === '/') return true;
  if (path.startsWith('/article/')) return true;
  if (path.startsWith('/search')) return true;
  if (path === '/archives') return true;
  if (path === '/tags') return true;
  if (path === '/friend') return true;
  if (path === '/wall') return true;
  if (path === '/record') return true;
  if (path === '/about') return true;
  if (path === '/fishpond') return true;
  if (path === '/milestone') return true;
  if (path.startsWith('/page/')) return true;
  if (path === '/album' || path.startsWith('/album/')) return true;
  // 别名/旧链接（与 router 重定向表一致，重定向前瞬时路径也按公开处理）
  if (/^\/(explore|links|friends|messages|records|albums|milestones|fish-pond|equipment|archive|tag|categories|category)(\/|$)/.test(path)) return true;
  if (path.startsWith('/static/') || path.startsWith('/post/') || path.startsWith('/posts/')) return true;
  return false;
};

const api = axios.create({
    baseURL: import.meta.env.VITE_APP_BASE_API || '',
  timeout: 15000
}) as ApiClient;

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const res = response.data;
    // 纯文本响应（如 upload-image 返回纯 URL 字符串）时 res 是字符串，
    // 原样解包返回，取址由 extractUploadUrl 统一兼容，勿在此假设对象形态。
    if (res && typeof res === 'object' && res.success === false) {
      if (!(response.config as any)?.suppressErrorMessage) {
        ElMessage.error(res.message || '业务执行失败');
      }
      return Promise.reject(new Error(res.message));
    }
    return res; // 正常返回解包后的数据
  },
  (error) => {
    const status = error.response?.status;
    const suppressErrorMessage = Boolean(error.config?.suppressErrorMessage);
    
    if (status === 401 && isPublicPortalPath(router.currentRoute.value.path)) {
      // 公开门户页 401 只降级：不跳登录、不清 token、不弹提示，
      // 避免任一公开接口异常就把匿名读者整页踢到登录页；调用方以空态兜底。
      console.warn('[request] 公开页接口返回 401，已降级处理：', error.config?.url);
    } else if (status === 401) {
      // 🌟 核心升级 1：动态引入 Store，避免由于 Axios 和 Pinia 初始化时序问题导致的“循环依赖”报错
      import('@/store/modules/user').then(({ useUserStore }) => {
        const userStore = useUserStore();
        
        // 🌟 核心升级 2：呼叫大招，一波带走所有内存状态和硬盘缓存（Token、角色、权限、用户信息）
        userStore.resetToken();
        
        // 🌟 核心升级 3：优雅跳回登录页，并记下刚才的坐标。登录成功后 router 即可无缝导回此页！
        const currentPath = router.currentRoute.value.fullPath;
        // 防止用户已经在登录页还无限重定向
        if (!currentPath.startsWith('/login')) {
          router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
        }
      });
      
      if (!suppressErrorMessage) ElMessage.error('登录状态已过期或无效，请重新登录');
      
    } else if (status === 403) {
      // 🌟 核心升级 4：403 越权拦截！前端防线失效或强行发请求被后端识破时的兜底
      if (!suppressErrorMessage) ElMessage.error('越权警告：您没有权限执行该操作！');
      
    } else {
      // 其他错误兜底：兼容 Result 包裹 {message} 与纯文本错误体（如校验失败 400）
      const data = error.response?.data;
      const plainText = typeof data === 'string' && data.trim() && !data.trim().startsWith('<')
        ? data.trim().slice(0, 200)
        : '';
      const statusDefaults: Record<number, string> = {
        400: '提交内容有误，请检查后重试',
        404: '请求的资源不存在',
        409: '该内容已存在，请勿重复提交',
        429: '操作太频繁，请稍后再试',
        500: '服务器异常，请稍后再试',
      };
      const networkMessage = error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '')
        ? '请求超时，请检查网络后重试'
        : '网络连接不稳定，请稍后重试';
      if (!suppressErrorMessage) {
        ElMessage.error(
          data?.message || plainText || (status ? statusDefaults[status] : networkMessage)
        );
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;

// 导出常用的 HTTP 方法，方便在 API 文件中直接使用
export const get = <T = any>(url: string, params?: any) => {
  return api.get<T>(url, { params });
};

export const post = <T = any>(url: string, data?: any) => {
  return api.post<T>(url, data);
};

export const put = <T = any>(url: string, data?: any) => {
  return api.put<T>(url, data);
};

export const del = <T = any>(url: string, params?: any) => {
  return api.delete<T>(url, { params });
};