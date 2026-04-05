import axios from "axios"

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/, "")
const FUNCTIONS_BASE = `${SUPABASE_URL}/functions/v1`

const api = axios.create({ baseURL: FUNCTIONS_BASE })

/* Attach saved JWT to every request */
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("admin_token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/* Auto-logout on 401 */
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      sessionStorage.removeItem("admin_token")
      window.location.href = "/login"
    }
    return Promise.reject(err)
  }
)

/* ---------- Auth ---------- */
export const adminLogin = (username: string, password: string) =>
  api.post<{ success: boolean }>("/admin-login", { username, password })

export const adminVerifyOtp = (otp: string) =>
  api.post<{ token: string; expires_at: string }>("/admin-verify-otp", { otp })

/* ---------- Applications ---------- */
export interface ApplicationSummary {
  id: number
  status: string
  full_name: string
  email: string
  candidate_phone: string | null
  college: string | null
  course: string | null
  submitted_at: string
  verified_at: string | null
  rejection_reason: string | null
  payments: {
    status: string
    amount_rupees: number
    receipt_number: string
    completed_at: string | null
  }
}

export interface Stats {
  total: number
  pending: number
  approved: number
  rejected: number
  completed: number
}

export interface ApplicationsResponse {
  applications: ApplicationSummary[]
  total: number
  page: number
  limit: number
  stats: Stats
}

export const getApplications = (params: {
  status?: string
  search?: string
  page?: number
  limit?: number
}) => api.post<ApplicationsResponse>("/admin-get-applications", params)

/* ---------- Application Detail ---------- */
export interface Payment {
  id: number
  status: string
  amount_paise: number
  amount_rupees: number
  currency: string
  receipt_number: string
  razorpay_order_id: string | null
  razorpay_payment_id: string | null
  customer_email: string | null
  customer_phone: string | null
  initiated_at: string | null
  completed_at: string | null
  expires_at: string | null
}

export interface ApplicationDetail {
  id: number
  status: string
  application_type: string
  full_name: string
  email: string
  candidate_phone: string | null
  parent_phone: string | null
  mother_name: string | null
  father_name: string | null
  date_of_birth: string | null
  gender: string | null
  blood_group: string | null
  house_number: string | null
  address: string | null
  join_year: number | null
  college: string | null
  course: string | null
  course_duration: string | null
  exam_name: string | null
  tenth_result: string | null
  twelfth_result: string | null
  last_semester_result: string | null
  remarks: string | null
  agreement: boolean
  submitted_at: string
  verified_at: string | null
  verified_by: string | null
  rejection_reason: string | null
  created_at: string
  payments: Payment
}

export interface Document {
  id: number
  document_type: "college_id" | "passport_photo" | "signature"
  file_name: string
  file_path: string
  file_url: string
  file_size: number | null
  mime_type: string | null
  upload_status: string
  uploaded_at: string
}

export interface ApplicationDetailResponse {
  application: ApplicationDetail
  documents: Document[]
}

export const getApplication = (application_id: number) =>
  api.post<ApplicationDetailResponse>("/admin-get-application", { application_id })

/* ---------- Status Update ---------- */
export const updateStatus = (params: {
  application_id: number
  action: "approve" | "reject" | "revert"
  rejection_reason?: string
}) => api.post<{ success: boolean; application: Partial<ApplicationDetail> }>("/admin-update-status", params)

/* ---------- Document URL ---------- */
export const getDocumentUrl = (file_path: string) =>
  api.post<{ signed_url: string }>("/admin-get-document-url", { file_path })

export default api
