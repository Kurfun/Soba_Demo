import { API_BASE, request } from './http'
import type { Listing, ListingFilters, ListingInput, ListingRequest, ListingStatus } from './types'

/** 後端的刊登圖片欄位叫 image_url，前端沿用既有的 image，進出時在這裡轉換。 */
type ServerListing = Omit<Listing, 'image'> & { image_url: string }

const UPLOADS = '/uploads/'

/**
 * 上傳的圖片網址在資料庫裡是相對的（/uploads/xxx.jpg），但前端與後端是不同網址，
 * 所以顯示時要接上後端網址。外部圖片網址（https://…）維持原樣。
 */
export function imageSrc(url: string): string {
  return url.startsWith(UPLOADS) ? `${API_BASE}${url}` : url
}

/** 送給後端前，把接上後端網址的圖片還原成相對網址。 */
function imageForServer(url: string): string {
  const prefix = `${API_BASE}${UPLOADS}`
  return url.startsWith(prefix) ? url.slice(API_BASE.length) : url
}

function fromServer({ image_url, ...rest }: ServerListing): Listing {
  return { ...rest, image: imageSrc(image_url) }
}

/** 「我的申請」多帶刊登標題。 */
export type MyRequest = ListingRequest & { listing_title: string }

/** 「我的通知」裡收到的申請：別人對我的刊登提出的申請（多帶刊登標題）。 */
export type ReceivedRequest = ListingRequest & { listing_title: string }

/** 管理員看到的檢舉（只有顯示名稱，沒有聯絡資訊）。 */
export type AdminReport = {
  report_id: number
  listing_id: number
  listing_title: string
  listing_is_hidden: boolean
  reporter_id: number
  reporter_name: string
  reason: string
  created_at: string
}

/** 修改刊登：只送要改的欄位；類型不可更改；image 為空字串代表移除圖片。 */
export type ListingPatch = Partial<Omit<ListingInput, 'type'>> & {
  status?: ListingStatus
  is_hidden?: boolean
}

function queryString(filters: ListingFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    const text = typeof value === 'string' ? value.trim() : ''
    if (text) params.set(key, text)
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

/** 刊登與申請的真實後端 API（取代 api.ts 的 MockApi）。所有方法都是非同步的。 */
export const listingApi = {
  /** GET /api/listings?q=&category=&type=&status=&location= */
  async list(filters: ListingFilters = {}): Promise<Listing[]> {
    const items = await request<ServerListing[]>('GET', `/api/listings${queryString(filters)}`)
    return items.map(fromServer)
  },

  /** GET /api/listings/{id} */
  async get(id: number): Promise<Listing> {
    return fromServer(await request<ServerListing>('GET', `/api/listings/${id}`))
  },

  /** POST /api/listings：物主一律是目前登入者，不由前端指定 */
  async create(input: ListingInput): Promise<Listing> {
    const { image, ...rest } = input
    return fromServer(
      await request<ServerListing>('POST', '/api/listings', { ...rest, image_url: imageForServer(image) }),
    )
  },

  /** PATCH /api/listings/{id}：只有物主或管理員 */
  async update(id: number, patch: ListingPatch): Promise<Listing> {
    const { image, ...rest } = patch
    const body = image === undefined ? rest : { ...rest, image_url: imageForServer(image) }
    return fromServer(await request<ServerListing>('PATCH', `/api/listings/${id}`, body))
  },

  /**
   * POST /api/uploads：上傳一張圖片（multipart），回傳可放進刊登 image 欄位的網址。
   * 後端會檢查檔案內容是不是 JPG／PNG／GIF／WebP，並限制 5 MB。
   */
  async uploadImage(file: Blob, fileName = 'photo.jpg'): Promise<string> {
    const form = new FormData()
    form.append('file', file, fileName)
    const result = await request<{ image_url: string }>('POST', '/api/uploads', form)
    return result.image_url
  },

  /** DELETE /api/listings/{id}：只有物主或管理員 */
  remove(id: number): Promise<void> {
    return request<void>('DELETE', `/api/listings/${id}`)
  },

  /** GET /api/listings/{id}/requests：只有物主（或管理員）看得到 */
  requestsFor(listingId: number): Promise<ListingRequest[]> {
    return request<ListingRequest[]>('GET', `/api/listings/${listingId}/requests`)
  },

  /** POST /api/listings/{id}/requests */
  createRequest(listingId: number, note: string): Promise<ListingRequest> {
    return request<ListingRequest>('POST', `/api/listings/${listingId}/requests`, { note })
  },

  /** GET /api/me/requests */
  myRequests(): Promise<MyRequest[]> {
    return request<MyRequest[]>('GET', '/api/me/requests')
  },

  /** GET /api/me/received-requests：別人對我的刊登提出的申請（最新的在前面） */
  receivedRequests(): Promise<ReceivedRequest[]> {
    return request<ReceivedRequest[]>('GET', '/api/me/received-requests')
  },

  /** PATCH /api/requests/{id}：只有刊登物主可以接受或拒絕 */
  respond(requestId: number, status: 'accepted' | 'declined'): Promise<ListingRequest> {
    return request<ListingRequest>('PATCH', `/api/requests/${requestId}`, { status })
  },

  /** POST /api/listings/{id}/report：登入的學生檢舉不當刊登（訪客、物主本人不行，同一筆只能檢舉一次） */
  report(listingId: number, reason: string): Promise<{ report_id: number; listing_id: number; reason: string }> {
    return request('POST', `/api/listings/${listingId}/report`, { reason })
  },

  /** GET /api/reports：只有管理員 */
  reports(): Promise<AdminReport[]> {
    return request<AdminReport[]>('GET', '/api/reports')
  },
}
