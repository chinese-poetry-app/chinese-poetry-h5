<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { computed } from 'vue'

const router = useRouter()
const route = useRoute()

const showTabBar = computed(() => {
  return route.name !== 'login'
})

const activeTab = computed(() => {
  const path = route.path
  if (path.startsWith('/library')) return 1
  if (path.startsWith('/settings')) return 2
  return 0
})

function onTabChange(index: number) {
  const routes = ['/', '/library', '/settings']
  router.push(routes[index])
}
</script>

<template>
  <router-view />
  <van-tabbar
    v-if="showTabBar"
    :model-value="activeTab"
    @change="onTabChange"
    :placeholder="true"
    active-color="#2C2417"
    inactive-color="#A69E93"
    class="app-tabbar"
  >
    <van-tabbar-item icon="home-o">首页</van-tabbar-item>
    <van-tabbar-item icon="notes-o">诗词库</van-tabbar-item>
    <van-tabbar-item icon="user-o">我的</van-tabbar-item>
  </van-tabbar>
</template>

<style lang="scss">
.app-tabbar {
  border-top: 1px solid #E4DCD0;
}
</style>
