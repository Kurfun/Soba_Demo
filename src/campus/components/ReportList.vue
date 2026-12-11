<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { ApiError } from '../api'
import { listingApi, type AdminReport } from '../listingApi'
import { attempt, go, state } from '../store'
import { tr, trMsg } from '../../i18n'

const reports = ref<AdminReport[]>([])
const loading = ref(true)
const loadError = ref('')

async function load() {
  loadError.value = ''
  try {
    reports.value = await listingApi.reports()
  } catch (e) {
    loadError.value = e instanceof ApiError ? e.message : '無法載入檢舉'
  } finally {
    loading.value = false
  }
}

watch(() => state.version, load)
onMounted(load)

async function hide(r: AdminReport) {
  await attempt(() => listingApi.update(r.listing_id, { is_hidden: true }), '已隱藏刊登')
}
async function restore(r: AdminReport) {
  await attempt(() => listingApi.update(r.listing_id, { is_hidden: false }), '已恢復刊登')
}
</script>

<template>
  <section>
    <h2>{{ tr('檢舉管理', 'Reports') }}</h2>
    <p v-if="loadError" class="msg error" role="alert">{{ trMsg(loadError) }}</p>
    <p v-else-if="loading" class="empty">{{ tr('載入中…', 'Loading…') }}</p>
    <p v-else-if="reports.length === 0" class="empty">{{ tr('目前沒有檢舉。', 'There are no reports.') }}</p>
    <ul class="plain">
      <li v-for="r in reports" :key="r.report_id">
        <button v-if="!r.listing_is_hidden" class="link" @click="go('detail', r.listing_id)">{{ r.listing_title }}</button>
        <span v-else>{{ r.listing_title }}{{ tr('（已隱藏）', ' (hidden)') }}</span>
        <span class="note">{{ tr('「', '“') }}{{ r.reason }}{{ tr('」', '”') }} — {{ r.reporter_name }}</span>
        <span class="row">
          <button v-if="!r.listing_is_hidden" class="danger" @click="hide(r)">{{ tr('隱藏刊登', 'Hide listing') }}</button>
          <button v-else @click="restore(r)">{{ tr('恢復刊登', 'Restore listing') }}</button>
        </span>
      </li>
    </ul>
  </section>
</template>
