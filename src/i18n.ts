import { ref } from 'vue'

/**
 * 中／英切換（不使用外部套件）。
 * - 靜態文字：在程式裡用 tr('中文', 'English')，會依目前語言回傳其中一個。
 * - 後端或程式產生的訊息（一律以中文儲存）：顯示時用 trMsg(訊息)，會查下面的對照表翻成英文。
 * - 使用者輸入的內容（標題、描述、備註、暱稱…）不翻譯，維持原文。
 * 因為 locale 是 ref，在樣板或 computed 裡呼叫 tr() 時，切換語言會自動更新畫面。
 */
export type Locale = 'zh' | 'en'

const STORAGE_KEY = 'soba.locale'

/** 網站名稱（中英文相同；要改名稱只需要改這一行）。 */
export const BRAND = { zh: 'SoBa X NTPU', en: 'SoBa X NTPU' }

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    /* 瀏覽器不允許儲存時，預設中文 */
  }
  return 'zh'
}

export const locale = ref<Locale>(initialLocale())

function applyToDocument(l: Locale) {
  try {
    document.documentElement.lang = l === 'zh' ? 'zh-Hant' : 'en'
    document.title = BRAND[l]
  } catch {
    /* 單元測試（沒有 document）時略過 */
  }
}
applyToDocument(locale.value)

export function setLocale(l: Locale) {
  locale.value = l
  try {
    localStorage.setItem(STORAGE_KEY, l)
  } catch {
    /* 略過 */
  }
  applyToDocument(l)
}

export function toggleLocale() {
  setLocale(locale.value === 'zh' ? 'en' : 'zh')
}

/** 依目前語言回傳中文或英文。 */
export function tr(zh: string, en: string): string {
  return locale.value === 'zh' ? zh : en
}

