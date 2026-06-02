<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { useLearningStore } from '@/stores/learning'
import { useSettingsStore } from '@/stores/settings'
import { poemsApi } from '@/api/poems'
import PinyinText from '@/components/PinyinText.vue'
import MasteryPicker from '@/components/MasteryPicker.vue'
import type { Poem } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()
const settingsStore = useSettingsStore()

const poems = ref<Poem[]>([])
const currentIndex = ref(0)
const loading = ref(true)
const showContent = ref(true)
const showPinyin = ref(settingsStore.settings.showPinyin)
const showTranslation = ref(false)
const showMasteryPicker = ref(false)
const finished = ref(false)

const todayNewCount = ref(0)
const todayDate = ref('')

function checkDailyCount() {
  const today = new Date().toISOString().slice(0, 10)
  todayDate.value = today
  const savedDate = localStorage.getItem('learn_date')
  const savedCount = localStorage.getItem('learn_count')
  if (savedDate === today && savedCount) {
    todayNewCount.value = parseInt(savedCount, 10)
  } else {
    todayNewCount.value = 0
    localStorage.setItem('learn_date', today)
    localStorage.setItem('learn_count', '0')
  }
}

function incrementDailyCount() {
  todayNewCount.value++
  localStorage.setItem('learn_count', String(todayNewCount.value))
}

const currentPoem = computed(() => poems.value[currentIndex.value])
const progress = computed(() => poems.value.length > 0 ? `${currentIndex.value + 1} / ${poems.value.length}` : '')

onMounted(async () => {
  checkDailyCount()
  await loadUnlearnedPoems()
})

async function loadUnlearnedPoems() {
  loading.value = true
  try {
    const limit = settingsStore.settings.dailyNewLimit - todayNewCount.value
    if (limit <= 0) {
      showToast('今日学习已达上限')
      finished.value = true
      loading.value = false
      return
    }

    const res = await poemsApi.list({ per_page: 100, page: 1 })
    const unlearned = res.poems.filter(p => !learningStore.isLearned(p.id))

    if (unlearned.length === 0) {
      showToast('暂无可学习的诗词')
      finished.value = true
      loading.value = false
      return
    }

    if (settingsStore.settings.learnMode === 'random') {
      unlearned.sort(() => Math.random() - 0.5)
    }

    poems.value = unlearned.slice(0, limit)
    currentIndex.value = 0
    showContent.value = !settingsStore.settings.autoHideContent
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
}

function toggleContent() {
  showContent.value = !showContent.value
}

function togglePinyin() {
  showPinyin.value = !showPinyin.value
}

function toggleTranslation() {
  showTranslation.value = !showTranslation.value
}

function rateMastery() {
  showMasteryPicker.value = true
}

async function onMasterySelect(level: 'learning' | 'reviewing' | 'mastered') {
  if (!currentPoem.value) return
  showMasteryPicker.value = false
  showLoadingToast({ message: '保存中...', forbidClick: true, duration: 0 })
  try {
    await learningStore.addPoem(currentPoem.value, level)
    incrementDailyCount()
    closeToast()
    goNext()
  } catch (e: unknown) {
    closeToast()
    showToast((e as Error).message)
  }
}

function goNext() {
  if (currentIndex.value < poems.value.length - 1) {
    currentIndex.value++
    showContent.value = !settingsStore.settings.autoHideContent
    showTranslation.value = false
  } else {
    finished.value = true
  }
}

function parseParagraphs(content: string): string[] {
  try {
    return JSON.parse(content)
  } catch {
    return [content]
  }
}
</script>

<template>
  <div class="page-container learn-page">
    <van-nav-bar
      title="学习新诗"
      left-arrow
      @click-left="router.back()"
      :border="false"
    />

    <div v-if="loading" class="loading-state">
      <van-loading size="36px">加载中...</van-loading>
    </div>

    <div v-else-if="finished" class="empty-state">
      <div class="empty-icon-wrap">
        <van-icon name="passed" size="48" color="#558B2F" />
      </div>
      <p class="empty-text">
        {{ todayNewCount >= settingsStore.settings.dailyNewLimit ? '今日学习已达上限，明天继续！' : '暂无可学习的新诗词' }}
      </p>
      <van-button type="primary" round @click="router.push({ name: 'home' })">返回首页</van-button>
    </div>

    <template v-else-if="currentPoem">
      <div class="progress-bar">
        <van-progress :percentage="((currentIndex + 1) / poems.length) * 100" :show-pivot="false" stroke-width="4" />
        <span class="progress-text">{{ progress }}</span>
      </div>

      <div class="poem-content">
        <h2 class="poem-title">{{ currentPoem.title }}</h2>
        <p class="poem-author">{{ currentPoem.dynasty }} · {{ currentPoem.poet_name }}</p>

        <div v-if="showContent" class="poem-body">
          <div v-for="(line, idx) in parseParagraphs(currentPoem.content)" :key="idx" class="poem-line">
            <PinyinText :text="line" :show-pinyin="showPinyin" :font-size="22" />
          </div>
        </div>
        <div v-else class="poem-hidden">
          <p v-for="(_, idx) in parseParagraphs(currentPoem.content)" :key="idx" class="hidden-line">
            {{ '·'.repeat(8) }}
          </p>
        </div>

        <div v-if="showTranslation && currentPoem.translation" class="poem-translation">
          <van-divider>译文</van-divider>
          <p>{{ currentPoem.translation }}</p>
        </div>
      </div>

      <div class="action-bar">
        <van-button size="small" :icon="showContent ? 'eye-o' : 'closed-eye'" @click="toggleContent">
          {{ showContent ? '遮挡自测' : '显示原文' }}
        </van-button>
        <van-button size="small" :icon="showPinyin ? 'eye-o' : 'closed-eye'" @click="togglePinyin">
          拼音
        </van-button>
        <van-button size="small" icon="description" @click="toggleTranslation">
          译文
        </van-button>
      </div>

      <div class="bottom-action">
        <van-button type="primary" block round size="large" @click="rateMastery">
          完成学习
        </van-button>
      </div>
    </template>
  </div>

  <van-popup v-model:show="showMasteryPicker" position="bottom" round>
    <MasteryPicker @select="onMasterySelect" />
  </van-popup>
</template>

<style scoped lang="scss">
.learn-page {
  display: flex;
  flex-direction: column;
}

.loading-state, .empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 40px;
}

.empty-icon-wrap {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: rgba(85, 139, 47, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-text {
  font-size: 14px;
  color: #6D6558;
  text-align: center;
}

.progress-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;

  .van-progress { flex: 1; }
  .progress-text {
    font-size: 12px;
    color: #8D6E63;
    white-space: nowrap;
    font-family: 'Noto Serif SC', serif;
  }
}

.poem-content {
  flex: 1;
  padding: 20px 24px;
  text-align: center;
}

.poem-title {
  font-size: 24px;
  font-weight: 700;
  color: #2C2417;
  margin-bottom: 8px;
  font-family: 'Noto Serif SC', serif;
}

.poem-author {
  font-size: 14px;
  color: #8D6E63;
  margin-bottom: 24px;
}

.poem-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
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

.poem-translation {
  margin-top: 24px;
  text-align: left;
  font-size: 14px;
  color: #6D6558;
  line-height: 1.8;
}

.action-bar {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 12px 16px;
}

.bottom-action {
  padding: 12px 24px 24px;
}
</style>
