const { rateLimit } = require("express-rate-limit");
const { randomBytes, timingSafeEqual } = require("node:crypto");
const { protect, admin } = require("./authMiddleware");
const { accessCookie, refreshCookie } = require("../services/authSessions");

const origins = new Set((process.env.CORS_ORIGIN || "").split(",").map(origin => origin.trim()).filter(Boolean));
if (process.env.NODE_ENV !== "production") {
  for (const host of ["localhost", "127.0.0.1"]) {
    for (const port of [5173, 5174, 4173]) origins.add(`http://${host}:${port}`);
  }
}

const corsOptions = {
  origin: (origin, callback) => callback(null, origins.has(origin)),
  credentials: true
};

function requireBrowserWriteOrigin(req, res, next) {
  const safe = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  const usesCookies = req.get("x-crm-session") === "browser" ||
    req.cookies?.[accessCookie] || req.cookies?.[refreshCookie];
  if (safe || !usesCookies || origins.has(req.get("origin"))) return next();
  return res.status(403).json({ success: false, error: "Untrusted browser origin" });
}

function configuredLimit(key, fallback) {
  const value = Number(process.env[key]);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

function limiter(key, fallback, options = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: configuredLimit(key, fallback),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({
      success: false,
      error: "Too many requests. Please try again later."
    }),
    ...options
  });
}

// A process-local secret is shared only with scheduled calls to this instance.
const jobSecret = randomBytes(32).toString("hex");
const jobHeader = "x-crm-internal-job";
function isInternalJob(req) {
  const received = req.get(jobHeader);
  return ["127.0.0.1", "::ffff:127.0.0.1", "::1"].includes(req.socket.remoteAddress) &&
    typeof received === "string" && /^[a-f0-9]{64}$/.test(received) &&
    timingSafeEqual(Buffer.from(received, "hex"), Buffer.from(jobSecret, "hex"));
}
const internalJobHeaders = { [jobHeader]: jobSecret };
async function staffOrInternalJob(req, res, next) {
  if (isInternalJob(req)) return next();
  return protect(req, res, () => admin(req, res, () => syncLimiter(req, res, next)));
}

const apiLimiter = limiter("API_RATE_LIMIT_MAX", 600);
const loginLimiter = limiter("LOGIN_RATE_LIMIT_MAX", 12, { skipSuccessfulRequests: true });
const registrationLimiter = limiter("REGISTRATION_RATE_LIMIT_MAX", 10);
const verificationLimiter = limiter("VERIFICATION_RATE_LIMIT_MAX", 20);
const resendLimiter = limiter("RESEND_RATE_LIMIT_MAX", 8);
const inquiryLimiter = limiter("INQUIRY_RATE_LIMIT_MAX", 10);
const syncLimiter = limiter("SYNC_RATE_LIMIT_MAX", 10);
const paymentLimiter = limiter("PAYMENT_RATE_LIMIT_MAX", 30);
const refreshLimiter = limiter("REFRESH_RATE_LIMIT_MAX", 40);

module.exports = {
  corsOptions, requireBrowserWriteOrigin, internalJobHeaders, isInternalJob, staffOrInternalJob,
  apiLimiter, loginLimiter, registrationLimiter, verificationLimiter, resendLimiter, inquiryLimiter,
  syncLimiter, paymentLimiter, refreshLimiter
};
