<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '../api'
import { listingApi, type MyRequest } from '../listingApi'
import { attempt, currentUser, go, notify, state } from '../store'
import {
  TYPE_LABEL,
  categoryLabel,
  conditionLabel,
  doneStatus,
  locationLabel,
  requestNoteLabel,
  requestNoteRequired,
  requestStatusLabel,
  statusLabel,
  type Listing,
  type ListingRequest,
} from '../types'
import { sep, tr, trMsg } from '../../i18n'
import LocationLink from './LocationLink.vue'
import ListingForm from './ListingForm.vue'

const props = defineProps<{ id: number }>()

const editing = ref(false)
const note = ref('')
const submitting = ref(false)
const reporting = ref(false)
const reportReason = ref('')

const listing = ref<Listing | null>(null)
const requests = ref<ListingRequest[]>([])
const myPending = ref(false)
const loading = ref(true)
const loadError = ref('')

const user = computed(() => currentUser())
const isOwner = computed(() => !!user.value && listing.value?.owner_id === user.value.user_id)
const canManage = computed(() => isOwner.value || user.value?.role === 'admin')

// 切換刊登或資料更新時，只採用最後一次請求的結果
let seq = 0
async function load() {
  const mine = ++seq
  const id = props.id
  loadError.value = ''
  try {
    const l = await listingApi.get(id)
    const me = state.user
    const owner = !!me && l.owner_id === me.user_id
    const manage = owner || me?.role === 'admin'
    const received: ListingRequest[] = manage ? await listingApi.requestsFor(id) : []
    const sent: MyRequest[] = me && !owner ? await listingApi.myRequests() : []
    if (mine !== seq) return
    listing.value = l
    requests.value = received
    myPending.value = sent.some((r) => r.listing_id === id && r.status === 'pending')
  } catch (e) {
    if (mine !== seq) return
    listing.value = null
    loadError.value = e instanceof ApiError && e.status !== 404 ? e.message : ''
  } finally {
    if (mine === seq) loading.value = false
  }
}
watch(() => [props.id, state.version], load, { immediate: true })

const requestButton = computed(() => {
  switch (listing.value?.type) {
    case 'swap':
      return tr('提出交換', 'Propose a swap')
    case 'lost_found':
      return tr('這是我的物品，提出認領', 'This is mine — submit a claim')
    default:
      return tr('我想要這本書', 'I want this book')
  }
})

const finishButton = computed(() => {
  switch (listing.value?.type) {
    case 'swap':
      return tr('標記為已換出', 'Mark as swapped')
    case 'lost_found':
      return tr('標記為已解決', 'Mark as resolved')
    default:
      return tr('標記為已送出', 'Mark as given away')
  }
})

async function sendRequest() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (await attempt(() => listingApi.createRequest(props.id, note.value), '已送出申請，等待物主回覆')) {
      note.value = ''
    }
  } finally {
    submitting.value = false
  }
}
async function respond(requestId: number, decision: 'accepted' | 'declined') {
  await attempt(
    () => listingApi.respond(requestId, decision),
    decision === 'accepted' ? '已接受申請，刊登已結束' : '已拒絕申請',
  )
}
async function finishListing() {
  if (!listing.value) return
  const status = doneStatus(listing.value.type)
  await attempt(() => listingApi.update(props.id, { status }), '刊登已結束')
}
async function reopen() {
  await attempt(() => listingApi.update(props.id, { status: 'open' }), '刊登已重新開啟')
}
async function remove() {
  if (!window.confirm(tr('確定要刪除這筆刊登嗎？', 'Are you sure you want to delete this listing?'))) return
  if (await attempt(() => listingApi.remove(props.id))) {
    go('board')
    notify('已刪除刊登')
  }
}
const canReport = computed(() => !!user.value && user.value.role !== 'guest' && !isOwner.value)
async function sendReport() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (await attempt(() => listingApi.report(props.id, reportReason.value.trim()), '已送出檢舉，管理員會審核')) {
      reportReason.value = ''
      reporting.value = false
    }
  } finally {
    submitting.value = false
  }
}
async function hide() {
  if (await attempt(() => listingApi.update(props.id, { is_hidden: true }))) {
    go('board')
    notify('已隱藏刊登')
  }
}
</script>

