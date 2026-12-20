import { toPng } from 'html-to-image'
import { sceneH, SCENE_W } from '../components/CakeScene'
import type { Format } from '../types'

/** Downscale + compress a user photo. Returns a JPEG blob and data URL. */
export async function resizeImage(file: File, max = 720): Promise<{ blob: Blob; dataUrl: string }> {
  if (!file.type.startsWith('image/')) throw new Error('IMG-001: That file is not an image.')
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('IMG-002: Could not read that image. Try a JPG or PNG.')
  }
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('IMG-003: Could not compress image.'))), 'image/jpeg', 0.82),
  )
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
  return { blob, dataUrl }
}

/** Render the (unscaled) scene node to a 3x PNG: 1080x1350 (post) or 1080x1920 (story). */
export async function renderScenePng(node: HTMLElement, format: Format): Promise<Blob> {
  const opts = { pixelRatio: 3, width: SCENE_W, height: sceneH(format), cacheBust: false }
  try {
    await toPng(node, opts) // warm-up so images/fonts are inlined
    const url = await toPng(node, opts)
    return await (await fetch(url)).blob()
  } catch (e) {
    console.error('EXP-001 export failed', e)
    throw new Error('EXP-001: Could not create the image. Try removing a photo and retry.')
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export async function shareFile(blob: Blob, filename: string, title: string): Promise<'shared' | 'unsupported' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' })
  if (!navigator.canShare?.({ files: [file] })) return 'unsupported'
  try {
    await navigator.share({ files: [file], title })
    return 'shared'
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled'
    throw e
  }
}
