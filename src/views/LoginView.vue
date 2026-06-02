<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { showToast } from 'vant'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isRegister = ref(false)
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)

const canSubmit = ref(false)

function validate() {
  const u = username.value.trim()
  const p = password.value
  if (u.length < 3 || u.length > 64) {
    canSubmit.value = false
    return
  }
  if (p.length < 6) {
    canSubmit.value = false
    return
  }
  if (isRegister.value && p !== confirmPassword.value) {
    canSubmit.value = false
    return
  }
  canSubmit.value = true
}

function onInput() {
  validate()
}

async function onSubmit() {
  if (!canSubmit.value || loading.value) return
  loading.value = true
  try {
    if (isRegister.value) {
      await authStore.register(username.value.trim(), password.value)
    } else {
      await authStore.login(username.value.trim(), password.value)
    }
    showToast('登录成功')
    const redirect = (route.query.redirect as string) || '/'
    router.replace(redirect)
  } catch (e: unknown) {
    showToast((e as Error).message || '操作失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-header">
      <h1>古诗词背诵</h1>
      <p>背诵经典，传承文化</p>
    </div>

    <van-form @submit="onSubmit" class="login-form">
      <van-cell-group inset>
        <van-field
          v-model="username"
          name="username"
          label="用户名"
          placeholder="请输入用户名（3-64位）"
          :rules="[{ required: true, message: '请输入用户名' }]"
          @update:model-value="onInput"
        />
        <van-field
          v-model="password"
          type="password"
          name="password"
          label="密码"
          placeholder="请输入密码（至少6位）"
          :rules="[{ required: true, message: '请输入密码' }]"
          @update:model-value="onInput"
        />
        <van-field
          v-if="isRegister"
          v-model="confirmPassword"
          type="password"
          name="confirmPassword"
          label="确认密码"
          placeholder="请再次输入密码"
          :rules="[{ required: true, message: '请确认密码' }]"
          @update:model-value="onInput"
        />
      </van-cell-group>

      <div class="login-actions">
        <van-button
          type="primary"
          block
          round
          native-type="submit"
          :loading="loading"
          :disabled="!canSubmit"
        >
          {{ isRegister ? '注册' : '登录' }}
        </van-button>
      </div>
    </van-form>

    <div class="login-switch">
      <van-button
        size="small"
        type="default"
        @click="isRegister = !isRegister; validate()"
      >
        {{ isRegister ? '已有账号？去登录' : '没有账号？去注册' }}
      </van-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-header {
  text-align: center;
  color: #fff;
  margin-bottom: 40px;

  h1 {
    font-size: 28px;
    font-weight: 600;
    margin-bottom: 8px;
  }

  p {
    font-size: 14px;
    opacity: 0.8;
  }
}

.login-form {
  :deep(.van-cell-group--inset) {
    margin: 0;
    border-radius: 12px;
    overflow: hidden;
  }
}

.login-actions {
  padding: 24px 16px 0;
}

.login-switch {
  text-align: center;
  margin-top: 16px;
}
</style>
