import { request } from './http'
import type { PublicUser } from './types'

/** 登入相關的後端 API。 */
export const authApi = {
  /** POST /api/auth/login：成功後後端會設定 HttpOnly Cookie */
  login: (account: string, password: string) =>
    request<PublicUser>('POST', '/api/auth/login', { account: account.trim(), password }),

  /** POST /api/auth/guest：訪客登入，每次都會建立一個全新的訪客身分 */
  guest: () => request<PublicUser>('POST', '/api/auth/guest'),

  /** POST /api/auth/logout */
  logout: () => request<void>('POST', '/api/auth/logout'),

  /** GET /api/auth/me：重新整理頁面後用來還原登入狀態；未登入會丟出 401 */
  me: () => request<PublicUser>('GET', '/api/auth/me'),
}
