<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CaptchaBox from '../components/CaptchaBox.vue'
import { ApiError } from '../campus/api'
import { authApi } from '../campus/authApi'
import { go, notify, signIn } from '../campus/store'
import LangSwitch from '../components/LangSwitch.vue'
import { brand, tr, trMsg } from '../i18n'

const router = useRouter()

const account = ref('')
const password = ref('')
const captchaInput = ref('')
const error = ref('')
const submitting = ref(false)
const captcha = ref<InstanceType<typeof CaptchaBox> | null>(null)

function resetCaptcha() {
  captchaInput.value = ''
  captcha.value?.refresh()
}

async function submitLogin() {
  if (submitting.value) return
  error.value = ''
  if (!account.value.trim() || !password.value) {
    error.value = '請輸入帳號與密碼'
    return
  }
  if (!captchaInput.value.trim()) {
    error.value = '請輸入驗證碼'
    return
  }
  // 驗證碼目前仍在前端比對；正式版應改由後端產生與驗證。
  if (!captcha.value?.verify(captchaInput.value)) {
    error.value = '驗證碼不正確，請再試一次'
    resetCaptcha()
    return
  }
  submitting.value = true
  try {
    const user = await authApi.login(account.value, password.value)
    signIn(user)
    go('board')
    notify(`歡迎回來，${user.display_name}`)
    router.push('/app')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '登入失敗，請稍後再試'
    password.value = ''
    resetCaptcha()
  } finally {
    submitting.value = false
  }
}

