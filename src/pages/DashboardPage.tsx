import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { useAuth } from "../context/AuthContext"
import { getApplications, type ApplicationSummary, type Stats } from "../lib/api"
import StatusBadge from "../components/StatusBadge"

const STATUS_TABS = [
  { value: "all",       label: "All" },
  { value: "pending",   label: "Pending" },
  { value: "approved",  label: "Approved" },
  { value: "rejected",  label: "Rejected" },
  { value: "completed", label: "Completed" },
]

const LIMIT = 20

export default function DashboardPage() {
  const navigate          = useNavigate()
  const { logout }        = useAuth()
  const [status, setStatus]   = useState("pending")
  const [search, setSearch]   = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [page, setPage]       = useState(1)
  const searchTimeout = useState<ReturnType<typeof setTimeout> | null>(null)

  function handleSearchChange(value: string) {
    setSearch(value)
    if (searchTimeout[0]) clearTimeout(searchTimeout[0])
    searchTimeout[1](
      setTimeout(() => {
        setDebouncedSearch(value)
        setPage(1)
      }, 350)
    )
  }

  function handleTabChange(value: string) {
    setStatus(value)
    setPage(1)
  }

  const { data, isLoading, isError } = useQuery({
    queryKey: ["applications", status, debouncedSearch, page],
    queryFn: () =>
      getApplications({ status, search: debouncedSearch || undefined, page, limit: LIMIT }).then(
        (r) => r.data
      ),
  })

  const stats: Stats = data?.stats ?? { total: 0, pending: 0, approved: 0, rejected: 0, completed: 0 }
  const apps: ApplicationSummary[] = data?.applications ?? []
  const totalPages = Math.ceil((data?.total ?? 0) / LIMIT)

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* ── Top Nav ── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-brand-600 flex items-center justify-center">
              <span className="text-xs font-black text-white">NP</span>
            </div>
            <span className="font-semibold text-gray-900">Admin Panel</span>
            <span className="text-gray-300 select-none">·</span>
            <span className="text-sm text-gray-500">Membership Verification</span>
          </div>
           <nav className="flex items-center gap-1">
              <button
                onClick={() => navigate("/dashboard")}
                className="text-sm px-3 py-1.5 rounded-md bg-brand-50 text-brand-700 font-medium transition"
              >
                Applications
              </button>
              <button
                onClick={() => navigate("/registrations")}
                className="text-sm px-3 py-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
              >
                Registrations
              </button>
            </nav>
          
          <button
            onClick={logout}
            className="text-sm text-gray-500 hover:text-gray-900 transition flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 4.25A2.25 2.25 0 0 1 5.25 2h5.5A2.25 2.25 0 0 1 13 4.25v2a.75.75 0 0 1-1.5 0v-2a.75.75 0 0 0-.75-.75h-5.5a.75.75 0 0 0-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 10.75 18h-5.5A2.25 2.25 0 0 1 3 15.75V4.25Z" clipRule="evenodd" />
              <path fillRule="evenodd" d="M19 10a.75.75 0 0 0-.75-.75H8.704l1.048-1.08a.75.75 0 1 0-1.08-1.04l-2.25 2.33a.75.75 0 0 0 0 1.04l2.25 2.33a.75.75 0 1 0 1.08-1.04l-1.048-1.08h9.546A.75.75 0 0 0 19 10Z" clipRule="evenodd" />
            </svg>
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex flex-col gap-6">
        {/* ── Stats Cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <StatCard label="Total"     value={stats.total}     color="gray"   />
          <StatCard label="Pending"   value={stats.pending}   color="amber"  />
          <StatCard label="Approved"  value={stats.approved}  color="green"  />
          <StatCard label="Rejected"  value={stats.rejected}  color="red"    />
          <StatCard label="Completed" value={stats.completed} color="blue"   />
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          {/* Tabs */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => handleTabChange(tab.value)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  status === tab.value
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.label}
                {tab.value !== "all" && (
                  <span className="ml-1.5 text-xs text-gray-400">
                    {stats[tab.value as keyof Stats]}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              viewBox="0 0 20 20" fill="currentColor"
            >
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z" clipRule="evenodd"/>
            </svg>
            <input
              type="text"
              placeholder="Search name, email, phone…"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="input pl-9"
            />
          </div>
        </div>

        {/* ── Table ── */}
        <div className="card p-0 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-20 text-gray-400">
              <svg className="animate-spin h-6 w-6 mr-2" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
              Loading applications…
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center py-20 text-red-500 gap-2">
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd"/>
              </svg>
              Failed to load applications. Check your connection.
            </div>
          ) : apps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <svg className="w-10 h-10 mb-3 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"/>
              </svg>
              <p className="font-medium">No applications found</p>
              {debouncedSearch && <p className="text-sm mt-1">Try a different search term</p>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <Th>ID</Th>
                    <Th>Applicant</Th>
                    <Th>College / Course</Th>
                    <Th>Payment</Th>
                    <Th>Submitted</Th>
                    <Th>App Status</Th>
                    <Th>Action</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {apps.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400 font-mono">#{app.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{app.full_name}</p>
                        <p className="text-gray-400 text-xs">{app.email}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <p>{app.college ?? "—"}</p>
                        <p className="text-xs text-gray-400">{app.course ?? ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={app.payments.status} />
                        <p className="text-xs text-gray-400 mt-0.5">
                          {app.payments.receipt_number}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {formatDate(app.submitted_at)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => navigate(`/application/${app.id}`)}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          Review →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">
              Page {page} of {totalPages} ({data?.total ?? 0} total)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                ← Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

/* ── Small helpers ── */

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
      {children}
    </th>
  )
}

function StatCard({
  label, value, color,
}: {
  label: string
  value: number
  color: "gray" | "amber" | "green" | "red" | "blue"
}) {
  const colors = {
    gray:  "bg-gray-50 border-gray-200",
    amber: "bg-amber-50 border-amber-200",
    green: "bg-green-50 border-green-200",
    red:   "bg-red-50 border-red-200",
    blue:  "bg-blue-50 border-blue-200",
  }
  const number = {
    gray:  "text-gray-900",
    amber: "text-amber-700",
    green: "text-green-700",
    red:   "text-red-700",
    blue:  "text-blue-700",
  }
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`text-2xl font-bold mt-0.5 ${number[color]}`}>{value}</p>
    </div>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  })
}
