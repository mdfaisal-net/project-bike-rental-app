# 🚲 Bike Rental Application

A full-stack bike rental platform where users can register, search available bikes, view pricing and live availability, book a bike and receive a unique QR code for pickup, and manage their booking history — all backed by a lightweight embedded SQLite database.

---

## Table of Contents

- [Project Overview](#project-overview)
- [System Architecture & Tech Stack](#system-architecture--tech-stack)
- [Project Structure](#project-structure)
- [Endpoints / Entry Points](#endpoints--entry-points)
- [Environment Config](#environment-config)
- [Getting Started](#getting-started)
- [Maintainers](#maintainers)
- [Integration & Dependencies](#integration--dependencies)
- [Technical Configuration](#technical-configuration)
- [Quality & Compliance](#quality--compliance)
- [Documentation & Resources](#documentation--resources)
- [Deployment Status](#deployment-status)

---

## Project Overview

The Bike Rental Application allows end users to:

- Register and log in securely.
- Search and filter bikes by name, model, or type.
- View bike details, including **base price + per-hour price** and a computed total for a selected duration.
- Book a bike and instantly receive a **unique QR code with a booking ID**.
- See a live **"Occupied" / "Available" / "Under Maintenance" badge** on bikes so other users know real-time availability (refreshed via polling).
- View **upcoming rentals** (with the option to cancel) and **booking history** (past/completed/cancelled).
- Read the **FAQ** and **Terms & Conditions** pages.

Administrators can additionally manage the bike inventory (create, update, delete bikes) through a protected admin section.

The application follows **Object-Oriented Programming (OOP)** principles on the backend (entities, services, controllers, repositories, each with a single responsibility) and was implemented using **Agile, iterative delivery** — built and independently verified phase-by-phase (data layer → auth → bikes → bookings → frontend → static pages).

---

## System Architecture & Tech Stack

The project is a **monorepo** with two independently runnable applications:

```mermaid
flowchart LR
    subgraph Client["client/ — React SPA"]
        UI[React + TypeScript UI]
    end

    subgraph Server["server/ — REST API"]
        Ctrl[Controllers]
        Svc[Services]
        Repo[TypeORM Repositories]
    end

    DB[(SQLite File DB)]

    UI -- REST/JSON + JWT --> Ctrl
    Ctrl --> Svc
    Svc --> Repo
    Repo --> DB
```

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript, Vite, React Router, Axios |
| Backend | Node.js + Express + TypeScript |
| ORM / Data Access | TypeORM (repository pattern, entity classes) |
| Database | SQLite (lightweight, file-based, zero external setup — `better-sqlite3` driver) |
| Authentication | JWT (`jsonwebtoken`) + password hashing (`bcryptjs`) |
| QR Code Generation | `qrcode` (server-side, base64 PNG encoding the booking ID) |
| Styling | Plain CSS (`index.css`) |

### Backend OOP Structure

| Concern | Location |
|---|---|
| Domain entities | [server/src/entities](server/src/entities) — `User`, `Bike`, `Booking` |
| Business logic | [server/src/services](server/src/services) — `AuthService`, `BikeService`, `BookingService`, `QrCodeService` |
| HTTP layer | [server/src/controllers](server/src/controllers) — thin controllers delegating to services |
| Routing | [server/src/routes](server/src/routes) |
| Cross-cutting concerns | [server/src/middleware](server/src/middleware) — `authMiddleware`, `adminMiddleware`, `errorMiddleware` |
| Errors | [server/src/errors/AppError.ts](server/src/errors/AppError.ts) — typed application errors with HTTP status codes |
| DB config | [server/src/config/data-source.ts](server/src/config/data-source.ts) |
| Seed data | [server/src/seed/seed.ts](server/src/seed/seed.ts) |

### Frontend Structure

| Concern | Location |
|---|---|
| Pages/routes | [client/src/pages](client/src/pages) |
| Reusable components | [client/src/components](client/src/components) — `BikeCard`, `OccupiedBadge`, `QrCodeDisplay`, `Navbar`, `ProtectedRoute` |
| Auth state | [client/src/context/AuthContext.tsx](client/src/context/AuthContext.tsx) |
| API clients | [client/src/services](client/src/services) — `api.ts`, `authService.ts`, `bikeService.ts`, `bookingService.ts` |
| Live polling | [client/src/hooks/usePolling.ts](client/src/hooks/usePolling.ts) — polls bike availability every 5s |

---

## Project Structure

```
project-elitea-cs/
├── server/                # Express + TypeScript REST API
│   ├── src/
│   │   ├── config/        # TypeORM data source config
│   │   ├── entities/      # User, Bike, Booking
│   │   ├── services/      # Business logic (OOP)
│   │   ├── controllers/   # HTTP handlers
│   │   ├── routes/        # Express routers
│   │   ├── middleware/    # Auth, admin, error handling
│   │   ├── errors/        # AppError
│   │   ├── seed/          # DB seed script
│   │   ├── app.ts         # Express app factory
│   │   └── server.ts      # Entry point
│   ├── data/               # SQLite database file (generated at runtime)
│   ├── .env                # Server environment variables
│   └── package.json
├── client/                # React + TypeScript SPA (Vite)
│   ├── src/
│   │   ├── pages/          # Route-level pages
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # AuthContext
│   │   ├── services/       # Axios API wrappers
│   │   ├── hooks/           # usePolling
│   │   └── types.ts         # Shared TS types/enums
│   ├── .env                 # Client environment variables
│   └── package.json
└── README.md
```

---

## Endpoints / Entry Points

**Base URL (dev):** `http://localhost:4000/api`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login, returns JWT + user profile |
| GET | `/api/auth/me` | User | Get current authenticated user's profile |
| GET | `/api/bikes` | Public | Search/list bikes (`q`, `type`, `location`, `status` query params) |
| GET | `/api/bikes/status` | Public | Lightweight `{ id: status }` map used for live-polling occupancy badges |
| GET | `/api/bikes/:id` | Public | Get bike details |
| POST | `/api/bikes` | Admin | Create a bike |
| PUT | `/api/bikes/:id` | Admin | Update a bike |
| DELETE | `/api/bikes/:id` | Admin | Delete a bike |
| POST | `/api/bookings` | User | Book a bike (`bikeId`, `hours`) — computes price, generates QR code |
| GET | `/api/bookings/:id` | User | Get a single booking (incl. QR code) |
| GET | `/api/bookings/history` | User | Completed/cancelled bookings |
| GET | `/api/bookings/upcoming` | User | Upcoming/active bookings |
| PUT | `/api/bookings/:id/cancel` | User | Cancel a booking; bike reverts to `AVAILABLE` |

**Frontend entry points (dev):** `http://localhost:5173`

| Route | Page |
|---|---|
| `/login`, `/register` | Authentication |
| `/bikes`, `/bikes/:id` | Bike search & details |
| `/bookings/:id/confirmation` | Booking confirmation + QR code |
| `/bookings/upcoming`, `/bookings/history` | Upcoming rentals / history |
| `/admin/bikes` | Admin bike management (admin role only) |
| `/faq`, `/terms` | FAQ / Terms & Conditions |

---

## Environment Config

### `server/.env`

| Variable | Description | Example |
|---|---|---|
| `PORT` | API server port | `4000` |
| `JWT_SECRET` | Secret used to sign JWTs — **change in production** | `bike-rental-super-secret-change-me` |
| `JWT_EXPIRES_IN` | Token expiry | `8h` |
| `DB_PATH` | Path to the SQLite file | `./data/bike-rental.sqlite` |
| `CLIENT_ORIGIN` | Allowed CORS origin (the SPA's URL) | `http://localhost:5173` |

### `client/.env`

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API | `http://localhost:4000/api` |

> ⚠️ `.env` files are excluded via `.gitignore` and must never be committed with production secrets.

---

## Getting Started

**Prerequisites:** Node.js 18+ and npm.

> **Windows/PowerShell note:** if `npm` is blocked by execution policy, use `npm.cmd` instead.

```powershell
# 1. Install & seed the backend (creates admin user + sample bikes)
cd server
npm install
npm run seed
npm run dev        # starts API on http://localhost:4000

# 2. In a second terminal, install & run the frontend
cd client
npm install
npm run dev        # starts SPA on http://localhost:5173
```

**Demo admin credentials (from seed script):**
`admin@bikerental.com` / `Admin@123`

---

## Maintainers

| Name | Role | Contact |
|---|---|---|
| John | Project Owner / Backend Lead | john@bikerental.com |
| David | Frontend Lead | david@bikerental.com |
| Rahul | QA / Release | rahul.kl@bikerental.com |

> Update this table with the actual team members responsible for this repository.

---

## Integration & Dependencies

**Backend (`server/package.json`):**
- `express` — HTTP server/routing
- `typeorm` + `better-sqlite3` — ORM and embedded SQLite driver
- `jsonwebtoken` — JWT issuing/verification
- `bcryptjs` — password hashing
- `qrcode` — server-side QR code generation
- `cors`, `dotenv` — CORS handling and env var loading
- `class-validator` — available for request payload validation
- Dev tooling: `typescript`, `ts-node`, `ts-node-dev`

**Frontend (`client/package.json`):**
- `react`, `react-dom` — UI library
- `react-router-dom` — client-side routing
- `axios` — HTTP client with JWT interceptor
- Dev tooling: `vite`, `typescript`

No third-party/external services (payment gateways, cloud storage, email providers, etc.) are integrated in the current version — this is a self-contained demo application.

---

## Technical Configuration

- **Language:** TypeScript (strict mode) on both frontend and backend.
- **Database:** SQLite, `synchronize: true` in TypeORM for rapid development (auto-creates schema from entities). For a production rollout, replace with versioned migrations.
- **Auth:** Stateless JWT bearer tokens (`Authorization: Bearer <token>`), stored client-side in `localStorage`.
- **Live availability:** Client polls `GET /api/bikes/status` every 5 seconds (`usePolling` hook) — a WebSocket-based push was intentionally deferred in favor of simplicity.
- **Pricing formula:** `totalPrice = basePrice + (pricePerHour × hours)`.
- **QR code payload:** JSON `{ bookingId }`, encoded server-side as a base64 PNG data URL.

---

## Quality & Compliance

- Passwords are hashed with `bcryptjs` (never stored or transmitted in plain text).
- JWTs are signed with a server-side secret and expire after a configurable duration.
- CORS is restricted to the configured `CLIENT_ORIGIN`.
- Centralized error handling (`AppError` + `errorMiddleware`) avoids leaking internal stack traces to clients.
- Role-based access control (`USER` / `ADMIN`) enforced via middleware on admin-only endpoints.
- Input validation performed at the service layer boundary before persisting data.
- **Not yet implemented (recommended follow-ups):** automated unit/integration test suite, rate limiting, refresh-token rotation, HTTPS enforcement, and centralized logging/monitoring — these should be added before any production deployment.

---

## Documentation & Resources

| Resource | Link |
|---|---|
| GitHub Repository | https://github.com/mdfaisal-net/project-bike-rental-app |
| API Documentation | _Not yet published — see [Endpoints / Entry Points](#endpoints--entry-points) above for the current REST contract; consider generating OpenAPI/Swagger docs_ |
| JIRA Board | https://jiraeu.epam.com/browse/EPMCDMETST-58510 |

---

## Deployment Status

| Environment | Status |
|---|---|
| Local / Development | ✅ Running (`server` on `:4000`, `client` on `:5173`) |
| Staging | ⬜ Not deployed |
| Production | ⬜ Not deployed |

This application currently runs locally only, using a file-based SQLite database. Before deploying to a shared environment, review the [Quality & Compliance](#quality--compliance) follow-ups, externalize secrets (`JWT_SECRET`), and choose a hosting target (e.g., containerized deployment with a persistent volume for the SQLite file, or migrate to a managed relational database).
