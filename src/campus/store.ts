import { reactive } from 'vue'
import { ApiError } from './api'
import { authApi } from './authApi'
import type { PublicUser } from './types'

export type View = 'board' | 'new' | 'detail' | 'notifications' | 'reports'

/**
 * 小型共用狀態：目前登入的使用者、目前畫面、重新整理計數。
 * 登入狀態的唯一來源是後端的 HttpOnly Cookie；前端只在記憶體保存「現在是誰」，
 * 重新整理頁面後由 restoreSession() 向後端的 /api/auth/me 還原。
 */
export const state = reactive({
  userId: null as number | null,
  user: null as PublicUser | null,
  sessionChecked: false,
  view: 'board' as View,
  selectedId: null as number | null,
  version: 0,
  message: '' as string,
  messageKind: 'error' as 'error' | 'ok',
})

function setUser(user: PublicUser | null) {
  state.user = user
  state.userId = user?.user_id ?? null
}

/** 登入成功後呼叫（使用者資料由後端回傳）。 */
export function signIn(user: PublicUser) {
  setUser(user)
  state.sessionChecked = true
}

/** 通知後端清除 Cookie，再清掉前端狀態；即使後端連不上，前端也一定會登出。 */
export async function signOut() {
  try {
    await authApi.logout()
  } catch {
    /* 連不到後端時仍然清掉前端狀態 */
  }
  setUser(null)
  go('board')
}

let restoring: Promise<void> | null = null

/** 第一次進入需要登入的頁面時，向後端確認 Cookie 是否仍有效（只會呼叫一次）。 */
export function restoreSession(): Promise<void> {
  if (state.sessionChecked) return Promise.resolve()
  restoring ??= authApi
    .me()
    .then((user) => setUser(user))
    .catch(() => setUser(null))
    .finally(() => {
      state.sessionChecked = true
    })
  return restoring
}

export function refresh() {
  state.version++
}

export function go(view: View, selectedId: number | null = null) {
  state.view = view
  state.selectedId = selectedId
  state.message = ''
}

export function notify(message: string, kind: 'error' | 'ok' = 'ok') {
  state.message = message
  state.messageKind = kind
}

/**
 * 執行一個 API 動作；失敗時顯示錯誤訊息而不是丟出例外。成功回傳 true。
 * 後端回 401（登入過期或 Cookie 被清掉）時，清除登入狀態，頁面會被導回登入頁。
 */
export async function attempt(action: () => Promise<unknown>, okMessage = ''): Promise<boolean> {
  try {
    await action()
    if (okMessage) notify(okMessage, 'ok')
    refresh()
    return true
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      setUser(null)
      notify('登入已過期，請重新登入', 'error')
    } else {
      notify(e instanceof ApiError ? e.message : '發生未知錯誤', 'error')
    }
    return false
  }
}

export function currentUser() {
  return state.user
}
