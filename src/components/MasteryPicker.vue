<script setup lang="ts">
import type { MasteryLevel } from '@/types'

defineProps<{
  level?: MasteryLevel
}>()

const emit = defineEmits<{
  select: [level: 'learning' | 'reviewing' | 'mastered']
}>()

type Option = { level: 'learning' | 'reviewing' | 'mastered'; label: string; desc: string; color: string }
const options: Option[] = [
  { level: 'mastered', label: '熟练', desc: '很流利！', color: '#558B2F' },
  { level: 'reviewing', label: '一般', desc: '有些卡壳', color: '#E8A317' },
  { level: 'learning', label: '不熟练', desc: '需要多练', color: '#5D4037' },
]
</script>

<template>
  <div class="mastery-picker">
    <h3 class="picker-title">你掌握得怎么样？</h3>
    <div class="picker-options">
      <button
        v-for="opt in options"
        :key="opt.level"
        class="picker-btn"
        :style="{ '--btn-color': opt.color }"
        @click="emit('select', opt.level)"
      >
        <span class="btn-label">{{ opt.label }}</span>
        <span class="btn-desc">{{ opt.desc }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mastery-picker {
  padding: 20px 16px;
}

.picker-title {
  text-align: center;
  font-size: 16px;
  margin-bottom: 20px;
  color: #2C2417;
  font-family: 'Noto Serif SC', 'Songti SC', serif;
}

.picker-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.picker-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px;
  border-radius: 12px;
  border: 2px solid var(--btn-color);
  background: #FFFDF7;
  min-height: 64px;
  cursor: pointer;
  transition: background-color 0.15s, transform 0.1s;

  &:active {
    opacity: 0.8;
    transform: scale(0.98);
  }
}

.btn-label {
  font-size: 18px;
  font-weight: 600;
  color: var(--btn-color);
}

.btn-desc {
  font-size: 12px;
  color: #6D6558;
  margin-top: 4px;
}
</style>
