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
  { label: '待复习', color: '#ff976a', get count() { return learningStore.dueCount } },
  { label: '学习中', color: '#1989fa', get count() { return learningStore.learningCount } },
  { label: '已学习', color: '#07c160', get count() { return learningStore.records.length } },
]

const actions = [
  { label: '开始学习', icon: '📖', color: '#07c160', route: 'learn' },
  { label: '去复习', icon: '🔄', color: '#ff976a', route: 'review' },
  { label: '诗词库', icon: '📚', color: '#1989fa', route: 'library' },
  { label: '随机测验', icon: '🎯', color: '#7232dd', route: 'quiz' },
]
</script>

<template>
  <div class="page-container home-page">
    <van-nav-bar title="古诗词背诵" :border="false" />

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
        <span class="action-icon">{{ action.icon }}</span>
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
        background="#fff7ed"
        color="#ff976a"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.home-page {
  padding: 0 16px 16px;
}

.stats-row {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.stat-card {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.stat-count {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: #969799;
  margin-top: 4px;
}

.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 20px;
}

.action-card {
  position: relative;
  background: #fff;
  border-radius: 12px;
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: transform 0.1s;

  &:active {
    transform: scale(0.97);
  }
}

.action-icon {
  font-size: 32px;
}

.action-label {
  font-size: 14px;
  color: #323233;
  font-weight: 500;
}

.action-badge {
  position: absolute;
  top: 8px;
  right: 8px;
}

.tip-card {
  margin-top: 20px;
  border-radius: 8px;
  overflow: hidden;
}
</style>
