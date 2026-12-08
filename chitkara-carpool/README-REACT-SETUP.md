# Chitkara Carpool — React full-stack

This package keeps the original Express/MongoDB backend and the original project assets while adding a React + Vite frontend.

## Start the project (Windows PowerShell)

1. Extract the ZIP to a normal folder.
2. Open that folder in VS Code.
3. In the project root terminal, install both apps once:
   ```powershell
   npm.cmd run install:all
   ```
4. Open two terminals.
5. Backend terminal:
   ```powershell
   cd backend
   npm.cmd run dev
   ```
6. Frontend terminal:
   ```powershell
   cd frontend-react
   npm.cmd run dev
   ```
7. Open the Vite URL printed in the frontend terminal, normally `http://localhost:5173`.

The backend uses `backend/.env` for MongoDB and JWT settings. Do not share that file publicly.

## Razorpay

The checkout is integrated with Razorpay Orders and server-side signature verification. To enable it, add your Razorpay **TEST** credentials to `backend/.env`:

```env
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```

Restart the backend after saving. Razorpay test mode simulates payment and does not debit a real account. Live payments require approved live credentials and a configured Razorpay account. UPI/QR availability is controlled by Razorpay Checkout and the payment methods enabled for that account.

## Important

- Login accepts the project's `@chitkara.edu.in` accounts.
- MongoDB must be running/reachable using the `MONGO_URI` in `backend/.env`.
- Keep `.env` private. Never put Razorpay secrets in React/Vite environment variables.
