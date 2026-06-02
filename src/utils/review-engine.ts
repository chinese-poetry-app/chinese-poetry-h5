import type { MasteryLevel } from '@/types'

const INTERVALS: Record<MasteryLevel, number[]> = {
  mastered: [2, 4, 7, 15, 30],
  reviewing: [1, 2, 4, 7, 15],
  learning: [1, 1, 2, 4, 7],
  new: [1, 1, 2, 4, 7],
}

export function calculateNextReviewDate(
  reviewCount: number,
  level: MasteryLevel,
  fromDate: Date = new Date(),
): Date {
  const intervals = INTERVALS[level]
  const index = Math.min(reviewCount, intervals.length - 1)
  const days = intervals[index]
  const result = new Date(fromDate)
  result.setDate(result.getDate() + days)
  return result
}

export function isDueForReview(nextReviewDate: string | null): boolean {
  if (!nextReviewDate) return false
  return new Date(nextReviewDate) <= new Date()
}

export function getIntervals(level: MasteryLevel): number[] {
  return INTERVALS[level]
}
