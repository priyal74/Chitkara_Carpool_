# Chitkara Carpool – Full-Stack Version

Frontend (HTML/CSS/JS) + Backend (Node.js, Express.js, MongoDB, JWT, bcrypt, Multer).

> **Honest note:** the backend was written and syntax-checked, but it could not be run
> end-to-end where it was generated (no MongoDB / npm access). Run the checklist in
> section 3 once before your viva so any small typo is found early.

---

## 1. How to run

**Install first:** Node.js (v18+) and MongoDB Community Server (or a free MongoDB Atlas URI).

```bash
cd backend
npm install
npm run seed      # creates admin + demo students + demo rides (optional but recommended)
npm start         # API + website on http://localhost:5000
```

Open **http://localhost:5000/index.html** (the backend also serves the frontend, so there are no CORS problems).
You can also open `frontend/` with VS Code Live Server (port 5501); `api.js` then talks to `http://localhost:5000`.

`backend/.env` already contains development values. If you use MongoDB Atlas, change `MONGO_URI`.

| Seeded account | Email | Password |
|---|---|---|
| Admin | admin@chitkara.edu.in | Admin@123 |
| Student | aarav@chitkara.edu.in | Student@123 |
| Student | simran@chitkara.edu.in | Student@123 |

---

## 2. Folder structure

```
chitkara-carpool/
├── frontend/                 <- your original pages (HTML/CSS/JS), now calling the API
│   ├── api.js                <- NEW: one file that talks to the backend
│   ├── admin.html            <- NEW: admin panel
│   └── index/signup/forgot/dashboard/postride/ride/myride/profile/payment/setting ...
└── backend/                  <- NEW
    ├── server.js             <- entry point
    ├── seed.js               <- demo data
    ├── .env                  <- secrets/config (never commit)
    ├── config/db.js          <- MongoDB connection
    ├── models/               <- MongoDB schemas: User, Ride, Booking, PaymentMethod
    ├── routes/               <- URL -> controller mapping (+ which middleware protects it)
    ├── controllers/          <- the actual logic
    ├── middleware/           <- auth.js (JWT + roles), upload.js (Multer), errorHandler.js
    ├── utils/                <- small helpers
    └── uploads/profiles/     <- profile photos saved by Multer
```

This is the **MVC-style pattern**: Model (schema) – Controller (logic) – Routes (URLs); the "View" is the frontend.

---

## 3. Quick test checklist (do this once)

1. `npm start` shows `MongoDB connected` and `Server running`.
2. Open http://localhost:5000/api/health -> JSON "API is running".
3. Sign up a new student -> redirected to login -> log in -> dashboard shows the seeded rides.
4. Post a ride -> it appears on the dashboard and under *My Rides*.
5. Log in as a second student -> open a ride -> *Request Seat* -> seats reduce by 1; click again -> blocked.
6. *My Rides* -> cancel the request -> seat returns.
7. Profile -> upload a photo (JPG/PNG/WEBP < 2 MB) -> a file appears in `backend/uploads/profiles/`.
8. Payment -> add UPI -> refresh -> still there (it is in MongoDB now, not localStorage).
9. Log in as admin -> you land on `admin.html`; log in as a student and open `admin.html` -> "Access denied".
10. Forgot password -> *Get code* -> code appears (and in the backend console) -> reset -> login with new password.

---

## 4. The pipeline: what changed, where, and how

### Before vs after
| | Before | After |
|---|---|---|
| Users | `localStorage.registeredUsers`, **plain-text passwords** | MongoDB `users`, **bcrypt-hashed** passwords |
| Login state | `localStorage.currentUser` (anyone can fake it in DevTools) | **JWT token**, verified by the server on every request |
| Rides / requests | `localStorage` arrays on one browser | MongoDB `rides` and `bookings`, shared by all users |
| Profile photo | base64 string inside localStorage | real file saved by **Multer**; DB stores only its path |
| Payments | localStorage | MongoDB `paymentmethods` (only UPI id / last 4 digits) |
| Seat count | edited in the browser | updated **atomically** by the server |

### Request flow (say this in the viva)
```
Browser page (e.g. dashboard.js)
   -> CarpoolAPI.getRides()                      [frontend/api.js]  adds  Authorization: Bearer <token>
   -> HTTP GET /api/rides
   -> server.js  (cors, express.json)
   -> routes/rideRoutes.js   router.use(protect)  [middleware/auth.js  = AUTHENTICATION]
   -> controllers/rideController.js getRides      (business logic)
   -> models/Ride.js  (Mongoose)  -> MongoDB
   <- JSON response  -> page renders it
   (any error -> middleware/errorHandler.js -> clean JSON message)
```

