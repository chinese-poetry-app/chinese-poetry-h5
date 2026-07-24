<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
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
const showPinyin = ref(settingsStore.settings.showPinyin)
const showMasteryPicker = ref(false)
const finished = ref(false)
const swipeRef = ref<{ swipeTo: (index: number) => void; activeIndex: number }>()

// 每首诗的显示状态
const poemStates = ref<Map<number, { showContent: boolean; showTranslation: boolean }>>(new Map())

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
const currentProgressPercent = computed(() =>
  poems.value.length > 0 ? ((currentIndex.value + 1) / poems.value.length) * 100 : 0
)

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
    initPoemStates()
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
}

// 初始化每首诗的显示状态：学习新诗默认显示原文
function initPoemStates() {
  const states = new Map()
  for (const poem of poems.value) {
    states.set(poem.id, { showContent: true, showTranslation: false })
  }
  poemStates.value = states
}

function getPoemState(poemId: number) {
  return poemStates.value.get(poemId) || { showContent: true, showTranslation: false }
}

function toggleContent(poemId: number) {
  const state = getPoemState(poemId)
  state.showContent = !state.showContent
}

function rateMastery() {
  showMasteryPicker.value = true
}

async function onMasterySelect(level: 'learning' | 'reviewing' | 'mastered') {
  const poemId = currentPoem.value?.id
  if (!poemId) return
  showMasteryPicker.value = false
  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    await learningStore.addPoem(currentPoem.value!, level)
    incrementDailyCount()
    closeToast()
    // 从待学习列表移除已完成诗词
    const idx = poems.value.findIndex(p => p.id === poemId)
    if (idx !== -1) {
      poems.value.splice(idx, 1)
      poemStates.value.delete(poemId)

      if (poems.value.length === 0) {
        finished.value = true
      } else {
        // 切换到下一首（若当前已是最后一首则停留在新的末尾）
        const nextIdx = Math.min(idx, poems.value.length - 1)
        nextTick(() => {
          nextTick(() => {
            swipeRef.value?.swipeTo(nextIdx)
          })
        })
      }
    }
  } catch (e: unknown) {
    closeToast()
    showToast((e as Error).message)
  }
}

// 滑动切换时更新进度
function onSwipeChange(index: number) {
  currentIndex.value = index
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

    <template v-else>
      <div class="progress-bar">
        <van-progress :percentage="currentProgressPercent" :show-pivot="false" stroke-width="4" />
        <span class="progress-text">{{ progress }}</span>
      </div>

      <van-swipe
        ref="swipeRef"
        :show-indicators="true"
        indicator-color="#558B2F"
        :loop="false"
        class="poem-swipe"
        @change="onSwipeChange"
      >
        <van-swipe-item v-for="poem in poems" :key="poem.id">
          <div class="swipe-item-content">
            <PoemDisplay
              :poem="poem"
              v-model:show-pinyin="showPinyin"
              :show-content="getPoemState(poem.id).showContent"
              :show-translation="getPoemState(poem.id).showTranslation"
              @update:show-translation="(v: boolean) => getPoemState(poem.id).showTranslation = v"
            />

            <div class="action-bar">
              <span class="ink-btn" @click="toggleContent(poem.id)">
                <van-icon :name="getPoemState(poem.id).showContent ? 'eye-o' : 'closed-eye'" size="14" />
                {{ getPoemState(poem.id).showContent ? '遮挡自测' : '显示原文' }}
              </span>
            </div>
          </div>
        </van-swipe-item>
      </van-swipe>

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

.learn-page .page-scroll {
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
  flex-shrink: 0;

  .van-progress { flex: 1; }
  .progress-text {
    font-size: 12px;
    color: #8D6E63;
    white-space: nowrap;
    font-family: 'Noto Serif SC', serif;
  }
}

.poem-swipe {
  flex: 1;
  min-height: 0;

  :deep(.van-swipe-item) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
}

.swipe-item-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.action-bar {
  display: flex;
  justify-content: center;
  padding: 12px 16px;
  flex-shrink: 0;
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
  flex-shrink: 0;
}
</style>
