/**
 * One place that turns "something failed" into a message a person can act on.
 *
 * Every failure has a stable code (e.g. GRP-033). The code is shown in the UI and written to the
 * console with context, so a screenshot from a user is enough to find the cause.
 */

export interface ErrorInfo {
  title: string
  message: string
  /** a retry has a realistic chance of working */
  retry?: boolean
}

const CATALOG: Record<string, ErrorInfo> = {
  // network / infrastructure
  'NET-001': { title: 'You seem to be offline', message: 'We couldn’t reach the server. Check your connection and try again.', retry: true },
  'NET-002': { title: 'That took too long', message: 'The server is slow right now. Give it a moment and try again.', retry: true },
  'CFG-001': { title: 'Cake sharing isn’t switched on', message: 'This site isn’t connected to its cake database yet, so group cakes and shareable links are unavailable. Solo cakes still work.' },

  // links
  'LNK-001': { title: 'That link looks incomplete', message: 'It may have been cut off when it was shared. Ask the sender to send the full link again.' },
  'LNK-002': { title: 'We can’t find that cake', message: 'The link may be mistyped, or the cake was removed.' },

  // group / shared cakes
  'GRP-001': { title: 'Cake sharing isn’t switched on', message: 'This site isn’t connected to its cake database yet, so group cakes and shareable links are unavailable. Solo cakes still work.' },
  'GRP-010': { title: 'Couldn’t create the group cake', message: 'Something went wrong while creating it. Nothing was saved, so you can try again.', retry: true },
  'GRP-011': { title: 'Choose a different PIN', message: 'The creator PIN needs to be 4 to 32 characters.' },
  'GRP-012': { title: 'That title is too long', message: 'Keep the cake title to 60 characters or fewer.' },
  'GRP-013': { title: 'That design couldn’t be saved', message: 'Try simplifying the design and create the cake again.' },
  'GRP-020': { title: 'Couldn’t load this cake', message: 'The cake didn’t load. It’s probably a temporary hiccup.', retry: true },
  'GRP-030': { title: 'Couldn’t add your topper', message: 'Your achievement wasn’t saved. Your text and photo are still here, so try again.', retry: true },
  'GRP-031': { title: 'Your photo didn’t upload', message: 'The photo couldn’t be uploaded. Check your connection and try again, or choose a smaller photo.', retry: true },
  'GRP-032': { title: 'This cake no longer exists', message: 'It may have been removed. Ask the creator for a new link.' },
  'GRP-033': { title: 'This cake is full', message: 'A cake holds up to 40 toppers and this one has reached the limit. Ask the creator to start a new cake.' },
  'GRP-034': { title: 'Unknown shape', message: 'Pick one of the shapes in the list and try again.' },
  'GRP-035': { title: 'Unsupported colour', message: 'Pick a colour from the swatches or the colour picker.' },
  'GRP-036': { title: 'That text is too long', message: 'Achievements can be up to 160 characters and names up to 40.' },
  'GRP-037': { title: 'Add something first', message: 'A topper needs some text, a photo, or both.' },
  'GRP-038': { title: 'That photo couldn’t be attached', message: 'Remove the photo, add it again, and retry.', retry: true },
  'GRP-040': { title: 'Couldn’t check the PIN', message: 'We couldn’t verify the PIN just now. Try again in a moment.', retry: true },
  'GRP-050': { title: 'Couldn’t remove that topper', message: 'It wasn’t removed. Try again.', retry: true },
  'GRP-051': { title: 'That PIN doesn’t match', message: 'Only the cake’s creator can remove toppers. Re-enter the PIN you chose when you created it.' },
  'GRP-060': { title: 'Couldn’t move that topper', message: 'The new position wasn’t saved. Try dragging it again.', retry: true },
  'GRP-061': { title: 'That PIN doesn’t match', message: 'Only the cake’s creator can rearrange toppers. Unlock creator mode again.' },

  // sharing a solo cake
  'PUB-001': { title: 'Couldn’t create the shareable link', message: 'Publishing your cake didn’t finish, so the link isn’t ready. Your cake on this device is untouched. Try again.', retry: true },

  // photos, export, share, storage
  'IMG-001': { title: 'That file isn’t a picture', message: 'Choose a JPG, PNG, WebP or HEIC photo.' },
  'IMG-002': { title: 'We couldn’t read that photo', message: 'Try a different photo, or take a screenshot of it and use that.' },
  'IMG-003': { title: 'Couldn’t prepare that photo', message: 'Try a smaller photo.' },
  'EXP-001': { title: 'Couldn’t create the image', message: 'Building the picture failed. Removing a very large photo and trying again usually fixes it.', retry: true },
  'SHR-001': { title: 'Sharing didn’t work', message: 'Your device couldn’t open the share sheet. Use “Save image” and post it from your gallery instead.' },
  'STO-001': { title: 'Couldn’t autosave', message: 'Your browser’s storage is full or blocked, so changes may be lost if you leave. Save your image now.' },

  // app
  'APP-001': { title: 'Something broke on our side', message: 'The page hit an unexpected problem. Reloading usually fixes it, and your cake is saved on this device.', retry: true },
  'APP-002': { title: 'Something went wrong', message: 'An unexpected problem stopped that from working. Try again.', retry: true },
}

