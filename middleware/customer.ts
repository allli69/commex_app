/**
 * فضای «درخواست‌های من» مخصوص حساب‌هایی است که نقش مشتری دارند.
 * کارشناسان و مدیران از میز کارشناسی استفاده می‌کنند.
 */
export default defineNuxtRouteMiddleware(() => {
  const { hasCustomerRole, isStaff } = useSession()

  if (!hasCustomerRole.value) {
    return navigateTo(isStaff.value ? '/staff/requests' : '/dashboard')
  }
})
