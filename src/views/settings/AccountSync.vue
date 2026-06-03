<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/api/auth'

const router = useRouter()
const authStore = useAuthStore()

const showPasswordDialog = ref(false)
const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')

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
    <van-nav-bar title="账号" left-arrow @click-left="router.back()" :border="false" />

    <div class="page-scroll">
    <van-cell-group inset style="margin-top: 16px;">
      <van-cell title="登录状态" :value="authStore.isLoggedIn ? '已登录' : '未登录'" />
      <van-cell title="用户名" :value="authStore.username" />
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="修改密码" is-link @click="showPasswordDialog = true" />
    </van-cell-group>

    <div style="padding: 24px 16px;">
      <van-button type="danger" plain block round @click="logout">退出登录</van-button>
    </div>
    </div>
  </div>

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