const GENERIC: ErrorInfo = { title: 'Something went wrong', message: 'An unexpected problem stopped that from working. Try again.', retry: true }

const CODE_RE = /^([A-Z]{3}-\d{3})\b[:\s-]*(.*)$/s
const NETWORK_RE = /failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet|offline/i
const TIMEOUT_RE = /timed? ?out|timeout|aborted/i

export class AppError extends Error {
  readonly code: string
  /** code of the operation that failed when a network error replaced it (for logs) */
  readonly origin?: string
  readonly title: string
  readonly userMessage: string
  readonly retryable: boolean
  readonly technical: string
  readonly at = new Date().toISOString()

  constructor(code: string, technical = '', origin?: string) {
    const info = CATALOG[code] ?? GENERIC
    super(`${code}: ${info.title}`)
    this.name = 'AppError'
    this.code = code
    this.origin = origin
    this.title = info.title
    this.userMessage = info.message
    this.retryable = !!info.retry
    this.technical = technical
  }

  /** text a person can paste into a bug report: no secrets, no personal data */
  report(): string {
    return [
      `Year Cake error ${this.code}${this.origin ? ` (during ${this.origin})` : ''}`,
      `When: ${this.at}`,
      `Page: ${location.pathname.replace(/\/[a-z0-9]{8,}$/i, '/<id>')}`,
      this.technical ? `Detail: ${this.technical.slice(0, 300)}` : '',
    ].filter(Boolean).join('\n')
  }
}

/** Normalises anything thrown (Error, Supabase error object, string) into an AppError and logs it once. */
export function toAppError(e: unknown, fallback = 'APP-002'): AppError {
  if (e instanceof AppError) return e

  const raw =
    typeof e === 'string' ? e : e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : ''
  const m = CODE_RE.exec(raw.trim())
  const codeFromMessage = m && CATALOG[m[1]] ? m[1] : null
  const detail = (m ? m[2] : raw).trim()

  let err: AppError
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    err = new AppError('NET-001', raw, codeFromMessage ?? fallback)
  } else if (NETWORK_RE.test(raw)) {
    err = new AppError('NET-001', raw, codeFromMessage ?? fallback)
  } else if ((e as { name?: string })?.name === 'AbortError' || TIMEOUT_RE.test(raw)) {
    err = new AppError('NET-002', raw, codeFromMessage ?? fallback)
  } else {
    err = new AppError(codeFromMessage ?? fallback, detail)
  }
  console.error(`[${err.code}]${err.origin ? ` during ${err.origin}` : ''}`, { technical: err.technical, at: err.at, page: location.pathname })
  return err
}

/** A link that cannot possibly be a cake id (cut off, wrong characters) is rejected without a network call. */
export function normaliseSlug(raw: string | undefined): string | null {
  const s = (raw ?? '').trim().toLowerCase()
  return /^[a-z0-9]{8,32}$/.test(s) ? s : null
}
