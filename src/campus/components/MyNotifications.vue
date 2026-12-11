<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ApiError } from '../api'
import { listingApi, type MyRequest, type ReceivedRequest } from '../listingApi'
import { go, state } from '../store'
import { formatTime, tr, trMsg } from '../../i18n'
import { requestStatusLabel } from '../types'

/** 我的通知：上面是別人對我的刊登提出的申請（可點開處理），下面是我自己提出的申請。 */
const received = ref<ReceivedRequest[]>([])
const sent = ref<MyRequest[]>([])
const loading = ref(true)
const loadError = ref('')

const pendingCount = computed(() => received.value.filter((r) => r.status === 'pending').length)

async function load() {
  loadError.value = ''
  try {
    const [rec, mine] = await Promise.all([listingApi.receivedRequests(), listingApi.myRequests()])
    received.value = rec
    sent.value = mine
  } catch (e) {
    loadError.value = e instanceof ApiError ? e.message : '無法載入通知'
  } finally {
    loading.value = false
  }
}

watch(() => state.version, load)
onMounted(load)
</script>

<template>
  <section>
    <h2>{{ tr('我的通知', 'My notifications') }}</h2>
    <p v-if="loadError" class="msg error" role="alert">{{ trMsg(loadError) }}</p>
    <p v-else-if="loading" class="empty">{{ tr('載入中…', 'Loading…') }}</p>

    <template v-else>
      <div class="notice-section">
        <h3>
          {{ tr('收到的申請', 'Requests I received') }}
          <span v-if="pendingCount > 0" class="badge rq-pending">{{ tr(`${pendingCount} 筆待處理`, `${pendingCount} pending`) }}</span>
        </h3>
        <p v-if="received.length === 0" class="empty">{{ tr('還沒有人對你的刊登提出申請。', 'No one has sent a request for your listings yet.') }}</p>
        <ul class="plain">
          <li v-for="r in received" :key="r.request_id" class="notice-item">
            <button class="link" @click="go('detail', r.listing_id)">{{ r.listing_title }}</button>
            <span class="badge" :class="'rq-' + r.status">{{ requestStatusLabel(r.status) }}</span>
            <span class="note">
              {{ tr('申請人：', 'From: ') }}{{ trMsg(r.requester_name) }}
              <template v-if="r.note">{{ tr('「', ' “') }}{{ r.note }}{{ tr('」', '”') }}</template>
            </span>
            <span class="note notice-time">{{ formatTime(r.created_at) }}</span>
          </li>
        </ul>
      </div>

      <div class="notice-section">
        <h3>{{ tr('我提出的申請', 'Requests I sent') }}</h3>
        <p v-if="sent.length === 0" class="empty">{{ tr('你還沒有送出任何申請。', 'You have not sent any requests yet.') }}</p>
        <ul class="plain">
          <li v-for="r in sent" :key="r.request_id" class="notice-item">
            <button class="link" @click="go('detail', r.listing_id)">{{ r.listing_title }}</button>
            <span class="badge" :class="'rq-' + r.status">{{ requestStatusLabel(r.status) }}</span>
            <span class="note notice-time">{{ formatTime(r.created_at) }}</span>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>
