<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { DEMO_MODE } from './http'
import { state, go, currentUser, signOut } from './store'
import { roleLabel } from './types'
import { brand, tr, trMsg } from '../i18n'
import LangSwitch from '../components/LangSwitch.vue'
import ListingBoard from './components/ListingBoard.vue'
import ListingDetail from './components/ListingDetail.vue'
import ListingForm from './components/ListingForm.vue'
import MyNotifications from './components/MyNotifications.vue'
import ReportList from './components/ReportList.vue'

const router = useRouter()
const user = computed(() => (state.userId, currentUser()))
const isGuest = computed(() => user.value?.role === 'guest')

const crumb = computed(
  () =>
    ({
      board: tr('刊登列表', 'Listings'),
      new: tr('我要刊登', 'Post a listing'),
      notifications: tr('我的通知', 'My notifications'),
      detail: tr('刊登詳情', 'Listing details'),
      reports: tr('檢舉管理', 'Reports'),
    })[state.view],
)

// 登入過期（後端回 401）或登出後，回到登入頁
watch(
  () => state.userId,
  (id) => {
    if (id === null) router.push('/login')
  },
)

async function logout() {
  await signOut()
  router.push('/login')
}
</script>

<template>
  <div class="campus">
    <div class="utility">
      <div class="wrap">
        <span>
          <a class="back" href="/" @click.prevent="router.push('/')">{{ tr('← 返回封面', '← Back to home') }}</a>
          {{ tr('｜示範專案，非學校官方網站', ' | Demo project, not an official school website') }}
        </span>
        <label class="signin">
          {{ tr('目前身分：', 'Signed in as: ') }}
          <strong>{{ trMsg(user?.display_name ?? '') }}</strong>{{ tr('（', ' (') }}{{ user ? roleLabel(user.role) : '' }}{{ tr('）', ')') }}
          <button type="button" @click="logout">{{ tr('登出', 'Sign out') }}</button>
        </label>
      </div>
    </div>

    <header class="banner">
      <div class="wrap banner-row">
        <div class="brand" @click="go('board')">
          <span class="brand-mark" aria-hidden="true">📚</span>
          <div>
            <h1>{{ brand() }}</h1>
            <p>{{ tr('贈書．換書．失物招領', 'Give · Swap · Lost & Found') }}</p>
          </div>
        </div>
        <LangSwitch />
      </div>
    </header>

    <nav class="mainnav" :aria-label="tr('主選單', 'Main menu')">
      <div class="wrap">
        <button :class="{ active: state.view === 'board' || state.view === 'detail' }" @click="go('board')">{{ tr('刊登列表', 'Listings') }}</button>
        <button v-if="user" :class="{ active: state.view === 'new' }" @click="go('new')">{{ tr('我要刊登', 'Post a listing') }}</button>
        <button v-if="user && !isGuest" :class="{ active: state.view === 'notifications' }" @click="go('notifications')">{{ tr('我的通知', 'My notifications') }}</button>
        <button v-if="user?.role === 'admin'" :class="{ active: state.view === 'reports' }" @click="go('reports')">{{ tr('檢舉管理', 'Reports') }}</button>
      </div>
    </nav>

    <div class="wrap crumbs">
      <a @click="go('board')">{{ tr('首頁', 'Home') }}</a> › <span>{{ crumb }}</span>
    </div>

    <main class="wrap">
      <p v-if="isGuest" class="msg ok">{{ tr('你目前以訪客身分瀏覽，可刊登漂流書櫃與失物招領；好書交換與申請功能需以帳號登入。', 'You are browsing as a guest. You can post Book Drift Shelf and Lost & Found listings; Book Swap and requests require an account.') }}</p>
      <p v-if="state.message" class="msg" :class="state.messageKind" role="status">{{ trMsg(state.message) }}</p>
      <ListingBoard v-if="state.view === 'board'" />
      <ListingForm v-else-if="state.view === 'new'" />
      <ListingDetail v-else-if="state.view === 'detail' && state.selectedId !== null" :id="state.selectedId" />
      <MyNotifications v-else-if="state.view === 'notifications'" />
      <ReportList v-else-if="state.view === 'reports' && user?.role === 'admin'" />
    </main>

    <footer class="site-footer">
      <div class="wrap">
        <p>{{ brand() }}{{ DEMO_MODE ? tr('｜線上示範版，資料為預設內容，僅存在瀏覽器，重新整理會還原；帳號僅供展示。', ' | Online demo. Sample data lives only in your browser and resets on refresh; accounts are for demonstration only.') : tr('｜示範專案，資料存放在後端資料庫，種子帳號僅供展示。', ' | Demo project. Data is stored in the backend database; seeded accounts are for demonstration only.') }}</p>
        <p>{{ tr('本站不處理金流與訊息，請於校內地點面交，並勿公開電話或 Email。', 'This site does not handle payments or messaging. Please meet on campus and do not share phone numbers or emails publicly.') }}</p>
      </div>
    </footer>
  </div>
</template>
