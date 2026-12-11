export function useSession() {
  const { user } = useAuth()

  const roleKeys = computed(() => user.value?.roleKeys ?? [])
  const isAdmin = computed(() => roleKeys.value.includes('super_admin'))
  const isStaff = computed(() => isAdmin.value || roleKeys.value.includes('expert'))
  const hasCustomerRole = computed(() => roleKeys.value.includes('customer'))
  const isCustomer = computed(() => !isStaff.value)
  const displayName = computed(() => {
    if (!user.value) return 'کاربر نووکس'
    return user.value.name || user.value.firstName || user.value.phone || 'کاربر نووکس'
  })
  const initials = computed(() => {
    const name = user.value?.name?.trim()
    if (name && name !== 'کاربر نووکس') {
      const parts = name.split(/\s+/).filter(Boolean)
      return parts.slice(0, 2).map((part) => part.charAt(0)).join('')
    }
    return 'ک'
  })
  const roleTitles = computed(() => (user.value?.roles?.length ? user.value.roles : ['مشتری']))
  const primaryRole = computed(() => {
    if (isAdmin.value) return 'super_admin'
    if (roleKeys.value.includes('expert')) return 'expert'
    return 'customer'
  })

  return { user, roleKeys, isAdmin, isStaff, hasCustomerRole, isCustomer, displayName, initials, roleTitles, primaryRole }
}
