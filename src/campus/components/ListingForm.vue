<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { NOTE_MAX, TITLE_MAX } from '../api'
import { shrinkImage } from '../imageResize'
import { imageSrc, listingApi } from '../listingApi'
import { attempt, currentUser, go, notify } from '../store'
import { tr, trMsg } from '../../i18n'
import {
  FOUND_PLACE_MAX,
  GUEST_TYPES,
  LOCATIONS,
  TYPE_LABEL,
  categoriesFor,
  categoryLabel,
  conditionLabel,
  locationLabel,
  locationName,
  type Listing,
  type ListingInput,
  type ListingType,
} from '../types'

const props = defineProps<{ listing?: Listing }>()
const emit = defineEmits<{ saved: []; cancel: [] }>()

const form = reactive<ListingInput>({
  type: props.listing?.type ?? 'giveaway',
  title: props.listing?.title ?? '',
  want_book: props.listing?.want_book ?? '',
  category: props.listing?.category ?? categoriesFor('giveaway')[0] ?? '',
  condition: props.listing?.condition ?? '',
  found_place: props.listing?.found_place ?? '',
  image: props.listing?.image ?? '',
  location: props.listing?.location ?? LOCATIONS[0],
  location_note: props.listing?.location_note ?? '',
})

// When the type changes on a new listing, reset fields that depend on it.
watch(
  () => form.type,
  (type) => {
    if (props.listing) return
    form.category = categoriesFor(type)[0] ?? ''
    if (type !== 'swap') form.want_book = ''
    if (type === 'lost_found') form.condition = ''
    else form.found_place = ''
  },
)

const allTypes: ListingType[] = ['giveaway', 'swap', 'lost_found']
// 訪客只能刊登漂流書櫃與失物招領（後端也會擋，這裡只是不要顯示做不到的選項）
const types = computed<ListingType[]>(() => (currentUser()?.role === 'guest' ? GUEST_TYPES : allTypes))

// ---- 圖片 ----
// 選好檔案後先在瀏覽器縮小成 JPEG，按「送出」時才真的上傳到後端（POST /api/uploads），
// 再把後端回傳的網址放進刊登。資料庫只存網址，圖片檔存在伺服器。
const imageError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const pickedName = ref('') // 已選檔案的名稱（原生的「選擇檔案」文字由瀏覽器決定語言，所以改用自己的按鈕）
const pendingImage = ref<Blob | null>(null) // 已選好、尚未上傳的圖片
const pendingPreview = ref('') // 它的預覽網址（blob:）

const previewSrc = computed(() => pendingPreview.value || imageSrc(form.image))

function dropPending() {
  if (pendingPreview.value) URL.revokeObjectURL(pendingPreview.value)
  pendingPreview.value = ''
  pendingImage.value = null
}
onBeforeUnmount(dropPending)

async function onPickImage(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  imageError.value = ''
  if (!file) return
  pickedName.value = file.name
  try {
    const blob = await shrinkImage(file)
    dropPending()
    pendingImage.value = blob
    pendingPreview.value = URL.createObjectURL(blob)
  } catch (err) {
    imageError.value = err instanceof Error ? err.message : '無法讀取圖片'
    input.value = ''
    pickedName.value = ''
  }
}

