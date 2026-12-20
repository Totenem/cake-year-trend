import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import type { Design, ShapeId, Topper } from '../types'
import { uid } from './color'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Base URL used in links people share. Set VITE_PUBLIC_URL so links made on localhost still point at the live site. */
export const publicOrigin = (): string =>
  ((import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/+$/, '') || location.origin)

export const groupEnabled = !!(url && key)
const sb: SupabaseClient | null = groupEnabled ? createClient(url!, key!, { auth: { persistSession: false } }) : null
const BUCKET = 'topper-images'

function client(): SupabaseClient {
  if (!sb) throw new Error('GRP-001: Group cakes are not configured (missing Supabase env vars).')
  return sb
}

function fail(code: string, e: { message?: string } | null): never {
  console.error(code, e)
  const m = e?.message ?? 'unknown error'
  // Postgres RPC errors raised by our functions look like "CODE: message"
  throw new Error(/^[A-Z]{3}-\d{3}/.test(m) ? m : `${code}: ${m}`)
}

interface Row {
  id: string
  author: string
  shape: ShapeId
  color: string
  stick: string
  text: string
  image_path: string | null
  x: number
  y: number
}

export interface GroupCake {
  title: string
  design: Design
  toppers: Topper[]
}

const publicUrl = (path: string) => client().storage.from(BUCKET).getPublicUrl(path).data.publicUrl

const toTopper = (r: Row): Topper => ({
  id: r.id,
  author: r.author,
  shape: r.shape,
  color: r.color,
  stick: r.stick,
  text: r.text,
  image: r.image_path ? publicUrl(r.image_path) : null,
  x: r.x,
  y: r.y,
})

export async function createCake(title: string, design: Design, pin: string): Promise<string> {
  const { data, error } = await client().rpc('create_cake', { p_title: title, p_design: design, p_pin: pin })
  if (error) fail('GRP-010', error)
  return data as string
}

export async function getCake(slug: string): Promise<GroupCake | null> {
  const { data, error } = await client().rpc('get_cake', { p_slug: slug })
  if (error) fail('GRP-020', error)
  if (!data) return null
  const d = data as { title: string; design: Design; toppers: Row[] }
  return { title: d.title, design: d.design, toppers: d.toppers.map(toTopper) }
}

export async function addTopper(
  slug: string,
  t: { author: string; shape: ShapeId; color: string; stick: string; text: string; x: number; y: number },
  photo: Blob | null,
): Promise<void> {
  let path: string | null = null
  if (photo) {
    path = `${slug}/${uid()}.jpg`
    const { error } = await client().storage.from(BUCKET).upload(path, photo, { contentType: 'image/jpeg' })
    if (error) fail('GRP-031', error)
  }
  const { error } = await client().rpc('add_topper', {
    p_slug: slug,
    p_author: t.author,
    p_shape: t.shape,
    p_color: t.color,
    p_stick: t.stick,
    p_text: t.text,
    p_image_path: path,
    p_x: t.x,
    p_y: t.y,
  })
  if (error) fail('GRP-030', error)
}

export async function checkPin(slug: string, pin: string): Promise<boolean> {
  const { data, error } = await client().rpc('check_pin', { p_slug: slug, p_pin: pin })
  if (error) fail('GRP-040', error)
  return data === true
}

export async function deleteTopper(slug: string, pin: string, id: string) {
  const { error } = await client().rpc('delete_topper', { p_slug: slug, p_pin: pin, p_id: id })
  if (error) fail('GRP-050', error)
}

export async function moveTopper(slug: string, pin: string, id: string, x: number, y: number) {
  const { error } = await client().rpc('move_topper', { p_slug: slug, p_pin: pin, p_id: id, p_x: x, p_y: y })
  if (error) fail('GRP-060', error)
}

/** Live "something changed" pings between people viewing the same cake. */
export function subscribeCake(slug: string, onChange: () => void): { notify: () => void; close: () => void } {
  if (!sb) return { notify() {}, close() {} }
  const ch: RealtimeChannel = sb
    .channel(`cake:${slug}`)
    .on('broadcast', { event: 'refresh' }, onChange)
    .subscribe()
  return {
    notify: () => void ch.send({ type: 'broadcast', event: 'refresh', payload: {} }),
    close: () => void sb.removeChannel(ch),
  }
}

/**
 * Publishes a solo cake as a read-only snapshot and returns its slug.
 * Uses the same RPCs as group cakes with a random throw-away PIN, so the link is view-only
 * as long as only the /v/ link is shared.
 */
export async function publishSolo(
  design: Design,
  toppers: Topper[],
  onProgress?: (done: number, total: number) => void,
): Promise<string> {
  const pin = uid().replace(/-/g, '').slice(0, 16)
  const slug = await createCake(design.title.trim() || 'My cake', design, pin)
  for (let i = 0; i < toppers.length; i++) {
    const t = toppers[i]
    let blob: Blob | null = null
    if (t.image?.startsWith('data:')) blob = await (await fetch(t.image)).blob()
    await addTopper(slug, { author: t.author ?? '', shape: t.shape, color: t.color, stick: t.stick, text: t.text, x: t.x, y: t.y }, blob)
    onProgress?.(i + 1, toppers.length)
  }
  return slug
}
