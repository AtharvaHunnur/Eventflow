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
- In local development, Vite (`http://localhost:5173`) proxies `/api/*`, `/media/*`, `/django-admin/*`, and `/static/*` requests to Django (`http://127.0.0.1:8000`).
- In production, Axios communicates over HTTPS using `VITE_API_BASE_URL` with JWT Bearer authentication (`Authorization: Bearer <access_token>`), automatic refresh-token rotation, and CORS/CSRF protection.

---

## B. Complete Project Structure

### Repository Layout
```text
EventManagement/
├── .env.example                  # Template of all backend and frontend environment variables
├── .gitignore                    # Git exclusions (venv, node_modules, db.sqlite3, .env, media)
├── README.md                     # Continuous technical & architectural documentation
├── backend/
│   ├── manage.py                 # Django CLI entry point
│   ├── requirements.txt          # Pinned Python dependencies
│   ├── config/
│   │   ├── settings.py           # Environment-driven Django, DRF, SimpleJWT, AUTH_USER_MODEL, CORS, Storage & Email config
│   │   ├── urls.py               # Root URL router (/django-admin/, /api/health/, /api/auth/, /api/organization/, /api/events/, /api/dashboard/, /api/admin/, /api/public/, /api/)
│   │   ├── validators.py         # Pillow-backed image & document upload validation (extension, size, decoding)
│   │   ├── wsgi.py / asgi.py
│   │   └── tests.py              # Health endpoint test
│   ├── accounts/
│   │   ├── models.py             # Custom User model (email login, organization/admin roles) + UserManager
│   │   ├── permissions.py        # IsOrganizationUser, IsOrganizationOwner, IsPlatformAdmin
│   │   ├── serializers.py        # Signup, Login, AdminLogin, Logout, UserSerializer, JWT pair builder
│   │   ├── views.py / urls.py / admin.py / tests.py
│   │   ├── management/commands/seed_demo.py # Idempotent demo organization, admin, event & sample registration seeder
│   │   └── migrations/0001_initial.py
│   ├── organizations/
│   │   ├── models.py             # Organization tenant model (owner, name, slug, email, phone, logo, is_active)
│   │   ├── serializers.py / views.py / urls.py / admin.py / tests.py
│   │   └── migrations/0001_initial.py
│   ├── events/
│   │   ├── models.py             # Event, EventImage, EventPage, PageSection, EventReport models
│   │   ├── services.py           # Default EventPage & PageSection initializer (ensure_default_event_page)
│   │   ├── serializers.py        # Event, EventImage, EventPage, PageSection, PublicEventSummarySerializer, PublicEventSerializer, EventReportSerializer
│   │   ├── views.py              # Event CRUD, gallery, status, builder & public event/report views
│   │   ├── urls.py / public_urls.py # /api/events/* and /api/public/events/*
│   │   ├── admin.py / tests.py
│   │   └── migrations/0001..0003
│   ├── registrations/
│   │   ├── models.py             # RegistrationField, TicketCategory, Registration & RegistrationFile models
│   │   ├── services.py           # Predefined catalog, validation, capacity checks, email sender, QR & PNG ticket pass renderer
│   │   ├── serializers.py        # RegistrationField, TicketCategory, Registration & PublicRegistrationVerification serializers
│   │   ├── views.py              # Field/Ticket CRUD, atomic register, verify, QR/card PNG, participant search/filter & CSV export
│   │   ├── urls.py               # /api/events/{id}/fields/*, /tickets/*, /registrations/*, /export/, /api/public/*
│   │   ├── admin.py / tests.py
│   │   └── migrations/0001..0003
│   └── dashboard/
│       ├── views.py              # OrganizationDashboardView & EventAnalyticsView (Recharts time-series + category breakdown)
│       ├── admin_views.py        # AdminOverviewView, AdminOrganizationList/DetailView, AdminEventList/DetailView, AdminReportListView
│       ├── urls.py / admin_urls.py # /api/dashboard/ and /api/admin/*
│       └── tests.py              # Dashboard aggregation, event analytics & platform admin isolation tests
├── render.yaml                   # Render blueprint for Django + Gunicorn deployment
└── frontend/
    ├── index.html
    ├── package.json
    ├── vercel.json               # Vercel SPA rewrite configuration
    ├── postcss.config.js / tailwind.config.js / vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx               # BrowserRouter with Public, Auth, Protected Organization, Event Workspace & Admin routes, 404
        ├── index.css
        ├── utils/                # tokenStorage.js, errorUtils.js, dateUtils.js
        ├── services/             # api.js, authService.js, eventService.js, builderService.js, formBuilderService.js, ticketService.js, participantService.js, publicService.js, dashboardService.js, adminService.js
        ├── context/              # AuthContext.jsx, ToastContext.jsx
        ├── routes/               # ProtectedRoute.jsx
        ├── layouts/              # AuthLayout.jsx, OrganizationLayout.jsx, EventWorkspaceLayout.jsx, AdminLayout.jsx, PublicLayout.jsx
        ├── components/
        │   ├── ui/               # Button, Input, Select, Textarea, Card, Badge, Spinner, Skeleton, EmptyState, ConfirmDialog
        │   ├── wizard/           # EventWizard.jsx (6-step create/edit wizard)
        │   ├── events/           # EventGalleryManager.jsx (multi-image gallery uploader)
        │   ├── builder/          # SortableSectionList.jsx (dnd-kit + up/down), SectionEditorPanel.jsx, ThemeCustomizer.jsx
        │   ├── formBuilder/      # DynamicFormRenderer.jsx, FieldEditorPanel.jsx
        │   └── templates/        # LandingPageRenderer.jsx, TemplateModernConference.jsx, TemplateMinimalProfessional.jsx
        └── pages/                # HomePage, LoginPage, SignupPage, DashboardPage, ProfilePage, EventListPage, CreateEventPage, EditEventPage, EventDetailPage, LandingPageBuilderPage, FormBuilderPage, TicketManagementPage, ParticipantsPage, EventAnalyticsPage, PublicEventPage, RegistrationConfirmationPage, VerifyRegistrationPage, AdminDashboardPage, AdminOrganizationsPage, AdminEventsPage, NotFoundPage (plus legacy AdminLoginPage.jsx superseded by /login)
```

