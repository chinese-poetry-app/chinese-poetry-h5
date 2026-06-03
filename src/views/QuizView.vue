<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useLearningStore } from '@/stores/learning'
import { poemsApi } from '@/api/poems'
import PinyinText from '@/components/PinyinText.vue'
import type { Poem } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()

type QuizState = 'start' | 'playing' | 'result'
const state = ref<QuizState>('start')
const loading = ref(false)

const quizPoems = ref<Poem[]>([])
const currentIndex = ref(0)
const showContent = ref(false)
const correctCount = ref(0)
const wrongCount = ref(0)

const totalQuestions = computed(() => quizPoems.value.length)
const currentPoem = computed(() => quizPoems.value[currentIndex.value])
const accuracy = computed(() => {
  const total = correctCount.value + wrongCount.value
  return total === 0 ? 0 : Math.round((correctCount.value / total) * 100)
})

onMounted(async () => {
  await learningStore.fetchRecords()
})

async function startQuiz() {
  if (learningStore.records.length === 0) {
    showToast('还没有学习任何诗词')
    return
  }

  loading.value = true
  try {
    const records = [...learningStore.records]
    records.sort(() => Math.random() - 0.5)
    const selected = records.slice(0, 10)

    const poemList: Poem[] = []
    for (const record of selected) {
      try {
        const poem = await poemsApi.getById(record.poem_id)
        poemList.push(poem)
      } catch { /* skip */ }
    }

    if (poemList.length === 0) {
      showToast('无法加载诗词')
      return
    }

    quizPoems.value = poemList
    currentIndex.value = 0
    showContent.value = false
    correctCount.value = 0
    wrongCount.value = 0
    state.value = 'playing'
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
}

function reveal() {
  showContent.value = true
}

function markCorrect() {
  correctCount.value++
  goNext()
}

function markWrong() {
  wrongCount.value++
  goNext()
}

function goNext() {
  if (currentIndex.value < quizPoems.value.length - 1) {
    currentIndex.value++
    showContent.value = false
  } else {
    state.value = 'result'
  }
}

function parseParagraphs(content: string): string[] {
  try {
    return JSON.parse(content)
  } catch {
    return [content]
  }
}

function maskTitle(title: string): string {
  return title.split('').map((ch, i) => i === 0 ? ch : '?').join('')
}
</script>

<template>
  <div class="page-container quiz-page">
    <van-nav-bar title="随机测验" left-arrow @click-left="router.back()" :border="false" />

    <div class="page-scroll">
    <!-- 开始页 -->
    <div v-if="state === 'start'" class="state-container">
      <div class="quiz-start-icon">
        <van-icon name="aim" size="48" color="#B7410E" />
      </div>
      <h2 class="quiz-start-title">随机测验</h2>
      <p class="quiz-desc">
        从已学的 {{ learningStore.records.length }} 首诗词中随机抽取，测试你的记忆
      </p>
      <van-button
        type="primary"
        round
        size="large"
        :disabled="learningStore.records.length === 0"
        :loading="loading"
        @click="startQuiz"
      >
        开始测验
      </van-button>
    </div>

    <!-- 答题页 -->
    <div v-else-if="state === 'playing' && currentPoem" class="state-container">
      <div class="quiz-progress">
        <van-progress :percentage="((currentIndex + 1) / totalQuestions) * 100" :show-pivot="false" stroke-width="4" />
        <span class="quiz-progress-text">{{ currentIndex + 1 }} / {{ totalQuestions }}</span>
      </div>

      <div class="quiz-poem">
        <h2 class="quiz-title">{{ maskTitle(currentPoem.title) }}</h2>
        <p class="quiz-author">{{ currentPoem.dynasty }} · {{ currentPoem.poet_name }}</p>

        <div v-if="showContent" class="quiz-content">
          <div v-for="(line, idx) in parseParagraphs(currentPoem.content)" :key="idx" class="quiz-line">
            <PinyinText :text="line" :show-pinyin="false" :font-size="20" />
          </div>
        </div>
        <div v-else class="quiz-hidden">
          <p v-for="(_, idx) in parseParagraphs(currentPoem.content)" :key="idx" class="hidden-line">
            {{ '＿'.repeat(6) }}
          </p>
        </div>
      </div>

      <div class="quiz-actions">
        <van-button v-if="!showContent" type="primary" block round size="large" @click="reveal">
          显示原文
        </van-button>
        <template v-else>
          <div class="judge-btns">
            <van-button type="danger" plain round size="large" @click="markWrong">不熟练</van-button>
            <van-button type="success" round size="large" @click="markCorrect">熟练</van-button>
          </div>
        </template>
      </div>
    </div>

    <!-- 结果页 -->
    <div v-else-if="state === 'result'" class="state-container">
      <div class="result-icon-wrap" :class="accuracy >= 80 ? 'good' : 'ok'">
        <van-icon :name="accuracy >= 80 ? 'award' : 'info-o'" size="48" :color="accuracy >= 80 ? '#558B2F' : '#E8A317'" />
      </div>
      <h2>{{ accuracy >= 80 ? '太棒了！' : accuracy >= 50 ? '还不错' : '继续加油' }}</h2>

      <div class="result-stats">
        <div class="result-item">
          <span class="result-value correct">{{ correctCount }}</span>
          <span class="result-label">正确</span>
        </div>
        <div class="result-item">
          <span class="result-value wrong">{{ wrongCount }}</span>
          <span class="result-label">错误</span>
        </div>
        <div class="result-item">
          <span class="result-value" :class="accuracy >= 80 ? 'correct' : 'wrong'">{{ accuracy }}%</span>
          <span class="result-label">正确率</span>
        </div>
      </div>

      <div class="result-actions">
        <van-button type="primary" round size="large" @click="state = 'start'">再来一次</van-button>
        <van-button plain round size="large" @click="router.push({ name: 'home' })">返回首页</van-button>
      </div>
    </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.quiz-page {
  display: flex;
  flex-direction: column;
}

.state-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  gap: 16px;

  h2 {
    font-size: 20px;
    color: #2C2417;
    font-family: 'Noto Serif SC', serif;
  }
}

