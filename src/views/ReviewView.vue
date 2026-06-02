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

// 待复习
const dueRecords = ref<LearningRecord[]>([])
const duePoems = ref<Map<number, Poem>>(new Map())
const dueIndex = ref(0)
const showContent = ref(true)
const showPinyin = ref(settingsStore.settings.showPinyin)
const showTranslation = ref(false)
const showMasteryPicker = ref(false)
const reviewingPoem = ref<Poem | null>(null)

// 已学习列表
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

// 已学习排序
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
    // 全部复习完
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
</script>

<template>
  <div class="page-container review-page">
    <van-nav-bar title="复习" left-arrow @click-left="router.back()" :border="false" />

    <van-loading v-if="loading" class="page-loading" size="36px">加载中...</van-loading>

    <template v-else>
      <van-tabs v-model:active="activeTab" animated>
        <!-- 待复习 Tab -->
        <van-tab title="待复习" :badge="dueRecords.length || ''">
          <div v-if="dueRecords.length === 0" class="empty-state">
            <van-icon name="smile-o" size="48" color="#07c160" />
            <p class="empty-text">暂无待复习诗词，休息一下吧！</p>
          </div>

          <template v-else-if="currentDuePoem">
            <!-- 进度 -->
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

        <!-- 已学习 Tab -->
        <van-tab title="已学习">
          <div class="sort-bar">
            <van-button
              v-for="opt in [
                { key: 'nextReview', label: '下次复习' },
                { key: 'learnedDate', label: '学习时间' },
                { key: 'mastery', label: '掌握度' },
              ] as const"
              :key="opt.key"
              size="mini"
              :type="sortField === opt.key ? 'primary' : 'default'"
              @click="sortField = opt.key"
            >
              {{ opt.label }}
            </van-button>
          </div>

          <div v-if="sortedRecords.length === 0" class="empty-state">
            <van-icon name="records" size="48" color="#c8c9cc" />
            <p class="empty-text">还没有学习记录</p>
          </div>

          <van-cell-group v-else inset>
            <van-swipe-cell v-for="record in sortedRecords" :key="record.id">
              <van-cell
                :title="record.poem_title"
                :label="`${record.poet_name} · ${MASTERY_LABELS[record.mastery_level]} · 复习${record.review_count}次 · ${formatDate(record.next_review_date)}`"
                is-link
                @click="router.push({ name: 'poem-detail', params: { id: record.poem_id } })"
              >
                <template #icon>
                  <span class="mastery-dot" :class="'mastery-dot--' + record.mastery_level">●</span>
                </template>
              </van-cell>
              <template #right>
                <van-button square type="danger" text="移出" @click="removeFromLearning(record.poem_id)" />
              </template>
            </van-swipe-cell>
          </van-cell-group>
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

.empty-text {
  font-size: 14px;
  color: #969799;
}

.progress-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;

  .van-progress { flex: 1; }
  .progress-text { font-size: 12px; color: #969799; white-space: nowrap; }
}

.poem-content {
  padding: 20px 24px;
  text-align: center;
}

.poem-title { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.poem-author { font-size: 14px; color: #969799; margin-bottom: 24px; }

.poem-body { display: flex; flex-direction: column; gap: 16px; }
.poem-line { display: flex; justify-content: center; }

.poem-hidden {
  display: flex; flex-direction: column; gap: 16px; align-items: center;
  .hidden-line { font-size: 22px; color: #c8c9cc; letter-spacing: 4px; }
}

.poem-translation {
  margin-top: 24px; text-align: left;
  font-size: 14px; color: #646566; line-height: 1.8;
}

.action-bar {
  display: flex; justify-content: center; gap: 12px; padding: 12px 16px;
}

.bottom-action { padding: 12px 24px 24px; }

.sort-bar {
  display: flex; gap: 8px; padding: 12px 16px;
}

.mastery-dot {
  margin-right: 8px; font-size: 10px;
  &--new { color: #07c160; }
  &--learning { color: #1989fa; }
  &--reviewing { color: #ff976a; }
  &--mastered { color: #7232dd; }
}
</style>
