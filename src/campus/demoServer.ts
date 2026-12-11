import { ApiError, MockApi } from './api'
import type { ListingInput, ListingStatus } from './types'

/**
 * 示範版（GitHub Pages）用的「假後端」。
 * 它在瀏覽器記憶體裡模擬後端的 REST API（網址、欄位、錯誤訊息都與真實後端一致），
 * 所以 authApi / listingApi / store 與所有畫面完全不用改。
 * 資料是預設的種子資料，重新整理頁面就會還原；登入身分存在 sessionStorage。
 */

const SESSION_KEY = 'soba.demo.user'

type Body = Record<string, unknown> | FormData | undefined

function readSession(): number | null {
  try {
    const v = sessionStorage.getItem(SESSION_KEY)
    return v ? Number(v) : null
  } catch {
    return null
  }
}

function writeSession(id: number | null) {
  try {
    if (id === null) sessionStorage.removeItem(SESSION_KEY)
    else sessionStorage.setItem(SESSION_KEY, String(id))
  } catch {
    /* 無痕模式等情況無法使用 sessionStorage 時，重新整理就會登出，其餘功能不受影響 */
  }
}

/** 內建的示範資料：在 MockApi 原有種子之外，補上新功能會用到的範例。 */
function seedDemo(api: MockApi) {
  const base = { want_book: '', condition: '', found_place: '', image: '', location_note: '' }
  const add = (owner: number, input: ListingInput, status: ListingStatus = 'open') => {
    const l = api.createListing(owner, input)
    if (status !== 'open') api.updateListing(owner, l.listing_id, { status })
    return l
  }
  const lab = add(2, {
    ...base,
    type: 'giveaway',
    title: '計算機組織與設計',
    category: '教科書',
    condition: '八成新，書內有少量筆記。',
    location: '電資院/LAB',
    location_note: '一樓信箱旁，請事先留言時間',
  })
  const english = add(1, {
    ...base,
    type: 'giveaway',
    title: '英文課本',
    category: '教科書',
    condition: '大一英文用書，附光碟。',
    location: '警衛室',
    location_note: '',
  })
  const swap = add(2, {
    ...base,
    type: 'swap',
    title: '資料結構',
    want_book: '演算法',
    category: '教科書',
    condition: '良好',
    location: '學生餐廳',
    location_note: '午休時間門口見面',
  })
  // 範例申請：Alice 申請 Bob 的書、Bob 申請 Alice 的書，這樣兩個帳號的「我的通知」都有內容
  api.createRequest(1, lab.listing_id, '我下學期要修，想借來用，謝謝！')
  api.createRequest(2, english.listing_id, '想拿來準備英檢')
  api.createRequest(1, swap.listing_id, '我有演算法導論第四版可以交換')
  // 範例檢舉：讓管理員帳號的「檢舉管理」有內容
  api.createReport(1, 2, '這筆刊登的書況描述和我看到的不太一樣')
}

export interface DemoServer {
  request<T>(method: string, path: string, body?: Body): Promise<T>
}

async function blobToDataUrl(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return `data:${file.type || 'image/jpeg'};base64,${btoa(binary)}`
}

const fromServer = <T extends { image: string }>({ image, ...rest }: T) => ({ ...rest, image_url: image })

export function createDemoServer(): DemoServer {
  const api = new MockApi()
  seedDemo(api)
  let me: number | null = readSession()

  const needUser = () => {
    if (me === null) throw new ApiError(401, '請先登入')
    return me
  }

  async function handle(method: string, rawPath: string, body: Body): Promise<unknown> {
    const [path = '', query = ''] = rawPath.split('?')
    const params = new URLSearchParams(query)
    const json = (body && !(body instanceof FormData) ? body : {}) as Record<string, string>
    let m: RegExpMatchArray | null

    // ---- 登入 ----
    if (method === 'POST' && path === '/api/auth/login') {
      const user = api.login(String(json.account ?? ''), String(json.password ?? ''))
      me = user.user_id
      writeSession(me)
      return user
    }
    if (method === 'POST' && path === '/api/auth/guest') {
      const user = api.guestLogin()
      me = user.user_id
      writeSession(me)
      return user
    }
    if (method === 'POST' && path === '/api/auth/logout') {
      me = null
      writeSession(null)
      return undefined
    }
    if (method === 'GET' && path === '/api/auth/me') {
      const id = needUser()
      const user = api.listUsers().find((u) => u.user_id === id)
      if (!user) throw new ApiError(401, '請先登入')
      return user
    }

    // ---- 上傳 ----
    if (method === 'POST' && path === '/api/uploads') {
      needUser()
      const file = body instanceof FormData ? body.get('file') : null
      if (!(file instanceof Blob)) throw new ApiError(422, '請選擇圖片')
      if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) throw new ApiError(422, '圖片格式不正確')
      if (file.size > 5 * 1024 * 1024) throw new ApiError(422, '圖片檔案過大')
      return { image_url: await blobToDataUrl(file) }
    }

    // ---- 刊登 ----
    if (path === '/api/listings' && method === 'GET') {
      const filters = {
        q: params.get('q') ?? '',
        category: params.get('category') ?? '',
        type: (params.get('type') ?? '') as '',
        status: (params.get('status') ?? '') as '',
        location: params.get('location') ?? '',
      }
      return api.getListings(filters).map(fromServer)
    }
    if (path === '/api/listings' && method === 'POST') {
      const { image_url, ...rest } = json as Record<string, string>
      return fromServer(api.createListing(needUser(), { ...rest, image: image_url ?? '' } as unknown as ListingInput))
    }
    if ((m = path.match(/^\/api\/listings\/(\d+)$/))) {
      const id = Number(m[1])
      if (method === 'GET') return fromServer(api.getListingAs(me, id))
      if (method === 'PATCH') {
        const { image_url, ...rest } = json as Record<string, string>
        const patch = image_url === undefined ? rest : { ...rest, image: image_url }
        return fromServer(api.updateListing(needUser(), id, patch))
      }
      if (method === 'DELETE') {
        api.deleteListing(needUser(), id)
        return undefined
      }
    }

    // ---- 申請 ----
    if ((m = path.match(/^\/api\/listings\/(\d+)\/requests$/))) {
      const id = Number(m[1])
      if (method === 'GET') return api.getRequestsForListing(needUser(), id)
      if (method === 'POST') return api.createRequest(needUser(), id, String(json.note ?? ''))
    }
    if (method === 'GET' && path === '/api/me/requests') return api.getMyRequests(needUser())
    if (method === 'GET' && path === '/api/me/received-requests') return api.getReceivedRequests(needUser())
    if ((m = path.match(/^\/api\/requests\/(\d+)$/)) && method === 'PATCH') {
      const status = json.status
      if (status !== 'accepted' && status !== 'declined') throw new ApiError(422, '狀態不正確')
      return api.respondToRequest(needUser(), Number(m[1]), status)
    }

    // ---- 檢舉 ----
    if ((m = path.match(/^\/api\/listings\/(\d+)\/report$/)) && method === 'POST') {
      return api.createReport(needUser(), Number(m[1]), String(json.reason ?? ''))
    }
    if (method === 'GET' && path === '/api/reports') return api.listReports(needUser())

    throw new ApiError(404, '找不到資料')
  }

  return {
    async request<T>(method: string, path: string, body?: Body): Promise<T> {
      return (await handle(method, path, body)) as T
    },
  }
}

let instance: DemoServer | null = null
/** 第一次用到時才建立（每次重新整理頁面都會回到預設資料）。 */
export function demoServer(): DemoServer {
  return (instance ??= createDemoServer())
}
