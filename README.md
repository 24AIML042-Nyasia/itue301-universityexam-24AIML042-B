# MediSlot — Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks · Open-Book Practical Exam · Set B
Roll: 24AIML042 · Batch B

MediSlot lets patients book and track clinic appointments, doctors move visits
through a status workflow, and frequently-read data (the doctor list) is served
from an in-memory cache so the morning rush never blocks the API.

**Stack:** React 18 (Vite) + React Router v6 · Express.js · MongoDB + Mongoose ·
JWT (jsonwebtoken) + bcryptjs · node-cache · Node.js EventEmitter

---

## Repository layout

```
/backend   Express REST API (server.js, routes, middleware, models, events, seed)
/frontend  React SPA (pages, components, context)
```

## How to run

### 1. Prerequisites
- Node.js 18+
- MongoDB running locally on `mongodb://localhost:27017`

### 2. Backend
```bash
cd backend
cp .env.example .env        # then edit MONGO_URI / JWT_SECRET / PORT
npm install
npm run seed                # seeds 3 doctors (one unavailable)
node seed/createDoctorUser.js   # optional: doctor login account
npm start                   # node server.js — API on http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # Vite dev server (see terminal for URL)
```

### MongoDB setup
Install MongoDB Community Server (or run the `mongo` Docker image) and make
sure the service listens on port 27017. The database `medislot` is created
automatically on first write. MongoDB Compass can be used to inspect the
`users`, `doctors` and `appointments` collections.

### Test accounts
| Role    | Email                | Password | Created by                  |
|---------|----------------------|----------|-----------------------------|
| Doctor  | doctor@medislot.com  | doc1234  | `node seed/createDoctorUser.js` |
| Patient | (register via API)   | —        | `POST /api/v1/auth/register`     |

---

## API endpoints (all under /api/v1)

| Method | Endpoint                        | Access     | Purpose                                    |
|--------|---------------------------------|------------|--------------------------------------------|
| POST   | /auth/register                  | Public     | Register a patient (bcrypt, role forced)  |
| POST   | /auth/login                     | Public     | Issue JWT (id + role, 1h expiry)          |
| GET    | /doctors                        | Public     | Doctor list, served via 60s node-cache    |
| PATCH  | /doctors/:id                    | Doctor     | Toggle isAvailable + invalidate cache     |
| POST   | /appointments                   | Patient    | Book (fee computed server-side, 409 clash)|
| GET    | /appointments/my                | Patient    | Own appointments, newest first, populated |
| PATCH  | /appointments/:id/cancel       | Owner only | Cancel (403 for non-owner, 400 if not booked) |
| PATCH  | /appointments/:id/status       | Doctor     | Advance status one step forward           |

Plus `GET /health`. Middleware pipeline: `requestLogger` (global) →
`authGuard` (JWT) → `authorize(role)` → `validateAppointment` →
404 handler → global error handler.

### Richardson Maturity Model

This API reaches **Level 2** of the Richardson Maturity Model. It uses proper
HTTP verbs (GET/POST/PATCH) and meaningful status codes (200/201/400/401/403/
409/404), but does not implement HATEOAS hypermedia links in responses, which
would be required for Level 3.

---

## Task 2 — Bundle size before / after lazy loading

`npm run build` measured with DoctorPanel imported eagerly vs
`React.lazy + Suspense`:

| Build                    | Main JS bundle | Separate DoctorPanel chunk |
|--------------------------|----------------|----------------------------|
| Before lazy loading      | 174.22 kB     | — (no separate chunk)      |
| After React.lazy         | 174.41 kB     | 1.07 kB (DoctorPanel-…js)  |

The DoctorPanel code now ships as its own chunk and is downloaded **only**
when the `/doctor` route is opened (verified in DevTools Network tab under
Slow 3G). Patients never download the doctor panel code.

## Task 5 — Cache response-time evidence (GET /doctors)

| # | X-Cache | Response time (ms) |
|---|---------|--------------------|
| 1 | MISS    | 58.1               |
| 2 | MISS    | 24.0               |
| 3 | MISS    | 23.9               |
|   | **Avg MISS** | **35.3**     |
| 1 | HIT     | 11.8               |
| 2 | HIT     | 12.7               |
| 3 | HIT     | 14.6               |
|   | **Avg HIT**  | **13.0**     |

Interpretation: cache HITs average ~13 ms versus ~35 ms for MISSes, so
serving the doctor list from memory is roughly 2.7× faster and removes the
MongoDB round-trip from the hot morning-rush path.

Cache invalidation: `PATCH /doctors/:id` deletes the single cache key
`doctors:all`, so the next GET is a MISS and returns updated availability.

### Event-driven evidence

Console log after booking (POST /appointments responds 201 immediately; the
2-second simulated SMS runs in the background):

```
[REMINDER] start  2026-12-08T08:21:06.068Z appt=MS1796718066062-419
[POST] [/api/v1/appointments] [201] [25.0 ms]
[POST] [/api/v1/appointments] [409] [9.2 ms]
[REMINDER] done    2026-12-08T08:21:08.079Z appt=MS1796718066062-419 -> SMS for Test Patient: Dr. Anita Rao on 2026-12-09 at 09:00
```

The requestLogger line for the 201 appears **before** `[REMINDER] done`,
proving the response was sent without waiting for the background work.
The listener wraps its work in try/catch, so failures are logged and never
crash the server.

## Task 5d — Scaling analysis (3 instances behind a load balancer)

`node-cache` is per-process, so each of the 3 instances keeps its own copy:
after a doctor toggles availability on instance A, instances B and C still
serve stale cached lists for up to 60 s. It should be replaced by a shared
cache such as Redis, which all instances read and invalidate together. The
in-process `EventEmitter` only delivers events to listeners inside the same
process, so a booking on instance A never triggers the reminder listener on
B/C — events must go through a shared broker (Redis pub/sub or a message
queue) to reach exactly one consumer. The slot-clash check is a
read-then-write race across instances: two patients can both pass the
`findOne` clash check on different instances and both insert. The fix is to
rely on the unique-ish compound constraint — e.g. create a unique index on
{doctorId, date, timeSlot} filtered to non-cancelled status or a unique
partial index, and map the duplicate-key 11000 error to 409 — making the
write itself the atomic check. Together these changes keep every instance
stateless: all shared state moves to Redis/MongoDB, so the load balancer can
route any request to any instance.

---

## Error mapping (Task 4)

- `ValidationError` → 400 with a list of messages
- Duplicate key (11000, e.g. email registered twice) → 409
- `CastError` (invalid ObjectId) → 400
- Password hash is never returned (schema `select: false`)

## Fee rule (Task 1/4)

In-person = the doctor's `consultationFee`; video = 80% rounded to the
nearest rupee (₹500 doctor → ₹400 video). The fee is computed **on the
server** in POST /appointments; any fee sent by the client is ignored. The
frontend derives the same value during render for the live "Payable fee"
display.