---

## C. Frontend Page & Navigation Documentation

### Frontend Route Mapping Table

| Route URL | Page / Component | User Role | Auth | Entry / Navigation Flow | Status |
|---|---|---|---|---|---|
| `/` | `HomePage` | Public | None | Public Events Directory displaying all live published events with search, category & mode filters | Implemented |
| `/login` | `LoginPage` | Public | None | Unified login for Organization (`/dashboard`) & Platform Admin (`/admin`) | Implemented |
| `/signup` | `SignupPage` | Public | None | Navbar/Login CTA → Multipart Signup (with optional logo) → `/dashboard` | Implemented |
| `/dashboard` | `DashboardPage` | Organization | JWT (`organization`) | Login/Signup → Bento KPI metrics, upcoming schedule, past archive & recent registrations | Implemented |
| `/profile` | `ProfilePage` | Organization | JWT (`organization`) | Top Command Bar / Avatar Menu → Organization Settings & Logo | Implemented |
| `/events` | `EventListPage` | Organization | JWT (`organization`) | Top Command Bar → Horizontal Event Row Cards (search, status pills, quick jump, delete confirm) | Implemented |
| `/events/create` | `CreateEventPage` | Organization | JWT (`organization`) | Command Bar `+ New Event` → 6-Step Vertical-Rail `EventWizard` → `/events/:id` | Implemented |
| `/events/:id` | `EventDetailPage` | Organization | JWT (`organization`) | Event List → `EventWorkspaceLayout` Overview, Quick Launch Cards, Status Controls & Gallery | Implemented |
| `/events/:id/edit` | `EditEventPage` | Organization | JWT (`organization`) | Event Workspace Pill Dock (`Settings`) → 6-Step `EventWizard` (Edit mode) → `/events/:id` | Implemented |
| `/events/:id/builder` | `LandingPageBuilderPage` | Organization | JWT (`organization`) | Event Pill Dock (`Page Studio`) → Visual Builder (`dnd-kit`, 9 sections, 2 templates, Desktop/Mobile preview) | Implemented |
| `/events/:id/form-builder` | `FormBuilderPage` | Organization | JWT (`organization`) | Event Pill Dock (`Form Schema`) → Dynamic Form Builder (11 presets, 10 types, `dnd-kit` + live preview) | Implemented |
| `/events/:id/tickets` | `TicketManagementPage` | Organization | JWT (`organization`) | Event Pill Dock (`Tickets`) → Free Ticket Categories, Capacity Limits & Registration Window | Implemented |
| `/events/:id/participants` | `ParticipantsPage` | Organization | JWT (`organization`) | Event Pill Dock (`Attendees`) → Paginated Table, Search/Filters, Right Inspector Drawer & CSV Export | Implemented |
| `/events/:id/analytics` | `EventAnalyticsPage` | Organization | JWT (`organization`) | Event Pill Dock (`Analytics`) → Recharts `AreaChart` Trends & `BarChart` Category Breakdown | Implemented |
| `/event/:slug` | `PublicEventPage` | Public | None | Public Share URL → Dynamic Template, Seat Availability, Ticket Picker & Registration Submission | Implemented |
| `/event/:slug/confirmation/:verificationToken` | `RegistrationConfirmationPage` | Public | None | Registration Submit → Perforated Entry Pass, QR Code & Downloadable PNG Ticket | Implemented |
| `/verify/:verificationToken` | `VerifyRegistrationPage` | Public | None | QR Scan URL → Safe Ticket Verification Status (no PII exposed) | Implemented |
| `/admin/login` | Redirect (`Navigate`) | Public | None | Redirects seamlessly to unified `/login` | Implemented |
| `/admin` | `AdminDashboardPage` | Admin | JWT (`admin`) | Unified Login (`role=admin`) → Platform Overview Metrics | Implemented |
| `/admin/organizations` | `AdminOrganizationsPage` | Admin | JWT (`admin`) | Admin Top Console → Search & Activate/Deactivate Organizations | Implemented |
| `/admin/events` | `AdminEventsPage` | Admin | JWT (`admin`) | Admin Top Console → Moderate/Takedown Events & View Reports | Implemented |
| `*` | `NotFoundPage` | Any | None | Unmatched routes → 404 screen with link to `/` | Implemented |

