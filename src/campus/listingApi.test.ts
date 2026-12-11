import { afterEach, describe, expect, it, vi } from 'vitest'
import { authApi } from './authApi'
import { API_BASE } from './http'
import { imageSrc, listingApi } from './listingApi'
import type { ListingInput } from './types'

/** 假的 fetch：記下收到的請求，回傳指定的 JSON。 */
function mockFetch(body: unknown, status = 200) {
  const fn = vi.fn(async (_url: string, _init?: RequestInit) => {
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

const serverListing = {
  listing_id: 1,
  owner_id: 1,
  owner_name: 'Alice',
  type: 'lost_found',
  title: '拾獲：學生證',
  want_book: '',
  category: '證件/錢包',
  condition: '',
  found_place: '學生餐廳',
  image_url: '/uploads/seed-student-id.png',
  location: '警衛室',
  location_note: '',
  status: 'resolved',
  is_hidden: false,
  created_at: '2026-11-14T07:41:54Z',
}

afterEach(() => vi.unstubAllGlobals())

describe('image URLs', () => {
  it('uploaded images are shown from the backend address', () => {
    expect(imageSrc('/uploads/a.jpg')).toBe(`${API_BASE}/uploads/a.jpg`)
  })

  it('external images and empty values are left alone', () => {
    expect(imageSrc('https://example.com/a.jpg')).toBe('https://example.com/a.jpg')
    expect(imageSrc('')).toBe('')
  })

  it('list() maps image_url to an absolute image address', async () => {
    mockFetch([serverListing])
    const [item] = await listingApi.list()
    expect(item?.image).toBe(`${API_BASE}/uploads/seed-student-id.png`)
  })

  it('create() sends the relative upload path back to the server', async () => {
    const fetchMock = mockFetch(serverListing)
    const input: ListingInput = {
      type: 'giveaway',
      title: '書',
      want_book: '',
      category: '教科書',
      condition: '',
      found_place: '',
      image: `${API_BASE}/uploads/abc.jpg`,
      location: '圖書館',
      location_note: '',
    }
    await listingApi.create(input)
    const sent = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))
    expect(sent.image_url).toBe('/uploads/abc.jpg')
    expect(sent.image).toBeUndefined()
  })

  it('update() can clear the image with an empty string, and leaves it out when not given', async () => {
    const fetchMock = mockFetch(serverListing)
    await listingApi.update(1, { image: '' })
    await listingApi.update(1, { title: '只改標題' })
    const first = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))
    const second = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))
    expect(first).toEqual({ image_url: '' })
    expect(second).toEqual({ title: '只改標題' })
  })
})

describe('uploadImage', () => {
  it('posts multipart form data with a "file" field and no JSON content type', async () => {
    const fetchMock = mockFetch({ image_url: '/uploads/new.jpg' }, 201)
    const url = await listingApi.uploadImage(new Blob(['x'], { type: 'image/jpeg' }))

    expect(url).toBe('/uploads/new.jpg')
    const [path, init] = fetchMock.mock.calls[0] ?? []
    expect(path).toBe(`${API_BASE}/api/uploads`)
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('include')
    expect(init?.body).toBeInstanceOf(FormData)
    expect((init?.body as FormData | undefined)?.get('file')).toBeInstanceOf(Blob)
    expect(init?.headers).toBeUndefined() // 讓瀏覽器自己加上 multipart 的 boundary
  })

  it('shows the server message when the upload is rejected', async () => {
    mockFetch({ message: '圖片不可超過 5 MB' }, 422)
    await expect(listingApi.uploadImage(new Blob(['x']))).rejects.toMatchObject({
      status: 422,
      message: '圖片不可超過 5 MB',
    })
  })
})

describe('guest login', () => {
  it('posts to /api/auth/guest with the cookie', async () => {
    const fetchMock = mockFetch({ user_id: 9, display_name: '訪客 1', role: 'guest' })
    const user = await authApi.guest()

    expect(user.role).toBe('guest')
    const [path, init] = fetchMock.mock.calls[0] ?? []
    expect(path).toBe(`${API_BASE}/api/auth/guest`)
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('include')
  })
})

describe('reports', () => {
  it('report() posts the reason to /api/listings/{id}/report', async () => {
    const fetchMock = mockFetch({ report_id: 1, listing_id: 7, reason: '內容不實' }, 201)
    await listingApi.report(7, '內容不實')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toContain('/api/listings/7/report')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({ reason: '內容不實' })
  })

  it('reports() reads the admin list from /api/reports', async () => {
    const fetchMock = mockFetch([])
    expect(await listingApi.reports()).toEqual([])
    expect(String(fetchMock.mock.calls[0]![0])).toContain('/api/reports')
  })
})

describe('notifications', () => {
  it('receivedRequests() reads /api/me/received-requests', async () => {
    const fetchMock = mockFetch([{ request_id: 1, listing_id: 7, listing_title: '書', requester_id: 2, requester_name: 'Bob', note: '', status: 'pending', created_at: '2026-12-10T00:00:00Z' }])
    const items = await listingApi.receivedRequests()
    expect(items[0]?.listing_title).toBe('書')
    expect(String(fetchMock.mock.calls[0]![0])).toContain('/api/me/received-requests')
  })
})

