# Navprayas Membership Form

Production-ready membership registration form for Navprayas, built with React + TypeScript + Vite. Integrates Supabase (database, storage, edge functions) and Razorpay for payment processing.

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 18 + TypeScript (strict) |
| Build | Vite 6 |
| Validation | React Hook Form + Zod |
| Backend / DB | Supabase (PostgreSQL + Edge Functions) |
| File Storage | Supabase Storage (`membership-documents` bucket) |
| Payments | Razorpay |
| Linting | ESLint (TypeScript + React Hooks rules) |

## Features

- Multi-section membership form with client-side schema validation
- File uploads for College ID/Fee Receipt, Passport Photo, and Signature (PDF/JPG/PNG, max 200 KB each)
- Confirmation modal showing a full summary before payment
- Razorpay payment gateway integration (₹100 membership fee)
- Post-payment document upload to Supabase Storage via signed URLs
- Form availability window controlled by environment variables
- Mobile navigation with body-scroll lock
- Scroll-to-top button

## Project Structure

```
src/
├── App.tsx                        # Root: form availability check, layout
├── main.tsx                       # App bootstrap, style imports
├── styles.css                     # Global / React-specific overrides
├── assets/styles/                 # Component stylesheets
├── components/
│   ├── form/
│   │   └── MembershipForm.tsx     # Form, validation, payment, upload flow
│   └── layout/
│       ├── Header.tsx
│       ├── Footer.tsx
│       ├── FormClosed.tsx         # Shown when form is outside open window
│       └── ScrollToTopButton.tsx
├── lib/supabase/
│   └── client.ts                  # Supabase client initialisation
└── types/
    └── razorpay.d.ts              # Razorpay global type declarations
```

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous (public) key |
| `VITE_RAZORPAY_KEY_ID` | Razorpay key ID (`rzp_test_…` or `rzp_live_…`) |
| `VITE_FORM_OPEN_FROM` | ISO 8601 datetime — form opens at this time |
| `VITE_FORM_OPEN_UNTIL` | ISO 8601 datetime — form closes at this time |
| `VITE_FORM_OPEN` | Fallback: `"true"` / `"false"` when dates are not set |

## Supabase Setup

The following Edge Functions must be deployed to your Supabase project:

| Function | Purpose |
|---|---|
| `create-order` | Inserts application record and creates a Razorpay order |
| `verify-payment` | Verifies Razorpay signature and marks payment as confirmed |
| `get-upload-urls` | Returns signed upload URLs for the three document slots |
| `upload-membership-images` | Persists document metadata after files are uploaded |

A storage bucket named **`membership-documents`** must exist and accept uploads via signed URLs.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your Supabase and Razorpay credentials
```

### 3. Start development server

```bash
npm run dev
```

Open the local URL shown in the terminal (usually `http://localhost:5173`).

### 4. Type-check

```bash
npm run typecheck
```

### 5. Build for production

```bash
npm run build
```

Compiled assets are output to `dist/`.

### 6. Preview production build

```bash
npm run preview
```

### 7. Lint

```bash
npm run lint
```

## Submission Flow

1. User fills the form and uploads three documents.
2. Clicking **Proceed** triggers full client-side validation.
3. A confirmation modal shows a read-only summary of all entered data.
4. Clicking **Pay Now** calls the `create-order` edge function to create a Razorpay order.
5. The Razorpay checkout sheet opens.
6. On successful payment, `verify-payment` validates the signature server-side.
7. Signed upload URLs are fetched via `get-upload-urls` and documents are uploaded to Supabase Storage.
8. `upload-membership-images` records the document metadata in the database.
9. A success screen is shown with the reference/receipt number.

## Production Deployment

Deploy the `dist/` folder to any static hosting provider:

- Vercel
- Netlify
- Firebase Hosting
- AWS S3 + CloudFront
- Nginx / Apache static hosting

Ensure all `VITE_*` environment variables are configured in the hosting provider's dashboard.

