# EventFlow — Event Management & Registration Platform

A full-stack SaaS web application where organizations sign up, create events through a 6-step wizard, design custom event landing pages with a drag-and-drop visual studio, configure dynamic registration forms, manage capacity-locked free ticket categories, publish shareable public registration links, issue QR code entry passes, and track participant analytics from a unified workspace. A dedicated platform administrator console is included for moderation.

Built for the **Addon Shareware Private Limited** full-stack take-home assignment.

---

## 🔗 Live Demo

| What | Link |
| :--- | :--- |
| **Website (Frontend)** | https://eventflow-eta-nine.vercel.app |
| **Backend API** | https://eventflow-tj9o.onrender.com |
| **Backend Health Check** | https://eventflow-tj9o.onrender.com/api/health/ |
| **Public Events API** | https://eventflow-tj9o.onrender.com/api/public/events/ |
| **Django Database Portal** | https://eventflow-tj9o.onrender.com/django-admin/ |
| **Demo Video** | _Add your Loom / YouTube walkthrough link here before final submission_ |

> ⏳ **Free Hosting Cold-Start Note:** The backend runs on Render's free tier, which spins down after periods of inactivity. The **first request after an idle period can take 30–90 seconds**. Open the **Backend Health Check** link above (`{"status":"ok","database":"ok",...}`) first, wait until it responds, and then use the website normally.

---

## 🔑 Test Credentials

| Role | Where to Log In | Email | Password | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Platform Admin** | `/login` (auto-routes to `/admin`) | `admin@eventflow.org` | `AdminPass#2027` | Active on live Neon DB & local `seed_demo` |
| **Organization (Local Demo)** | `/login` (auto-routes to `/dashboard`) | `demo@technova.org` | `DemoOrg#2027` | Created when running `python manage.py seed_demo` locally |

Visitors can also register a new organization anytime at `/signup` or browse live published events directly at `/`.

---

## 1. Tech Stack & Why

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Backend** | Python 3.12+, Django 5, Django REST Framework (DRF) | Batteries-included ORM, class-based views/permissions, multipart file validation, migrations, and clean REST serialization. |
| **Authentication** | `djangorestframework-simplejwt` + Django PBKDF2 hashing | Stateless access/refresh JWTs (`30m` access / `7d` rotating refresh with token blacklisting on logout). Every protected view re-verifies user & organization active flags in the DB. |
| **Database** | SQLite (local dev) / **Neon Serverless PostgreSQL** (production) | Strict relational integrity across multi-tenant organizations, events, fields, ticket categories, and atomic `select_for_update()` seat locking, plus `JSONField` for flexible sections & dynamic answers. |
| **Frontend** | React 18 (JSX), Vite 6, Tailwind CSS 3, React Router DOM 6, Axios | Fast production builds, responsive utility styling, token-refresh Axios interceptors, and shared template components between the studio preview and live public pages. |
| **Builder, Charts & Icons** | `@dnd-kit`, `Recharts`, `Lucide React` | Smooth drag-and-drop section/field ordering (with up/down fallbacks), live registration-over-time & ticket breakdown charts, and consistent vector iconography. |
| **Tickets & Email** | Python `qrcode` + `Pillow` + Django Email Backend | Server-side PNG QR code & boarding-pass ticket generation plus non-blocking confirmation emails (failures never roll back confirmed registrations). |
| **Hosting** | Vercel (Frontend), Render + Gunicorn + WhiteNoise (Backend), Neon (PostgreSQL) | Clean separation of SPA hosting, Python API worker, and managed serverless PostgreSQL. |

---

## 2. How the Website Works (User Flows)

### A. Organizer Flow

1. **Sign up** at `/signup` with organization name, email, phone, password, description, and optional logo (validated via Pillow).
2. **Sign in** at `/login`. Unified role-based login automatically routes organizers to `/dashboard` (and admins to `/admin`).
3. **Dashboard** (`/dashboard`) — real-time Bento metrics (total events, active events, total registrations, upcoming vs. past events), upcoming schedule, past archive, recent registrations, and a **+ New Event** action.
4. **Create Event Wizard** (`/events/create`) — 6-step vertical-rail wizard:
   1. Basic Info (title, category, optional custom slug, description)
   2. Schedule & Capacity (date, start/end time, max capacity, browser-local registration window converted to UTC)
   3. Location (offline venue, online meeting link, or hybrid)
   4. Organizer Info (name, email, phone)
   5. Media (banner, logo, promotional video URL)
   6. Review & Save (saves event + initializes starter landing page, 3 registration fields, and `General Pass` ticket)