<template>
  <section v-if="listing" class="detail">
    <button class="link" @click="go('board')">{{ tr('← 回到列表', '← Back to list') }}</button>

    <ListingForm v-if="editing" :listing="listing" @saved="editing = false" @cancel="editing = false" />

    <template v-else>
      <div class="badges">
        <span class="badge" :class="listing.type">{{ TYPE_LABEL[listing.type] }}</span>
        <span class="badge" :class="'st-' + listing.status">{{ statusLabel(listing.type, listing.status) }}</span>
      </div>
      <img v-if="listing.image" class="detail-img" :src="listing.image" :alt="listing.title" />
      <h2>{{ listing.title }}</h2>
      <p v-if="listing.type === 'swap'" class="swap">{{ tr('想換到：', 'Wants in return: ') }}{{ listing.want_book }}</p>
      <p class="meta">{{ categoryLabel(listing.category) }} · {{ listing.type === 'lost_found' ? tr('拾獲者', 'Finder') : tr('刊登者', 'Posted by') }}{{ sep() }}{{ trMsg(listing.owner_name) }}</p>
      <p v-if="listing.condition" class="desc-full">{{ conditionLabel(listing.type) }}{{ sep() }}{{ listing.condition }}</p>

      <div class="place">
        <p v-if="listing.type === 'lost_found'" class="found">
          <strong>{{ tr('拾獲地點：', 'Found at: ') }}{{ listing.found_place || tr('（未填寫）', '(not provided)') }}</strong>
        </p>
        <strong>{{ locationLabel(listing.type) }}{{ sep() }}<LocationLink :location="listing.location" /></strong>
        <p v-if="listing.location_note" class="meta">{{ listing.location_note }}</p>
      </div>

      <div v-if="canManage" class="row">
        <button @click="editing = true">{{ tr('編輯', 'Edit') }}</button>
        <button v-if="listing.status === 'open'" @click="finishListing">{{ finishButton }}</button>
        <button v-else @click="reopen">{{ tr('重新開啟', 'Reopen') }}</button>
        <button class="danger" @click="remove">{{ tr('刪除', 'Delete') }}</button>
        <button v-if="user?.role === 'admin'" @click="hide">{{ tr('隱藏（管理員）', 'Hide (admin)') }}</button>
      </div>

      <div v-if="!isOwner" class="request-box">
        <p v-if="!user" class="hint">{{ tr('登入後才能提出申請。聯絡資料不會公開顯示。', 'Sign in to send a request. Contact details are never shown publicly.') }}</p>
        <p v-else-if="user.role === 'guest'" class="hint">{{ tr('訪客無法提出申請，請登出後以帳號登入。', 'Guests cannot send requests. Please sign out and sign in with an account.') }}</p>
        <p v-else-if="listing.status !== 'open'" class="hint">{{ tr('此刊登已結束，無法申請。', 'This listing is closed, so requests are no longer accepted.') }}</p>
        <p v-else-if="myPending" class="hint">{{ tr('你已送出申請，等待物主回覆。', 'Your request has been sent. Waiting for the owner to reply.') }}</p>
        <form v-else class="request-form" @submit.prevent="sendRequest">
          <label>
            {{ requestNoteLabel(listing.type) }}
            <textarea
              v-model="note"
              rows="2"
              :placeholder="requestNoteRequired(listing.type) ? '' : tr('例如：我想在週三中午取書', 'e.g. I would like to pick it up on Wednesday noon')"
            ></textarea>
          </label>
          <button type="submit" class="primary" :disabled="submitting">{{ requestButton }}</button>
        </form>
      </div>

      <div v-if="canReport" class="request-box">
        <button v-if="!reporting" class="link" @click="reporting = true">{{ tr('檢舉這筆刊登', 'Report this listing') }}</button>
        <form v-else class="request-form" @submit.prevent="sendReport">
          <label>
            {{ tr('檢舉原因（請勿填寫電話或 Email）', 'Reason for the report (do not include phone numbers or emails)') }}
            <textarea v-model="reportReason" rows="2" maxlength="200"></textarea>
          </label>
          <div class="row">
            <button type="submit" class="danger" :disabled="submitting">{{ tr('送出檢舉', 'Submit report') }}</button>
            <button type="button" @click="reporting = false">{{ tr('取消', 'Cancel') }}</button>
          </div>
        </form>
      </div>

      <div v-if="canManage" class="requests">
        <h3>{{ tr('收到的申請', 'Requests received') }}</h3>
        <p v-if="requests.length === 0" class="hint">{{ tr('目前沒有申請。', 'There are no requests yet.') }}</p>
        <ul>
          <li v-for="r in requests" :key="r.request_id">
            <span>{{ r.requester_name }}</span>
            <span class="badge" :class="'rq-' + r.status">{{ requestStatusLabel(r.status) }}</span>
            <span v-if="r.note" class="note">{{ tr('「', '“') }}{{ r.note }}{{ tr('」', '”') }}</span>
            <span v-if="r.status === 'pending' && isOwner" class="row">
              <button class="primary" @click="respond(r.request_id, 'accepted')">{{ tr('接受', 'Accept') }}</button>
              <button @click="respond(r.request_id, 'declined')">{{ tr('拒絕', 'Decline') }}</button>
            </span>
          </li>
        </ul>
      </div>
    </template>
  </section>
  <section v-else-if="loading">
    <p class="empty">{{ tr('載入中…', 'Loading…') }}</p>
  </section>
  <section v-else>
    <p class="empty">{{ trMsg(loadError) || tr('找不到這筆刊登。', 'Listing not found.') }}</p>
    <button class="link" @click="go('board')">{{ tr('← 回到列表', '← Back to list') }}</button>
  </section>
</template>
