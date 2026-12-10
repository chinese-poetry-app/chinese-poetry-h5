<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { poemsApi } from '@/api/poems'
import { useLearningStore } from '@/stores/learning'
import type { Poem, PoemQuery } from '@/types'

const router = useRouter()
const learningStore = useLearningStore()

const poems = ref<Poem[]>([])
const total = ref(0)
const loading = ref(false)
const finished = ref(false)

const keyword = ref('')
const showAction = ref(false)
const activeCategory = ref('')
const activeGrade = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 20

const categories = ['部编版', '唐诗', '宋词', '学习中']
const grades = [1, 2, 3, 4, 5, 6]

// 请求序号：重新加载时递增，回调里比对，过期响应直接丢弃（避免旧关键词结果覆盖新列表）
let reqSeq = 0

onMounted(() => {
  loadPoems(true)
})

async function loadPoems(reset = false) {
  const token = ++reqSeq
  if (reset) {
    currentPage.value = 1
    poems.value = []
    finished.value = false
  }

  // 页码与关键词在发起时锁定，避免 await 期间状态变化导致响应归错页
  const page = currentPage.value
  const kw = keyword.value

  loading.value = true
  try {
    const query: PoemQuery = {
      page,
      per_page: pageSize,
    }

    if (activeCategory.value === '学习中') {
      const learnedIds = learningStore.learnedPoemIds
      if (learnedIds.size === 0) {
        finished.value = true
        loading.value = false
        return
      }
      query.keyword = kw || undefined
      const res = await poemsApi.list(query)
      if (token !== reqSeq) return
      const filtered = res.poems.filter(p => learnedIds.has(p.id))
      poems.value = reset ? filtered : [...poems.value, ...filtered]
      total.value = res.total
    } else {
      if (kw) query.keyword = kw
      if (activeCategory.value && activeCategory.value !== '学习中') query.category = activeCategory.value
      if (activeGrade.value) query.grade = activeGrade.value

      const res = await poemsApi.list(query)
      if (token !== reqSeq) return
      poems.value = reset ? res.poems : [...poems.value, ...res.poems]
      total.value = res.total
    }

    finished.value = poems.value.length >= total.value || poems.value.length < pageSize
  } catch (e: unknown) {
    if (token !== reqSeq) return
    showToast((e as Error).message)
  } finally {
    // 过期请求不能把 loading 打回 false，否则会与新的请求抢状态
    if (token === reqSeq) loading.value = false
  }
}

function onSearch() {
  loadPoems(true)
}

function selectCategory(cat: string) {
  activeCategory.value = activeCategory.value === cat ? '' : cat
  activeGrade.value = null
  loadPoems(true)
}

function selectGrade(grade: number) {
  activeGrade.value = activeGrade.value === grade ? null : grade
  activeCategory.value = '部编版'
  loadPoems(true)
}

function onLoadMore() {
  currentPage.value++
  loadPoems()
}

function parseContentPreview(content: string): string {
  try {
    const arr = JSON.parse(content)
    return arr[0]?.substring(0, 20) ?? ''
  } catch {
    return content.substring(0, 20)
  }
}
</script>

<template>
  <div class="page-container library-page">
    <van-nav-bar title="诗词库" :border="false" />

    <div class="page-scroll">
    <van-search
      v-model="keyword"
      placeholder="搜索标题、作者、内容"
      :show-action="showAction"
      @search="onSearch"
      @focus="showAction = true"
      @blur="showAction = !!keyword"
      @cancel="keyword = ''; showAction = false; onSearch()"
    />

    <div class="filter-bar">
      <div class="filter-scroll">
        <button
          v-for="cat in categories"
          :key="cat"
          class="filter-btn"
          :class="{ active: activeCategory === cat }"
          @click="selectCategory(cat)"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <div v-if="activeCategory === '部编版' || activeGrade" class="grade-bar">
      <button
        v-for="g in grades"
        :key="g"
        class="filter-btn"
        :class="{ active: activeGrade === g }"
        @click="selectGrade(g)"
      >
        {{ g }}年级
      </button>
    </div>

    <div class="poem-count">共 {{ total }} 首</div>

    <van-list
      v-model:loading="loading"
      :finished="finished"
      finished-text="没有更多了"
      @load="onLoadMore"
    >
      <div class="poem-list">
        <div
          v-for="poem in poems"
          :key="poem.id"
          class="poem-item"
          @click="router.push({ name: 'poem-detail', params: { id: poem.id } })"
        >
          <div class="poem-item-header">
            <span class="poem-item-title">{{ poem.id }}. {{ poem.title }}</span>
            <van-icon v-if="learningStore.isLearned(poem.id)" name="success" color="#558B2F" />
          </div>
          <div class="poem-item-meta">
            {{ poem.dynasty }} · {{ poem.poet_name }}
          </div>
          <div class="poem-item-preview">{{ parseContentPreview(poem.content) }}</div>
        </div>
      </div>
    </van-list>
    </div>
  </div>
</template>

<style scoped lang="scss">
.library-page {
}

.filter-bar {
  padding: 12px 16px 8px;
}

.filter-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { display: none; }
}

.grade-bar {
  display: flex;
  gap: 6px;
  padding: 0 16px 8px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { display: none; }
}

.filter-btn {
  flex-shrink: 0;
  padding: 6px 16px;
  border-radius: 20px;
  border: 1px solid #E4DCD0;
  background: #FFFDF7;
  color: #6D6558;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;

  &.active {
    background: #5D4037;
    color: #FFFDF7;
    border-color: #5D4037;
  }
}

.poem-count {
  padding: 8px 16px;
  font-size: 12px;
  color: #6D6558;
}

.poem-list {
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.poem-item {
  background: #FFFDF7;
  border-radius: 10px;
  padding: 14px 16px;
  border: 1px solid #E4DCD0;
  cursor: pointer;
  transition: border-color 0.15s, transform 0.1s;

  &:active {
    transform: scale(0.99);
    border-color: #8D6E63;
  }
}

.poem-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.poem-item-title {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  font-weight: 600;
  color: #2C2417;
}

.poem-item-meta {
  font-size: 12px;
  color: #8D6E63;
  margin-top: 4px;
}

.poem-item-preview {
  font-size: 12px;
  color: #A69E93;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
