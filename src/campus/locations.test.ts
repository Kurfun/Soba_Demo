import { describe, expect, it } from 'vitest'
import { LOCATIONS, mapsUrl } from './types'

describe('地點與 Google 地圖連結', () => {
  it('新增了「電資院/LAB」，且排在「其他」之前', () => {
    const list = LOCATIONS as readonly string[]
    expect(list).toContain('電資院/LAB')
    expect(list.indexOf('電資院/LAB')).toBeLessThan(list.indexOf('其他'))
  })

  it('各地點導航到從 Google 地圖分享連結取得的精確座標', () => {
    const dest = (loc: string) => mapsUrl(loc)!.split('destination=')[1]
    expect(mapsUrl('圖書館')!.startsWith('https://www.google.com/maps/dir/?api=1&destination=')).toBe(true)
    expect(dest('警衛室')).toBe('24.945135,121.3731442')
    expect(dest('圖書館')).toBe('24.9434325,121.3702795')
    expect(dest('商學院')).toBe('24.9453258,121.3719599')
    expect(dest('學生餐廳')).toBe('24.9421903,121.3694678')
    expect(dest('電資院/LAB')).toBe('24.942884,121.3705774')
  })

  it('除了「其他」之外，每個地點都有座標；「其他」不是連結', () => {
    for (const loc of LOCATIONS) {
      if (loc === '其他') expect(mapsUrl(loc)).toBeNull()
      else expect(mapsUrl(loc)).not.toBeNull()
    }
  })
})
