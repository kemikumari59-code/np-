# NP Internal Admin

Internal admin dashboard for managing NP programme applications. Built with React, TypeScript, Vite, and Tailwind CSS. Communicates with Supabase Edge Functions as its backend.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| HTTP client | Axios |
| Server state | TanStack Query v5 |
| Routing | React Router v6 |
| Backend | Supabase Edge Functions |
| Deployment | Vercel |

---

## Prerequisites

- Node.js 18+
- A Supabase project with the required Edge Functions deployed

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repo-url>
cd np-internal
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

Open `.env.local` and set:

| Variable | Where to find it |
|---|---|
| `VITE_SUPABASE_URL` | Supabase Dashboard → Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API → Project API keys → anon public |

### 4. Start the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Type-check then build for production |
| `npm run preview` | Preview the production build locally |

---

## Project Structure

```
src/
├── components/         # Shared UI components
│   ├── ProtectedRoute.tsx
│   └── StatusBadge.tsx
├── context/
│   └── AuthContext.tsx  # JWT auth state (stored in sessionStorage)
├── lib/
│   └── api.ts           # Axios instance + all API calls
├── pages/
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   └── ApplicationDetailPage.tsx
├── App.tsx              # Router setup
└── main.tsx             # Entry point
```

---

## Authentication Flow

1. Admin enters credentials on `/login` → calls `admin-login` Edge Function.
2. An OTP is sent; admin submits it → calls `admin-verify-otp` which returns a short-lived JWT.
3. The JWT is stored in `sessionStorage` and attached to every subsequent request via an Axios request interceptor.
4. A 401 response from any endpoint automatically clears the token and redirects to `/login`.

---

## Deployment

The project is pre-configured for **Vercel**. The `vercel.json` rewrite rule ensures all routes are handled by `index.html` for client-side navigation.

Set the two environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) in the Vercel project settings under **Settings → Environment Variables** before deploying.
