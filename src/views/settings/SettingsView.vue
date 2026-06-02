<script setup lang="ts">
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { useLearningStore } from '@/stores/learning'
import { authApi } from '@/api/auth'

const router = useRouter()
const authStore = useAuthStore()
const learningStore = useLearningStore()

const menuItems = [
  { label: '学习设置', icon: 'edit', route: 'settings-learning' },
  { label: '账号与同步', icon: 'user-circle-o', route: 'settings-account', desc: authStore.username },
  { label: '数据管理', icon: 'records', route: 'settings-data', desc: `${learningStore.records.length} 条记录` },
]

async function logout() {
  try {
    await showConfirmDialog({ title: '退出登录', message: '确定要退出登录吗？' })
    try { await authApi.logout() } catch { /* ignore network errors */ }
    authStore.logout()
    showToast('已退出登录')
    router.replace({ name: 'login' })
  } catch { /* cancelled */ }
}
</script>

<template>
  <div class="page-container settings-page">
    <van-nav-bar title="我的" :border="false" />

    <div class="user-card">
      <van-icon name="user-circle-o" size="48" color="#1989fa" />
      <div class="user-info">
        <span class="username">{{ authStore.username || '未登录' }}</span>
        <span class="learn-count">已学习 {{ learningStore.records.length }} 首诗词</span>
      </div>
    </div>

    <van-cell-group inset>
      <van-cell
        v-for="item in menuItems"
        :key="item.route"
        :title="item.label"
        :icon="item.icon"
        :label="item.desc"
        is-link
        @click="router.push({ name: item.route as any })"
      />
    </van-cell-group>

    <div class="logout-section">
      <van-button type="danger" plain block round @click="logout">退出登录</van-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.settings-page {
  padding-bottom: calc(50px + env(safe-area-inset-bottom) + 16px);
}

.user-card {
  display: flex;
  align-items: center;
  gap: 16px;
  background: #fff;
  margin: 16px;
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.user-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.username {
  font-size: 18px;
  font-weight: 600;
}

.learn-count {
  font-size: 12px;
  color: #969799;
}

.logout-section {
  padding: 32px 16px 16px;
}
</style>