### A. Node.js + Express.js
- **`backend/server.js`** creates the Express app, adds middleware (`cors`, `express.json`), serves `/uploads` and the `frontend/` folder as static files, mounts six route groups under `/api/...`, and starts listening after MongoDB connects.
- **Routes** (`backend/routes/*`) map URL + HTTP method to a controller and say which middleware guards it.
- **Controllers** (`backend/controllers/*`) hold the logic; `asyncHandler` forwards any error to the central `errorHandler`.

### B. MongoDB (Mongoose models in `backend/models/`)
- **User**: name, email (unique, must be `@chitkara.edu.in`), password (hashed, `select:false`), `role` (`student|admin`), profile fields, `photo` path.
- **Ride**: `driver` (reference to User), pickup, destination, date, time, totalSeats, seatsLeft, price, car details, status.
- **Booking**: `ride` + `passenger` references, status `pending|accepted|rejected|cancelled`. A **unique index on (ride, passenger)** stops duplicate requests even if two clicks race.
- **PaymentMethod**: user reference, type, UPI id or last4 + expiry.
- Each model has `toClient()` which returns the same field names your original frontend code already used, so the UI code needed minimal change.

### C. Authentication (who are you?)
- **Signup** `POST /api/auth/signup` -> validates, rejects duplicate emails, **bcrypt hashes** the password in a `pre('save')` hook (`models/User.js`). `role` is never read from the request, so nobody can sign up as admin.
- **Login** `POST /api/auth/login` -> compares with `bcrypt.compare`, returns a **JWT** (signed with `JWT_SECRET`, expires in 7 days) containing only the user id. Same error for "unknown email" and "wrong password" so attackers cannot discover which emails exist.
- **`protect` middleware** (`middleware/auth.js`): reads `Authorization: Bearer <token>`, `jwt.verify` (checks signature + expiry), loads the user, sets `req.user`. Tokens issued before a password change are rejected.
- **Frontend** (`api.js`): stores the token, attaches it to each request, and redirects to login on a 401. Pages other than login/signup/forgot/terms redirect to login when no token exists.
- **Forgot password**: `POST /forgot-password` creates a 6-digit code, stores only its **SHA-256 hash** with a 15-minute expiry; `POST /reset-password` checks code + expiry, sets the new (hashed) password and deletes the code (one-time use). With no email server, the code is shown on the page and in the server console (development mode).

### D. Authorization (what are you allowed to do?)
1. **Role-based** – `authorize('admin')` in `middleware/auth.js`, applied to every `/api/admin/*` route (`routes/adminRoutes.js`). A student calling them gets **403**.
2. **Ownership-based** (in controllers):
   - only the **driver** can edit / cancel / delete their ride (`assertOwnerOrAdmin` in `rideController.js`);
   - only the **driver** can accept/reject requests on that ride (`updateBookingStatus`);
   - only the **passenger** can cancel their own booking (`cancelBooking`);
   - you cannot request a seat on **your own** ride;
   - payment methods are looked up with `{ _id, user: req.user._id }`, so you can never delete someone else's.
3. The ride's driver is taken from the **token**, never from the request body.

### E. Multer (file upload)
- `middleware/upload.js`: `diskStorage` -> `backend/uploads/profiles/`, filename `userId-timestamp.ext` (the original name is never trusted), `fileFilter` allows only JPG/PNG/WEBP, `limits.fileSize` = 2 MB.
- Route: `PUT /api/users/me/photo` = `protect` -> `uploadProfilePhoto` (Multer) -> `userController.uploadPhoto` (deletes the old file, saves the new path in MongoDB).
- Frontend (`profile.js` -> `CarpoolAPI.uploadPhoto`) sends a `FormData` with field name `photo`. Express serves the saved files at `/uploads/...`.
- Multer is needed because `express.json()` cannot read `multipart/form-data`.

### F. Seat booking logic (good viva topic)
`bookingController.createBooking` reserves a seat with one atomic query:
`Ride.findOneAndUpdate({ _id, seatsLeft: { $gt: 0 } }, { $inc: { seatsLeft: -1 } })`.
If it returns nothing there are no seats. This prevents two students taking the last seat at once. Cancelling or rejecting gives the seat back (`$inc: +1`).

### G. Error handling & validation
- Validation happens in **both** places: the browser (for quick feedback) and the server (the one that actually counts), plus Mongoose schema rules.
- `middleware/errorHandler.js` converts validation errors, bad ids, duplicate keys, Multer errors and JWT errors into clean `{ success:false, message }` responses with the right status (400/401/403/404/409/500).

---

## 5. File-by-file change log

