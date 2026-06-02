<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast, closeToast, showConfirmDialog } from 'vant'
import { poemsApi } from '@/api/poems'
import { useLearningStore } from '@/stores/learning'
import { useSettingsStore } from '@/stores/settings'
import PinyinText from '@/components/PinyinText.vue'
import type { Poem } from '@/types'

const router = useRouter()
const route = useRoute()
const learningStore = useLearningStore()
const settingsStore = useSettingsStore()

const poem = ref<Poem | null>(null)
const loading = ref(true)
const showPinyin = ref(settingsStore.settings.showPinyin)
const showTranslation = ref(false)
const syncLoading = ref(false)

const poemId = computed(() => Number(route.params.id))
const isLearned = computed(() => learningStore.isLearned(poemId.value))

onMounted(async () => {
  try {
    poem.value = await poemsApi.getById(poemId.value)
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
  }
})

function parseParagraphs(content: string): string[] {
  try {
    return JSON.parse(content)
  } catch {
    return [content]
  }
}

async function addToLearning() {
  if (!poem.value || syncLoading.value) return
  syncLoading.value = true
  showLoadingToast({ message: '添加中...', forbidClick: true, duration: 0 })
  try {
    await learningStore.addPoem(poem.value)
    closeToast()
    showToast('已加入学习计划')
  } catch (e: unknown) {
    closeToast()
    showToast((e as Error).message)
  } finally {
    syncLoading.value = false
  }
}

async function removeFromLearning() {
  if (syncLoading.value) return
  try {
    await showConfirmDialog({ title: '确认移出', message: '确定要移出学习计划吗？' })
    syncLoading.value = true
    showLoadingToast({ message: '移出中...', forbidClick: true, duration: 0 })
    await learningStore.removePoem(poemId.value)
    closeToast()
    showToast('已移出学习计划')
  } catch {
    // cancelled or error
  } finally {
    syncLoading.value = false
  }
}
</script>

<template>
  <div class="page-container detail-page">
    <van-nav-bar
      :title="poem?.title ?? '诗词详情'"
      left-arrow
      @click-left="router.back()"
      :border="false"
    >
      <template #right>
        <van-button size="mini" :icon="showPinyin ? 'eye-o' : 'closed-eye'" @click="showPinyin = !showPinyin" />
      </template>
    </van-nav-bar>

    <van-loading v-if="loading" class="page-loading" size="36px">加载中...</van-loading>

    <template v-else-if="poem">
      <div class="poem-detail">
        <h1 class="poem-title">{{ poem.title }}</h1>
        <p class="poem-author">{{ poem.dynasty }} · {{ poem.poet_name }}</p>

        <div class="poem-body">
          <div v-for="(line, idx) in parseParagraphs(poem.content)" :key="idx" class="poem-line">
            <PinyinText :text="line" :show-pinyin="showPinyin" :font-size="22" />
          </div>
        </div>

        <div v-if="poem.translation" class="translation-section">
          <van-cell
            :title="'译文'"
            is-link
            :arrow-direction="showTranslation ? 'up' : 'down'"
            @click="showTranslation = !showTranslation"
          />
          <div v-if="showTranslation" class="translation-content">
            {{ poem.translation }}
          </div>
        </div>
      </div>

      <div class="bottom-action">
        <van-button
          v-if="!isLearned"
          type="primary"
          block
          round
          size="large"
          :loading="syncLoading"
          @click="addToLearning"
        >
          加入学习计划
        </van-button>
        <van-button
          v-else
          type="danger"
          plain
          block
          round
          size="large"
          :loading="syncLoading"
          @click="removeFromLearning"
        >
          移出学习计划
        </van-button>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.page-loading {
  padding: 60px 0;
  text-align: center;
}

.poem-detail {
  padding: 24px;
  text-align: center;
}

.poem-title {
  font-size: 26px;
  font-weight: 600;
  margin-bottom: 8px;
}

.poem-author {
  font-size: 14px;
  color: #969799;
  margin-bottom: 28px;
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

.translation-section {
  margin-top: 28px;
  text-align: left;

  :deep(.van-cell) {
    padding: 12px 0;
  }
}

.translation-content {
  padding: 12px 16px;
  font-size: 14px;
  color: #646566;
  line-height: 1.8;
  background: #f7f8fa;
  border-radius: 8px;
}

.bottom-action {
  padding: 16px 24px 32px;
}
</style>
