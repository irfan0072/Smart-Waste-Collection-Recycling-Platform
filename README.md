# EcoLoop — Smart Waste Collection & Recycling Platform (Assignment 10)

A full-stack Smart Waste Collection & Recycling Platform connecting **Customers**, **Operators**, and **Admins** in a single transparent workflow from pickup request to verified recycling.

## Project Structure

```
assignment 10/
├── backend/    # Node.js + Express + TypeScript + MongoDB/Mongoose + Better Auth (JWT) + Stripe + Gemini AI + Cloudinary
└── frontend/   # Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + Recharts
```

## Demo Credentials (after running seed)

| Role | Email | Password | Dashboard Route |
| --- | --- | --- | --- |
| **Admin** | `admin@ecoloop.demo` | `Admin@12345` | `/admin/dashboard` |
| **Operator** | `operator@ecoloop.demo` | `Operator@123` | `/operator/dashboard` |
| **Customer** | `customer@ecoloop.demo` | `Customer@123` | `/dashboard` |

## Local Setup

### 1. Backend
```bash
cd backend
cp .env.example .env   # Fill in MONGODB_URI, STRIPE_SECRET_KEY, GEMINI_API_KEY, CLOUDINARY_*, GOOGLE_*
npm install
npm run seed           # Seeds Admin, Operator, Customer, 6 categories, 5 areas, 3 centers & sample requests
npm run dev            # Runs at http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev            # Runs at http://localhost:3000
```

## Core Workflow & Statuses

- **Normal Request Flow:**
  `REQUESTED` → `APPROVED` → `SCHEDULED` → `COLLECTED` → `AWAITING_PAYMENT` → `PAID` → `COMPLETED`
- **Alternative Statuses:** `REJECTED`, `CANCELLED`
- **Separate Payment Status:** `UNPAID`, `PENDING`, `PAID`, `FAILED`

## Key Features Implemented

- **Auth & RBAC:** Better Auth + MongoDB adapter + JWT (`Authorization: Bearer <token>` verified by Express). Public signup strictly creates `customer` accounts.
- **Public Website:** Home (Hero, dynamic MongoDB categories, Why Choose Us, 5-step How It Works, Recycling Awareness, live platform stats, CTA), About Us, Services, Waste Categories (with detail modal), Privacy, Terms, Login (email/password + Google), Register.
- **Customer Dashboard:** Overview KPIs & charts, multi-step Request Pickup wizard, searchable/filterable My Requests, Request Details with status timeline & cancel, Payment History with Stripe verification, Profile editor.
- **Operator Dashboard:** Overview KPIs & charts, My Collections, Schedule confirmation, Actual weight recording (server-authoritative final fee calculation), Recycling Queue (`recyclable + non-recyclable === actual` validation), Complete request.
- **Admin Dashboard:** 9 KPI cards + Challenge 3 MongoDB aggregation charts (Monthly requests, Monthly revenue, Waste by category, Recycled vs Non-Recycled, Status distribution, Area-wise stats, Recycling center performance), full CRUD for Categories, Operators, Service Areas, Recycling Centers, and Request approval/assignment/reassignment/rejection.
- **AI Assistant:** Floating **EcoLoop AI** recycling chatbot backed by `/api/ai/chat` (Gemini API with safe domain-grounded fallback when key is not yet set).
- **Payments:** Stripe Checkout session creation & server-side verification with idempotency protection (and safe test-mode flow when `STRIPE_SECRET_KEY` is blank locally).
- **Uploads:** Cloudinary upload endpoint `/api/uploads` with MIME/size validation (and inline dev fallback when keys are blank locally).
- **In-App Notifications:** Stored in MongoDB and accessible from the bell dropdown across all 3 dashboards.
