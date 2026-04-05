import { useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { adminLogin, adminVerifyOtp } from "../lib/api"
import axios from "axios"

type Step = "credentials" | "otp"

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [step, setStep]         = useState<Step>("credentials")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [otp, setOtp]           = useState(["", "", "", "", "", ""])
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState("")

  const otpRefs = useRef<Array<HTMLInputElement | null>>([])

  /* ── Step 1: Submit credentials ── */
  async function handleCredentials(e: FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await adminLogin(username.trim(), password)
      setStep("otp")
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error ?? "Login failed. Check your credentials.")
      } else {
        setError("An unexpected error occurred.")
      }
    } finally {
      setLoading(false)
    }
  }

  /* ── Step 2: Handle OTP digit input ── */
  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1)
    const next  = [...otp]
    next[index] = digit
    setOtp(next)
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  function handleOtpKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)
    if (pasted.length) {
      const next = [...otp]
      pasted.split("").forEach((d, i) => { next[i] = d })
      setOtp(next)
      otpRefs.current[Math.min(pasted.length, 5)]?.focus()
    }
  }

  /* ── Step 2: Submit OTP ── */
  async function handleOtp(e: FormEvent) {
    e.preventDefault()
    const code = otp.join("")
    if (code.length < 6) {
      setError("Please enter all 6 digits.")
      return
    }
    setError("")
    setLoading(true)
    try {
      const res = await adminVerifyOtp(code)
      login(res.data.token)
      navigate("/dashboard", { replace: true })
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error ?? "Invalid OTP.")
      } else {
        setError("An unexpected error occurred.")
      }
      // Clear OTP boxes and refocus
      setOtp(["", "", "", "", "", ""])
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } finally {
      setLoading(false)
    }
  }

  function handleBack() {
    setStep("credentials")
    setOtp(["", "", "", "", "", ""])
    setError("")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-900 via-brand-700 to-indigo-500 p-4">
      <div className="w-full max-w-md">
        {/* Logo / Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur mb-3 shadow-lg">
            <span className="text-2xl font-black text-white">NP</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Navprayas</h1>
          <p className="text-white/70 text-sm mt-1">Internal Admin Panel</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Step indicator */}
          <div className="flex border-b border-gray-100">
            <div className={`flex-1 py-3 text-center text-xs font-semibold transition-colors ${
              step === "credentials" ? "text-brand-600 border-b-2 border-brand-600" : "text-gray-400"
            }`}>
              1 · Credentials
            </div>
            <div className={`flex-1 py-3 text-center text-xs font-semibold transition-colors ${
              step === "otp" ? "text-brand-600 border-b-2 border-brand-600" : "text-gray-400"
            }`}>
              2 · Verify OTP
            </div>
          </div>

          <div className="p-8">
            {/* ── Credentials Form ── */}
            {step === "credentials" && (
              <form onSubmit={handleCredentials} className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Welcome back</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Enter your admin credentials to continue.
                  </p>
                </div>

                <div>
                  <label className="label" htmlFor="username">Username</label>
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    className="input mt-1.5"
                    placeholder="admin"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="label" htmlFor="password">Password</label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    className="input mt-1.5"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
                )}

                <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
                  {loading ? (
                    <>
                      <Spinner />
                      Sending OTP…
                    </>
                  ) : (
                    "Continue"
                  )}
                </button>
              </form>
            )}

            {/* ── OTP Form ── */}
            {step === "otp" && (
              <form onSubmit={handleOtp} className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Check your email</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    A 6-digit OTP was sent to the admin email. It expires in 10 minutes.
                  </p>
                </div>

                {/* 6-box OTP input */}
                <div className="flex gap-2 justify-center" onPaste={handleOtpPaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="w-11 h-12 rounded-lg border border-gray-300 text-center text-lg font-bold text-gray-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition"
                    />
                  ))}
                </div>

                {error && (
                  <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
                )}

                <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
                  {loading ? (
                    <>
                      <Spinner />
                      Verifying…
                    </>
                  ) : (
                    "Verify & Sign In"
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBack}
                  className="w-full text-center text-sm text-gray-500 hover:text-gray-700 transition"
                >
                  ← Back
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-white/50 text-xs mt-6">
          Navprayas Internal — Restricted Access
        </p>
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  )
}
