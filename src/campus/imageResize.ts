import { IMAGE_MAX_DIM, IMAGE_MAX_FILE } from './types'

/** 後端接受的圖片大小上限（與後端 UploadStore.MaxBytes 一致）。 */
const UPLOAD_MAX_BYTES = 5 * 1024 * 1024

/**
 * 把使用者選的圖片檢查並縮小（最長邊 IMAGE_MAX_DIM），轉成 JPEG，回傳要上傳的檔案。
 * 先縮小再上傳，可以省流量，也讓檔案遠低於後端的 5 MB 上限。
 * 失敗時丟出 Error，message 是要顯示給使用者的中文說明。
 */
export async function shrinkImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('請選擇圖片檔（JPG、PNG、GIF、WebP）')
  if (file.size > IMAGE_MAX_FILE) throw new Error('圖片不可超過 8 MB')

  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('無法讀取圖片'))
      el.src = url
    })

    const scale = Math.min(1, IMAGE_MAX_DIM / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('無法處理圖片')
    ctx.fillStyle = '#fff' // 透明背景（PNG、GIF）轉成 JPEG 時填白色
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob) throw new Error('無法處理圖片')
    if (blob.size > UPLOAD_MAX_BYTES) throw new Error('圖片不可超過 5 MB')
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}
