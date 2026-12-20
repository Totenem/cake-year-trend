import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import { AppError, normaliseSlug, toAppError } from './errors'
import { getCake, groupEnabled, subscribeCake, type GroupCake } from './groupApi'

/**
 * Loading a shared cake is a small state machine. Every transition is explicit:
 *
 *   loading --found--------> ready
 *   loading --no such cake-> missing   (LNK-001 bad link, LNK-002 not found)
 *   loading --failure------> error     (retryable when the cause is transient)
 *   ready   --refresh fails> ready + stale   (keep showing the last good copy)
 *   ready   --cake gone-----> missing
 */
export type CakeState =
  | { status: 'loading' }
  | { status: 'ready'; cake: GroupCake; stale: AppError | null }
  | { status: 'missing'; error: AppError }
  | { status: 'error'; error: AppError }

const initial = (slug: string | null): CakeState => {
  if (!groupEnabled) return { status: 'error', error: new AppError('CFG-001') }
  if (!slug) return { status: 'missing', error: new AppError('LNK-001') }
  return { status: 'loading' }
}

export function useCake(rawSlug: string | undefined, paused?: MutableRefObject<boolean>) {
  const slug = normaliseSlug(rawSlug)
  const [state, setState] = useState<CakeState>(() => initial(slug))
  const sub = useRef<ReturnType<typeof subscribeCake> | null>(null)
  const req = useRef(0)

  const load = useCallback(async () => {
    if (!slug || paused?.current) return
    const mine = ++req.current
    try {
      const cake = await getCake(slug)
      if (mine !== req.current) return // a newer request superseded this one
      setState(cake ? { status: 'ready', cake, stale: null } : { status: 'missing', error: new AppError('LNK-002') })
    } catch (e) {
      if (mine !== req.current) return
      const error = toAppError(e, 'GRP-020')
      setState((s) => (s.status === 'ready' ? { ...s, stale: error } : { status: 'error', error }))
    }
  }, [slug, paused])

  useEffect(() => {
    setState(initial(slug))
    if (!groupEnabled || !slug) return
    load()
    const s = subscribeCake(slug, load)
    sub.current = s
    const poll = setInterval(load, 20000)
    const online = () => load()
    window.addEventListener('online', online)
    return () => {
      req.current++
      clearInterval(poll)
      window.removeEventListener('online', online)
      s.close()
      sub.current = null
    }
  }, [slug, load])

  const reload = useCallback((): Promise<void> => {
    setState((s) => (s.status === 'ready' ? s : initial(slug)))
    return load()
  }, [slug, load])

  const mutate = useCallback((fn: (c: GroupCake) => GroupCake) => {
    setState((s) => (s.status === 'ready' ? { ...s, cake: fn(s.cake) } : s))
  }, [])

  return { slug, state, reload, mutate, notify: () => sub.current?.notify() }
}
