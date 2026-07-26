<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast, showConfirmDialog } from 'vant'
import { useLearningStore } from '@/stores/learning'
import { useSettingsStore } from '@/stores/settings'
import { poemsApi } from '@/api/poems'
import PoemDisplay from '@/components/PoemDisplay.vue'
import MasteryPicker from '@/components/MasteryPicker.vue'
import { MASTERY_LABELS } from '@/types'
import type { Poem, LearningRecord } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()
const settingsStore = useSettingsStore()

const activeTab = ref(0)
const loading = ref(true)
const showPinyin = ref(settingsStore.settings.showPinyin)

const dueRecords = ref<LearningRecord[]>([])
const duePoems = ref<Map<number, Poem>>(new Map())
const swipeRef = ref<{ swipeTo: (index: number) => void; activeIndex: number }>()

// 每首诗的显示状态
const poemStates = ref<Map<number, { showContent: boolean; showTranslation: boolean }>>(new Map())

const showMasteryPicker = ref(false)
const completingPoemId = ref<number | null>(null)

const sortField = ref<'nextReview' | 'learnedDate' | 'mastery'>('nextReview')

onMounted(async () => {
  loading.value = true
  try {
    await learningStore.fetchRecords()
    dueRecords.value = learningStore.records.filter(r => {
      if (!r.next_review_date) return false
      return new Date(r.next_review_date) <= new Date()
    })
    await loadDuePoems()
    initPoemStates()
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
})

async function loadDuePoems() {
  // 并行获取所有诗词
  const poemPromises = dueRecords.value.map(async (record) => {
    try {
      const poem = await poemsApi.getById(record.poem_id)
      return { poemId: record.poem_id, poem }
    } catch {
      return null // 加载失败
    }
  })

  const results = await Promise.all(poemPromises)
  const poemMap = new Map<number, Poem>()
  const successPoemIds = new Set<number>()

  for (const result of results) {
    if (result) {
      poemMap.set(result.poemId, result.poem)
      successPoemIds.add(result.poemId)
    }
  }

  duePoems.value = poemMap
  // 过滤掉加载失败的记录
  dueRecords.value = dueRecords.value.filter(r => successPoemIds.has(r.poem_id))
}

// 初始化每首诗的显示状态
function initPoemStates() {
  const states = new Map()
  // 遵循"复习时自动遮挡"设置：开启则遮挡，不开启则显示原文
  const defaultShowContent = !settingsStore.settings.autoHideContent
  for (const record of dueRecords.value) {
    states.set(record.poem_id, {
      showContent: defaultShowContent,
      showTranslation: false
    })
  }
  poemStates.value = states
}

// 获取某首诗的显示状态（已由 initPoemStates 预初始化）
function getPoemState(poemId: number) {
  return poemStates.value.get(poemId) || { showContent: !settingsStore.settings.autoHideContent, showTranslation: false }
}

// 切换某首诗的遮挡状态
function toggleContent(poemId: number) {
  const state = getPoemState(poemId)
  state.showContent = !state.showContent
}

const dueProgress = computed(() =>
  dueRecords.value.length > 0 ? `${dueRecords.value.length} 首` : ''
)

const sortedRecords = computed(() => {
  const records = [...learningStore.records]
  switch (sortField.value) {
    case 'nextReview':
      return records.sort((a, b) => {
        const da = a.next_review_date ?? ''
        const db = b.next_review_date ?? ''
        return da.localeCompare(db)
      })
    case 'learnedDate':
      return records.sort((a, b) => b.created_at.localeCompare(a.created_at))
    case 'mastery': {
      const order: Record<string, number> = { learning: 0, reviewing: 1, new: 2, mastered: 3 }
      return records.sort((a, b) => order[a.mastery_level] - order[b.mastery_level])
    }
    default:
      return records
  }
})

function rateMastery(poemId: number) {
  completingPoemId.value = poemId
  showMasteryPicker.value = true
}

async function onMasterySelect(level: 'learning' | 'reviewing' | 'mastered') {
  const poemId = completingPoemId.value
  if (!poemId) return
  showMasteryPicker.value = false
  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    await learningStore.updateMastery(poemId, level)
    closeToast()
    // 从列表中移除已完成的诗词
    const idx = dueRecords.value.findIndex(r => r.poem_id === poemId)
    if (idx !== -1) {
      dueRecords.value.splice(idx, 1)
      poemStates.value.delete(poemId)

      if (dueRecords.value.length === 0) {
        showToast('复习完成！')
      } else {
        // 确保下一首诗状态重置为遮挡（保留译文状态）
        const nextIdx = idx < dueRecords.value.length ? idx : dueRecords.value.length - 1
        const nextPoemId = dueRecords.value[nextIdx].poem_id
        // 遵循"复习时自动遮挡"设置：开启则遮挡，不开启则显示原文
        const currentState = poemStates.value.get(nextPoemId) || { showContent: !settingsStore.settings.autoHideContent, showTranslation: false }
        poemStates.value.set(nextPoemId, { showContent: !settingsStore.settings.autoHideContent, showTranslation: currentState.showTranslation })
        // 自动切换到下一首（双重 nextTick 确保 DOM 更新）
        nextTick(() => {
          nextTick(() => {
            swipeRef.value?.swipeTo(nextIdx)
          })
        })
      }
    }
    completingPoemId.value = null
  } catch (e: unknown) {
    closeToast()
    showToast((e as Error).message)
    completingPoemId.value = null
  }
}

