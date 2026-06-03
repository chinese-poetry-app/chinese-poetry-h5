<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useLearningStore } from '@/stores/learning'

const router = useRouter()
const learningStore = useLearningStore()

onMounted(async () => {
  await learningStore.fetchRecords()
})

const stats = [
  { label: '待复习', color: '#E8A317', get count() { return learningStore.dueCount } },
  { label: '学习中', color: '#5D4037', get count() { return learningStore.learningCount } },
  { label: '已学习', color: '#558B2F', get count() { return learningStore.records.length } },
]

const actions = [
  { label: '开始学习', icon: 'edit', color: '#558B2F', route: 'learn' },
  { label: '去复习', icon: 'replay', color: '#E8A317', route: 'review' },
  { label: '诗词库', icon: 'notes-o', color: '#5D4037', route: 'library' },
  { label: '随机测验', icon: 'aim', color: '#B7410E', route: 'quiz' },
]
</script>

<template>
  <div class="page-container home-page">
    <van-nav-bar title="古诗词背诵" :border="false" />

    <div class="page-scroll">
    <!-- 统计卡片 -->
    <div class="stats-row">
      <div v-for="stat in stats" :key="stat.label" class="stat-card">
        <span class="stat-count" :style="{ color: stat.color }">{{ stat.count }}</span>
        <span class="stat-label">{{ stat.label }}</span>
      </div>
    </div>

    <!-- 功能入口 -->
    <div class="action-grid">
      <div
        v-for="action in actions"
        :key="action.label"
        class="action-card"
        @click="router.push({ name: action.route as any })"
      >
        <div class="action-icon-wrap" :style="{ backgroundColor: action.color + '12', color: action.color }">
          <van-icon :name="action.icon" size="28" />
        </div>
        <span class="action-label">{{ action.label }}</span>
        <van-badge
          v-if="action.route === 'review' && learningStore.dueCount > 0"
          :content="learningStore.dueCount"
          class="action-badge"
        />
      </div>
    </div>

    <!-- 快捷提示 -->
    <div v-if="learningStore.dueCount > 0" class="tip-card">
      <van-notice-bar
        left-icon="volume-o"
        :text="`你有 ${learningStore.dueCount} 首诗词待复习，快去复习吧！`"
      />
    </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.home-page {
  padding: 0 16px 16px;
}

.stats-row {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}

.stat-card {
  flex: 1;
  background: #FFFDF7;
  border-radius: 12px;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1px solid #E4DCD0;
}

.stat-count {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  font-family: 'Noto Serif SC', serif;
}

.stat-label {
  font-size: 12px;
  color: #6D6558;
  margin-top: 4px;
}

.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 16px;
}

.action-card {
  position: relative;
  background: #FFFDF7;
  border-radius: 12px;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  border: 1px solid #E4DCD0;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s;

  &:active {
    transform: scale(0.97);
    border-color: #8D6E63;
  }
}

.action-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-label {
  font-size: 14px;
  color: #2C2417;
  font-weight: 500;
}

.action-badge {
  position: absolute;
  top: 8px;
  right: 8px;
}

.tip-card {
  margin-top: 16px;
  border-radius: 10px;
  overflow: hidden;
}
</style>
