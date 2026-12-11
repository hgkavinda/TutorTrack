const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

// Load routes
const authRoutes = require('./routes/auth');
const classRoutes = require('./routes/classes');
const studentRoutes = require('./routes/students');
const attendanceRoutes = require('./routes/attendance');
const materialRoutes = require('./routes/materials');
const markRoutes = require('./routes/marks');
const feeRoutes = require('./routes/fees');
const announcementRoutes = require('./routes/announcements');
const dashboardRoutes = require('./routes/dashboard');
const studentPortalRoutes = require('./routes/studentPortal');
const { errorHandler } = require('./middleware/errorMiddleware');

dotenv.config();

const connectDB = require("./config/db");

const app = express();

// Trust first reverse proxy (Render, Railway, Cloudflare, etc.) for accurate IP rate limiting
app.set("trust proxy", 1);

// Security HTTP headers
app.use(helmet());

// CORS allowlist: lock to FRONTEND_URL in production, allow localhost in development
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const isDev = process.env.NODE_ENV !== "production";

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server, health checks, or curl requests with no Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");

      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      if (
        isDev &&
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)
      ) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// General API rate limiter to prevent abuse/flooding
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please try again in a few minutes.",
  },
});

app.use("/api", apiLimiter);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan(isDev ? "dev" : "combined"));

// Health check & root routes
app.get("/", (req, res) => {
  res.send("TutorTrack API Running");
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, status: "ok" });
});

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/marks', markRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/student-portal', studentPortalRoutes);

// Custom error handling
app.use(errorHandler);

// Connect to MongoDB before accepting requests so a failed database connection
// does not leave the API running in a misleading, partially working state.
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