/** 日期時間（依目前語言顯示，例如 2026/12/10 00:56 或 12/10/2026, 12:56 AM）。 */
export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(locale.value === 'zh' ? 'zh-TW' : 'en-US', {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/** 品牌名稱（目前語言）。 */
export function brand(): string {
  return BRAND[locale.value]
}

/** 「名稱：值」的冒號：中文用全形，英文用半形加空格。 */
export function sep(): string {
  return tr('：', ': ')
}

// ---- 訊息翻譯（後端與程式產生的中文訊息 → 英文）----------------------------------

const MESSAGES: Record<string, string> = {
  // 一般
  請先登入: 'Please sign in first.',
  '登入已過期，請重新登入': 'Your session has expired. Please sign in again.',
  發生未知錯誤: 'An unknown error occurred.',
  沒有權限執行此操作: 'You do not have permission to do this.',
  找不到資料: 'Data not found.',
  '操作太頻繁，請稍後再試': 'Too many attempts. Please try again later.',
  '伺服器發生錯誤，請稍後再試': 'A server error occurred. Please try again later.',
  '無法連線到伺服器，請確認後端已啟動': 'Cannot reach the server. Please make sure the backend is running.',
  資料格式不正確: 'Invalid data format.',
  // 登入
  請輸入帳號與密碼: 'Please enter your account and password.',
  請輸入驗證碼: 'Please enter the captcha.',
  '驗證碼不正確，請再試一次': 'Incorrect captcha. Please try again.',
  '登入失敗，請稍後再試': 'Sign-in failed. Please try again later.',
  帳號或密碼錯誤: 'Incorrect account or password.',
  '已以訪客身分登入，可刊登漂流書櫃與失物招領': 'Signed in as a guest. You can post Book Drift Shelf and Lost & Found listings.',
  // 刊登
  找不到刊登: 'Listing not found.',
  已建立刊登: 'Listing created.',
  已更新刊登: 'Listing updated.',
  刊登已結束: 'Listing closed.',
  刊登已重新開啟: 'Listing reopened.',
  已刪除刊登: 'Listing deleted.',
  已隱藏刊登: 'Listing hidden.',
  已恢復刊登: 'Listing restored.',
  標題不可為空白: 'The title cannot be blank.',
  請選擇正確的分類: 'Please choose a valid category.',
  請選擇地點: 'Please choose a place.',
  '好書交換需要填寫「想換到的書」': 'Book Swap requires the “book you want in return”.',
  圖片網址不正確: 'Invalid image address.',
  類型不正確: 'Invalid type.',
  'type 不正確': 'Invalid type.',
  'status 不正確': 'Invalid status.',
  狀態不正確: 'Invalid status.',
  訪客只能刊登漂流書櫃與失物招領: 'Guests can only post Book Drift Shelf and Lost & Found listings.',
  只有物主或管理員可以修改: 'Only the owner or an admin can edit this.',
  只有物主或管理員可以刪除: 'Only the owner or an admin can delete this.',
  只有管理員可以隱藏刊登: 'Only an admin can hide a listing.',
  // 申請
  已送出申請等待物主回覆: 'Request sent. Waiting for the owner to reply.',
  '已送出申請，等待物主回覆': 'Request sent. Waiting for the owner to reply.',
  '已接受申請，刊登已結束': 'Request accepted. The listing is now closed.',
  已拒絕申請: 'Request declined.',
  找不到申請: 'Request not found.',
  不能申請自己的刊登: 'You cannot request your own listing.',
  你已經申請過這筆刊登: 'You have already requested this listing.',
  此刊登已不開放申請: 'This listing is no longer accepting requests.',
  '此刊登已結束，無法接受申請': 'This listing is closed, so the request cannot be accepted.',
  此申請已處理: 'This request has already been handled.',
  請填寫你可以提供的書: 'Please enter the book you can offer.',
  請填寫物品特徵說明: 'Please describe the features of the item.',
  只有刊登物主可以回覆申請: 'Only the listing owner can reply to requests.',
  只有物主可以查看申請: 'Only the owner can view requests.',
  '訪客無法提出申請，請以帳號登入': 'Guests cannot send requests. Please sign in with an account.',
  // 檢舉
  '已送出檢舉，管理員會審核': 'Report sent. An admin will review it.',
  請填寫檢舉原因: 'Please enter a reason for the report.',
  不能檢舉自己的刊登: 'You cannot report your own listing.',
  你已經檢舉過這筆刊登: 'You have already reported this listing.',
  只有管理員可以查看檢舉: 'Only an admin can view reports.',
  '訪客無法檢舉，請以帳號登入': 'Guests cannot report. Please sign in with an account.',
  // 圖片
  請選擇圖片檔: 'Please choose an image file.',
  '請選擇圖片檔（JPG、PNG、GIF、WebP）': 'Please choose an image file (JPG, PNG, GIF, WebP).',
  '圖片格式不正確（支援 JPG、PNG、GIF、WebP）': 'Invalid image format (JPG, PNG, GIF and WebP are supported).',
  '圖片不可超過 8 MB': 'The image cannot exceed 8 MB.',
  '圖片不可超過 5 MB': 'The image cannot exceed 5 MB.',
  無法讀取圖片: 'Unable to read the image.',
  無法處理圖片: 'Unable to process the image.',
  // 載入
  無法載入刊登: 'Unable to load listings.',
  無法載入申請: 'Unable to load requests.',
  無法載入通知: 'Unable to load notifications.',
  無法載入檢舉: 'Unable to load reports.',
}

/** 欄位名稱（出現在「○○不可超過 N 字」「○○請勿填寫電話或 Email」）。 */
const FIELDS: Record<string, string> = {
  標題: 'The title',
  描述: 'The description',
  想換到的書: 'The wanted book',
  拾獲地點: 'The found place',
  地點備註: 'The place note',
  申請說明: 'The request note',
  說明: 'The note',
  檢舉原因: 'The report reason',
}

/** 依目前語言翻譯一則訊息；找不到對照時原樣顯示。中文模式一律原樣回傳。 */
export function trMsg(message: string): string {
  if (locale.value === 'zh' || !message) return message
  const exact = MESSAGES[message]
  if (exact) return exact

  let m = /^(.+?)不可超過 (\d+) 字$/.exec(message)
  if (m && FIELDS[m[1]!]) return `${FIELDS[m[1]!]} cannot exceed ${m[2]} characters.`
  m = /^(.+?)請勿填寫電話或 Email$/.exec(message)
  if (m && FIELDS[m[1]!]) return `${FIELDS[m[1]!]} must not contain a phone number or email.`
  m = /^歡迎回來，(.+)$/.exec(message)
  if (m) return `Welcome back, ${m[1]}`
  m = /^訪客 (\d+)$/.exec(message)
  if (m) return `Guest ${m[1]}`
  return message
}
