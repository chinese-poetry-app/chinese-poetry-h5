<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { useLearningStore } from '@/stores/learning'
import { useSettingsStore } from '@/stores/settings'
import { poemsApi } from '@/api/poems'
import PoemDisplay from '@/components/PoemDisplay.vue'
import MasteryPicker from '@/components/MasteryPicker.vue'
import type { Poem } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()
const settingsStore = useSettingsStore()

const poems = ref<Poem[]>([])
const currentIndex = ref(0)
const loading = ref(true)
const showContent = ref(true)
const showPinyin = ref(settingsStore.settings.showPinyin)
const showTranslation = ref(false)
const showMasteryPicker = ref(false)
const finished = ref(false)

const todayNewCount = ref(0)
const todayDate = ref('')

function checkDailyCount() {
  const today = new Date().toISOString().slice(0, 10)
  todayDate.value = today
  const savedDate = localStorage.getItem('learn_date')
  const savedCount = localStorage.getItem('learn_count')
  if (savedDate === today && savedCount) {
    todayNewCount.value = parseInt(savedCount, 10)
  } else {
    todayNewCount.value = 0
    localStorage.setItem('learn_date', today)
    localStorage.setItem('learn_count', '0')
  }
}

function incrementDailyCount() {
  todayNewCount.value++
  localStorage.setItem('learn_count', String(todayNewCount.value))
}

const currentPoem = computed(() => poems.value[currentIndex.value])
const progress = computed(() => poems.value.length > 0 ? `${currentIndex.value + 1} / ${poems.value.length}` : '')

onMounted(async () => {
  checkDailyCount()
  await loadUnlearnedPoems()
})

async function loadUnlearnedPoems() {
  loading.value = true
  try {
    const limit = settingsStore.settings.dailyNewLimit - todayNewCount.value
    if (limit <= 0) {
      showToast('今日学习已达上限')
      finished.value = true
      loading.value = false
      return
    }

    const res = await poemsApi.list({ per_page: 100, page: 1 })
    const unlearned = res.poems.filter(p => !learningStore.isLearned(p.id))

    if (unlearned.length === 0) {
      showToast('暂无可学习的诗词')
      finished.value = true
      loading.value = false
      return
    }

    if (settingsStore.settings.learnMode === 'random') {
      unlearned.sort(() => Math.random() - 0.5)
    }

    poems.value = unlearned.slice(0, limit)
    currentIndex.value = 0
    showContent.value = !settingsStore.settings.autoHideContent
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
}

function toggleContent() {
  showContent.value = !showContent.value
}

function rateMastery() {
  showMasteryPicker.value = true
}

async function onMasterySelect(level: 'learning' | 'reviewing' | 'mastered') {
  if (!currentPoem.value) return
  showMasteryPicker.value = false
  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    await learningStore.addPoem(currentPoem.value, level)
    incrementDailyCount()
    closeToast()
    goNext()
  } catch (e: unknown) {
    closeToast()
    showToast((e as Error).message)
  }
}

function goNext() {
  if (currentIndex.value < poems.value.length - 1) {
    currentIndex.value++
    showContent.value = !settingsStore.settings.autoHideContent
    showTranslation.value = false
  } else {
    finished.value = true
  }
}
</script>

<template>
  <div class="page-container learn-page">
    <van-nav-bar
      title="学习新诗"
      left-arrow
      @click-left="router.back()"
      :border="false"
    />

    <div class="page-scroll">
    <div v-if="loading" class="loading-state">
      <van-loading size="36px">加载中...</van-loading>
    </div>

    <div v-else-if="finished" class="empty-state">
      <div class="empty-icon-wrap">
        <van-icon name="passed" size="48" color="#558B2F" />
      </div>
      <p class="empty-text">
        {{ todayNewCount >= settingsStore.settings.dailyNewLimit ? '今日学习已达上限，明天继续！' : '暂无可学习的新诗词' }}
      </p>
      <van-button type="primary" round @click="router.push({ name: 'home' })">返回首页</van-button>
    </div>

    <template v-else-if="currentPoem">
      <div class="progress-bar">
        <van-progress :percentage="((currentIndex + 1) / poems.length) * 100" :show-pivot="false" stroke-width="4" />
        <span class="progress-text">{{ progress }}</span>
      </div>

      <PoemDisplay
        :poem="currentPoem"
        v-model:show-pinyin="showPinyin"
        :show-content="showContent"
        :show-translation="showTranslation"
        @update:show-translation="showTranslation = $event"
      />

      <div class="action-bar">
        <span class="ink-btn" @click="toggleContent">
          <van-icon :name="showContent ? 'eye-o' : 'closed-eye'" size="14" />
          {{ showContent ? '遮挡自测' : '显示原文' }}
        </span>
      </div>

      <div class="bottom-action">
        <van-button type="primary" block round size="large" @click="rateMastery">
          完成学习
        </van-button>
      </div>
    </template>
    </div>
  </div>

  <van-popup v-model:show="showMasteryPicker" position="bottom" round>
    <MasteryPicker @select="onMasterySelect" />
  </van-popup>
</template>

<style scoped lang="scss">
.learn-page {
  display: flex;
  flex-direction: column;
}

.loading-state, .empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 40px;
}

.empty-icon-wrap {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: rgba(85, 139, 47, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-text {
  font-size: 14px;
  color: #6D6558;
  text-align: center;
}

.progress-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;

  .van-progress { flex: 1; }
  .progress-text {
    font-size: 12px;
    color: #8D6E63;
    white-space: nowrap;
    font-family: 'Noto Serif SC', serif;
  }
}

.action-bar {
  display: flex;
  justify-content: center;
  padding: 12px 16px;
}

.ink-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  font-size: 13px;
  color: #5D4037;
  border: 1px solid #E4DCD0;
  border-radius: 20px;
  background: #FFFDF7;
  cursor: pointer;
  letter-spacing: 1px;
  transition: all 0.15s;

  &:active {
    background: #F5F0E8;
    border-color: #8D6E63;
  }
}

.bottom-action {
  padding: 12px 24px 24px;
}
</style>
