const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

export function useFormat() {
  const toFa = (value: string | number | null | undefined): string => {
    if (value === null || value === undefined) return ''
    return String(value).replace(/[0-9]/g, (digit) => faDigits[Number(digit)]!)
  }

  const toLatin = (value: string): string =>
    value
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))

  const group = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  const faNum = (value: number | string | null | undefined, fraction = 0): string => {
    if (value === null || value === undefined || value === '') return '—'
    const number = Number(value)
    if (!Number.isFinite(number)) return '—'
    return toFa(number.toLocaleString('en-US', { maximumFractionDigits: fraction }))
  }

  const formatAmount = (value: string | number | null | undefined, maxFraction = 6): string => {
    if (value === null || value === undefined || value === '') return '—'

    const raw = String(value).trim()
    if (!/^-?\d+(\.\d+)?$/.test(raw)) return toFa(raw)

    const negative = raw.startsWith('-')
    const clean = negative ? raw.slice(1) : raw
    const [intPart = '0', fractionPart = ''] = clean.split('.')
    const trimmedFraction = fractionPart.replace(/0+$/, '').slice(0, maxFraction)
    const fraction = trimmedFraction ? `.${trimmedFraction}` : ''

    return `${negative ? '−' : ''}${toFa(group(intPart))}${toFa(fraction)}`
  }

  const formatRate = (value: string | number | null | undefined): string => {
    if (value === null || value === undefined || value === '') return '—'
    return formatAmount(value, 4)
  }

  const formatDate = (value: string | null | undefined): string => {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Tehran',
    }).format(date)
  }

  const formatDateTime = (value: string | null | undefined): string => {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Tehran',
    }).format(date)
  }

  const timeAgo = (value: string | null | undefined): string => {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'
    const seconds = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000))
    if (seconds < 60) return 'لحظه‌ای پیش'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${toFa(minutes)} دقیقه پیش`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${toFa(hours)} ساعت پیش`
    const days = Math.floor(hours / 24)
    if (days < 30) return `${toFa(days)} روز پیش`
    return formatDate(value)
  }

  const statusMeta = (status: string | null | undefined) => {
    switch (status) {
      case 'pending':
        return { label: 'در انتظار بررسی', tone: 'warn', icon: 'clock' as const }
      case 'approved':
        return { label: 'تأییدشده', tone: 'ok', icon: 'check' as const }
      case 'rejected':
        return { label: 'ردشده', tone: 'bad', icon: 'close' as const }
      case 'closed':
        return { label: 'بسته‌شده', tone: 'mute', icon: 'lock' as const }
      default:
        return { label: status || 'نامشخص', tone: 'mute', icon: 'clock' as const }
    }
  }

  const typeMeta = (type: string | null | undefined) => {
    switch (type) {
      case 'supply':
        return { label: 'عرضه', tone: 'sell', icon: 'arrow-up' as const }
      case 'demand':
        return { label: 'تقاضا', tone: 'buy', icon: 'arrow-down' as const }
      default:
        return { label: type || '—', tone: 'mute', icon: 'exchange' as const }
    }
  }

  const roleLabel = (role: string): string => {
    switch (role) {
      case 'super_admin':
        return 'مدیر ارشد'
      case 'expert':
        return 'کارشناس'
      case 'customer':
        return 'مشتری'
      default:
        return role
    }
  }

  return {
    toFa,
    toLatin,
    faNum,
    formatAmount,
    formatRate,
    formatDate,
    formatDateTime,
    timeAgo,
    statusMeta,
    typeMeta,
    roleLabel,
  }
}
