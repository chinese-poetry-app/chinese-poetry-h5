<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { useLearningStore } from '@/stores/learning'
import { authApi } from '@/api/auth'

const router = useRouter()
const authStore = useAuthStore()
const learningStore = useLearningStore()

onMounted(() => {
  learningStore.fetchRecords()
})

const menuItems = computed(() => [
  { label: '学习设置', icon: 'edit', route: 'settings-learning' },
  { label: '账号与同步', icon: 'user-circle-o', route: 'settings-account', desc: authStore.username },
  { label: '数据管理', icon: 'records', route: 'settings-data', desc: `${learningStore.records.length} 条记录` },
])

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
      <div class="avatar">
        <span class="avatar-text">{{ (authStore.username || '未')[0] }}</span>
      </div>
      <div class="user-info">
        <span class="username">{{ authStore.username || '未登录' }}</span>
        <span class="learn-count">已学习 {{ learningStore.records.length }} 首诗词</span>
      </div>
    </div>

    <div class="menu-list">
      <div
        v-for="item in menuItems"
        :key="item.route"
        class="menu-item"
        @click="router.push({ name: item.route as any })"
      >
        <van-icon :name="item.icon" size="20" color="#8D6E63" />
        <div class="menu-item-content">
          <span class="menu-item-title">{{ item.label }}</span>
          <span v-if="item.desc" class="menu-item-desc">{{ item.desc }}</span>
        </div>
        <van-icon name="arrow" color="#A69E93" />
      </div>
    </div>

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
  background: #FFFDF7;
  margin: 16px;
  padding: 20px;
  border-radius: 14px;
  border: 1px solid #E4DCD0;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #5D4037 0%, #8D6E63 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-text {
  color: #FFFDF7;
  font-size: 20px;
  font-weight: 600;
  font-family: 'Noto Serif SC', serif;
}

.user-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.username {
  font-size: 18px;
  font-weight: 600;
  color: #2C2417;
}

.learn-count {
  font-size: 12px;
  color: #6D6558;
}

.menu-list {
  margin: 0 16px;
  background: #FFFDF7;
  border-radius: 14px;
  border: 1px solid #E4DCD0;
  overflow: hidden;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  cursor: pointer;
  transition: background-color 0.15s;
  border-bottom: 1px solid #E4DCD0;

  &:last-child {
    border-bottom: none;
  }

  &:active {
    background-color: #F5F0E8;
  }
}

.menu-item-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-item-title {
  font-size: 15px;
  color: #2C2417;
}

.menu-item-desc {
  font-size: 12px;
  color: #A69E93;
}

.logout-section {
  padding: 32px 16px 16px;
}
</style>
