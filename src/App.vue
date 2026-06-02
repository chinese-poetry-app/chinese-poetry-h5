<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { computed } from 'vue'

const router = useRouter()
const route = useRoute()

// 登录页不显示 tabbar，其他页面都显示
const showTabBar = computed(() => {
  return route.name !== 'login'
})

// 根据路径前缀判断当前激活的 tab
const activeTab = computed(() => {
  const path = route.path
  if (path.startsWith('/library')) return 1
  if (path.startsWith('/settings')) return 2
  // /learn, /review, /quiz, / 都属于首页关联功能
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
  >
    <van-tabbar-item icon="home-o">首页</van-tabbar-item>
    <van-tabbar-item icon="bars">诗词库</van-tabbar-item>
    <van-tabbar-item icon="setting-o">我的</van-tabbar-item>
  </van-tabbar>
</template>
