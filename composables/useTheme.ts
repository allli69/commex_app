export type ThemeMode = 'auto' | 'day' | 'night'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'commex_theme'

let mediaBound = false

function systemPrefersLight() {
  if (!import.meta.client) return false
  return window.matchMedia('(prefers-color-scheme: light)').matches
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'day') return 'light'
  if (mode === 'night') return 'dark'
  return systemPrefersLight() ? 'light' : 'dark'
}

export function useTheme() {
  const mode = useState<ThemeMode>('theme:mode', () => 'auto')
  const resolved = useState<ResolvedTheme>('theme:resolved', () => 'dark')

  function paint() {
    if (!import.meta.client) return

    resolved.value = resolveTheme(mode.value)
    const root = document.documentElement
    root.dataset.theme = resolved.value
    root.style.colorScheme = resolved.value

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = resolved.value === 'light' ? '#eef4fb' : '#050b1c'
  }

  function setMode(next: ThemeMode, persist = true) {
    mode.value = next

    if (import.meta.client && persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // ذخیره‌سازی محلی در حالت‌های محدود اختیاری است.
      }
    }

    paint()
  }

  function init() {
    if (!import.meta.client) return

    if (!mediaBound) {
      mediaBound = true
      const media = window.matchMedia('(prefers-color-scheme: light)')
      media.addEventListener('change', () => {
        if (mode.value === 'auto') paint()
      })
    }

    let stored: ThemeMode | null = null
    try {
      const value = localStorage.getItem(STORAGE_KEY)
      if (value === 'auto' || value === 'day' || value === 'night') stored = value
    } catch {
      // ignore
    }

    if (stored) mode.value = stored
    paint()
  }

  return { mode, resolved, setMode, init, paint }
}
