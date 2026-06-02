import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { LearningRecord, Poem, SyncRecord } from '@/types'
import { progressApi } from '@/api/progress'
import { calculateNextReviewDate } from '@/utils/review-engine'

export const useLearningStore = defineStore('learning', () => {
  const records = ref<LearningRecord[]>([])
  const loading = ref(false)

  // 已学习的诗词 ID 集合
  const learnedPoemIds = computed(() => new Set(records.value.map(r => r.poem_id)))

  // 待复习数量
  const dueCount = computed(() => records.value.filter(r => {
    if (!r.next_review_date) return false
    return new Date(r.next_review_date) <= new Date()
  }).length)

  // 学习中数量（非 new 非 mastered）
  const learningCount = computed(() => records.value.filter(r => r.mastery_level !== 'new' && r.mastery_level !== 'mastered').length)

  async function fetchRecords() {
    loading.value = true
    try {
      records.value = await progressApi.getAll()
    } finally {
      loading.value = false
    }
  }

  async function addPoem(poem: Poem, masteryLevel: 'learning' | 'reviewing' | 'mastered' = 'learning') {
    const now = new Date()
    const nextReview = calculateNextReviewDate(0, masteryLevel, now)
    const syncRecord: SyncRecord = {
      poem_id: poem.id,
      mastery_level: masteryLevel,
      review_count: 0,
      next_review_date: nextReview.toISOString(),
      updated_at: now.toISOString(),
    }
    const result = await progressApi.sync([syncRecord])
    if (result.synced > 0) {
      await fetchRecords()
    }
    return result
  }

  async function updateMastery(poemId: number, masteryLevel: 'learning' | 'reviewing' | 'mastered') {
    const existing = records.value.find(r => r.poem_id === poemId)
    if (!existing) return

    const now = new Date()
    const newReviewCount = existing.review_count + 1
    const nextReview = calculateNextReviewDate(newReviewCount, masteryLevel, now)
    const syncRecord: SyncRecord = {
      poem_id: poemId,
      mastery_level: masteryLevel,
      review_count: newReviewCount,
      next_review_date: nextReview.toISOString(),
      updated_at: now.toISOString(),
    }
    await progressApi.sync([syncRecord])
    await fetchRecords()
  }

  async function removePoem(poemId: number) {
    await progressApi.delete(poemId)
    await fetchRecords()
  }

  function isLearned(poemId: number): boolean {
    return learnedPoemIds.value.has(poemId)
  }

  function getRecord(poemId: number): LearningRecord | undefined {
    return records.value.find(r => r.poem_id === poemId)
  }

  return {
    records, loading, learnedPoemIds, dueCount, learningCount,
    fetchRecords, addPoem, updateMastery, removePoem, isLearned, getRecord,
  }
})
