<script setup lang="ts">
defineOptions({ name: 'SystemMenu' });
// 兼容入口：后端菜单 component 可能配置为 system/menu 或 system/menu/index，
// 两者都应打开同一真实页面，避免命中旧占位页。
import MenuPage from './menu/index.vue';
</script>

<template>
  <MenuPage />
</template>