---

## D. Page-to-Page Rendering & Component Relationships

- `App.jsx` wraps the router in `ToastProvider` and `AuthProvider` (`AuthContext` hydrates the session on boot via `GET /api/auth/me/`).
- `PublicLayout` renders a sticky alabaster top bar, `<Outlet />` (`HomePage`), and minimal footer.
- `AuthLayout` wraps `LoginPage` and `SignupPage` on a centered architectural dot-grid canvas.
- `ProtectedRoute` enforces `organization` vs `admin` roles before rendering `OrganizationLayout` (top horizontal pill-segmented command bar + `+ New Event` CTA + avatar menu) or `AdminLayout` (obsidian top console bar).
- `EventWorkspaceLayout` wraps event pages in a studio command header with live status dots and a floating segmented pill dock (`Overview`, `Page Studio`, `Form Schema`, `Tickets`, `Attendees`, `Analytics`, `Settings`).

---

## E. Backend API Documentation

### Complete Backend API Reference

| Method | Endpoint | Auth / Permission | Purpose | Consuming Page |
|---|---|---|---|---|
| `GET` | `/api/health/` | AllowAny | Returns `{ status, service, database }` | Diagnostic |
| `POST` | `/api/auth/signup/` | AllowAny | Creates `User` + `Organization` atomically; returns user, org & JWT pair | `SignupPage` |
| `POST` | `/api/auth/login/` | AllowAny | Unified authentication for both `organization` and `admin` roles returning role-scoped JWT pair | `LoginPage` |
| `POST` | `/api/auth/admin-login/` | AllowAny | Dedicated admin-only login endpoint (`role=admin`, `is_staff=True`) | API / Legacy |
| `POST` | `/api/auth/refresh/` | AllowAny (Refresh token) | Rotates refresh token & issues new access token | `api.js` interceptor |
| `POST` | `/api/auth/logout/` | IsAuthenticated | Blacklists submitted refresh token | `OrganizationLayout` |
| `GET` | `/api/auth/me/` | IsAuthenticated | Returns current user & active organization profile | `AuthContext` |
| `GET` | `/api/organization/profile/` | `IsOrganizationUser` | Returns authenticated organization's own profile | `ProfilePage` |
| `PATCH` | `/api/organization/profile/` | `IsOrganizationUser` | Updates `name`, `phone`, `description`, `logo` (multipart/JSON) | `ProfilePage` |
| `GET` | `/api/dashboard/` | `IsOrganizationUser` | Real-time ORM summary stats, upcoming/past events, recent registrations | `DashboardPage` |
| `GET` / `POST` | `/api/events/` | `IsOrganizationUser` | List (filterable by `status` & `search`) or create events for own org | `EventListPage`, `CreateEventPage` |
| `GET` / `PUT` / `PATCH` / `DELETE` | `/api/events/{id}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Retrieve, update, or delete an owned event | `EventDetailPage`, `EditEventPage` |
| `POST` | `/api/events/{id}/{publish\|unpublish\|close-registrations\|reopen-registrations\|cancel}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Transition event status or registration availability | `EventWorkspaceLayout` |
| `GET` / `POST` / `DELETE` | `/api/events/{id}/gallery/` & `gallery/{image_id}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Manage multiple promotional gallery images | `EventGalleryManager` |
| `GET` / `PUT` | `/api/events/{id}/page/` | `IsOrganizationUser`, `IsOrganizationOwner` | Fetch/initialize or bulk-save `EventPage` template, theme & sections | `LandingPageBuilderPage` |
| `GET` / `POST` | `/api/events/{id}/sections/` | `IsOrganizationUser`, `IsOrganizationOwner` | List or append a new `PageSection` | `LandingPageBuilderPage` |
| `PATCH` / `DELETE` | `/api/events/{id}/sections/{section_id}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Update or remove a section & normalize order | `LandingPageBuilderPage` |
| `POST` | `/api/events/{id}/sections/reorder/` | `IsOrganizationUser`, `IsOrganizationOwner` | Persist ordered section IDs atomically | `LandingPageBuilderPage` |
| `POST` | `/api/events/{id}/builder-upload/` | `IsOrganizationUser`, `IsOrganizationOwner` | Validate & upload custom hero/speaker/sponsor image | `SectionEditorPanel` |
| `GET` / `POST` | `/api/events/{id}/fields/` | `IsOrganizationUser`, `IsOrganizationOwner` | List (auto-seeds 3 starter fields) or add dynamic form field | `FormBuilderPage` |
| `GET` | `/api/events/{id}/fields/catalog/` | `IsOrganizationUser`, `IsOrganizationOwner` | Retrieve all 11 predefined field presets | `FormBuilderPage` |
| `PATCH` / `DELETE` | `/api/events/{id}/fields/{field_id}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Update field label, options, rules or delete field | `FieldEditorPanel` |
| `POST` | `/api/events/{id}/fields/reorder/` | `IsOrganizationUser`, `IsOrganizationOwner` | Persist ordered registration field IDs atomically | `FormBuilderPage` |
| `GET` / `POST` | `/api/events/{id}/tickets/` | `IsOrganizationUser`, `IsOrganizationOwner` | List (auto-seeds `General Pass`) or create free ticket category | `TicketManagementPage` |
| `PATCH` / `DELETE` | `/api/events/{id}/tickets/{ticket_id}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Update quantity/availability or delete unused category | `TicketManagementPage` |
| `GET` | `/api/public/events/` | AllowAny | List all published events from active organizations (filterable by `search`, `category`, `mode`) | `HomePage` |
| `GET` | `/api/public/events/{slug}/` | AllowAny | Fetch published event landing page, visible sections, fields, tickets & availability | `PublicEventPage` |
| `POST` | `/api/public/events/{slug}/report/` | AllowAny | Submit moderation report on a published event | `PublicEventPage` |
| `POST` | `/api/public/events/{slug}/register/` | AllowAny | Atomic capacity-locked registration, dynamic validation, email & QR token | `PublicEventPage` |
| `GET` | `/api/public/registrations/{verification_token}/verify/` | AllowAny | Safe public ticket verification status (excludes email/answers) | `VerifyRegistrationPage`, `RegistrationConfirmationPage` |
| `GET` | `/api/public/registrations/{verification_token}/ticket-qr/` | AllowAny | Render QR code PNG pointing to verification URL | `RegistrationConfirmationPage` |
| `GET` | `/api/public/registrations/{verification_token}/ticket-card/` | AllowAny | Downloadable PNG pass with event info, registration ID & embedded QR | `RegistrationConfirmationPage` |
| `GET` | `/api/events/{id}/registrations/` | `IsOrganizationUser`, `IsOrganizationOwner` | Paginated participant list (search + ticket/date/status filters) | `ParticipantsPage` |
| `GET` | `/api/events/{id}/registrations/{reg_id}/` | `IsOrganizationUser`, `IsOrganizationOwner` | Full participant details, answers & uploaded file links | `ParticipantsPage` |
| `GET` | `/api/events/{id}/export/` | `IsOrganizationUser`, `IsOrganizationOwner` | Stream filtered participants & dynamic form answers as CSV | `ParticipantsPage` |
| `GET` | `/api/events/{id}/stats/` | `IsOrganizationUser`, `IsOrganizationOwner` | Capacity stats, ticket breakdown & Recharts registration trends | `EventAnalyticsPage` |
| `GET` | `/api/admin/overview/` | `IsPlatformAdmin` | Platform-wide org, event, registration & report counts | `AdminDashboardPage` |
| `GET` / `PATCH` | `/api/admin/organizations/` & `{id}/` | `IsPlatformAdmin` | List organizations or activate/deactivate an organization | `AdminOrganizationsPage` |
| `GET` / `PATCH` | `/api/admin/events/` & `{id}/` | `IsPlatformAdmin` | List all events or take down / restore an event | `AdminEventsPage` |
| `GET` | `/api/admin/reports/` | `IsPlatformAdmin` | List visitor-submitted event moderation reports | `AdminEventsPage` |

