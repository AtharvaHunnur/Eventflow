# EventFlow — Full-Stack Event Management & Registration Platform

> **Continuous Technical Documentation**
> This `README.md` is updated incrementally at every development phase and strictly reflects the actual codebase state. Planned items are explicitly marked as *Planned* until implemented and tested.

---

## A. Project Overview

### Project Purpose & Problem Statement
Organizers of conferences, college fests, workshops, and meetups frequently rely on disconnected tools—one tool to build a landing page, another for Google Forms registration, spreadsheets for capacity tracking, and manual emails for confirmations. **EventFlow** solves this by providing a unified, multi-tenant SaaS platform where organizations can create events, visually design public landing pages without code, configure dynamic registration forms, manage free ticket categories with strict concurrency-safe capacity limits, publish public event URLs, issue QR-verified tickets, and track participants and analytics.

### Target Users
1. **Organizations (Event Organizers):** Sign up, manage organization profiles, build events, customize landing pages & registration forms, manage ticket capacity, view analytics, and export participants.
2. **Public Visitors / Participants:** Browse published event landing pages without logging in, select available ticket categories, submit dynamic registration forms, receive email confirmations, and download QR tickets.
3. **Platform Administrators:** Manage registered organizations (activate/deactivate), moderate events (takedown inappropriate events), and monitor platform-wide statistics.

### Technology Stack
| Layer | Technologies |
|---|---|
| **Frontend** | React.js (JSX), Vite, React Router DOM, Axios, Tailwind CSS, Lucide React, Recharts, `@dnd-kit` |
| **Backend** | Python 3.14, Django 5.2, Django REST Framework (DRF), DRF SimpleJWT, `django-cors-headers` |
| **Database** | SQLite (local development), PostgreSQL via `psycopg` + `dj-database-url` (production), Django ORM exclusively |
| **Utilities & Media** | Pillow, `qrcode`, Python `csv`, `python-dotenv`, WhiteNoise, Gunicorn, `django-storages` (S3/R2 optional) |

### Architecture & Frontend–Backend Communication
- Strictly decoupled **SPA frontend** (`frontend/`) and **REST API backend** (`backend/`).
- In local development, Vite (`http://localhost:5173`) proxies `/api/*` and `/media/*` requests to Django (`http://127.0.0.1:8000`).
- In production, Axios communicates over HTTPS using `VITE_API_BASE_URL` with JWT Bearer authentication (`Authorization: Bearer <access_token>`), automatic refresh-token rotation, and CORS/CSRF protection.

---

## B. Complete Project Structure

### Current Repository Layout (Phase 1)
```text
EventManagement/
├── .env.example                  # Template of all backend and frontend environment variables
├── .gitignore                    # Git exclusions (venv, node_modules, db.sqlite3, .env, media)
├── README.md                     # Continuous technical & architectural documentation
├── backend/
│   ├── manage.py                 # Django CLI entry point
│   ├── requirements.txt          # Pinned Python dependencies
│   ├── config/
│   │   ├── __init__.py
│   │   ├── settings.py           # Environment-driven Django, DRF, JWT, CORS, Storage & Email config
│   │   ├── urls.py               # Root URL router (currently exposes /api/health/ and /django-admin/)
│   │   ├── wsgi.py               # Gunicorn WSGI entry point
│   │   ├── asgi.py               # ASGI entry point
│   │   └── tests.py              # Phase 1 health endpoint automated tests
│   ├── accounts/                 # [Phase 2] Custom User model, JWT auth, role permissions
│   ├── organizations/            # [Phase 2] Organization profiles and ownership isolation
│   ├── events/                   # [Phase 3–4] Event CRUD, EventPage, PageSection, media & public views
│   ├── registrations/            # [Phase 5–8] Dynamic fields, tickets, atomic registrations, QR, CSV
│   └── dashboard/                # [Phase 3, 8, 9] Org dashboard stats, event analytics, platform admin APIs
└── frontend/
    ├── index.html                # HTML shell with Google Fonts (Inter, Playfair Display, Space Grotesk)
    ├── package.json              # React 18, Vite, Tailwind, Axios, Recharts, dnd-kit, Lucide dependencies
    ├── postcss.config.js         # PostCSS configuration for Tailwind CSS
    ├── tailwind.config.js        # Tailwind CSS scan paths and typography configuration
    ├── vite.config.js            # Vite config with /api and /media dev proxy to Django
    └── src/
        ├── main.jsx              # React root mount
        ├── App.jsx               # Root router (Phase 1 FoundationCheckPage verifying /api/health/)
        ├── index.css             # Tailwind base styles
        └── services/
            └── api.js            # Shared Axios instance
```

