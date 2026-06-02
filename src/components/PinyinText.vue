<script setup lang="ts">
import { computed } from 'vue'
import { annotate } from '@/utils/pinyin'

const props = defineProps<{
  text: string
  showPinyin: boolean
  fontSize?: number
}>()

const chars = computed(() => annotate(props.text))
const charSize = computed(() => props.fontSize ?? 20)
const pinyinSize = computed(() => Math.round(charSize.value * 0.55))
</script>

<template>
  <div class="pinyin-text">
    <div class="poem-line">
      <span
        v-for="(item, idx) in chars"
        :key="idx"
        class="char-unit"
      >
        <span
          v-if="showPinyin && item.pinyin"
          class="pinyin"
          :style="{ fontSize: pinyinSize + 'px' }"
        >{{ item.pinyin }}</span>
        <span v-else class="pinyin placeholder" :style="{ fontSize: pinyinSize + 'px' }">&nbsp;</span>
        <span
          class="char"
          :class="{ 'is-chinese': !!item.pinyin }"
          :style="{ fontSize: charSize + 'px' }"
        >{{ item.char }}</span>
      </span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.pinyin-text {
  line-height: 1;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;
}

.poem-line {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  justify-content: center;
}

.char-unit {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  min-width: 1em;
}

.pinyin {
  color: #8D6E63;
  line-height: 1.2;
  white-space: nowrap;

  &.placeholder {
    visibility: hidden;
  }
}

.char {
  line-height: 1.4;
  color: #2C2417;

  &.is-chinese {
    font-weight: 500;
  }
}
</style>
