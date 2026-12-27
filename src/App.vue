<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useSiteStore } from '@/store/modules/site';
import { useUserStore } from '@/store/modules/user';

// 启动时拉取作者公开头像（匿名）与本人资料头像（已登录），刷新后持久显示
onMounted(() => {
  useSiteStore().fetchAuthorProfile();
  const userStore = useUserStore();
  if (userStore.token) userStore.fetchMyProfile();
});
</script>

<style>
html, body, #app {
  margin: 0;
  padding: 0;
  height: 100%;
  width: 100%;
}
</style>
