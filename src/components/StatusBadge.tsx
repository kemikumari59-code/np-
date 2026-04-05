const STATUS_STYLES: Record<string, string> = {
  pending:   "bg-amber-100 text-amber-800 ring-amber-200",
  approved:  "bg-green-100 text-green-800 ring-green-200",
  rejected:  "bg-red-100 text-red-800 ring-red-200",
  completed: "bg-blue-100 text-blue-800 ring-blue-200",
  // Payment statuses
  captured:  "bg-green-100 text-green-800 ring-green-200",
  initiated: "bg-gray-100 text-gray-600 ring-gray-200",
  failed:    "bg-red-100 text-red-800 ring-red-200",
  expired:   "bg-gray-100 text-gray-500 ring-gray-200",
}

const STATUS_LABELS: Record<string, string> = {
  pending:   "Pending",
  approved:  "Approved",
  rejected:  "Rejected",
  completed: "Completed",
  captured:  "Paid",
  initiated: "Initiated",
  failed:    "Failed",
  expired:   "Expired",
}

interface StatusBadgeProps {
  status: string
  size?: "sm" | "md"
}

export default function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600 ring-gray-200"
  const label = STATUS_LABELS[status] ?? status
  const sz    = size === "md" ? "px-3 py-1 text-sm font-semibold" : "px-2 py-0.5 text-xs font-medium"
  return (
    <span className={`inline-flex items-center rounded-full ring-1 ring-inset ${sz} ${style}`}>
      {label}
    </span>
  )
}