---

## F. Database Documentation & ER Diagram

Implemented relational schema across 5 Django apps (`accounts`, `organizations`, `events`, `registrations`, `dashboard`), managed exclusively via Django ORM and migrations.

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
- [x] **Phase 2: Organization authentication, JWT rotation/blacklisting & profile management** *(Completed)*
- [x] **Phase 3: Organization dashboard, 6-step event wizard, event CRUD & multi-image gallery** *(Completed)*
- [x] **Phase 4: Visual landing page builder, dnd-kit + up/down reordering, 9 section types & 2 templates** *(Completed)*
- [x] **Phase 5: Dynamic registration form builder (11 presets, 10 field types, validation rules & live preview)** *(Completed)*
- [x] **Phase 6: Ticket categories, capacity windows, publishing & public event pages** *(Completed)*
- [x] **Phase 7: Participant registration, atomic capacity lock, confirmation email & downloadable QR tickets** *(Completed)*
- [x] **Phase 8: Event participant management, search/filters, CSV export & Recharts analytics** *(Completed)*
- [x] **Phase 9: Platform administrator panel (org activation, event moderation & reports)** *(Completed)*
- [x] **Phase 10: Deployment configs (`render.yaml`, `vercel.json`, `build.sh`), demo seeder & full test verification** *(Completed locally; ready for live cloud deploy)*

