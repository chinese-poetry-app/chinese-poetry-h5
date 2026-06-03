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
    <!-- 水墨渐变头部 -->
    <div class="login-header">
      <div class="ink-decoration"></div>
      <h1 class="app-title">古诗词背诵</h1>
      <p class="app-subtitle">背诵经典，传承文化</p>
    </div>

    <!-- 表单区域 -->
    <div class="login-body">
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
        <span
          class="switch-link"
          @click="isRegister = !isRegister; validate()"
        >
          {{ isRegister ? '已有账号？去登录' : '没有账号？去注册' }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #F5F0E8;
}

.login-header {
  position: relative;
  background: linear-gradient(170deg, #1C1814 0%, #3E2723 35%, #5D4037 65%, #8D6E63 100%);
  padding: 64px 24px 80px;
  text-align: center;
  overflow: hidden;
}

.ink-decoration {
  position: absolute;
  top: -20px;
  right: -40px;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(184, 65, 14, 0.15) 0%, transparent 70%);
  pointer-events: none;
}

.app-title {
  font-family: 'Noto Serif SC', 'Songti SC', serif;
  font-size: 32px;
  font-weight: 700;
  color: #FFFDF7;
  margin-bottom: 8px;
  letter-spacing: 4px;
}

.app-subtitle {
  font-size: 14px;
  color: rgba(255, 253, 247, 0.7);
  letter-spacing: 2px;
}

.login-body {
  flex: 1;
  margin-top: -40px;
  position: relative;
  background: #F5F0E8;
  border-radius: 24px 24px 0 0;
  padding: 32px 0 24px;
}

.login-form {
  :deep(.van-cell-group--inset) {
    margin: 0 16px;
    border-radius: 14px;
    overflow: hidden;
  }
}

.login-actions {
  padding: 24px 32px 0;
}

.login-switch {
  text-align: center;
  margin-top: 20px;
}

.switch-link {
  color: #8D6E63;
  font-size: 14px;
  letter-spacing: 1px;
  cursor: pointer;
  position: relative;
  transition: color 0.2s;

  &::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 100%;
    height: 1px;
    background: currentColor;
    opacity: 0.4;
  }

  &:active {
    color: #5D4037;
  }
}
</style>
