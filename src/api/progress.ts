import request from './request'
import type { LearningRecord, SyncRecord, SyncResponse } from '@/types'

export const progressApi = {
  async getAll(): Promise<LearningRecord[]> {
    const { data } = await request.get<LearningRecord[]>('/api/v1/progress')
    return data
  },

  async getDue(): Promise<LearningRecord[]> {
    const { data } = await request.get<LearningRecord[]>('/api/v1/progress/due')
    return data
  },

  async sync(records: SyncRecord[]): Promise<SyncResponse> {
    const { data } = await request.post<SyncResponse>('/api/v1/progress', { records })
    return data
  },

  async delete(poemId: number): Promise<void> {
    await request.delete(`/api/v1/progress/${poemId}`)
  },
}
