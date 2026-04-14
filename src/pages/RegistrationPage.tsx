import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { supabase } from "../lib/supabase"

type Registration = {
  id: number
  full_name: string
  email: string
  phone: string
  event_name: string
  event_slug: string
  payment_status: string
  reference_id: string
  created_at: string
  form_data: Record<string, any>
}

const PAYMENT_TABS = [
  { value: "all",     label: "All" },
  { value: "pending", label: "Pending" },
  { value: "paid",    label: "Paid" },
  { value: "failed",  label: "Failed" },
]

export default function RegistrationsPage() {
  const navigate = useNavigate()
  const [paymentFilter, setPaymentFilter] = useState("all")
  const [search, setSearch] = useState("")

  const { data: registrations = [], isLoading, isError } = useQuery({
    queryKey: ["registrations", paymentFilter, search],
    queryFn: async () => {
      let query = supabase
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false })

      if (paymentFilter !== "all") {
        query = query.eq("payment_status", paymentFilter)
      }

      if (search.trim()) {
        query = query.or(
          `full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%,event_name.ilike.%${search}%`
        )
      }

      const { data, error } = await query
      if (error) throw error
      return data as Registration[]
    },
  })

  const counts = {
    all:     registrations.length,
    pending: registrations.filter(r => r.payment_status === "pending").length,
    paid:    registrations.filter(r => r.payment_status === "paid").length,
    failed:  registrations.filter(r => r.payment_status === "failed").length,
  }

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
            {/* Nav Links */}
            <nav className="flex items-center gap-1">
              <button
                onClick={() => navigate("/dashboard")}
                className="text-sm px-3 py-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
              >
                Applications
              </button>
              <button
                onClick={() => navigate("/registrations")}
                className="text-sm px-3 py-1.5 rounded-md bg-brand-50 text-brand-700 font-medium transition"
              >
                Registrations
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex flex-col gap-6">

        {/* ── Stats Cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Total"   value={counts.all}     color="gray"  />
          <StatCard label="Pending" value={counts.pending} color="amber" />
          <StatCard label="Paid"    value={counts.paid}    color="green" />
          <StatCard label="Failed"  value={counts.failed}  color="red"   />
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          {/* Tabs */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {PAYMENT_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setPaymentFilter(tab.value)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  paymentFilter === tab.value
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.label}
                <span className="ml-1.5 text-xs text-gray-400">
                  {counts[tab.value as keyof typeof counts]}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z" clipRule="evenodd"/>
            </svg>
            <input
              type="text"
              placeholder="Search name, email, event…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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
              Loading registrations…
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center py-20 text-red-500 gap-2">
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd"/>
              </svg>
              Failed to load registrations.
            </div>
          ) : registrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <svg className="w-10 h-10 mb-3 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"/>
              </svg>
              <p className="font-medium">No registrations found</p>
              {search && <p className="text-sm mt-1">Try a different search term</p>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <Th>#</Th>
                    <Th>Name</Th>
                    <Th>Contact</Th>
                    <Th>Event</Th>
                    <Th>Payment</Th>
                    <Th>Reference ID</Th>
                    <Th>Registered At</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400 font-mono">#{reg.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{reg.full_name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-gray-700">{reg.email}</p>
                        <p className="text-xs text-gray-400">{reg.phone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-gray-700">{reg.event_name}</p>
                        <p className="text-xs text-gray-400">{reg.event_slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        <PaymentBadge status={reg.payment_status} />
                      </td>
                      <td className="px-4 py-3 text-gray-500 font-mono text-xs">
                        {reg.reference_id || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {formatDate(reg.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Count ── */}
        {registrations.length > 0 && (
          <p className="text-sm text-gray-400 text-right">
            Showing {registrations.length} registration{registrations.length !== 1 ? "s" : ""}
          </p>
        )}
      </main>
    </div>
  )
}

/* ── Helpers ── */

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
      {children}
    </th>
  )
}

function PaymentBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    paid:    "bg-green-100 text-green-700",
    pending: "bg-amber-100 text-amber-700",
    failed:  "bg-red-100 text-red-700",
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status ?? "unknown"}
    </span>
  )
}

function StatCard({ label, value, color }: { label: string; value: number; color: "gray" | "amber" | "green" | "red" }) {
  const colors = { gray: "bg-gray-50 border-gray-200", amber: "bg-amber-50 border-amber-200", green: "bg-green-50 border-green-200", red: "bg-red-50 border-red-200" }
  const number = { gray: "text-gray-900", amber: "text-amber-700", green: "text-green-700", red: "text-red-700" }
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`text-2xl font-bold mt-0.5 ${number[color]}`}>{value}</p>
    </div>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}