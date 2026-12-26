<script setup lang="ts">
defineOptions({ name: 'SystemUser' });
// 兼容入口：后端菜单 component 可能配置为 system/user 或 system/user/index，
// 两者都应打开同一真实页面，避免命中旧占位页。
import UserPage from './user/index.vue';
</script>

<template>
  <UserPage />
</template>
