import { tr } from '../i18n'

export type Role = 'student' | 'admin' | 'guest'
/** giveaway = 漂流書櫃, swap = 好書交換, lost_found = 失物招領 (found items) */
export type ListingType = 'giveaway' | 'swap' | 'lost_found'
export type ListingStatus = 'open' | 'closed' | 'resolved'
export type RequestStatus = 'pending' | 'accepted' | 'declined'

/** Public user info: never includes email or other private contact details. */
export interface PublicUser {
  user_id: number
  display_name: string
  role: Role
}

export interface Listing {
  listing_id: number
  owner_id: number
  owner_name: string
  type: ListingType
  title: string // giveaway: the book; swap: the book offered; lost_found: the item
  want_book: string // swap only: the book the owner wants in return
  category: string
  condition: string // giveaway: 描述 (free-text description); swap: 書況; lost_found: unused
  found_place: string // lost_found only: short note on where the item was found (拾獲地點)
  image: string // picture URL (uploaded files are served by the backend under /uploads/); empty string = no picture
  location: string // handoff place (giveaway/swap) or custody unit (lost_found)
  location_note: string // detailed address or notes; never private contact details
  status: ListingStatus
  is_hidden: boolean
  created_at: string
}

export interface ListingRequest {
  request_id: number
  listing_id: number
  requester_id: number
  requester_name: string
  note: string // swap: the book offered in return; lost_found: item features; giveaway: optional
  status: RequestStatus
  created_at: string
}

export interface ListingInput {
  type: ListingType
  title: string
  want_book: string
  category: string
  condition: string
  found_place: string
  image: string
  location: string
  location_note: string
}

export interface ListingFilters {
  q?: string
  category?: string
  type?: ListingType | ''
  status?: ListingStatus | ''
  location?: string
}

export const FOUND_PLACE_MAX = 50
export const IMAGE_MAX_DIM = 1024 // longest side after client-side downscale
export const IMAGE_MAX_FILE = 8 * 1024 * 1024 // reject picked files larger than 8 MB
export const IMAGE_MAX_DATA = 1_500_000 // max length of the stored data URL

export const LOCATIONS = ['警衛室', '圖書館', '商學院', '學生餐廳', '電資院/LAB', '其他'] as const
export const BOOK_CATEGORIES = ['教科書', '課外書籍', '考試用書', '其他書籍']
export const LOST_CATEGORIES = ['證件/錢包', '電子產品', '生活用品', '服飾', '其他']

/** 刊登類型名稱；用 getter 讓切換語言時畫面自動更新（用法不變：TYPE_LABEL[type]）。 */
export const TYPE_LABEL = {
  get giveaway() {
    return tr('漂流書櫃', 'Book Drift Shelf')
  },
  get swap() {
    return tr('好書交換', 'Book Swap')
  },
  get lost_found() {
    return tr('失物招領', 'Lost & Found')
  },
} as Record<ListingType, string>

const CATEGORY_EN: Record<string, string> = {
  教科書: 'Textbooks',
  課外書籍: 'Non-course books',
  考試用書: 'Exam prep books',
  其他書籍: 'Other books',
  '證件/錢包': 'IDs / Wallets',
  電子產品: 'Electronics',
  生活用品: 'Daily items',
  服飾: 'Clothing',
  其他: 'Other',
}
const LOCATION_EN: Record<string, string> = {
  警衛室: 'Security office',
  圖書館: 'Library',
  商學院: 'College of Business',
  學生餐廳: 'Student cafeteria',
  '電資院/LAB': 'EECS College / LAB',
  其他: 'Other',
}

/**
 * 地點的精確座標（從各地點的 Google 地圖分享連結取得的標記位置）。
 * 有座標的地點，畫面上會變成 Google 地圖的導航連結（「其他」沒有座標，不會變成連結）。
 */
export const LOCATION_COORDS: Record<string, { lat: number; lng: number }> = {
  警衛室: { lat: 24.945135, lng: 121.3731442 },
  圖書館: { lat: 24.9434325, lng: 121.3702795 },
  商學院: { lat: 24.9453258, lng: 121.3719599 },
  學生餐廳: { lat: 24.9421903, lng: 121.3694678 },
  '電資院/LAB': { lat: 24.942884, lng: 121.3705774 },
}

/** Google 地圖導航網址（目的地為該地點的座標，起點是使用者目前位置）；沒有座標的地點回傳 null。 */
export function mapsUrl(location: string): string | null {
  const c = LOCATION_COORDS[location]
  if (!c) return null
  return `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`
}

/** 分類／地點在資料庫與 API 一律存中文，只有顯示時翻譯。 */
export function categoryLabel(category: string): string {
  return tr(category, CATEGORY_EN[category] ?? category)
}
export function locationName(location: string): string {
  return tr(location, LOCATION_EN[location] ?? location)
}

/** Guests may only post giveaways and lost-and-found items. */
export const GUEST_TYPES: ListingType[] = ['giveaway', 'lost_found']

export function roleLabel(role: Role): string {
  return role === 'admin' ? tr('管理員', 'Admin') : role === 'guest' ? tr('訪客', 'Guest') : tr('學生', 'Student')
}

export function categoriesFor(type: ListingType): string[] {
  return type === 'lost_found' ? LOST_CATEGORIES : BOOK_CATEGORIES
}

/** Giveaway/swap have a handoff place; lost-and-found items are kept by a unit. */
export function locationLabel(type: ListingType): string {
  return type === 'lost_found' ? tr('保管單位', 'Custody unit') : tr('交付地點', 'Handoff place')
}

/** giveaway calls the field 描述; swap calls it 書況; lost_found has none. */
export function conditionLabel(type: ListingType): string {
  return type === 'giveaway' ? tr('描述', 'Description') : tr('書況', 'Condition')
}

/** The status a listing moves to when it is finished. */
export function doneStatus(type: ListingType): ListingStatus {
  return type === 'lost_found' ? 'resolved' : 'closed'
}

export function statusLabel(type: ListingType, status: ListingStatus): string {
  if (status === 'open') return tr('開啟', 'Open')
  if (type === 'giveaway' && status === 'closed') return tr('已送出', 'Given away')
  if (type === 'swap' && status === 'closed') return tr('已換出', 'Swapped')
  if (status === 'resolved') return tr('已解決', 'Resolved')
  return tr('已關閉', 'Closed')
}

export function requestStatusLabel(status: RequestStatus): string {
  return status === 'pending' ? tr('待處理', 'Pending') : status === 'accepted' ? tr('已接受', 'Accepted') : tr('已拒絕', 'Declined')
}

export function requestNoteLabel(type: ListingType): string {
  if (type === 'swap') return tr('我可以提供的書（必填）', 'The book I can offer (required)')
  if (type === 'lost_found')
    return tr('物品特徵說明，用來證明是你的（必填）', 'Describe the item to prove it is yours (required)')
  return tr('想對物主說的話（選填）', 'A message to the owner (optional)')
}

export function requestNoteRequired(type: ListingType): boolean {
  return type !== 'giveaway'
}
