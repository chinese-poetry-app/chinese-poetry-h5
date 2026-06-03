<script setup lang="ts">
import { computed } from 'vue'
import PinyinText from '@/components/PinyinText.vue'
import type { Poem } from '@/types'

const props = withDefaults(defineProps<{
  poem: Poem
  showPinyin?: boolean
  showContent?: boolean
  showTranslation?: boolean
  showSeal?: boolean
}>(), {
  showPinyin: false,
  showContent: true,
  showTranslation: false,
  showSeal: false,
})

const emit = defineEmits<{
  (e: 'update:showPinyin', value: boolean): void
  (e: 'update:showTranslation', value: boolean): void
}>()

const sentences = computed(() => parseParagraphs(props.poem.content))

function parseParagraphs(content: string): string[] {
  let paragraphs: string[]
  try {
    paragraphs = JSON.parse(content)
  } catch {
    paragraphs = [content]
  }
  const result: string[] = []
  for (const p of paragraphs) {
    let cur = ''
    for (const ch of p) {
      cur += ch
      if ('，。？！；、'.includes(ch)) {
        result.push(cur)
        cur = ''
      }
    }
    if (cur) result.push(cur)
  }
  return result
}
</script>

<template>
  <div class="poem-display">
    <div class="poem-toolbar">
      <span class="toolbar-btn" @click="emit('update:showPinyin', !showPinyin)">
        <van-icon :name="showPinyin ? 'eye-o' : 'closed-eye'" size="16" color="#8D6E63" />
      </span>
    </div>

    <div v-if="showSeal" class="seal-decoration">
      <div class="seal">{{ poem.dynasty }}</div>
    </div>

    <div class="poem-title">
      <PinyinText v-if="showPinyin" :text="poem.title" :show-pinyin="true" :font-size="26" />
      <template v-else>{{ poem.title }}</template>
    </div>
    <div class="poem-author">
      <PinyinText v-if="showPinyin" :text="poem.poet_name" :show-pinyin="true" :font-size="14" />
      <template v-else>{{ poem.poet_name }}</template>
    </div>

    <div v-if="showContent" class="poem-body">
      <div v-for="(line, idx) in sentences" :key="idx" class="poem-line">
        <PinyinText :text="line" :show-pinyin="showPinyin" :font-size="22" />
      </div>
    </div>
    <div v-else class="poem-hidden">
      <p v-for="(_, idx) in sentences" :key="idx" class="hidden-line">
        {{ '·'.repeat(8) }}
      </p>
    </div>

    <div v-if="poem.translation" class="translation-section">
      <div class="translation-header" @click="emit('update:showTranslation', !showTranslation)">
        <span class="translation-label">译文</span>
        <van-icon :name="showTranslation ? 'arrow-up' : 'arrow-down'" size="14" color="#8D6E63" />
      </div>
      <div v-if="showTranslation" class="translation-content">
        {{ poem.translation }}
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.poem-display {
  padding: 24px;
  text-align: center;
  position: relative;
}

.seal-decoration {
  position: absolute;
  top: 16px;
  right: 16px;

  .seal {
    width: 48px;
    height: 48px;
    border: 2.5px solid #B7410E;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #B7410E;
    font-size: 18px;
    font-family: 'Noto Serif SC', serif;
    font-weight: 600;
    opacity: 0.7;
    transform: rotate(8deg);
  }
}

.poem-title {
  font-size: 26px;
  font-weight: 700;
  margin-bottom: 8px;
  font-family: 'Noto Serif SC', serif;
  color: #2C2417;
}

.poem-author {
  font-size: 14px;
  color: #8D6E63;
  margin-bottom: 28px;
}

.poem-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
}

.toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #FFFDF7;
  border: 1px solid #E4DCD0;
  cursor: pointer;
  transition: all 0.15s;

  &:active {
    background: #F5F0E8;
  }
}

.poem-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.poem-line {
  display: flex;
  justify-content: center;
}

.poem-hidden {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;

  .hidden-line {
    font-size: 22px;
    color: #C8C0B4;
    letter-spacing: 4px;
  }
}

.translation-section {
  margin-top: 28px;
  text-align: left;
}

.translation-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  cursor: pointer;
}

.translation-label {
  font-size: 15px;
  font-weight: 600;
  color: #5D4037;
  letter-spacing: 2px;
  position: relative;

  &::after {
    content: '';
    position: absolute;
    bottom: -4px;
    left: 0;
    width: 100%;
    height: 2px;
    background: linear-gradient(90deg, #8D6E63, transparent);
    border-radius: 1px;
  }
}

.translation-content {
  padding: 16px;
  font-size: 14px;
  color: #6D6558;
  line-height: 1.8;
  background: #F5F0E8;
  border-radius: 10px;
  border-left: 3px solid #8D6E63;
}
</style>