function clearImage() {
  dropPending()
  form.image = ''
  imageError.value = ''
  pickedName.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

/** 有選新圖片就先上傳，並把回傳的網址放進表單。失敗會丟出 ApiError，由 attempt 顯示訊息。 */
async function uploadPending() {
  if (!pendingImage.value) return
  form.image = await listingApi.uploadImage(pendingImage.value)
  dropPending() // 已上傳；若接下來儲存失敗再按一次送出，不會重複上傳
}

const saving = ref(false)

async function submit() {
  if (saving.value) return
  saving.value = true
  try {
    if (props.listing) {
      const id = props.listing.listing_id
      const ok = await attempt(async () => {
        await uploadPending()
        await listingApi.update(id, {
          title: form.title,
          want_book: form.want_book,
          category: form.category,
          condition: form.condition,
          found_place: form.found_place,
          image: form.image,
          location: form.location,
          location_note: form.location_note,
        })
      }, '已更新刊登')
      if (ok) emit('saved')
      return
    }
    let newId = 0
    const ok = await attempt(async () => {
      await uploadPending()
      newId = (await listingApi.create({ ...form })).listing_id
    })
    if (ok) {
      go('detail', newId)
      notify('已建立刊登')
    }
  } finally {
    saving.value = false
  }
}

function cancel() {
  if (props.listing) emit('cancel')
  else go('board')
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="submit">
    <h2>{{ listing ? tr('編輯刊登', 'Edit listing') : tr('刊登', 'New listing') }}</h2>

    <label>
      {{ tr('類型', 'Type') }}
      <select v-model="form.type" :disabled="!!listing">
        <option v-for="t in types" :key="t" :value="t">
          {{ TYPE_LABEL[t] }}{{ t === 'giveaway' ? tr('（贈送書籍）', ' (give away books)') : t === 'swap' ? tr('（以書換書）', ' (swap a book for a book)') : tr('（刊登拾獲物品）', ' (post a found item)') }}
        </option>
      </select>
    </label>

    <label>
      {{ form.type === 'lost_found' ? tr('拾獲物品名稱', 'Name of the found item') : form.type === 'swap' ? tr('我提供的書（書名）', 'The book I offer (title)') : tr('書名', 'Book title') }}
      {{ tr(`（必填，最多 ${TITLE_MAX} 字）`, `(required, up to ${TITLE_MAX} characters)`) }}
      <input v-model="form.title" type="text" :placeholder="tr('例如：軟體工程 第十版', 'e.g. Software Engineering, 10th ed.')" />
    </label>

    <label v-if="form.type === 'swap'">
      {{ tr('我想換到的書（必填）', 'The book I want in return (required)') }}
      <input v-model="form.want_book" type="text" :placeholder="tr('例如：財務管理 同版本即可', 'e.g. Financial Management, any edition')" />
    </label>

    <label>
      {{ tr('分類', 'Category') }}
      <select v-model="form.category">
        <option v-for="c in categoriesFor(form.type)" :key="c" :value="c">{{ categoryLabel(c) }}</option>
      </select>
    </label>

    <label v-if="form.type !== 'lost_found'">
      {{ conditionLabel(form.type) }}
      <input
        v-model="form.condition"
        type="text"
        :placeholder="
          form.type === 'giveaway'
            ? tr('例如：九成新、有筆記（請勿填寫電話、Email 或金額）', 'e.g. like new, with notes (no phone, email or prices)')
            : tr('例如：九成新、有筆記', 'e.g. like new, with notes')
        "
      />
    </label>

    <div class="field upload">
      <span>{{ tr('上傳圖片（選填，JPG／PNG／GIF／WebP）', 'Upload a picture (optional, JPG / PNG / GIF / WebP)') }}</span>
      <div class="file-pick">
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onPickImage" />
        <button type="button" @click="fileInput?.click()">{{ tr('選擇檔案', 'Choose file') }}</button>
        <span class="file-name">{{ pickedName || tr('沒有選擇檔案', 'No file chosen') }}</span>
      </div>
      <p v-if="imageError" class="msg error" role="alert">{{ trMsg(imageError) }}</p>
      <div v-if="previewSrc" class="preview">
        <img :src="previewSrc" :alt="tr('圖片預覽', 'Image preview')" />
        <button type="button" @click="clearImage">{{ tr('移除圖片', 'Remove picture') }}</button>
      </div>
    </div>

    <label v-if="form.type === 'lost_found'">
      {{ tr(`拾獲地點（簡述，最多 ${FOUND_PLACE_MAX} 字）`, `Where it was found (brief, up to ${FOUND_PLACE_MAX} characters)`) }}
      <input v-model="form.found_place" type="text" :maxlength="FOUND_PLACE_MAX" :placeholder="tr('例如：圖書館三樓自習區', 'e.g. 3rd-floor study area of the library')" />
    </label>

    <label>
      {{ locationLabel(form.type) }}
      <select v-model="form.location">
        <option v-for="loc in LOCATIONS" :key="loc" :value="loc">{{ locationName(loc) }}</option>
      </select>
    </label>

    <label>
      {{ tr(`備註（詳細位置或注意事項，最多 ${NOTE_MAX} 字）`, `Notes (exact spot or reminders, up to ${NOTE_MAX} characters)`) }}
      <textarea v-model="form.location_note" rows="2" :placeholder="tr('例如：一樓服務台旁書架，平日 9:00 到 17:00', 'e.g. Shelf next to the 1F service desk, weekdays 9:00–17:00')"></textarea>
    </label>

    <div class="row">
      <button type="submit" class="primary" :disabled="saving">{{ listing ? tr('儲存', 'Save') : tr('送出刊登', 'Submit listing') }}</button>
      <button type="button" @click="cancel">{{ tr('取消', 'Cancel') }}</button>
    </div>
  </form>
</template>
