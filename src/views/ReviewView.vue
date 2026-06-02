<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast, showConfirmDialog } from 'vant'
import { useLearningStore } from '@/stores/learning'
import { useSettingsStore } from '@/stores/settings'
import { poemsApi } from '@/api/poems'
import PinyinText from '@/components/PinyinText.vue'
import MasteryPicker from '@/components/MasteryPicker.vue'
import { MASTERY_LABELS } from '@/types'
import type { Poem, LearningRecord } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()
const settingsStore = useSettingsStore()

const activeTab = ref(0)
const loading = ref(true)

const dueRecords = ref<LearningRecord[]>([])
const duePoems = ref<Map<number, Poem>>(new Map())
const dueIndex = ref(0)
const showContent = ref(true)
const showPinyin = ref(settingsStore.settings.showPinyin)
const showTranslation = ref(false)
const showMasteryPicker = ref(false)
const reviewingPoem = ref<Poem | null>(null)

const sortField = ref<'nextReview' | 'learnedDate' | 'mastery'>('nextReview')

onMounted(async () => {
  loading.value = true
  try {
    await learningStore.fetchRecords()
    dueRecords.value = await import('@/api/progress').then(m => m.progressApi.getDue())
    await loadDuePoems()
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
})

async function loadDuePoems() {
  const poemMap = new Map<number, Poem>()
  for (const record of dueRecords.value) {
    if (!poemMap.has(record.poem_id)) {
      try {
        const poem = await poemsApi.getById(record.poem_id)
        poemMap.set(record.poem_id, poem)
      } catch { /* skip failed */ }
    }
  }
  duePoems.value = poemMap
  if (dueRecords.value.length > 0) {
    reviewingPoem.value = poemMap.get(dueRecords.value[0].poem_id) ?? null
  }
}

const currentDueRecord = computed(() => dueRecords.value[dueIndex.value])
const currentDuePoem = computed(() => {
  if (!currentDueRecord.value) return null
  return duePoems.value.get(currentDueRecord.value.poem_id) ?? null
})
const dueProgress = computed(() =>
  dueRecords.value.length > 0 ? `${dueIndex.value + 1} / ${dueRecords.value.length}` : ''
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

function toggleContent() {
  showContent.value = !showContent.value
}

function togglePinyin() {
  showPinyin.value = !showPinyin.value
}

function rateMastery() {
  showMasteryPicker.value = true
}

async function onMasterySelect(level: 'learning' | 'reviewing' | 'mastered') {
  if (!currentDueRecord.value) return
  showMasteryPicker.value = false
  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    await learningStore.updateMastery(currentDueRecord.value.poem_id, level)
    closeToast()
    goNextDue()
  } catch (e: unknown) {
    closeToast()
    showToast((e as Error).message)
  }
}

function goNextDue() {
  if (dueIndex.value < dueRecords.value.length - 1) {
    dueIndex.value++
    showContent.value = !settingsStore.settings.autoHideContent
    showTranslation.value = false
    reviewingPoem.value = duePoems.value.get(dueRecords.value[dueIndex.value].poem_id) ?? null
  } else {
    dueRecords.value = []
    showToast('复习完成！')
  }
}

async function removeFromLearning(poemId: number) {
  try {
    await showConfirmDialog({ title: '确认移出', message: '确定要移出学习计划吗？' })
    await learningStore.removePoem(poemId)
    showToast('已移出')
  } catch { /* cancelled */ }
}

function parseParagraphs(content: string): string[] {
  try {
    return JSON.parse(content)
  } catch {
    return [content]
  }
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

          <template v-else-if="currentDuePoem">
            <div class="progress-bar">
              <van-progress :percentage="((dueIndex + 1) / dueRecords.length) * 100" :show-pivot="false" stroke-width="4" />
              <span class="progress-text">{{ dueProgress }}</span>
            </div>

            <div class="poem-content">
              <h2 class="poem-title">{{ currentDuePoem.title }}</h2>
              <p class="poem-author">{{ currentDuePoem.dynasty }} · {{ currentDuePoem.poet_name }}</p>

              <div v-if="showContent" class="poem-body">
                <div v-for="(line, idx) in parseParagraphs(currentDuePoem.content)" :key="idx" class="poem-line">
                  <PinyinText :text="line" :show-pinyin="showPinyin" :font-size="22" />
                </div>
              </div>
              <div v-else class="poem-hidden">
                <p v-for="(_, idx) in parseParagraphs(currentDuePoem.content)" :key="idx" class="hidden-line">
                  {{ '·'.repeat(8) }}
                </p>
              </div>

              <div v-if="showTranslation && currentDuePoem.translation" class="poem-translation">
                <van-divider>译文</van-divider>
                <p>{{ currentDuePoem.translation }}</p>
              </div>
            </div>

            <div class="action-bar">
              <van-button size="small" :icon="showContent ? 'eye-o' : 'closed-eye'" @click="toggleContent">
                {{ showContent ? '遮挡自测' : '显示原文' }}
              </van-button>
              <van-button size="small" @click="togglePinyin">拼音</van-button>
              <van-button size="small" @click="showTranslation = !showTranslation">译文</van-button>
            </div>

            <div class="bottom-action">
              <van-button type="primary" block round size="large" @click="rateMastery">
                完成复习
              </van-button>
            </div>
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
            <div
              v-for="record in sortedRecords"
              :key="record.id"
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
              <van-swipe-cell>
                <template #right>
                  <van-button square type="danger" text="移出" @click.stop="removeFromLearning(record.poem_id)" />
                </template>
              </van-swipe-cell>
            </div>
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
  display: flex;
  flex-direction: column;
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

.poem-content {
  padding: 20px 24px;
  text-align: center;
}

.poem-title {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
  font-family: 'Noto Serif SC', serif;
  color: #2C2417;
}
.poem-author {
  font-size: 14px;
  color: #8D6E63;
  margin-bottom: 24px;
}

.poem-body { display: flex; flex-direction: column; gap: 16px; }
.poem-line { display: flex; justify-content: center; }

.poem-hidden {
  display: flex; flex-direction: column; gap: 16px; align-items: center;
  .hidden-line { font-size: 22px; color: #C8C0B4; letter-spacing: 4px; }
}

.poem-translation {
  margin-top: 24px; text-align: left;
  font-size: 14px; color: #6D6558; line-height: 1.8;
}

.action-bar {
  display: flex; justify-content: center; gap: 12px; padding: 12px 16px;
}

.bottom-action { padding: 12px 24px 24px; }

.sort-bar {
  display: flex; gap: 8px; padding: 12px 16px;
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