### Skipped / Deferred Items & Limitations
- **Live Cloud Deployment URL:** No cloud hosting credentials (Render/Vercel/PostgreSQL/S3) are configured in this local workspace, so live cloud provisioning is documented in Section J below with `render.yaml`, `backend/build.sh`, and `frontend/vercel.json` ready to deploy.
- **Demo Video Walkthrough:** Recorded walkthrough to be captured by the presenter after deploying to Render + Vercel.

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

### Optional Demo Data, Unified Login & Database Portal
To populate a ready-to-demo organization, published event (`/event/techfest-2027`), dynamic form, ticket tiers, and platform admin account locally:
```bash
.\venv\Scripts\python.exe manage.py seed_demo
```
- **Unified Login URL:** `http://localhost:5173/login` (automatically routes to `/dashboard` for organizations or `/admin` for platform administrators)
- **Organization Demo Account:** `demo@technova.org` / `DemoOrg#2027`
- **Platform Admin Account:** `admin@eventflow.org` / `AdminPass#2027`
- **Django Database Admin Portal:** `http://localhost:5173/django-admin/` (proxied by Vite) or `http://127.0.0.1:8000/django-admin/` using the Platform Admin credentials above.
- **SQLite File:** `backend/db.sqlite3` (inspectable via `manage.py shell`, `manage.py dbshell`, or any SQLite viewer).

---

## J. Deployment Documentation