5. **Event Workspace** (`/events/:id`) with floating pill dock navigation:
   - **Overview** (`/events/:id`) — quick-launch cards, live stats, status actions (Publish/Unpublish, Close/Reopen Registrations, Cancel, Delete), and multi-image gallery upload.
   - **Page Studio** (`/events/:id/builder`) — visual builder with **2 templates** (`modern_conference` and `minimal_professional`), custom primary/accent/background colors, font family selector (`Inter`, `Space Grotesk`, `Playfair Display`), **9 section types** (Hero, About, Highlights, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), `@dnd-kit` drag-and-drop + up/down reordering, show/hide toggles, image uploads, and Desktop/Mobile live preview.
   - **Form Schema** (`/events/:id/form-builder`) — configure **11 predefined fields** or add custom fields across **10 field types** (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`, `file`), required/optional toggles, validation rules (`min_length`, `max_length`, `min_value`, `max_value`, `pattern`), `@dnd-kit` + up/down reordering, and live preview.
   - **Tickets** (`/events/:id/tickets`) — create/edit/delete free ticket categories (name, description, quantity, availability), update event max capacity, and configure timezone-aware registration start/end windows.
   - **Attendees** (`/events/:id/participants`) — search by name/email/phone, filter by ticket category, status, or registration date, inspect full dynamic answers & uploaded files in a slide-over drawer, and **export CSV** (`UTF-8` with BOM, including dynamic custom answer columns).
   - **Analytics** (`/events/:id/analytics`) — remaining seats, registration status breakdown, Recharts `AreaChart` registrations-over-time trend, and `BarChart` ticket category utilization.
   - **Settings** (`/events/:id/edit`) — edit any event step cleanly.

### B. Visitor (Participant) Flow

1. Browse all live published events at `/` (`HomePage` directory with search, category, and mode filters) or open a direct event link `/event/<slug>` — no login required.
2. View the dynamically configured landing page, live remaining seat counts, and available free ticket tiers.
3. Choose an available ticket category and fill out the dynamically generated registration form (`DynamicFormRenderer`).
4. Submit — Django locks both the `Event` and `TicketCategory` rows atomically (`select_for_update()`), validates every field against the configured schema on the server, prevents duplicate confirmed registrations per email per event, generates a unique `EVT-YYYY-XXXXXX` code + `verification_token` UUID, and triggers a non-blocking confirmation email.
5. View the **Confirmation Pass** (`/event/<slug>/confirmation/<verificationToken>`) with a scannable **QR code** and one-click **Download PNG Ticket**. Anyone scanning the QR code lands on `/verify/<verificationToken>`, which confirms validity without leaking private email/phone/form answers.

### C. Platform Admin Flow

1. Sign in at `/login` with an admin account (`admin@eventflow.org`). Unified login routes automatically to `/admin`.
2. **Overview** (`/admin`) — view platform totals (total/active organizations, total/published/taken-down events, confirmed registrations, open abuse reports).
3. **Organizations** (`/admin/organizations`) — search and **activate/deactivate** organizations (deactivated organizations are immediately blocked from API access and their events are hidden publicly).
4. **Events & Reports** (`/admin/events`) — inspect all platform events, review visitor-submitted abuse reports, and **take down** (with reason) or **restore** events.

### Frontend Page & Navigation Map

| Route | Page / Component | Access | Navigation Flow |
| :--- | :--- | :--- | :--- |
| `/` | `HomePage` | Public | Public Events Directory → click event → `/event/:slug` |
| `/login` | `LoginPage` | Public | Unified Login → `/dashboard` (`organization`) or `/admin` (`admin`) |
| `/signup` | `SignupPage` | Public | Organization Registration (with optional logo) → `/dashboard` |
| `/event/:slug` | `PublicEventPage` | Public | Public event landing page & registration → confirmation |
| `/event/:slug/confirmation/:verificationToken` | `RegistrationConfirmationPage` | Public | Perforated QR pass & downloadable PNG ticket |
| `/verify/:verificationToken` | `VerifyRegistrationPage` | Public | Public QR verification status (no PII exposed) |
| `/dashboard` | `DashboardPage` | Organization | Bento KPIs, upcoming/past events, recent registrations |
| `/profile` | `ProfilePage` | Organization | Organization profile & logo settings |
| `/events` | `EventListPage` | Organization | Filterable horizontal event cards → `/events/:id` |
| `/events/create` | `CreateEventPage` | Organization | 6-step vertical-rail `EventWizard` → `/events/:id` |
| `/events/:id` | `EventDetailPage` | Organization | Event workspace overview, status actions & gallery |
| `/events/:id/builder` | `LandingPageBuilderPage` | Organization | Visual Page Studio (`dnd-kit`, 9 sections, 2 templates, preview) |
| `/events/:id/form-builder` | `FormBuilderPage` | Organization | Dynamic Form Schema Builder (`dnd-kit`, 10 field types, preview) |
| `/events/:id/tickets` | `TicketManagementPage` | Organization | Capacity settings, timezone-aware window & free ticket tiers |
| `/events/:id/participants` | `ParticipantsPage` | Organization | Paginated attendee table, filters, slide-over drawer & CSV export |
| `/events/:id/analytics` | `EventAnalyticsPage` | Organization | Recharts `AreaChart` & `BarChart` analytics |
| `/events/:id/edit` | `EditEventPage` | Organization | 6-step `EventWizard` in edit mode → `/events/:id` |
| `/admin/login` | Redirect (`Navigate`) | Public | Redirects seamlessly to `/login` |
| `/admin` | `AdminDashboardPage` | Admin | Platform-wide statistics overview |
| `/admin/organizations` | `AdminOrganizationsPage` | Admin | Organization directory & activate/deactivate controls |
| `/admin/events` | `AdminEventsPage` | Admin | Event moderation (takedown/restore) & visitor reports |
| `*` | `NotFoundPage` | Any | 404 screen with link back to `/` |

---

## 3. Features

### Completed — Core Modules (1–9)
1. **Organization Authentication & Profile:** Signup with duplicate email validation & Pillow logo validation, unified JWT login/logout with refresh rotation + blacklisting, and profile editing.
2. **Organization Dashboard:** Live ORM statistics, upcoming/past event splits, recent registrations, empty/loading/error states, and quick event creation.
3. **Event Management:** 6-step wizard, create/edit/delete, draft/publish/unpublish/close/reopen/cancel status lifecycle, and date/time/mode validation on both frontend and backend.
4. **Visual Landing Page Builder:** 9 structured section types, add/edit/delete/show-hide, custom image uploads, color & font customization, saved configuration reload, and live Desktop/Mobile preview using the exact public renderer.
5. **Dynamic Registration Form Builder:** 11 predefined fields + custom fields, 10 input types, required/optional flags, selection options, validation rules (`min_length`, `max_length`, `min_value`, `max_value`, regex pattern), live preview, and strict server-side validation rejecting unconfigured fields.
6. **Ticket Categories & Atomic Capacity Control:** Multiple free ticket categories, overall event cap, registration start/end windows (converted between browser local time and Django UTC via `dateUtils.js`), live remaining seat counts, and automatic closure when sold out or outside the window.
7. **Publishing & Public Links:** Unique readable slugs (`/event/<slug>`), public directory `/`, draft protection (`404` for unpublished/inactive org events), and visitor abuse reporting.
8. **Participant Registration:** Dynamic validation, unique `EVT-YYYY-XXXXXX` registration ID, non-blocking confirmation email, confirmation pass page, and public verification endpoint.
9. **Event Management Dashboard:** Paginated participant list, search by name/email/phone, ticket/date/status filters, detail drawer, UTF-8 CSV export including custom answers, and destructive confirmation dialogs.

### Completed — Bonus Features
- **Platform Admin Panel:** Overview stats, organization activation/deactivation, event takedown/restoration, and report moderation (`/admin`).
- **Two Landing Page Templates:** `Modern Conference` and `Minimal Professional Event` sharing the same structured data model.
- **Drag-and-Drop Reordering:** `@dnd-kit` sorting for both landing page sections and dynamic form fields, paired with up/down accessibility fallback buttons.
- **QR Entry Passes:** Python `qrcode` + Pillow PNG QR generation (`/ticket-qr/`) and downloadable branded ticket card PNG (`/ticket-card/`).
- **Analytics Charts:** Recharts `AreaChart` (registrations over time) and `BarChart` (ticket tier capacity utilization).
- **File Upload Fields:** Dynamic `file` field type storing validated `RegistrationFile` attachments (`PDF`, images, docs up to 5 MB).
- **Extra Event Media:** Multi-image `EventImage` gallery and `promo_video_url` support.

### Remaining / Optional Items
- **Demo Video Walkthrough:** To be recorded and linked in the Live Demo table above.
- **S3 / R2 Object Storage:** Supported out of the box via `USE_S3_MEDIA=True` in `config/settings.py`, optional for free-tier demo deployment (see Section 11).

---

## 4. Security Highlights

- **Password Hashing:** Django PBKDF2 hashing via custom `AbstractBaseUser` (`accounts.User`).
- **JWT Rotation & Blacklisting:** `SimpleJWT` with `30m` access tokens, `7d` rotating refresh tokens, and server-side token blacklisting on logout.
- **Backend Organization Isolation:** Every organization API scopes queries by `organization=request.user.organization` and checks `IsOrganizationUser` + `IsOrganizationOwner`; cross-tenant URL ID tampering is rejected (`403` / `404`).
- **Strict Role Separation:** Admin endpoints enforce `IsPlatformAdmin` (`role == 'admin'` and `is_staff == True`); deactivated organizations are immediately blocked in both login and permission checks.
- **Concurrency-Safe Ticket Allocation:** Public registration executes inside `@transaction.atomic` with `select_for_update()` row locks on `Event` and `TicketCategory`, enforcing both category limits and overall event capacity simultaneously.
- **Upload & Input Validation:** Server-side `validate_image_file` (Pillow verification + extension/5 MB limit) and `validate_dynamic_file` reject spoofed or oversized uploads; public verification excludes email, phone, and form answers.
- **Secret Hygiene:** All secrets load via `python-dotenv` / environment variables; `.env` is git-ignored and `.env.example` holds placeholder values only.

---

## 5. Database Schema (ER Diagram)

Managed exclusively through Django ORM and migrations across 5 modular apps (`accounts`, `organizations`, `events`, `registrations`, `dashboard`).

```mermaid
erDiagram
    User ||--o| Organization : "owns"
    Organization ||--o{ Event : "manages"
    Event ||--o| EventPage : "has config"
    Event ||--o{ PageSection : "contains"
    Event ||--o{ EventImage : "has gallery"
    Event ||--o{ EventReport : "receives"
    Event ||--o{ RegistrationField : "defines form"
    Event ||--o{ TicketCategory : "offers"
    Event ||--o{ Registration : "collects"
    TicketCategory ||--o{ Registration : "allocates"
    Registration ||--o{ RegistrationFile : "attaches"

    User {
        bigint id PK
        string email UK
        string full_name
        string role
        boolean is_active
        boolean is_staff
        datetime created_at
        datetime updated_at
    }
    Organization {
        bigint id PK
        bigint owner_id FK
        string name
        string slug UK
        string email UK
        string phone
        string logo
        text description
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    Event {
        bigint id PK
        bigint organization_id FK
        string title
        string slug UK
        text description
        string category
        date event_date
        time start_time
        time end_time
        string mode
        string venue_name
        text venue_address
        string meeting_link
        string organizer_name
        string organizer_email
        string organizer_phone
        string banner
        string logo
        string promo_video_url
        int max_capacity
        datetime registration_start
        datetime registration_end
        string status
        boolean registrations_open
        datetime created_at
        datetime updated_at
    }
    EventPage {
        bigint id PK
        bigint event_id FK
        string template_key
        json theme_config
        datetime created_at
        datetime updated_at
    }
    PageSection {
        bigint id PK
        bigint event_id FK
        string section_type
        string title
        json content
        int display_order
        boolean is_visible
        datetime created_at
        datetime updated_at
    }
    RegistrationField {
        bigint id PK
        bigint event_id FK
        string field_key
        string label
        string field_type
        boolean is_required
        boolean is_predefined
        json options
        json validation_rules
        int display_order
    }
    TicketCategory {
        bigint id PK
        bigint event_id FK
        string name
        text description
        int total_quantity
        int sold_count
        boolean is_available
        int display_order
    }
    Registration {
        bigint id PK
        string registration_id UK
        uuid verification_token UK
        bigint event_id FK
        bigint ticket_category_id FK
        string participant_name
        string participant_email
        string participant_phone
        json answers
        string status
        boolean confirmation_email_sent
        datetime created_at
    }
    RegistrationFile {
        bigint id PK
        bigint registration_id FK
        string field_key
        string file
        string original_filename
        int file_size
    }
    EventImage {
        bigint id PK
        bigint event_id FK
        string image
        string caption
        int display_order
    }
    EventReport {
        bigint id PK
        bigint event_id FK
        string reporter_email
        string reason
        text details
        string status
    }
```

### Schema Design Notes
- **`PageSection.content` & `EventPage.theme_config` (`JSONField`):** Accommodates 9 distinct landing section structures (schedule items, speaker cards, sponsor logos, FAQs, contact links, etc.) cleanly in one ordered table without sparse columns.
- **`Registration.answers` (`JSONField`) + `RegistrationField`:** Preserves completely dynamic per-event schemas while validating every key, type, option, length, and range server-side against `event.registration_fields`.
- **Duplicate & Concurrency Protection:** `Registration` enforces `UniqueConstraint(fields=['event', 'participant_email'], condition=Q(status='confirmed'))` alongside `select_for_update()` locking on `Event` and `TicketCategory`.

---

## 6. Local Setup & Verification

**Prerequisites:** Python 3.11+ (tested on Python 3.14.6), Node.js 20+ and npm (tested on Node v24.17.0).

1. **Configure Environment Files**
   - Copy root `.env.example` into `backend/.env` (leave `DATABASE_URL` empty to use local SQLite, or set PostgreSQL URL).
   - Optionally set `VITE_API_BASE_URL` in `frontend/.env` (defaults to `http://127.0.0.1:8000/api`, or use the built-in Vite proxy).

2. **Start the Backend (Windows PowerShell)**
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\python.exe -m pip install -r requirements.txt
   .\venv\Scripts\python.exe manage.py migrate
   .\venv\Scripts\python.exe manage.py seed_demo   # optional: creates admin@eventflow.org, demo@technova.org & techfest-2027
   .\venv\Scripts\python.exe manage.py runserver
   ```
   Backend runs at `http://127.0.0.1:8000` (Django database admin at `/django-admin/`).

3. **Start the Frontend**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs at `http://localhost:5173` (`vite.config.js` proxies `/api`, `/media`, `/django-admin`, and `/static` to `http://127.0.0.1:8000`).

### Verified Test & Build Results
- **Backend Automated Test Suite:**
  ```powershell
  backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard registrations
  ```
  `Ran 26 tests in 23.036s — OK` (`System check identified no issues`) covering health check, signup/login/JWT rotation/logout blacklisting, org profile isolation, event CRUD/ownership isolation, landing page builder, dynamic form validation + PDF uploads, atomic ticket capacity + concurrent/sold-out/window checks, QR ticket generation, CSV export, analytics stats, public directory, and platform admin takedowns.
- **Frontend Production Build (`npm run build` in `frontend/`):** Built cleanly in `9.33s` (`dist/assets/index-YKUcOm2H.js` `913.65 kB`, 2121 modules transformed).

---

## 7. Environment Variables

### Backend (`backend/.env` / Render)

| Variable | Description | Required? |
| :--- | :--- | :--- |
| `DJANGO_SECRET_KEY` | Django cryptographic signing key | **Yes** |
| `DJANGO_DEBUG` | `True` locally, `False` in production | Yes |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated allowed hostnames (e.g. `eventflow-tj9o.onrender.com`) | Yes in production |
| `DATABASE_URL` | PostgreSQL connection URL (Neon); leave blank locally for SQLite | Yes in production |
| `CORS_ALLOWED_ORIGINS` | Comma-separated exact frontend origins (no trailing slash) | Yes in production |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated trusted HTTPS origins for Django Admin/CSRF | Yes in production |
| `FRONTEND_BASE_URL` | Exact frontend URL used inside QR verification & email links | Yes |
| `JWT_ACCESS_TOKEN_MINUTES` / `JWT_REFRESH_TOKEN_DAYS` | Access (`30`) and Refresh (`7`) token lifetimes | Optional |
| `EMAIL_BACKEND`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL` | Console backend locally or SMTP credentials in production | Optional |
| `USE_S3_MEDIA`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_ENDPOINT_URL`, `AWS_S3_REGION_NAME`, `AWS_S3_CUSTOM_DOMAIN` | Set `USE_S3_MEDIA=True` to persist uploaded media on S3 / Cloudflare R2 | Optional |

### Frontend (`frontend/.env` / Vercel)

| Variable | Description |
| :--- | :--- |
| `VITE_API_BASE_URL` | Backend REST base URL ending with `/api` (e.g. `https://eventflow-tj9o.onrender.com/api`) |

---

## 8. Deployment

| Component | Platform | Configuration |
| :--- | :--- | :--- |
| **Database** | **Neon Serverless PostgreSQL** | `dj_database_url.parse(DATABASE_URL, conn_max_age=600, conn_health_checks=True)` in `backend/config/settings.py`. |
| **Backend** | **Render** (Python Web Service) | Root Directory: `backend` · Build Command: `./build.sh` (installs requirements, runs `collectstatic --noinput` & `migrate`) · Start Command: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`. Blueprint included in `render.yaml`. |
| **Frontend** | **Vercel** | Root Directory: `frontend` · `frontend/vercel.json` rewrites `/(.*) -> /index.html` so SPA deep links like `/event/<slug>` and `/admin` work directly. |

---

## 9. Complete API Overview

| Group | Method & Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health/` | Public | Service & DB connectivity check |
| **Auth** | `POST /api/auth/signup/`, `login/`, `admin-login/`, `refresh/`, `logout/` · `GET /api/auth/me/` | Public / Authenticated | Signup, unified login, token refresh & session fetch |
| **Org Profile** | `GET`, `PATCH /api/organization/profile/` | Organization | Manage organization details & logo |
| **Dashboard** | `GET /api/dashboard/` | Organization | Live KPI metrics, upcoming/past events, recent registrations |
| **Events** | `GET`, `POST /api/events/` · `GET`, `PUT`, `PATCH`, `DELETE /api/events/{id}/` | Owner Org | Event CRUD & gallery (`/gallery/`) |
| **Publishing** | `POST /api/events/{id}/{publish\|unpublish\|close-registrations\|reopen-registrations\|cancel}/` | Owner Org | Event lifecycle transitions |
| **Page Studio** | `GET`, `PUT /api/events/{id}/page/` · `/sections/`, `/sections/{section_id}/`, `/sections/reorder/`, `/builder-upload/` | Owner Org | Template/theme settings, ordered sections & image uploads |
| **Form Schema** | `GET`, `POST /api/events/{id}/fields/`, `/fields/catalog/`, `/fields/{field_id}/`, `/fields/reorder/` | Owner Org | 11 presets, custom fields & validation schema |
| **Tickets** | `GET`, `POST /api/events/{id}/tickets/`, `/tickets/{ticket_id}/` | Owner Org | Free ticket categories & quantities |
| **Participants & Analytics** | `GET /api/events/{id}/registrations/`, `/{reg_id}/`, `/export/`, `/stats/` | Owner Org | Search/filter attendees, CSV export & Recharts stats |
| **Public** | `GET /api/public/events/`, `/events/{slug}/` · `POST /events/{slug}/register/`, `/report/` · `GET /registrations/{token}/verify/`, `/ticket-qr/`, `/ticket-card/` | Public | Public directory, dynamic landing page, atomic registration, QR & pass PNG |
| **Admin** | `GET /api/admin/overview/` · `/organizations/`, `/{id}/` · `/events/`, `/{id}/` · `/reports/` | Platform Admin | Moderation & platform-wide counts |

---

## 10. Assumptions

- **Free Admission Model:** All ticket categories represent free admission tiers (`sold_count` vs. `total_quantity`) checked alongside overall event `max_capacity`.
- **Timezone Handling:** Django evaluates `registration_start` and `registration_end` in UTC (`TIME_ZONE = 'UTC'`, `USE_TZ = True`). The React frontend (`frontend/src/utils/dateUtils.js`) automatically converts browser-local `<input type="datetime-local">` values to UTC ISO strings on save and displays them in the visitor/organizer's local timezone.
- **One Confirmed Registration per Email per Event:** Enforced at the database level via `unique_confirmed_email_per_event`.
- **Identity Extraction:** Even when an organizer customizes form fields, Django resolves canonical participant name, email, and phone from predefined keys or matching `email`/`phone`/`short_text` field types.
- **Event Status vs. Past Dates:** Existing events past their event date remain editable and manageable; organizers control registration cutoff via `registration_end` or **Close Regs**.

---

## 11. Known Limitations & Issues

- **Free-Tier Cold Start:** Render's free web service spins down when idle; allow 30–90 seconds for the initial wake-up request.
- **Ephemeral Media on Free Render Instances:** Without `USE_S3_MEDIA=True` (Cloudflare R2 / AWS S3), locally uploaded event banners/logos and registration file uploads are cleared on Render container restarts/redeploys.
- **Email Delivery on Free Demo Hosting:** When SMTP credentials (`EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD`) are omitted or SMTP is unreachable, confirmation email sending degrades gracefully and logs the failure without blocking registration confirmation or QR ticket generation.
- **JWT Storage:** Access and refresh tokens are stored in browser `localStorage` (`tokenStorage.js`) for straightforward cross-origin Vercel ↔ Render SPA deployment; refresh tokens are rotated and blacklisted on server logout.
- **No Rate Limiting:** Public registration and login endpoints rely on standard Django/DRF validation without IP throttling middleware configured.

---

## 12. Project Structure & Changelog

```text
EventManagement/
├── .env.example                  # Root environment variable template
├── render.yaml                   # Render Python + Gunicorn deployment blueprint
├── README.md                     # Technical & deployment documentation
├── backend/
│   ├── build.sh                  # Render build script (install, collectstatic, migrate)
│   ├── manage.py
│   ├── requirements.txt
│   ├── config/                   # settings.py, urls.py, validators.py, tests.py
│   ├── accounts/                 # Custom User, role permissions, JWT serializers, seed_demo
│   ├── organizations/            # Multi-tenant Organization model & profile API
│   ├── events/                   # Event, EventPage, PageSection, EventImage, EventReport
│   ├── registrations/            # RegistrationField, TicketCategory, Registration, QR/PNG/CSV
│   └── dashboard/                # OrganizationDashboardView, EventAnalyticsView & Admin APIs
└── frontend/
    ├── vercel.json               # Vercel SPA rewrite configuration
    ├── package.json
    ├── vite.config.js            # Dev proxy (/api, /media, /django-admin, /static)
    └── src/
        ├── App.jsx               # Public, Auth, Organization, Workspace & Admin routes
        ├── utils/                # tokenStorage.js, errorUtils.js, dateUtils.js
        ├── services/             # Axios API client & modular service wrappers
        ├── context/              # AuthContext.jsx, ToastContext.jsx
        ├── routes/               # ProtectedRoute.jsx
        ├── layouts/              # PublicLayout, AuthLayout, OrganizationLayout, EventWorkspaceLayout, AdminLayout
        ├── components/           # ui/, wizard/, gallery/, builder/, formBuilder/, templates/
        └── pages/                # Route-level React JSX pages
```

### Recent Changelog
- **v1.2.1 (2026-12-11):** Added `frontend/src/utils/dateUtils.js` for local `datetime-local` ↔ UTC ISO conversion across `TicketManagementPage.jsx` and `EventWizard.jsx`, localized opening-time display on `PublicEventPage.jsx`, Neon `conn_health_checks=True`, live Vercel/Render/Neon deployment & admin user provisioning, and restructured `README.md`.
- **v1.2.0 (2026-12-10):** Unified `/login` for both Organizations and Admins, public event directory on `/`, and Vite `/django-admin` proxy.
- **v1.1.0 (2026-12-10):** Editorial UI redesign (`#F7F6F2` alabaster, `#18181B` charcoal, `#0D6E5B` emerald, floating workspace dock, slide-over attendee drawer, boarding-pass confirmation ticket).
- **v1.0.0 (2026-12-10):** Completed Modules 1–9 + Platform Admin Panel, QR PNG tickets, Recharts analytics, dynamic file uploads, gallery & Render/Vercel configs.
