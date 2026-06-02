export type MasteryLevel = 'new' | 'learning' | 'reviewing' | 'mastered'

export interface Poem {
  id: number
  title: string
  poet_name: string
  dynasty: string
  category: string
  grade: number
  content: string
  translation: string | null
}

export interface LearningRecord {
  id: number
  poem_id: number
  poem_title: string
  poet_name: string
  mastery_level: MasteryLevel
  review_count: number
  next_review_date: string | null
  created_at: string
  updated_at: string
}

export interface User {
  id: number
  username: string
  role: 'user' | 'admin'
}

export interface AuthResponse {
  token: string
  refresh_token: string
  user: User
}

export interface SyncRecord {
  poem_id: number
  mastery_level: MasteryLevel
  review_count: number
  next_review_date: string | null
  updated_at: string
}

export interface SyncResponse {
  synced: number
  skipped: number
}

export interface PoemListResponse {
  poems: Poem[]
  total: number
  page: number
  per_page: number
}

export interface PoemQuery {
  page?: number
  per_page?: number
  keyword?: string
  category?: string
  dynasty?: string
  grade?: number
}

export interface UserSettings {
  dailyNewLimit: number
  learnMode: 'sequential' | 'random'
  showPinyin: boolean
  autoHideContent: boolean
}

export const MASTERY_LABELS: Record<MasteryLevel, string> = {
  new: '未学',
  learning: '学习中',
  reviewing: '复习中',
  mastered: '已掌握',
}

export const MASTERY_ICONS: Record<MasteryLevel, string> = {
  new: '〇',
  learning: '◐',
  reviewing: '◑',
  mastered: '●',
}