### Planned Frontend & Backend Expansion (Phases 2–9)
- `frontend/src/context/` — `AuthContext.jsx`, `ToastContext.jsx`
- `frontend/src/routes/` — `AppRoutes.jsx`, `ProtectedRoute.jsx`
- `frontend/src/layouts/` — `AuthLayout.jsx`, `OrganizationLayout.jsx`, `EventWorkspaceLayout.jsx`, `AdminLayout.jsx`, `PublicLayout.jsx`
- `frontend/src/components/` — Reusable UI primitives, multi-step wizard steps, dnd-kit landing page builder & templates, dynamic form builder & renderer, ticket manager, participant modal & QR ticket card
- `frontend/src/pages/` — Auth, Organization Dashboard, Event Workspace, Public Event & Confirmation, and Platform Admin pages

---

## C. Frontend Page & Navigation Documentation

### Planned Route Mapping Table
*(Routes marked `[Implemented]` are active in code; `[Planned]` routes will be implemented in Phases 2–9.)*

| Route URL | Page / Component | User Role | Auth | Entry / Navigation Flow | Status |
|---|---|---|---|---|---|
| `/` | `FoundationCheckPage` *(temp)* → `HomePage` | Public | None | Root entry; verifies API health in Phase 1; links to Login/Signup/Public Events | Implemented (Phase 1) |
| `/login` | `LoginPage` | Public | None | Navbar/CTA → Login → `/dashboard` | Planned (Phase 2) |
| `/signup` | `SignupPage` | Public | None | Login/CTA → Signup → `/dashboard` | Planned (Phase 2) |
| `/dashboard` | `DashboardPage` | Organization | JWT (`organization`) | Login → Dashboard; displays stats & quick actions | Planned (Phase 3) |
| `/profile` | `ProfilePage` | Organization | JWT (`organization`) | TopNavbar profile menu → Organization Profile | Planned (Phase 2) |
| `/events` | `EventListPage` | Organization | JWT (`organization`) | Sidebar → Events | Planned (Phase 3) |
| `/events/create` | `CreateEventPage` | Organization | JWT (`organization`) | Dashboard/Events → 6-Step Event Wizard → `/events/:id` | Planned (Phase 3) |
| `/events/:id` | `EventDetailPage` | Organization | JWT (`organization`) | Event List → Event Overview & Publish Controls | Planned (Phase 3) |
| `/events/:id/builder` | `LandingPageBuilderPage` | Organization | JWT (`organization`) | Event Tabs → Visual Landing Page Builder & Live Preview | Planned (Phase 4) |
| `/events/:id/form-builder` | `FormBuilderPage` | Organization | JWT (`organization`) | Event Tabs → Dynamic Registration Form Builder | Planned (Phase 5) |
| `/events/:id/tickets` | `TicketManagementPage` | Organization | JWT (`organization`) | Event Tabs → Ticket Categories & Capacity Settings | Planned (Phase 6) |
| `/events/:id/participants` | `ParticipantsPage` | Organization | JWT (`organization`) | Event Tabs → Participant Search, Filter & CSV Export | Planned (Phase 8) |
| `/events/:id/analytics` | `EventAnalyticsPage` | Organization | JWT (`organization`) | Event Tabs → Recharts Trends & Category Breakdown | Planned (Phase 8) |
| `/event/:slug` | `PublicEventPage` | Public | None | Public Share URL → Dynamic Template + Dynamic Registration | Planned (Phase 6–7) |
| `/event/:slug/confirmation/:registrationId` | `RegistrationConfirmationPage` | Public | None | Registration Submit → Confirmation & Downloadable QR Ticket | Planned (Phase 7) |
| `/verify/:verificationToken` | `VerifyRegistrationPage` | Public | None | QR Scan URL → Safe Ticket Verification Status | Planned (Phase 7) |
| `/admin/login` | `AdminLoginPage` | Public | None | Direct URL → Admin Login → `/admin` | Planned (Phase 9) |
| `/admin` | `AdminDashboardPage` | Admin | JWT (`admin`) | Admin Login → Platform Overview | Planned (Phase 9) |
| `/admin/organizations` | `AdminOrganizationsPage` | Admin | JWT (`admin`) | Admin Sidebar → Activate/Deactivate Organizations | Planned (Phase 9) |
| `/admin/events` | `AdminEventsPage` | Admin | JWT (`admin`) | Admin Sidebar → Moderate / Takedown Events | Planned (Phase 9) |
| `*` | `NotFoundPage` | Any | None | Unmatched routes → 404 screen with safe return links | Planned (Phase 2) |

