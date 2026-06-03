<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog, showLoadingToast, closeToast } from 'vant'
import { useLearningStore } from '@/stores/learning'
import { progressApi } from '@/api/progress'
import type { LearningRecord } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()

onMounted(() => {
  learningStore.fetchRecords()
})

async function exportData() {
  const data = {
    version: 1,
    exportDate: new Date().toISOString(),
    recordCount: learningStore.records.length,
    records: learningStore.records,
    settings: JSON.parse(localStorage.getItem('user_settings') ?? '{}'),
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `poetry_backup_${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  showToast('导出成功')
}

async function importData(mode: 'replace' | 'merge') {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const backup = JSON.parse(text)
      if (!backup.records || !Array.isArray(backup.records)) {
        showToast('无效的备份文件')
        return
      }

      showLoadingToast({ message: '导入中...', forbidClick: true, duration: 0 })

      if (mode === 'replace') {
        for (const r of learningStore.records) {
          try { await progressApi.delete(r.poem_id) } catch { /* skip */ }
        }
      }

      const syncRecords = backup.records.map((r: LearningRecord) => ({
        poem_id: r.poem_id,
        mastery_level: r.mastery_level,
        review_count: r.review_count,
        next_review_date: r.next_review_date,
        updated_at: r.updated_at ?? new Date().toISOString(),
      }))

      await progressApi.sync(syncRecords)

      if (backup.settings) {
        localStorage.setItem('user_settings', JSON.stringify(backup.settings))
      }

      await learningStore.fetchRecords()
      closeToast()
      showToast(`导入成功，共 ${backup.records.length} 条记录`)
    } catch (err) {
      closeToast()
      showToast('导入失败：' + (err as Error).message)
    }
  }
  input.click()
}

async function clearAll() {
  try {
    await showConfirmDialog({
      title: '清空所有数据',
      message: '此操作不可恢复，确定要清空所有学习记录吗？',
    })
    showLoadingToast({ message: '清空中...', forbidClick: true, duration: 0 })
    for (const r of learningStore.records) {
      try { await progressApi.delete(r.poem_id) } catch { /* skip */ }
    }
    await learningStore.fetchRecords()
    closeToast()
    showToast('已清空')
  } catch { /* cancelled */ }
}
</script>

<template>
  <div class="page-container">
    <van-nav-bar title="数据管理" left-arrow @click-left="router.back()" :border="false" />

    <div class="page-scroll">
    <van-cell-group inset style="margin-top: 16px;">
      <van-cell title="学习记录" :value="`${learningStore.records.length} 条`" />
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="导出备份" is-link @click="exportData" />
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="导入（替换）" is-link @click="importData('replace')" />
      <van-cell title="导入（合并）" is-link @click="importData('merge')" />
    </van-cell-group>

    <div style="padding: 32px 16px;">
      <van-button type="danger" plain block round @click="clearAll">清空所有数据</van-button>
    </div>
    </div>
  </div>
</template>