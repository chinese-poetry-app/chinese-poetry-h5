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
const activeCategory = ref('')
const activeGrade = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 20

const categories = ['部编版', '唐诗', '宋词', '学习中']
const grades = [1, 2, 3, 4, 5, 6]

onMounted(() => {
  loadPoems(true)
})

async function loadPoems(reset = false) {
  if (loading.value) return
  if (reset) {
    currentPage.value = 1
    poems.value = []
    finished.value = false
  }

  loading.value = true
  try {
    const query: PoemQuery = {
      page: currentPage.value,
      per_page: pageSize,
    }

    if (activeCategory.value === '学习中') {
      // 只显示已学习的诗
      const learnedIds = learningStore.learnedPoemIds
      if (learnedIds.size === 0) {
        finished.value = true
        loading.value = false
        return
      }
      // 这里简化处理：先加载全部再过滤
      query.keyword = keyword.value || undefined
      const res = await poemsApi.list(query)
      const filtered = res.poems.filter(p => learnedIds.has(p.id))
      poems.value = reset ? filtered : [...poems.value, ...filtered]
      total.value = res.total
    } else {
      if (keyword.value) query.keyword = keyword.value
      if (activeCategory.value && activeCategory.value !== '学习中') query.category = activeCategory.value
      if (activeGrade.value) query.grade = activeGrade.value

      const res = await poemsApi.list(query)
      poems.value = reset ? res.poems : [...poems.value, ...res.poems]
      total.value = res.total
    }

    finished.value = poems.value.length >= total.value || poems.value.length < pageSize
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    loading.value = false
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

    <!-- 搜索 -->
    <van-search
      v-model="keyword"
      placeholder="搜索标题、作者、内容"
      show-action
      @search="onSearch"
      @cancel="keyword = ''; onSearch()"
    />

    <!-- 分类筛选 -->
    <div class="filter-bar">
      <div class="filter-scroll">
        <van-button
          v-for="cat in categories"
          :key="cat"
          size="mini"
          :type="activeCategory === cat ? 'primary' : 'default'"
          round
          @click="selectCategory(cat)"
        >
          {{ cat }}
        </van-button>
      </div>
    </div>

    <!-- 年级筛选（仅部编版） -->
    <div v-if="activeCategory === '部编版' || activeGrade" class="grade-bar">
      <van-button
        v-for="g in grades"
        :key="g"
        size="mini"
        :type="activeGrade === g ? 'primary' : 'default'"
        round
        @click="selectGrade(g)"
      >
        {{ g }}年级
      </van-button>
    </div>

    <!-- 诗词列表 -->
    <div class="poem-count">共 {{ total }} 首</div>

    <van-list
      v-model:loading="loading"
      :finished="finished"
      finished-text="没有更多了"
      @load="onLoadMore"
    >
      <van-cell-group inset>
        <van-cell
          v-for="poem in poems"
          :key="poem.id"
          :title="`${poem.id}. ${poem.title}`"
          :label="`${poem.dynasty} · ${poem.poet_name} | ${parseContentPreview(poem.content)}`"
          is-link
          @click="router.push({ name: 'poem-detail', params: { id: poem.id } })"
        >
          <template #right-icon>
            <van-icon v-if="learningStore.isLearned(poem.id)" name="success" color="#07c160" />
          </template>
        </van-cell>
      </van-cell-group>
    </van-list>
  </div>
</template>

<style scoped lang="scss">
.library-page {
  padding-bottom: calc(50px + env(safe-area-inset-bottom) + 16px);
}

.filter-bar {
  padding: 0 16px 8px;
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

.poem-count {
  padding: 8px 16px;
  font-size: 12px;
  color: #969799;
}
</style>
