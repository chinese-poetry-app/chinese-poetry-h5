import request from './request'
import type { Poem, PoemListResponse, PoemQuery } from '@/types'

export const poemsApi = {
  async list(query: PoemQuery = {}): Promise<PoemListResponse> {
    const { data } = await request.get<PoemListResponse>('/api/v1/poems', { params: query })
    return data
  },

  async getById(id: number): Promise<Poem> {
    const { data } = await request.get<Poem>(`/api/v1/poems/${id}`)
    return data
  },
}
