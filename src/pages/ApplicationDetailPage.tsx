import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  getApplication,
  getDocumentUrl,
  updateStatus,
  type ApplicationDetail,
  type Document,
} from "../lib/api"
import StatusBadge from "../components/StatusBadge"
import axios from "axios"

/* ─────────────────── Main Page ─────────────────── */
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const applicationId = Number(id)

  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError]     = useState("")
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState("")

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["application", applicationId],
    queryFn: () => getApplication(applicationId).then((r) => r.data),
    enabled: !isNaN(applicationId),
  })

  const app  = data?.application
  const docs = data?.documents ?? []

  async function handleAction(action: "approve" | "reject" | "revert", reason?: string) {
    setActionError("")
    setActionLoading(true)
    try {
      await updateStatus({
        application_id: applicationId,
        action,
        rejection_reason: reason,
      })
      // Invalidate both the detail and the list
      await queryClient.invalidateQueries({ queryKey: ["application", applicationId] })
      await queryClient.invalidateQueries({ queryKey: ["applications"] })
      refetch()
      setShowRejectModal(false)
      setRejectionReason("")
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setActionError(err.response?.data?.error ?? "Action failed.")
      } else {
        setActionError("An unexpected error occurred.")
      }
    } finally {
      setActionLoading(false)
    }
  }

  if (isLoading) {
    return (
      <Layout onBack={() => navigate("/dashboard")}>
        <div className="flex items-center justify-center py-32 text-gray-400">
          <Spinner className="w-6 h-6 mr-2" /> Loading application…
        </div>
      </Layout>
    )
  }

  if (isError || !app) {
    return (
      <Layout onBack={() => navigate("/dashboard")}>
        <div className="flex flex-col items-center justify-center py-32 text-red-500 gap-2">
          <p className="font-medium">Failed to load application.</p>
          <button onClick={() => refetch()} className="btn-secondary mt-2">Retry</button>
        </div>
      </Layout>
    )
  }

  const canApprove = app.status !== "approved" && app.payments.status === "captured"
  const canReject  = app.status !== "rejected"
  const canRevert  = app.status === "approved" || app.status === "rejected"

  return (
    <Layout
      onBack={() => navigate("/dashboard")}
      title={`Application #${app.id}`}
      badge={<StatusBadge status={app.status} size="md" />}
    >
      {actionError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          {actionError}
        </div>
      )}

      {/* ── Warn if payment not captured ── */}
      {app.payments.status !== "captured" && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-3 mb-4 flex items-center gap-2">
          <WarningIcon />
          Payment is <strong>{app.payments.status}</strong> — approval is only available after payment is captured.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── LEFT: Info columns ── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Personal Info */}
          <section className="card">
            <SectionTitle icon="👤">Personal Information</SectionTitle>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              <Field label="Full Name"     value={app.full_name} />
              <Field label="Email"         value={app.email} />
              <Field label="Candidate Phone" value={app.candidate_phone} />
              <Field label="Parent Phone"  value={app.parent_phone} />
              <Field label="Mother's Name" value={app.mother_name} />
              <Field label="Father's Name" value={app.father_name} />
              <Field label="Date of Birth" value={app.date_of_birth ? formatDate(app.date_of_birth) : null} />
              <Field label="Gender"        value={app.gender} />
              <Field label="Blood Group"   value={app.blood_group} />
              <Field label="House No."     value={app.house_number} />
              <Field label="Address"       value={app.address} fullWidth />
            </dl>
          </section>

          {/* Education Info */}
          <section className="card">
            <SectionTitle icon="🎓">Education Details</SectionTitle>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              <Field label="College"         value={app.college} />
              <Field label="Course"          value={app.course} />
              <Field label="Course Duration" value={app.course_duration} />
              <Field label="Join Year"       value={app.join_year?.toString()} />
              <Field label="Exam"            value={app.exam_name} />
              <Field label="10th Result"     value={app.tenth_result} />
              <Field label="12th Result"     value={app.twelfth_result} />
              <Field label="Last Sem Result" value={app.last_semester_result} />
              <Field label="Remarks"         value={app.remarks} fullWidth />
            </dl>
          </section>

          {/* Payment Info */}
          <section className="card">
            <SectionTitle icon="💳">Payment Details</SectionTitle>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              <Field label="Receipt No."      value={app.payments.receipt_number} mono />
              <Field label="Payment Status">
                <StatusBadge status={app.payments.status} />
              </Field>
              <Field label="Amount"           value={`₹${app.payments.amount_rupees}`} />
              <Field label="Razorpay Payment" value={app.payments.razorpay_payment_id} mono />
              <Field label="Initiated At"     value={app.payments.initiated_at ? formatDateTime(app.payments.initiated_at) : null} />
              <Field label="Completed At"     value={app.payments.completed_at ? formatDateTime(app.payments.completed_at) : null} />
            </dl>
          </section>
        </div>

        {/* ── RIGHT: Actions + Documents ── */}
        <div className="space-y-5">
          {/* Actions */}
          <section className="card">
            <SectionTitle icon="⚡">Actions</SectionTitle>
            <div className="mt-4 space-y-3">
              {app.verified_at && (
                <div className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
                  Last updated <span className="font-medium">{formatDateTime(app.verified_at)}</span>
                  {app.verified_by && <> by <span className="font-medium">{app.verified_by}</span></>}
                </div>
              )}

              {app.rejection_reason && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  <strong>Rejection reason:</strong> {app.rejection_reason}
                </div>
              )}

              <button
                onClick={() => handleAction("approve")}
                disabled={!canApprove || actionLoading}
                className="btn-primary w-full"
              >
                {actionLoading ? <Spinner /> : <CheckIcon />}
                Approve Application
              </button>

              <button
                onClick={() => setShowRejectModal(true)}
                disabled={!canReject || actionLoading}
                className="btn-danger w-full"
              >
                {actionLoading ? <Spinner /> : <XIcon />}
                Reject Application
              </button>

              <button
                onClick={() => handleAction("revert")}
                disabled={!canRevert || actionLoading}
                className="btn-secondary w-full"
              >
                {actionLoading ? <Spinner /> : <RevertIcon />}
                Mark as Pending
              </button>
            </div>
          </section>

          {/* Documents */}
          <section className="card">
            <SectionTitle icon="📄">Submitted Documents</SectionTitle>
            {docs.length === 0 ? (
              <p className="mt-3 text-sm text-gray-400 text-center py-6">
                No documents uploaded yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {(["passport_photo", "college_id", "signature"] as const).map((type) => {
                  const doc = docs.find((d) => d.document_type === type)
                  return (
                    <DocumentCard key={type} docType={type} doc={doc ?? null} />
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ── Reject Modal ── */}
      {showRejectModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowRejectModal(false) }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Reject Application</h3>
            <p className="text-sm text-gray-500 mb-4">
              Provide a clear reason. This will be recorded.
            </p>
            <textarea
              className="input resize-none"
              rows={4}
              placeholder="e.g. Documents unclear, payment mismatch…"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              autoFocus
            />
            {actionError && (
              <p className="text-sm text-red-600 mt-2">{actionError}</p>
            )}
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowRejectModal(false)}
                className="btn-secondary flex-1"
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction("reject", rejectionReason)}
                disabled={!rejectionReason.trim() || actionLoading}
                className="btn-danger flex-1"
              >
                {actionLoading ? <Spinner /> : null}
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

/* ─────────────────── Document Card (fetches signed URL) ─────────────────── */
const DOC_LABELS: Record<string, string> = {
  passport_photo: "Passport Photo",
  college_id:     "College ID",
  signature:      "Signature",
}

function DocumentCard({ docType, doc }: { docType: string; doc: Document | null }) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [urlLoading, setUrlLoading] = useState(false)
  const [urlError, setUrlError]   = useState(false)
  const [expanded, setExpanded]   = useState(false)

  async function loadDoc() {
    if (!doc) return
    if (signedUrl) { setExpanded(true); return }
    setUrlLoading(true)
    setUrlError(false)
    try {
      const res = await getDocumentUrl(doc.file_path)
      setSignedUrl(res.data.signed_url)
      setExpanded(true)
    } catch {
      setUrlError(true)
    } finally {
      setUrlLoading(false)
    }
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div
        className={`flex items-center justify-between px-3 py-2.5 ${doc ? "cursor-pointer hover:bg-gray-50" : "bg-gray-50"} transition`}
        onClick={doc ? loadDoc : undefined}
      >
        <div className="flex items-center gap-2">
          <DocIcon />
          <span className="text-sm font-medium text-gray-700">{DOC_LABELS[docType]}</span>
        </div>
        {!doc ? (
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Missing</span>
        ) : urlLoading ? (
          <Spinner className="w-4 h-4 text-gray-400" />
        ) : (
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`}
            viewBox="0 0 20 20" fill="currentColor"
          >
            <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd"/>
          </svg>
        )}
      </div>

      {expanded && signedUrl && (
        <div className="border-t border-gray-100 p-2 bg-gray-50">
          <img
            src={signedUrl}
            alt={DOC_LABELS[docType]}
            className="w-full rounded object-contain max-h-64 bg-white"
            onError={(e) => {
              // Fallback: show "open in new tab" if image fails (e.g. PDF)
              e.currentTarget.style.display = "none"
              e.currentTarget.nextElementSibling?.removeAttribute("hidden")
            }}
          />
          <div hidden className="text-center py-4">
            <a
              href={signedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-xs"
            >
              Open Document ↗
            </a>
          </div>
          <a
            href={signedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block mt-1.5 text-center text-xs text-brand-600 hover:underline"
          >
            Open full size ↗
          </a>
        </div>
      )}

      {urlError && (
        <div className="border-t border-gray-100 px-3 py-2 text-xs text-red-500 bg-red-50">
          Failed to load document. <button onClick={loadDoc} className="underline">Retry</button>
        </div>
      )}
    </div>
  )
}

/* ─────────────────── Layout wrapper ─────────────────── */
function Layout({
  children,
  onBack,
  title,
  badge,
}: {
  children: React.ReactNode
  onBack: () => void
  title?: string
  badge?: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition">
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd"/>
            </svg>
            Dashboard
          </button>
          {title && (
            <>
              <span className="text-gray-300">/</span>
              <span className="font-semibold text-gray-900 text-sm">{title}</span>
              {badge}
            </>
          )}
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  )
}

/* ─────────────────── Small components ─────────────────── */
function SectionTitle({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700 border-b border-gray-100 pb-2">
      <span>{icon}</span>
      {children}
    </h2>
  )
}

function Field({
  label,
  value,
  children,
  fullWidth,
  mono,
}: {
  label: string
  value?: string | null
  children?: React.ReactNode
  fullWidth?: boolean
  mono?: boolean
}) {
  return (
    <div className={fullWidth ? "sm:col-span-2" : ""}>
      <dt className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</dt>
      <dd className={`mt-0.5 text-sm text-gray-900 ${mono ? "font-mono text-xs" : ""}`}>
        {children ?? (value ?? <span className="text-gray-300">—</span>)}
      </dd>
    </div>
  )
}

function Spinner({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd"/>
    </svg>
  )
}

function XIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
      <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"/>
    </svg>
  )
}

function RevertIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M7.793 2.232a.75.75 0 0 1-.025 1.06L3.622 7.25h10.003a5.375 5.375 0 0 1 0 10.75H10.75a.75.75 0 0 1 0-1.5h2.875a3.875 3.875 0 0 0 0-7.75H3.622l4.146 3.957a.75.75 0 0 1-1.036 1.085l-5.5-5.25a.75.75 0 0 1 0-1.085l5.5-5.25a.75.75 0 0 1 1.061.025Z" clipRule="evenodd"/>
    </svg>
  )
}

function DocIcon() {
  return (
    <svg className="w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
      <path d="M3 3.5A1.5 1.5 0 0 1 4.5 2h6.879a1.5 1.5 0 0 1 1.06.44l4.122 4.12A1.5 1.5 0 0 1 17 7.622V16.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 16.5v-13Z"/>
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd"/>
    </svg>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}
