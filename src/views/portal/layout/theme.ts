import { ref } from 'vue';

/**
 * 门户主题状态（仅门户 layout 使用）。
 * - 首次访问跟随系统 prefers-color-scheme；用户手动切换后写入 localStorage 持久化。
 * - 深色样式通过 .portal-wrapper.portal-dark 作用域生效，不再给 <html> 加 .dark，
 *   避免影响后台管理与登录页；仅为 Element Plus 的 teleport 浮层（下拉菜单等，
 *   挂载在 body 下、继承不到门户 CSS 变量）在 <html> 上打 data-portal-theme 标记，
 *   门户 layout 卸载时由 disposeTheme() 清除。
 */
const STORAGE_KEY = 'theme'; // 沿用旧版键名，保留已有用户的选择

export const isDark = ref(false);

let mediaQuery: MediaQueryList | null = null;
let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;
let initialized = false;

const readStoredTheme = (): 'dark' | 'light' | null => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
};

const applyTheme = (dark: boolean) => {
  isDark.value = dark;
  // 清除旧版遗留的全局 .dark，防止后台/登录页被旧样式污染
  document.documentElement.classList.remove('dark');
  if (dark) {
    document.documentElement.dataset.portalTheme = 'dark';
  } else {
    delete document.documentElement.dataset.portalTheme;
  }
};

/** 在门户 layout setup 中同步调用，避免首屏闪烁。 */
export function initTheme() {
  const stored = readStoredTheme();
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  applyTheme(stored ? stored === 'dark' : mediaQuery.matches);

  if (!initialized) {
    initialized = true;
    // 未手动选择过时，跟随系统偏好变化
    mediaListener = (e: MediaQueryListEvent) => {
      if (!readStoredTheme()) applyTheme(e.matches);
    };
    mediaQuery.addEventListener('change', mediaListener);
  }
}

export function toggleTheme() {
  const next = !isDark.value;
  applyTheme(next);
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
  } catch {
    // localStorage 不可用时仅本次会话生效
  }
}

/** 门户 layout 卸载时调用：清除浮层标记与系统偏好监听，不影响后台/登录页。 */
export function disposeTheme() {
  delete document.documentElement.dataset.portalTheme;
  document.documentElement.classList.remove('dark');
  if (mediaQuery && mediaListener) {
    mediaQuery.removeEventListener('change', mediaListener);
  }
  mediaQuery = null;
  mediaListener = null;
  initialized = false;
}