.quiz-start-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: rgba(183, 65, 14, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.quiz-start-title {
  font-family: 'Noto Serif SC', serif;
  font-size: 22px;
  font-weight: 700;
}

.quiz-desc {
  font-size: 14px;
  color: #6D6558;
  text-align: center;
}

.quiz-progress {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;

  .van-progress { flex: 1; }
  .quiz-progress-text {
    font-size: 12px;
    color: #8D6E63;
    white-space: nowrap;
    font-family: 'Noto Serif SC', serif;
  }
}

.quiz-poem {
  width: 100%;
  text-align: center;
  padding: 20px 0;
}

.quiz-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 8px;
  font-family: 'Noto Serif SC', serif;
}
.quiz-author {
  font-size: 14px;
  color: #8D6E63;
  margin-bottom: 20px;
}

.quiz-content {
  display: flex; flex-direction: column; gap: 16px;
}

.quiz-line { display: flex; justify-content: center; }

.quiz-hidden {
  display: flex; flex-direction: column; gap: 16px; align-items: center;
  .hidden-line { font-size: 20px; color: #C8C0B4; letter-spacing: 4px; }
}

.quiz-actions {
  width: 100%;
  padding-top: 16px;
}

.judge-btns {
  display: flex; gap: 12px;
  .van-button { flex: 1; }
}

.result-icon-wrap {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;

  &.good { background: rgba(85, 139, 47, 0.1); }
  &.ok { background: rgba(232, 163, 23, 0.1); }
}

.result-stats {
  display: flex; gap: 24px; padding: 16px 0;
}

.result-item {
  display: flex; flex-direction: column; align-items: center;
}

.result-value {
  font-size: 28px; font-weight: 700;
  font-family: 'Noto Serif SC', serif;
  &.correct { color: #558B2F; }
  &.wrong { color: #C62828; }
}

.result-label {
  font-size: 12px; color: #6D6558; margin-top: 4px;
}

.result-actions {
  display: flex; gap: 12px; width: 100%;
  .van-button { flex: 1; }
}
</style>
