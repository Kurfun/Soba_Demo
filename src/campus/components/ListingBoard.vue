<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ApiError } from '../api'
import { listingApi } from '../listingApi'
import { state, go } from '../store'
import { sep, tr, trMsg } from '../../i18n'
import LocationLink from './LocationLink.vue'
import {
  BOOK_CATEGORIES,
  LOCATIONS,
  LOST_CATEGORIES,
  TYPE_LABEL,
  conditionLabel,
  locationLabel,
  categoryLabel,
  locationName,
  statusLabel,
  type Listing,
  type ListingStatus,
  type ListingType,
} from '../types'

const filters = reactive<{ q: string; category: string; type: ListingType | ''; status: string; location: string }>({
  q: '',
  category: '',
  type: '',
  status: '',
  location: '',
})

const tabs = computed<Array<{ value: ListingType | ''; label: string }>>(() => [
  { value: '', label: tr('全部', 'All') },
  { value: 'giveaway', label: TYPE_LABEL.giveaway },
  { value: 'swap', label: TYPE_LABEL.swap },
  { value: 'lost_found', label: TYPE_LABEL.lost_found },
])

const categories = computed(() => {
  if (filters.type === 'lost_found') return LOST_CATEGORIES
  if (filters.type) return BOOK_CATEGORIES
  return [...BOOK_CATEGORIES, ...LOST_CATEGORIES.filter((c) => !BOOK_CATEGORIES.includes(c))]
})

function pick(type: ListingType | '') {
  filters.type = type
  filters.category = ''
}

const listings = ref<Listing[]>([])
const loading = ref(true)
const loadError = ref('')

// 連續輸入或切換條件時，只採用最後一次請求的結果
let seq = 0
async function load() {
  const mine = ++seq
  loadError.value = ''
  try {
    const items = await listingApi.list({ ...filters, status: filters.status as ListingStatus | '' })
    if (mine === seq) listings.value = items
  } catch (e) {
    if (mine === seq) loadError.value = e instanceof ApiError ? e.message : '無法載入刊登'
  } finally {
    if (mine === seq) loading.value = false
  }
}

// 搜尋框輸入時稍等 250 毫秒再查詢，避免每打一個字就送一次請求
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => [state.version, filters.q, filters.category, filters.type, filters.status, filters.location],
  () => {
    clearTimeout(timer)
    timer = setTimeout(load, 250)
  },
)
onMounted(load)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section>
    <div class="tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.value"
        role="tab"
        :aria-selected="filters.type === t.value"
        :class="{ active: filters.type === t.value }"
        @click="pick(t.value)"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="filters">
      <input v-model="filters.q" type="search" :placeholder="tr('搜尋書名、想換的書、描述或拾獲地點…', 'Search title, wanted book, description or found place…')" :aria-label="tr('搜尋', 'Search')" />
      <select v-model="filters.category" :aria-label="tr('分類', 'Category')">
        <option value="">{{ tr('全部分類', 'All categories') }}</option>
        <option v-for="c in categories" :key="c" :value="c">{{ categoryLabel(c) }}</option>
      </select>
      <select v-model="filters.location" :aria-label="tr('地點', 'Place')">
        <option value="">{{ tr('全部地點', 'All places') }}</option>
        <option v-for="loc in LOCATIONS" :key="loc" :value="loc">{{ locationName(loc) }}</option>
      </select>
      <select v-model="filters.status" :aria-label="tr('狀態', 'Status')">
        <option value="">{{ tr('全部狀態', 'All statuses') }}</option>
        <option value="open">{{ tr('開啟中', 'Open') }}</option>
        <option value="closed">{{ tr('已送出／已換出', 'Given away / Swapped') }}</option>
        <option value="resolved">{{ tr('已解決', 'Resolved') }}</option>
      </select>
    </div>

    <p v-if="loadError" class="msg error" role="alert">{{ trMsg(loadError) }}</p>
    <p v-else-if="loading" class="empty">{{ tr('載入中…', 'Loading…') }}</p>
    <p v-else-if="listings.length === 0" class="empty">{{ tr('沒有符合條件的刊登。', 'No listings match your filters.') }}</p>

    <ul class="cards">
      <li v-for="l in listings" :key="l.listing_id" class="card" :class="l.type" @click="go('detail', l.listing_id)">
        <div class="thumb">
          <img v-if="l.image" :src="l.image" :alt="l.title" loading="lazy" />
          <span v-else class="no-img">{{ tr('無圖片', 'No image') }}</span>
        </div>
        <div class="badges">
          <span class="badge" :class="l.type">{{ TYPE_LABEL[l.type] }}</span>
          <span class="badge" :class="'st-' + l.status">{{ statusLabel(l.type, l.status) }}</span>
        </div>
        <h3>{{ l.title }}</h3>
        <p v-if="l.type === 'swap'" class="swap">{{ tr('想換：', 'Wants: ') }}{{ l.want_book }}</p>
        <p v-if="l.type === 'lost_found' && l.found_place" class="desc">{{ tr('拾獲地點：', 'Found at: ') }}{{ l.found_place }}</p>
        <p v-else-if="l.condition" class="desc">{{ conditionLabel(l.type) }}{{ sep() }}{{ l.condition }}</p>
        <p class="meta">{{ categoryLabel(l.category) }} · {{ locationLabel(l.type) }}{{ sep() }}<LocationLink :location="l.location" /></p>
        <p class="meta">{{ trMsg(l.owner_name) }}</p>
      </li>
    </ul>
  </section>
</template>
