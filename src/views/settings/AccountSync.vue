<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { useLearningStore } from '@/stores/learning'
import { authApi } from '@/api/auth'
import { progressApi } from '@/api/progress'

const router = useRouter()
const authStore = useAuthStore()
const learningStore = useLearningStore()

const syncing = ref(false)
const lastSyncTime = ref(localStorage.getItem('last_sync_time') ?? '')

// 修改密码
const showPasswordDialog = ref(false)
const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')

async function manualSync() {
  syncing.value = true
  try {
    await progressApi.sync(
      learningStore.records.map(r => ({
        poem_id: r.poem_id,
        mastery_level: r.mastery_level,
        review_count: r.review_count,
        next_review_date: r.next_review_date,
        updated_at: r.updated_at,
      }))
    )
    await learningStore.fetchRecords()
    const now = new Date().toLocaleString('zh-CN')
    lastSyncTime.value = now
    localStorage.setItem('last_sync_time', now)
    showToast('同步成功')
  } catch (e: unknown) {
    showToast((e as Error).message)
  } finally {
    syncing.value = false
  }
}

async function changePassword() {
  if (newPassword.value !== confirmPassword.value) {
    showToast('两次密码不一致')
    return
  }
  if (newPassword.value.length < 6) {
    showToast('密码至少6位')
    return
  }
  try {
    await authApi.changePassword(oldPassword.value, newPassword.value)
    showPasswordDialog.value = false
    oldPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    showToast('密码修改成功')
  } catch (e: unknown) {
    showToast((e as Error).message)
  }
}

async function logout() {
  try {
    await showConfirmDialog({ title: '退出登录', message: '确定要退出登录吗？' })
    try { await authApi.logout() } catch { /* ignore */ }
    authStore.logout()
    router.replace({ name: 'login' })
  } catch { /* cancelled */ }
}
</script>

<template>
  <div class="page-container">
    <van-nav-bar title="账号与同步" left-arrow @click-left="router.back()" :border="false" />

    <van-cell-group inset style="margin-top: 16px;">
      <van-cell title="登录状态" :value="authStore.isLoggedIn ? '已登录' : '未登录'" />
      <van-cell title="用户名" :value="authStore.username" />
      <van-cell
        title="同步状态"
        :value="lastSyncTime ? `上次同步: ${lastSyncTime}` : '未同步'"
      />
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="手动同步" is-link :loading="syncing" @click="manualSync" />
      <van-cell title="修改密码" is-link @click="showPasswordDialog = true" />
    </van-cell-group>

    <div style="padding: 24px 16px;">
      <van-button type="danger" plain block round @click="logout">退出登录</van-button>
    </div>
  </div>

  <!-- 修改密码弹窗 -->
  <van-dialog
    v-model:show="showPasswordDialog"
    title="修改密码"
    show-cancel-button
    :before-close="(_, done) => { changePassword().then(done) }"
  >
    <div style="padding: 16px;">
      <van-field v-model="oldPassword" type="password" label="旧密码" placeholder="请输入旧密码" />
      <van-field v-model="newPassword" type="password" label="新密码" placeholder="至少6位" />
      <van-field v-model="confirmPassword" type="password" label="确认密码" placeholder="再次输入新密码" />
    </div>
  </van-dialog>
</template>
