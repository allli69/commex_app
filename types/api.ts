export interface ApiEnvelope<T = unknown> {
  success: boolean
  message?: string
  data: T
  errors?: Record<string, string[] | string> | null
}

export interface PaginationLink {
  url: string | null
  label: string
  page: number | null
  active: boolean
}

export interface PaginationMeta {
  current_page: number
  from: number | null
  last_page: number
  links: PaginationLink[]
  path?: string
  per_page: number
  to: number | null
  total: number
}

export interface Paginated<T> {
  items: T[]
  meta: PaginationMeta
  links?: Record<string, string | null>
}

export interface Permission {
  id: number
  name: string
  title: string
}

export interface Role {
  id: number
  name: string
  title: string
  permissions?: Permission[]
  users_count?: number
  created_at?: string
  updated_at?: string
}

export interface UserRole {
  id: number
  name: string
  title: string
  created_at?: string
  updated_at?: string
}

export interface User {
  id: number
  first_name: string | null
  last_name: string | null
  company_name: string | null
  display_mode: 'auto' | 'day' | 'night' | string
  profile_completed: boolean
  is_active: boolean
  national_code: string | null
  mobile: string
  mobile_verified_at: string | null
  avatar: string | null
  birth_date: string | null
  roles: UserRole[]
  created_at: string
  updated_at: string
}

export interface CurrencyImage {
  id?: number
  url?: string
  path?: string
}

export interface Currency {
  id: number
  code: string
  name: string
  image_id: number | null
  image: string | CurrencyImage | null
  is_active: boolean
  sort_order: number
  created_at?: string
  updated_at?: string
}

export type RequestType = 'supply' | 'demand' | string
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'closed' | string

export interface RequestCustomer {
  id: number
  name: string | null
  company_name: string | null
  mobile: string
}

export interface RequestReviewer {
  id?: number
  name: string | null
}

export interface StatusHistory {
  id: number
  from_status: RequestStatus | null
  from_status_label: string | null
  to_status: RequestStatus
  to_status_label: string
  changed_by: { id?: number; name: string | null } | null
  changed_at: string
  description: string | null
  rate?: string | null
  rejection_reason?: string | null
}

export interface CurrencyRequest {
  id: number
  tracking_code: string
  type: RequestType
  type_label: string
  currency_id: number
  currency: Currency
  amount: string
  commitment_accepted_at: string | null
  description: string | null
  status: RequestStatus
  status_label: string
  rate: string | null
  rejection_reason: string | null
  reviewed_at: string | null
  reviewer_name?: string | null
  reviewer?: RequestReviewer | null
  customer?: RequestCustomer
  status_history?: StatusHistory[]
  created_at: string
  updated_at: string
}

export interface CustomerDashboard {
  pending_count: number
  pending_requests: CurrencyRequest[]
  latest_requests: CurrencyRequest[]
}

export interface StaffDashboard {
  status_counts: {
    pending?: number
    approved?: number
    rejected?: number
    closed?: number
    [key: string]: number | undefined
  }
}

export interface UploadFile {
  id: number
  uuid: string
  type: string
  path: string
  url: string
  original_name: string
  mime_type: string
  size: number
  created_by?: number
  created_at?: string
  updated_at?: string
}

export interface SmartFilters {
  filters?: Array<{ field: string; operator: string; value: unknown }>
  or_filters?: Array<{ field: string; operator: string; value: unknown }>
  search?: string
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>
  date_from?: string
  date_to?: string
  per_page?: number
  page?: number
}

export interface AuthUser {
  id: number | string | null
  name: string
  firstName: string
  lastName: string
  companyName: string
  phone: string
  roles: string[]
  roleKeys: string[]
  avatar: string | null
  profileCompleted: boolean
  displayMode: string
  isActive: boolean
}
