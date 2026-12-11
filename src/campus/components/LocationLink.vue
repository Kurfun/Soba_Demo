<script setup lang="ts">
import { computed } from 'vue'
import { tr } from '../../i18n'
import { locationName, mapsUrl } from '../types'

/** 地點名稱：有座標的地點是連結，點了會在新分頁開啟 Google 地圖導航；「其他」只顯示文字。 */
const props = defineProps<{ location: string }>()
const url = computed(() => mapsUrl(props.location))
</script>

<template>
  <a
    v-if="url"
    class="map-link"
    :href="url"
    target="_blank"
    rel="noopener noreferrer"
    :title="tr('在 Google 地圖開啟導航', 'Navigate in Google Maps')"
    @click.stop
  >{{ locationName(location) }}</a>
  <span v-else>{{ locationName(location) }}</span>
</template>
