<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'

const router = useRouter()
const settingsStore = useSettingsStore()
</script>

<template>
  <div class="page-container">
    <van-nav-bar title="学习设置" left-arrow @click-left="router.back()" :border="false" />

    <div class="page-scroll">
    <van-cell-group inset style="margin-top: 16px;">
      <van-cell title="每日新学上限" :value="`${settingsStore.settings.dailyNewLimit} 首`" />
      <div class="stepper-cell">
        <van-stepper
          :model-value="settingsStore.settings.dailyNewLimit"
          :min="1"
          :max="99"
          theme="round"
          button-size="28px"
          @change="settingsStore.update({ dailyNewLimit: $event as number })"
        />
      </div>
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="学习模式" />
      <div class="mode-cell">
        <van-button
          size="small"
          :type="settingsStore.settings.learnMode === 'sequential' ? 'primary' : 'default'"
          round
          @click="settingsStore.update({ learnMode: 'sequential' })"
        >
          顺序
        </van-button>
        <van-button
          size="small"
          :type="settingsStore.settings.learnMode === 'random' ? 'primary' : 'default'"
          round
          @click="settingsStore.update({ learnMode: 'random' })"
        >
          随机
        </van-button>
      </div>
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="显示拼音" center>
        <template #right-icon>
          <van-switch
            :model-value="settingsStore.settings.showPinyin"
            size="22px"
            @change="settingsStore.update({ showPinyin: $event as boolean })"
          />
        </template>
      </van-cell>
      <van-cell title="复习时自动遮挡" center>
        <template #right-icon>
          <van-switch
            :model-value="settingsStore.settings.autoHideContent"
            size="22px"
            @change="settingsStore.update({ autoHideContent: $event as boolean })"
          />
        </template>
      </van-cell>
    </van-cell-group>
    </div>
  </div>
</template>

<style scoped lang="scss">
.stepper-cell {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px 16px;
}

.mode-cell {
  display: flex;
  gap: 12px;
  padding: 8px 16px 16px;
}
</style>
