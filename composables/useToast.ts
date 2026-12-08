export type ToastTone = 'success' | 'error' | 'info' | 'warning' | 'progress'

export interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  message?: string
}

let sequence = 0

export function useToast() {
  const toasts = useState<ToastItem[]>('commex:toasts', () => [])

  function remove(id: number) {
    toasts.value = toasts.value.filter((item) => item.id !== id)
  }

  function push(tone: ToastTone, title: string, message?: string, timeout = 4200) {
    sequence += 1
    const id = sequence + Date.now()

    toasts.value = [...toasts.value.slice(-3), { id, tone, title, message }]

    if (import.meta.client && timeout > 0) {
      setTimeout(() => remove(id), timeout)
    }

    return id
  }

  return {
    toasts,
    remove,
    success: (title: string, message?: string) => push('success', title, message),
    error: (title: string, message?: string) => push('error', title, message, 5600),
    info: (title: string, message?: string) => push('info', title, message),
    warning: (title: string, message?: string) => push('warning', title, message, 5200),
  }
}