/** 訪客登入：不需要帳號密碼（也不需要驗證碼），每次都是全新的訪客身分。 */
async function guestLogin() {
  if (submitting.value) return
  error.value = ''
  submitting.value = true
  try {
    const user = await authApi.guest()
    signIn(user)
    go('board')
    notify('已以訪客身分登入，可刊登漂流書櫃與失物招領')
    router.push('/app')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '登入失敗，請稍後再試'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="landing login-page">
    <div class="app-shell">
      <header class="topbar">
        <RouterLink class="brand" to="/" :aria-label="tr('回到 SoBa X NTPU 封面', 'Back to the SoBa X NTPU home page')">
          <span class="brand-mark"><span></span><span></span><span></span></span>
          <span class="brand-copy"><b>{{ brand() }}</b><small>CAMPUS CIRCULAR</small></span>
        </RouterLink>
        <LangSwitch class="lang-beside-brand" />
        <nav class="top-links" :aria-label="tr('主要導覽', 'Main navigation')">
          <RouterLink to="/">{{ tr('← 回到封面', '← Back to home') }}</RouterLink>
        </nav>
      </header>

      <main class="login-main">
        <section class="login-card" aria-labelledby="login-title">
          <div class="eyebrow"><span class="eyebrow-dot"></span> SIGN IN <span class="eyebrow-line"></span> {{ tr('北大校園共享計畫', 'Campus sharing project') }}</div>
          <h1 id="login-title">{{ tr('登入', 'Sign in') }}</h1>
          <p class="login-lead">{{ tr('登入後即可刊登、申請與管理你的分享。', 'Sign in to post, request and manage your shares.') }}</p>

          <p v-if="error" class="login-error" role="alert">{{ trMsg(error) }}</p>

          <form class="login-form" novalidate @submit.prevent="submitLogin">
            <label>
              {{ tr('帳號', 'Account') }}
              <input v-model="account" type="text" autocomplete="username" :placeholder="tr('請輸入帳號', 'Enter your account')" />
            </label>
            <label>
              {{ tr('密碼', 'Password') }}
              <input v-model="password" type="password" autocomplete="current-password" :placeholder="tr('請輸入密碼', 'Enter your password')" />
            </label>
            <div class="field">
              <label for="captcha-input">{{ tr('驗證碼（不分大小寫）', 'Captcha (not case-sensitive)') }}</label>
              <div class="captcha-row">
                <input id="captcha-input" v-model="captchaInput" type="text" autocomplete="off" maxlength="5" :placeholder="tr('請輸入圖中文字', 'Type the characters in the image')" />
                <CaptchaBox ref="captcha" />
              </div>
            </div>
            <button type="submit" class="button button-dark login-submit" :disabled="submitting">{{ submitting ? tr('登入中…', 'Signing in…') : tr('登入', 'Sign in') }} <span class="arrow">↗</span></button>
            <details class="demo-accounts">
              <summary>{{ tr('示範帳號（開發用）', 'Demo accounts (for development)') }}</summary>
              <p>alice / alice123　·　bob / bob123　·　admin / admin123</p>
            </details>
          </form>

          <div class="login-divider"><span>{{ tr('或', 'or') }}</span></div>

          <div class="alt-login">
            <div class="alt-row">
              <button type="button" class="button button-light" :disabled="submitting" @click="guestLogin">{{ tr('訪客登入', 'Continue as guest') }}</button>
              <p>{{ tr('訪客可刊登「漂流書櫃」與「失物招領」；好書交換與申請功能需以帳號登入。', 'Guests can post to the Book Drift Shelf and Lost & Found; Book Swap and requests require an account.') }}</p>
            </div>
          </div>

          <p class="demo-note">{{ tr('示範專案，非學校官方網站。帳號為示範用，請勿輸入真實密碼。', 'Demo project, not an official school website. Accounts are for demonstration only; do not enter a real password.') }}</p>
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
.lang-beside-brand { margin-left: -16px; }
.login-main { display: flex; justify-content: center; padding: 48px 0 72px; }
.login-card { width: 100%; max-width: 460px; background: #fff; border: 1px solid #e9e9ed; border-radius: 8px; padding: 36px 36px 32px; box-shadow: 0 10px 30px #26324a10; }
.login-card h1 { margin: 18px 0 6px; font-size: 30px; font-weight: 600; letter-spacing: -.03em; color: #26324a; }
.login-lead { margin: 0 0 20px; font-size: 13px; color: #788092; }
.login-error { margin: 0 0 14px; padding: 10px 12px; border-left: 3px solid #c9424b; background: #fdf0f0; color: #a3303a; font-size: 13px; border-radius: 2px; }

.login-form { display: grid; gap: 14px; }
.login-form .field { display: grid; gap: 6px; }
.login-form label, .login-form .field > label { display: grid; gap: 6px; font-size: 12px; font-weight: 600; color: #54617f; }
.login-form input, .alt-row select { height: 42px; padding: 0 12px; border: 1px solid #dfe1e7; border-radius: 4px; background: #fff; font: 14px inherit; color: #26324a; }
.login-form input:focus, .alt-row select:focus { outline: 2px solid #e6a52f; outline-offset: 1px; border-color: #e6a52f; }
.captcha-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.captcha-row input { flex: 1; min-width: 150px; letter-spacing: .2em; text-transform: uppercase; }
.login-submit { width: 100%; min-height: 46px; margin-top: 4px; font-size: 14px; }
.demo-accounts { font-size: 12px; color: #788092; }
.demo-accounts summary { cursor: pointer; }
.demo-accounts p { margin: 6px 0 0; }

.login-divider { display: flex; align-items: center; gap: 12px; margin: 24px 0 18px; color: #a3a8b5; font-size: 12px; }
.login-divider::before, .login-divider::after { content: ''; flex: 1; height: 1px; background: #e6e7eb; }

.alt-login { display: grid; gap: 18px; }
.alt-row { display: flex; align-items: center; gap: 14px; }
.alt-row p { margin: 0; font-size: 12px; line-height: 1.7; color: #788092; }
.alt-row .button { flex-shrink: 0; min-height: 40px; }
.pick-row { align-items: flex-end; }
.pick-row label { flex: 1; display: grid; gap: 6px; font-size: 12px; font-weight: 600; color: #54617f; }
.button:disabled { opacity: .45; cursor: not-allowed; }

@media (max-width: 520px) {
  .login-card { padding: 28px 20px 24px; }
  .alt-row { flex-direction: column; align-items: stretch; }
  .pick-row { align-items: stretch; }
}
</style>
