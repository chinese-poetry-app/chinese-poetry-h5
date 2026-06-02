import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { UserSettings } from '@/types'

const STORAGE_KEY = 'user_settings'

const DEFAULT_SETTINGS: UserSettings = {
  dailyNewLimit: 5,
  learnMode: 'sequential',
  showPinyin: false,
  autoHideContent: false,
}

function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch { /* ignore */ }
  return { ...DEFAULT_SETTINGS }
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<UserSettings>(loadSettings())

  function update(patch: Partial<UserSettings>) {
    settings.value = { ...settings.value, ...patch }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  }

  function reset() {
    settings.value = { ...DEFAULT_SETTINGS }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  }

  return { settings, update, reset }
})
