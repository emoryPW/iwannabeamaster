import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Result } from '@shared/result'
import { useToast } from '@renderer/ui'

export type Run = <T>(call: Promise<Result<T>>) => Promise<{ value: T } | null>

/** Runs a channel call: failures toast the error text and give null, success gives the value. */
export function useChannel(): Run {
  const { t } = useTranslation('errors')
  const toast = useToast()
  const toastRef = useRef(toast)
  const tRef = useRef(t)
  useEffect(() => {
    toastRef.current = toast
    tRef.current = t
  })
  return useCallback(async <T>(call: Promise<Result<T>>): Promise<{ value: T } | null> => {
    const r = await call
    if (r.ok) return { value: r.value }
    toastRef.current.show({
      tone: 'error',
      message: tRef.current(`errors.${r.code}`, { ...r.detail, defaultValue: r.code })
    })
    return null
  }, [])
}