async function removeFromLearning(poemId: number) {
  try {
    await showConfirmDialog({ title: '确认移出', message: '确定要移出学习计划吗？' })
    await learningStore.removePoem(poemId)
    // 同时从待复习列表移除
    const idx = dueRecords.value.findIndex(r => r.poem_id === poemId)
    if (idx !== -1) {
      dueRecords.value.splice(idx, 1)
      poemStates.value.delete(poemId)
    }
    showToast('已移出')
  } catch { /* cancelled */ }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

const masteryDotColors: Record<string, string> = {
  new: '#558B2F',
  learning: '#5D4037',
  reviewing: '#E8A317',
  mastered: '#B7410E',
}
</script>

<template>
  <div class="page-container review-page">
    <van-nav-bar title="复习" left-arrow @click-left="router.back()" :border="false" />

    <van-loading v-if="loading" class="page-loading" size="36px">加载中...</van-loading>

    <template v-else>
      <van-tabs v-model:active="activeTab" animated>
        <van-tab title="待复习" :badge="dueRecords.length || ''">
          <div v-if="dueRecords.length === 0" class="empty-state">
            <div class="empty-icon-wrap">
              <van-icon name="smile-o" size="48" color="#558B2F" />
            </div>
            <p class="empty-text">暂无待复习诗词，休息一下吧！</p>
          </div>

          <template v-else>
            <div class="progress-bar">
              <span class="progress-text">待复习 {{ dueProgress }}</span>
            </div>

            <van-swipe
              ref="swipeRef"
              :show-indicators="true"
              indicator-color="#B7410E"
              :loop="false"
              class="poem-swipe"
            >
              <van-swipe-item v-for="record in dueRecords" :key="record.poem_id">
                <div class="swipe-item-content">
                  <PoemDisplay
                    :poem="duePoems.get(record.poem_id)!"
                    v-model:show-pinyin="showPinyin"
                    show-seal
                    :show-content="getPoemState(record.poem_id).showContent"
                    :show-translation="getPoemState(record.poem_id).showTranslation"
                    @update:show-translation="(v: boolean) => getPoemState(record.poem_id).showTranslation = v"
                  />

                  <div class="action-bar">
                    <span class="ink-btn" @click="toggleContent(record.poem_id)">
                      <van-icon :name="getPoemState(record.poem_id).showContent ? 'eye-o' : 'closed-eye'" size="14" />
                      {{ getPoemState(record.poem_id).showContent ? '遮挡自测' : '显示原文' }}
                    </span>
                  </div>

                  <div class="bottom-action">
                    <van-button type="primary" block round size="large" @click="rateMastery(record.poem_id)">
                      完成复习
                    </van-button>
                  </div>
                </div>
              </van-swipe-item>
            </van-swipe>
          </template>
        </van-tab>

        <van-tab title="已学习">
          <div class="sort-bar">
            <button
              v-for="opt in [
                { key: 'nextReview', label: '下次复习' },
                { key: 'learnedDate', label: '学习时间' },
                { key: 'mastery', label: '掌握度' },
              ] as const"
              :key="opt.key"
              class="sort-btn"
              :class="{ active: sortField === opt.key }"
              @click="sortField = opt.key"
            >
              {{ opt.label }}
            </button>
          </div>

          <div v-if="sortedRecords.length === 0" class="empty-state">
            <van-icon name="records" size="48" color="#A69E93" />
            <p class="empty-text">还没有学习记录</p>
          </div>

          <div v-else class="record-list">
            <van-swipe-cell
              v-for="record in sortedRecords"
              :key="record.id"
            >
              <div
                class="record-item"
                @click="router.push({ name: 'poem-detail', params: { id: record.poem_id } })"
              >
                <div class="record-header">
                  <span class="mastery-dot" :style="{ backgroundColor: masteryDotColors[record.mastery_level] }"></span>
                  <span class="record-title">{{ record.poem_title }}</span>
                </div>
                <div class="record-meta">
                  {{ record.poet_name }} · {{ MASTERY_LABELS[record.mastery_level] }} · 复习{{ record.review_count }}次 · {{ formatDate(record.next_review_date) }}
                </div>
              </div>
              <template #right>
                <van-button square type="danger" text="移出" @click.stop="removeFromLearning(record.poem_id)" />
              </template>
            </van-swipe-cell>
          </div>
        </van-tab>
      </van-tabs>
    </template>
  </div>

  <van-popup v-model:show="showMasteryPicker" position="bottom" round>
    <MasteryPicker @select="onMasterySelect" />
  </van-popup>
</template>

<style scoped lang="scss">
.review-page {
  padding-bottom: 0;

  :deep(.van-tabs) {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  :deep(.van-tabs__wrap) {
    flex-shrink: 0;
  }

  :deep(.van-tabs__content) {
    flex: 1;
    min-height: 0;
  }

  :deep(.van-tabs__content) .van-swipe-item {
    overflow-y: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
}

.page-loading {
  padding: 60px 0;
  text-align: center;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 60px 20px;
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
}

.progress-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 16px;

  .progress-text {
    font-size: 13px;
    color: #8D6E63;
    white-space: nowrap;
    font-family: 'Noto Serif SC', serif;
  }
}

.poem-swipe {
  height: 100%;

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

.sort-bar {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
}

.sort-btn {
  padding: 6px 16px;
  border-radius: 20px;
  border: 1px solid #E4DCD0;
  background: #FFFDF7;
  color: #6D6558;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;

  &.active {
    background: #5D4037;
    color: #FFFDF7;
    border-color: #5D4037;
  }
}

.record-list {
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.record-item {
  background: #FFFDF7;
  border-radius: 10px;
  padding: 12px 16px;
  border: 1px solid #E4DCD0;
  cursor: pointer;
  transition: border-color 0.15s;

  &:active {
    border-color: #8D6E63;
  }
}

.record-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mastery-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.record-title {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  font-weight: 600;
  color: #2C2417;
}

.record-meta {
  font-size: 12px;
  color: #A69E93;
  margin-top: 4px;
  padding-left: 16px;
}
</style>
