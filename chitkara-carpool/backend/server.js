require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in .env - copy .env.example to .env');
  process.exit(1);
}

// ---------- GLOBAL MIDDLEWARE ----------
// CORS: lets the frontend (VS Code Live Server on :5501) call this API on :5000
const allowedOrigins = [
  ...(process.env.CLIENT_ORIGINS || '').split(','),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5181',
  'http://127.0.0.1:5181'
].map((s) => s.trim()).filter(Boolean);
app.use(
  cors((req, callback) => {
    const origin = req.header('Origin');
    // same-origin: the website is served by this same server (http://localhost:5000)
    const sameOrigin = origin === req.protocol + '://' + req.get('host');
    // allowed = no Origin header (Postman), same origin, or a whitelisted origin (Live Server)
    const allowed = !origin || sameOrigin || allowedOrigins.includes(origin);
    callback(null, { origin: allowed });
  })
);
app.use(express.json({ limit: '1mb' }));           // reads JSON bodies into req.body
app.use(express.urlencoded({ extended: true }));

// ---------- STATIC FILES ----------
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // profile photos saved by Multer
const reactDist = path.join(__dirname, '..', 'frontend-react', 'dist');
app.use(express.static(reactDist)); // React production build
app.use(express.static(path.join(__dirname, '..', 'frontend'))); // legacy project assets / fallback

// ---------- API ROUTES ----------
app.get('/api/health', (req, res) => res.json({ success: true, message: 'Chitkara Carpool API is running' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/rides', require('./routes/rideRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/razorpay', require('./routes/razorpayRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// ---------- ERRORS (must be last) ----------
app.use('/api', notFound);
app.use(errorHandler);
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || !require('fs').existsSync(path.join(reactDist, 'index.html'))) return next();
  res.sendFile(path.join(reactDist, 'index.html'));
});

// ---------- START ----------
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log('Server running on http://localhost:' + PORT);
      console.log('Open the website at http://localhost:' + PORT + '/index.html');
    });
  })
  .catch((err) => {
    console.error('Could not start server:', err.message);
    process.exit(1);
  });