### 1. Backend on Render (with PostgreSQL & Persistent Media)
1. Provision a managed **PostgreSQL** instance (Render Postgres / Neon) and note its `DATABASE_URL`.
2. Provision an **S3-compatible object storage bucket** (Cloudflare R2 or AWS S3) for persistent media uploads (`USE_S3_MEDIA=True`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_ENDPOINT_URL`) so banners, logos, and registration attachments persist across redeploys.
3. Deploy the `backend/` directory using [render.yaml](render.yaml) (Build: `./build.sh` running `pip install`, `collectstatic --noinput`, and `migrate`; Start: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`).
4. Set production environment variables (`DJANGO_DEBUG=False`, strong `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `FRONTEND_BASE_URL`, SMTP credentials, and `DATABASE_URL`).

### 2. Frontend on Vercel
1. Import the repository into Vercel with **Root Directory** set to `frontend`.
2. Set `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api`.
3. `frontend/vercel.json` configures SPA rewrites (`/(.*) -> /index.html`) so deep links like `/event/techfest-2027` and `/admin` work directly.

---

## K. Testing Documentation

### Phase 1 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config`):** `Ran 1 test in 0.005s — OK`.
- **Frontend (`npm run build` in `frontend/`):** Verified Vite + Tailwind CSS production bundle compilation.

### Phase 2 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations`):** `Ran 12 tests in 5.760s — OK`:
  - `AuthenticationTests`: signup with Pillow-validated logo, duplicate email rejection (case-insensitive), invalid image rejection, invalid/valid login, deactivated org login & `/api/auth/me/` block, JWT refresh rotation & logout blacklisting, unauthenticated `/api/auth/me/` block, admin vs organization login separation.
  - `OrganizationProfileTests`: unauthenticated profile access blocked (`401`), admin blocked from org profile endpoint (`403`), organization GET & multipart PATCH profile update.
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `3.78s` (`dist/assets/index-Dyd0Hxcn.js` `272.23 kB`).

### Phase 3 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard`):** `Ran 16 tests in 9.170s — OK`:
  - `EventIsolationAndCrudTests`: multipart event creation with banner/logo, gallery upload, publish/unpublish/close-registrations, date/time/mode validation, and strict Org A vs Org B isolation (`403` on GET/PATCH/DELETE/publish).
  - `DashboardTests`: real-time counts (`total_events`, `active_events`, `upcoming_events`, `past_events`) isolated strictly to the requesting organization.
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `5.92s` (`dist/assets/index-oUb24gO4.js` `321.51 kB`).

### Phase 4 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard`):** `Ran 18 tests in 10.406s — OK`:
  - `LandingPageBuilderTests`: starter page/section initialization, add/edit/toggle visibility/delete sections, atomic section reordering, switching between `modern_conference` and `minimal_professional` templates with custom colors & fonts, Pillow-validated builder image upload, and cross-organization isolation (`403`).
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `4.36s` (`dist/assets/index-BCwLf-pa.js` `414.50 kB`).

### Phase 5 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard registrations`):** `Ran 20 tests in 12.125s — OK`:
  - `FormBuilderTests`: starter field seeding, 11-field catalog, dropdown option validation, CRUD/reordering, `validate_dynamic_answers` enforcement (required, email, phone, range, radio, PDF upload, unconfigured field rejection), and cross-organization isolation (`403`).
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `4.06s` (`dist/assets/index-n36XjEKs.js` `433.48 kB`).

### Phase 6 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard registrations`):** `Ran 21 tests in 14.348s — OK`:
  - `TicketAndPublicEventTests`: draft event hidden on `/api/public/events/{slug}/` (`404`), ticket CRUD & duplicate name rejection, published public payload verification, future registration window blocking, and public event report submission.
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `6.32s` (`dist/assets/index-Dr_kfs85.js` `447.53 kB`).