| File | What changed |
|---|---|
| `frontend/api.js` (new) | API client: token storage, `Authorization` header, one function per endpoint, login guard, shared `showMessage` toast |
| `frontend/script.js` (login) | Removed localStorage user lookup + plain-text compare; now `CarpoolAPI.login()`; admin -> `admin.html` |
| `frontend/signup.js` | Removed localStorage user array; now `CarpoolAPI.signup()` |
| `frontend/forgot.html/.js` | Added reset-code field + "Get code" button; uses `forgotPassword` / `resetPassword` |
| `frontend/postride.js` | `saveRide()` now `POST /api/rides` |
| `frontend/dashboard.js` | `loadRides()` now `GET /api/rides`; removed hard-coded sample rides; upcoming-ride card uses bookings + my rides from API |
| `frontend/ride.js` | Reloads ride via `GET /api/rides/:id`; `requestSeat()` now `POST /api/bookings`; button state from server (`alreadyRequested`, `isOwner`) |
| `frontend/myride.js` | Data loaded from `GET /api/bookings/mine` + `GET /api/rides/mine`; cancel uses `PATCH` endpoints |
| `frontend/profile.js` | Profile loaded/saved via `/api/users/me`; photo via Multer upload/delete |
| `frontend/payment.js` | Payment methods via `/api/payments` (card number and CVV are never sent) |
| `frontend/*.html`, `setting.js`, logout in all pages | `api.js` added to every page; logout clears the JWT too |
| `frontend/admin.html` (new) | Admin panel: stats, list/delete users, list/delete rides |
| `backend/**` (new) | Everything in section 2 |

---

## 6. API reference

| Method & URL | Access | Purpose |
|---|---|---|
| POST `/api/auth/signup` | public | create account |
| POST `/api/auth/login` | public | get JWT |
| POST `/api/auth/forgot-password`, `/reset-password` | public | password reset by code |
| GET `/api/auth/me` | logged in | current user |
| GET / PUT `/api/users/me` | logged in | read / update profile |
| PUT / DELETE `/api/users/me/photo` | logged in | upload (Multer) / remove photo |
| POST `/api/rides` | logged in | post a ride |
| GET `/api/rides`, `/api/rides/mine`, `/api/rides/:id` | logged in | list / mine / details |
| PUT `/api/rides/:id`, PATCH `/api/rides/:id/cancel`, DELETE `/api/rides/:id` | **owner or admin** | edit / cancel / delete |
| POST `/api/bookings` | logged in | request a seat |
| GET `/api/bookings/mine` | logged in | my requests |
| GET `/api/bookings/ride/:rideId` | **driver or admin** | requests on my ride |
| PATCH `/api/bookings/:id/status` | **driver of that ride** | accept / reject |
| PATCH `/api/bookings/:id/cancel` | **passenger or admin** | cancel my request |
| GET / POST / DELETE `/api/payments` | logged in (own only) | payment methods |
| GET `/api/admin/stats`, `/users`, `/rides`; DELETE `/api/admin/users/:id` | **admin only** | admin panel |

---

## 7. Likely viva questions

- **Authentication vs authorization?** Authentication proves *who* you are (login + JWT). Authorization decides *what you may do* (roles + ownership).
- **Why bcrypt, not storing the password?** A database leak would expose plain passwords. bcrypt is a slow, salted one-way hash; we compare hashes, never decrypt.
- **What is a JWT?** A signed token `header.payload.signature`. The server signs it with `JWT_SECRET`; if anyone edits the payload the signature check fails. It is stateless, so the server stores no sessions.
- **Why is `password` `select:false`?** So no query accidentally returns the hash.
- **What does Multer do?** Parses `multipart/form-data` and saves uploaded files; we restrict type/size and rename the file.
- **Why store only the file path in MongoDB?** Databases are not meant for large binaries; the file lives on disk and the DB holds a reference.
- **What is middleware?** A function that runs between request and response (`protect`, `authorize`, Multer, `cors`, `express.json`, error handler). Order matters.
- **What is CORS?** A browser rule blocking calls between different origins (5501 -> 5000). The `cors` package whitelists allowed origins.
- **Why `.env`?** Keeps secrets/config out of source code (and out of git).
- **Why an atomic seat update?** Read-then-write could let two users book the last seat; one `$inc` with a condition cannot.
- **Why the same error for wrong email and wrong password?** Prevents user enumeration.

---

## 8. Known limitations (be upfront about these)

- **Not run-tested by the author of this change** – use the checklist in section 3.
- Ratings, review counts and the chat button are still UI placeholders (not stored in the backend).
- The UI has no button for a driver to accept/reject requests yet; the API route exists (`PATCH /api/bookings/:id/status`) and can be demonstrated with Postman.
- Password reset shows the code on screen because there is no email service (in production you would send it with e.g. Nodemailer and stop returning it).
- Payment screens only save payment *details*; no real payment gateway is integrated.
- Ideas for later: rate limiting, helmet, email verification, refresh tokens, automated tests.
