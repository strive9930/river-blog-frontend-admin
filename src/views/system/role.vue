<script setup lang="ts">
defineOptions({ name: 'SystemRole' });
// 兼容入口：后端菜单 component 可能配置为 system/role 或 system/role/index，
// 两者都应打开同一真实页面，避免命中旧占位页。
import RolePage from './role/index.vue';
</script>

<template>
  <RolePage />
</template>