---

## D. Page-to-Page Rendering & Component Relationships

Currently in Phase 1, `App.jsx` renders `FoundationCheckPage` inside `BrowserRouter` and calls `GET /api/health/` via `src/services/api.js`.

Planned component hierarchy for upcoming phases:
- `OrganizationLayout` wraps `Sidebar`, `TopNavbar` (with profile menu), and `<Outlet />`.
- `EventWorkspaceLayout` wraps an event-level tab bar (`Overview`, `Landing Page`, `Registration Form`, `Tickets`, `Participants`, `Analytics`) plus status/publish controls.
- `PublicEventPage` dynamically reads `page.template_key` (`modern_conference` or `minimal_professional`), `page.theme_config`, `sections`, `ticket_categories`, and `registration_fields` from Django and passes them into the selected template component and `DynamicFormRenderer`.

---

## E. Backend API Documentation

### Implemented Endpoints (Phase 1)

| Method | Endpoint | Auth | Purpose | Consuming Page |
|---|---|---|---|---|
| `GET` | `/api/health/` | AllowAny | Returns `{ status, service, database }` after executing `SELECT 1` | `FoundationCheckPage` |

### Planned Endpoints (Phases 2–9)
- **Authentication (`accounts`)**: `POST /api/auth/signup/`, `POST /api/auth/login/`, `POST /api/auth/admin-login/`, `POST /api/auth/refresh/`, `POST /api/auth/logout/`, `GET /api/auth/me/`
- **Organization (`organizations`)**: `GET/PATCH /api/organization/profile/`
- **Dashboard (`dashboard`)**: `GET /api/dashboard/`
- **Events (`events`)**: `GET/POST /api/events/`, `GET/PUT/PATCH/DELETE /api/events/{id}/`, `POST /api/events/{id}/publish/`, `POST /api/events/{id}/unpublish/`, `POST /api/events/{id}/close-registrations/`, `POST /api/events/{id}/reopen-registrations/`, `POST /api/events/{id}/cancel/`, `GET/POST /api/events/{id}/gallery/`, `DELETE /api/events/{id}/gallery/{image_id}/`
- **Landing Page Builder (`events`)**: `GET/PUT /api/events/{id}/page/`, `GET/POST /api/events/{id}/sections/`, `PATCH/DELETE /api/events/{id}/sections/{section_id}/`, `POST /api/events/{id}/sections/reorder/`
- **Form Builder (`registrations`)**: `GET/POST /api/events/{id}/fields/`, `PATCH/DELETE /api/events/{id}/fields/{field_id}/`, `POST /api/events/{id}/fields/reorder/`
- **Tickets (`registrations`)**: `GET/POST /api/events/{id}/tickets/`, `PATCH/DELETE /api/events/{id}/tickets/{ticket_id}/`
- **Public (`events` & `registrations`)**: `GET /api/public/events/{slug}/`, `POST /api/public/events/{slug}/register/`, `GET /api/public/registrations/{verification_token}/verify/`, `GET /api/public/registrations/{verification_token}/ticket-qr/`, `POST /api/public/events/{slug}/report/`
- **Participants & Analytics (`registrations` & `dashboard`)**: `GET /api/events/{id}/registrations/`, `GET /api/events/{id}/registrations/{registration_id}/`, `GET /api/events/{id}/export/`, `GET /api/events/{id}/stats/`
- **Platform Admin (`dashboard`)**: `GET /api/admin/overview/`, `GET /api/admin/organizations/`, `PATCH /api/admin/organizations/{id}/`, `GET /api/admin/events/`, `PATCH /api/admin/events/{id}/`

---

## F. Database Documentation & ER Diagram

