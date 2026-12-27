import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
import AuthButton from '@/components/AuthButton/index.vue';
import { auth } from './directive/auth';
import './permission';// 👈 新增这一行，激活路由守卫

// 部署后旧缓存 index 引用的 hashed chunk 已被替换时，懒加载会 404 并表现为页面打不开/404。
// 捕获 Vite preload 失败与路由动态导入失败，自动硬刷新一次拉新版（sessionStorage 防死循环）。
const reloadOnceForStaleChunk = () => {
  const key = 'muse-stale-chunk-reload';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch { /* 隐私模式下直接刷新 */ }
  window.location.reload();
};
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  reloadOnceForStaleChunk();
});
router.onError((error) => {
  const msg = String((error as Error)?.message || error || '');
  if (/Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(msg)) {
    reloadOnceForStaleChunk();
  }
});

const app = createApp(App);

app.directive('auth', auth);

app.use(createPinia());
app.use(router);
app.use(ElementPlus);

// 全局注册所有 Element Plus 图标 — 使 <component :is="iconName" /> 动态渲染生效
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component as any);
}

app.component('AuthButton', AuthButton);

app.mount('#app');