import { ApiError } from './api'
import { demoServer } from './demoServer'

/**
 * 後端網址。開發時預設 http://localhost:5136（後端 launchSettings 的 http 埠號）；
 * 部署時請在建置前設定環境變數 VITE_API_BASE，例如 https://soba-api.example.com
 */
export const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:5136'

/**
 * 示範模式（VITE_DEMO=true，用於 GitHub Pages）：不連後端，改用瀏覽器內建的預設資料。
 * 本機開發或部署真實後端時不要設定它。
 */
export const DEMO_MODE: boolean =
  import.meta.env.MODE === 'demo' || import.meta.env.VITE_DEMO === 'true'

function defaultMessage(status: number): string {
  switch (status) {
    case 401:
      return '請先登入'
    case 403:
      return '沒有權限執行此操作'
    case 404:
      return '找不到資料'
    case 429:
      return '操作太頻繁，請稍後再試'
    default:
      return '伺服器發生錯誤，請稍後再試'
  }
}

/**
 * 呼叫後端 API 的共用函式。
 * - credentials: 'include'：讓瀏覽器帶上登入 Cookie（soba.auth）。
 * - 失敗時丟出 ApiError(status, message)，message 取自後端的 { "message": "..." }。
 * - 連不到伺服器時 status 為 0。
 * - body 是 FormData（上傳檔案）時不手動設定 Content-Type，讓瀏覽器自己加上 multipart 的分隔線。
 */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (DEMO_MODE) return demoServer().request<T>(method, path, body as never)

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined || body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, '無法連線到伺服器，請確認後端已啟動')
  }

  if (res.status === 204) return undefined as T

  // 401（被 [Authorize] 擋下）、429 等回應可能沒有內容，所以解析失敗時當作 null
  const data: { message?: string; title?: string } | null = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(res.status, data?.message ?? data?.title ?? defaultMessage(res.status))
  }
  return data as T
}
