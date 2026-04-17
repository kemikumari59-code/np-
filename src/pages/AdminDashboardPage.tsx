import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

type Registration = {
  id: string
  full_name: string
  email: string
  event_name: string
  payment_status: string
}

export default function AdminDashboardPage() {
  const [registrations, setRegistrations] = useState<Registration[]>([])

  useEffect(() => {
    fetchRegistrations()
  }, [])

  const fetchRegistrations = async () => {
    const { data, error } = await supabase
      .from("registrations")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      console.error(error)
    } else {
      setRegistrations(data || [])
    }
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Admin Panel</h1>

      <table className="w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-2">Name</th>
            <th className="border p-2">Email</th>
            <th className="border p-2">Event</th>
            <th className="border p-2">Payment</th>
          </tr>
        </thead>

        <tbody>
          {registrations.map((reg) => (
            <tr key={reg.id}>
              <td className="border p-2">{reg.full_name}</td>
              <td className="border p-2">{reg.email}</td>
              <td className="border p-2">{reg.event_name}</td>
              <td className="border p-2">{reg.payment_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}