import { beforeEach, describe, expect, it } from 'vitest'
import { createDemoServer, type DemoServer } from './demoServer'

let s: DemoServer
const login = (account: string, password: string) => s.request('POST', '/api/auth/login', { account, password })

beforeEach(() => {
  s = createDemoServer()
})

describe('示範版假後端', () => {
  it('需要登入的 API 在未登入時回 401', async () => {
    await expect(s.request('GET', '/api/me/requests')).rejects.toMatchObject({ status: 401 })
  })

  it('預設有刊登，且包含電資院/LAB', async () => {
    const list = await s.request<{ location: string }[]>('GET', '/api/listings')
    expect(list.length).toBeGreaterThan(5)
    expect(list.some((l) => l.location === '電資院/LAB')).toBe(true)
  })

  it('搜尋與篩選可用', async () => {
    const r = await s.request<{ title: string }[]>('GET', '/api/listings?q=%E8%8B%B1%E6%96%87')
    expect(r.map((l) => l.title)).toContain('英文課本')
  })

  it('空白標題被拒絕、新刊登可被讀回', async () => {
    await login('alice', 'alice123')
    const body = { type: 'giveaway', title: '  ', want_book: '', category: '教科書', condition: '', found_place: '', image_url: '', location: '圖書館', location_note: '' }
    await expect(s.request('POST', '/api/listings', body)).rejects.toMatchObject({ status: 422 })
    const made = await s.request<{ listing_id: number }>('POST', '/api/listings', { ...body, title: '新書' })
    const got = await s.request<{ title: string }>('GET', `/api/listings/${made.listing_id}`)
    expect(got.title).toBe('新書')
  })

  it('只有物主可以修改', async () => {
    await login('bob', 'bob123')
    await expect(s.request('PATCH', '/api/listings/1', { title: 'x' })).rejects.toMatchObject({ status: 403 })
  })

  it('我的通知：Alice 同時有送出與收到的申請', async () => {
    await login('alice', 'alice123')
    expect((await s.request<unknown[]>('GET', '/api/me/requests')).length).toBeGreaterThan(0)
    expect((await s.request<unknown[]>('GET', '/api/me/received-requests')).length).toBeGreaterThan(0)
  })

  it('檢舉：一般學生看不到列表、管理員可以', async () => {
    await login('bob', 'bob123')
    await expect(s.request('GET', '/api/reports')).rejects.toMatchObject({ status: 403 })
    await expect(s.request('POST', '/api/listings/1/report', { reason: '' })).rejects.toMatchObject({ status: 422 })
    await login('admin', 'admin123')
    const reports = await s.request<{ reason: string }[]>('GET', '/api/reports')
    expect(reports.length).toBeGreaterThan(0)
  })

  it('訪客不能檢舉；不能檢舉自己的刊登', async () => {
    await s.request('POST', '/api/auth/guest')
    await expect(s.request('POST', '/api/listings/1/report', { reason: '不當' })).rejects.toMatchObject({ status: 403 })
    await login('alice', 'alice123')
    await expect(s.request('POST', '/api/listings/1/report', { reason: '不當' })).rejects.toMatchObject({ status: 409 })
  })

  it('管理員可隱藏刊登，隱藏後一般列表看不到', async () => {
    await login('admin', 'admin123')
    await s.request('PATCH', '/api/listings/2', { is_hidden: true })
    const list = await s.request<{ listing_id: number }[]>('GET', '/api/listings')
    expect(list.some((l) => l.listing_id === 2)).toBe(false)
  })

  it('上傳圖片會回傳 data URL', async () => {
    await login('alice', 'alice123')
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), 'a.png')
    const r = await s.request<{ image_url: string }>('POST', '/api/uploads', form)
    expect(r.image_url.startsWith('data:image/png;base64,')).toBe(true)
  })
})