*(Models will be created and migrated starting in Phase 2. Below is the designed relational schema.)*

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
```

---

## G. Authentication & Security Architecture

- **Password Hashing:** Django's PBKDF2 password hashing via `AbstractBaseUser`.
- **JWT Tokens:** `djangorestframework-simplejwt` with 30-minute access tokens, 7-day refresh tokens, `ROTATE_REFRESH_TOKENS=True`, and `BLACKLIST_AFTER_ROTATION=True`.
- **Organization Data Isolation:** Every organization endpoint filters querysets by `organization=request.user.organization` and uses custom DRF permissions (`IsOrganizationUser`, `IsOrganizationOwner`) so changing an ID in the URL returns `403`/`404` rather than exposing another organization's data.
- **Admin Isolation:** Admin routes require `role == 'admin'` and `is_staff == True`.
- **Concurrency-Safe Capacity:** Public registration executes inside `transaction.atomic()` with `select_for_update()` locking on both `Event` and `TicketCategory`.
- **Upload Validation:** Extension allowlists and 5 MB max file size enforced server-side.

---

## H. Feature Checklist & Status

- [x] **Phase 1: Project initialization, React + Vite + Tailwind + Django + DRF + health check** *(Completed)*
- [ ] Organization authentication & profile management
- [ ] Organization dashboard
- [ ] Event creation wizard & management
- [ ] Landing page builder & dual templates
- [ ] Dynamic registration form builder
- [ ] Ticket categories & concurrency-safe capacity
- [ ] Publishing & public event URLs
- [ ] Participant registration, confirmation email & QR tickets
- [ ] Event management dashboard, analytics charts & CSV export
- [ ] Platform admin panel

---

## I. Environment & Setup Instructions

### Prerequisites
- Python 3.11+ (tested on Python 3.14.6)
- Node.js 20+ and npm (tested on Node v24.17.0 / npm 12.2.1)

### Backend Setup
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\python.exe -m pip install -r requirements.txt
# Copy ..\.env.example to .env and configure values
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py runserver
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## J. Deployment Documentation
*(To be completed with live Render + Vercel + PostgreSQL configuration and verified URLs in Phase 10.)*

---

## K. Testing Documentation

### Phase 1 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config`):** `Ran 1 test in 0.005s — OK` (`HealthCheckTests.test_health_endpoint_returns_ok` verifying `GET /api/health/` returns HTTP 200 and DB connectivity).
- **Frontend (`npm run build` in `frontend/`):** Verified Vite + Tailwind CSS production bundle compilation.

---

## L. Development Changelog

### v0.1.0 — Phase 1: Project Initialization (2026-12-10)
- **Created:** `.gitignore`, `.env.example`, `README.md`, `backend/requirements.txt`, `backend/manage.py`, `backend/config/{settings,urls,wsgi,asgi,tests}.py`, app scaffolds (`accounts`, `organizations`, `events`, `registrations`, `dashboard`), `frontend/{package.json,vite.config.js,tailwind.config.js,postcss.config.js,index.html}`, `frontend/src/{main.jsx,App.jsx,index.css,services/api.js}`.
- **Verified:** Python 3.14 virtual environment packages installed; npm packages installed; Django `/api/health/` test passed; Vite build verification executed.
- **Note:** On Windows environments with Application Control policies blocking `pip.exe`, invoke Python module scripts via `backend\venv\Scripts\python.exe -m pip ...`.

---

## M. Architectural Decisions & Assumptions
1. **Separate `EventPage` + `PageSection` models:** Storing theme/template config on `EventPage` and individual ordered sections in `PageSection` (with `JSONField` content) enables atomic section edits, visibility toggles, and dnd-kit reordering without rewriting the entire page payload.
2. **Canonical + JSONField Registration Storage:** `Registration` stores `participant_name`, `participant_email`, and `participant_phone` as indexed columns alongside the full `answers` JSONField so search, duplicate-prevention constraints, and CSV export remain fast and reliable across arbitrary custom forms.
3. **Opaque QR Verification Token:** QR codes encode a non-PII verification URL (`/verify/<verification_token>`) so scanning never leaks personal participant details.
4. **JWT Transport:** Access/refresh tokens are issued via DRF SimpleJWT; refresh rotation and blacklisting on logout are enabled to mitigate replay risk.