### Phase 7 Verified Tests
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard registrations`):** `Ran 23 tests in 15.692s — OK`:
  - `PublicRegistrationEmailAndQrTests`: multipart registration with file upload, confirmation email delivery via Django email backend, graceful survival when SMTP raises an error, duplicate email rejection (`409`), ticket sold-out & overall `max_capacity` enforcement (`409`), safe public verification excluding email/answers, QR PNG & downloadable Ticket Card PNG endpoints.
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `5.11s` (`dist/assets/index-CCLn8C7g.js` `458.61 kB`).

### Phase 8–10 Verified Tests & Live Smoke Check
- **Backend (`backend\venv\Scripts\python.exe backend\manage.py test config accounts organizations events dashboard registrations`):** `Ran 25 tests in 19.502s — OK`:
  - `ParticipantManagementAndExportTests`: paginated participants list, search by phone/name/email, ticket category filtering, participant detail modal payload, UTF-8 CSV export including custom dynamic form columns (`College / University`), analytics `/stats/` trends & remaining seats, and strict Org A vs Org B isolation (`403`).
  - `PlatformAdminTests`: ordinary organization blocked (`403`) from `/api/admin/*`, admin overview counts, event takedown removing public visibility (`404`), and organization deactivation blocking org API access (`403`).
- **Demo Seeder & Static Collection:** Verified `python manage.py seed_demo` and `python manage.py collectstatic --noinput` (`154 static files copied`).
- **Live Local HTTP End-to-End Smoke Test:** Started Django `runserver` on `127.0.0.1:8011` and verified `GET /api/health/` (`ok`), `GET /api/public/events/techfest-2027/`, `POST /api/auth/login/` (`demo@technova.org`), and `GET /api/dashboard/` (`total_events=1`, `total_registrations=2`).
- **Frontend (`npm run build` in `frontend/`):** Built cleanly in `9.33s` (`dist/assets/index-YKUcOm2H.js` `913.65 kB`) after adding timezone-aware `datetime-local` UTC conversion (`dateUtils.js`).
- **Latest Full Backend Run:** `Ran 26 tests in 23.036s — OK` (including `PublicEventDirectoryTests`, `System check identified no issues`).

---

## L. Development Changelog

### v1.2.1 — Timezone-Aware Registration Windows & Deployment Fixes (2026-12-11)
- **UTC / Local Timezone Conversion (`dateUtils.js`):** Added `utcIsoToLocalInput()`, `localInputToUtcIso()`, and `getLocalTimezoneName()` in `frontend/src/utils/dateUtils.js` and wired them into `TicketManagementPage.jsx` and `EventWizard.jsx` so browser `datetime-local` inputs convert cleanly between the organizer's local timezone and Django UTC (`TIME_ZONE = 'UTC'`, `USE_TZ = True`).
- **Public Registration Window Clarity:** Updated `PublicEventPage.jsx` so if a published event's registration window has not started yet, the notice displays the formatted local opening date and time.
- **Production Database & Build Fixes:** Enabled `conn_health_checks=True` in `backend/config/settings.py` for Neon serverless PostgreSQL pooler stability and ensured `README.md` reflects verified production builds and tests.

### v1.2.0 — Unified Login, Public Events Directory & Database Portal Proxy (2026-12-10)
- **Unified Login:** Updated `POST /api/auth/login/` and `LoginPage.jsx` so organizations and platform administrators sign in from `/login` and automatically route to `/dashboard` or `/admin`.
- **Public Events Directory:** Added `GET /api/public/events/` (`PublicEventListView`) and replaced the static landing hero on `/` (`HomePage.jsx`) with a live searchable, filterable public event directory for first-time visitors.
- **Vite Dev Proxy:** Added `/django-admin` and `/static` proxies in `frontend/vite.config.js` so `http://localhost:5173/django-admin/` opens the Django database portal directly.

### v1.1.0 — UI Architecture & Design System Redesign (2026-12-10)
- **Design System:** Replaced generic indigo/slate boilerplate with a warm alabaster (`#F7F6F2`), charcoal ink (`#18181B`), and deep emerald (`#0D6E5B`) editorial palette paired with `Plus Jakarta Sans`, `Instrument Serif`, and `JetBrains Mono`.
- **Navigation & Spatial UX:** Replaced standard left-sidebar boilerplate with a sticky top pill-segmented command bar (`OrganizationLayout` & `AdminLayout`), floating studio pill dock (`EventWorkspaceLayout`), vertical left-rail `EventWizard`, horizontal calendar-badge `EventListPage` rows, slide-over participant detail drawer (`ParticipantsPage`), perforated boarding-pass confirmation (`RegistrationConfirmationPage`), and centered dot-grid `AuthLayout`.
- **Verification:** Re-ran all 25 backend tests (`23.548s — OK`) and production Vite build (`8.94s`).

### v1.0.0 — Phases 8–10: Participants, Analytics, Admin Panel & Deployment Config (2026-12-10)
- **Backend:** Added participant filtering/pagination/CSV export (`registrations/views.py`), `EventAnalyticsView` (`dashboard/views.py`), full `PlatformAdmin` moderation APIs (`dashboard/admin_views.py`), `seed_demo` management command, `render.yaml`, and `backend/build.sh`.
- **Frontend:** Built `ParticipantsPage`, `EventAnalyticsPage` (Recharts `AreaChart` & `BarChart`), `AdminLayout`, `AdminLoginPage`, `AdminDashboardPage`, `AdminOrganizationsPage`, `AdminEventsPage`, and `frontend/vercel.json`.

### v0.7.0 — Phase 7: Participant Registration, Email & QR Tickets (2026-12-10)
- **Backend:** Added `registrations.Registration` & `RegistrationFile` + migration `0003`, atomic `select_for_update()` registration allocation, confirmation email sender with graceful error handling, `qrcode` + Pillow ticket pass PNG generator, and safe verification endpoint.
- **Frontend:** Wired `PublicEventPage` submission and built `RegistrationConfirmationPage` and `VerifyRegistrationPage`.

### v0.6.0 — Phase 6: Ticket Categories & Public Event Pages (2026-12-10)
- **Backend:** Added `registrations.TicketCategory` & `events.EventReport` + migrations, `compute_event_availability()`, ticket CRUD endpoints, `PublicEventDetailView`, and `PublicEventReportView`.
- **Frontend:** Built `ticketService.js`, `publicService.js`, `TicketManagementPage`, and `PublicEventPage` rendering the event's dynamic template, live seat counts, and dynamic form schema.

### v0.5.0 — Phase 5: Dynamic Registration Form Builder (2026-12-10)
- **Backend:** Added `registrations.RegistrationField` + migration `0001`, 11-preset catalog, `validate_dynamic_answers()`, field CRUD/catalog/reorder endpoints, and automated tests.
- **Frontend:** Built `formBuilderService.js`, `DynamicFormRenderer` (all 10 field types + client validation), `FieldEditorPanel`, and `FormBuilderPage` (`dnd-kit` + up/down ordering + live validation preview).

### v0.4.0 — Phase 4: Visual Landing Page Builder & Templates (2026-12-10)
- **Backend:** Added `events.EventPage` and `events.PageSection` + migration `0002`, `events/services.py`, theme/section serializers, page/section/reorder/builder-upload endpoints, and automated tests.
- **Frontend:** Built `builderService.js`, `SortableSectionList` (`@dnd-kit` + up/down fallback), `SectionEditorPanel` (all 9 section types + custom image uploads), `ThemeCustomizer`, `TemplateModernConference`, `TemplateMinimalProfessional`, `LandingPageRenderer`, and `LandingPageBuilderPage` with Desktop/Mobile live preview and Save/Restore controls.

### v0.3.0 — Phase 3: Event Management & Organization Dashboard (2026-12-10)
- **Backend:** Implemented `events.Event` and `events.EventImage` models + migration, `EventSerializer` date/time/mode/media validation, organization-isolated `events` views/urls, and `dashboard.OrganizationDashboardView`.
- **Frontend:** Built `DashboardPage` with live stats & skeleton states, `EventListPage`, 6-step `EventWizard` (`CreateEventPage` & `EditEventPage`), `EventWorkspaceLayout`, `EventDetailPage`, and `EventGalleryManager`.

### v0.2.0 — Phase 2: Database Models & Authentication (2026-12-10)
- **Backend:** Implemented `accounts.User` (`AbstractBaseUser`), `organizations.Organization`, `config/validators.py` (Pillow + size/extension checks), DRF permissions (`IsOrganizationUser`, `IsOrganizationOwner`, `IsPlatformAdmin`), JWT auth & profile endpoints, initial migrations, and 11 new automated tests.
- **Frontend:** Built JWT Axios refresh interceptor, `AuthContext`, `ToastContext`, `ProtectedRoute`, `AuthLayout`, `OrganizationLayout`, `PublicLayout`, reusable UI kit (`components/ui/*`), `HomePage`, `LoginPage`, `SignupPage`, `ProfilePage`, `DashboardPage` shell, and `NotFoundPage`.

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

#   E v e n t f l o w 
 
 