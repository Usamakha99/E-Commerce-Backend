const axios = require("axios");
const { createHash, randomInt } = require("node:crypto");
const db = require("../config/db");

const limits = {
  quote: { recipient: 3, total: 100 },
  account_email: { recipient: 3, total: 30 }
};
const verificationUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function allowAccountEmail(_req, res, next) {
  if (process.env.CRM_ACCOUNT_EMAIL_ENABLED === "true" && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return next();
  }
  return res.status(503).json({ success: false, error: "Account verification email is paused" });
}

function requireHuman(action) {
  return async (req, res, next) => {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret && process.env.NODE_ENV === "development") return next();
    const hostnames = (process.env.TURNSTILE_HOSTNAMES || "").split(",").map(host => host.trim().toLowerCase()).filter(Boolean);
    if (!secret || !hostnames.length) {
      return res.status(503).json({ success: false, error: "This form is temporarily unavailable" });
    }
    const token = req.body?.turnstileToken;
    if (typeof token !== "string" || !token || token.length > 2048) {
      return res.status(400).json({ success: false, error: "Complete the security check and try again" });
    }
    let validation;
    try {
      ({ data: validation } = await axios.post(verificationUrl, { secret, response: token }, {
        timeout: 5000, maxRedirects: 0
      }));
    } catch {
      return res.status(503).json({ success: false, error: "Security check unavailable. Please try again" });
    }
    if (validation?.success !== true || validation.action !== action ||
        typeof validation.hostname !== "string" || !hostnames.includes(validation.hostname.toLowerCase())) {
      return res.status(400).json({ success: false, error: "Complete the security check and try again" });
    }
    return next();
  };
}

function normalizeRecipient(email) {
  const [local, domain] = email.toLowerCase().split("@");
  const address = local.split("+")[0];
  return ["gmail.com", "googlemail.com"].includes(domain)
    ? `${address.replaceAll(".", "")}@gmail.com`
    : `${address}@${domain}`;
}

async function consumeQuota(key, limit) {
  const [rows] = await db.sequelize.query(`
    INSERT INTO public_form_quotas (key, count, reset_at)
    VALUES (:key, 1, NOW() + INTERVAL '24 hours')
    ON CONFLICT (key) DO UPDATE
    SET count = CASE WHEN public_form_quotas.reset_at <= NOW() THEN 1 ELSE public_form_quotas.count + 1 END,
        reset_at = CASE WHEN public_form_quotas.reset_at <= NOW() THEN EXCLUDED.reset_at ELSE public_form_quotas.reset_at END
    WHERE public_form_quotas.reset_at <= NOW() OR public_form_quotas.count < :limit
    RETURNING key
  `, { replacements: { key, limit } });
  return rows.length > 0;
}

function limitPublicForm(kind) {
  const limit = limits[kind];
  return async (req, res, next) => {
    const email = req.body?.email?.trim?.();
    if (typeof email !== "string" || email.length > 255 ||
        !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return res.status(400).json({ success: false, error: "Enter a valid email address" });
    }
    const key = createHash("sha256").update(normalizeRecipient(email)).digest("hex");
    if (randomInt(100) === 0) {
      await db.sequelize.query("DELETE FROM public_form_quotas WHERE reset_at < NOW() - INTERVAL '7 days'");
    }
    if (!(await consumeQuota(`${kind}:all`, limit.total)) ||
        !(await consumeQuota(`${kind}:${key}`, limit.recipient))) {
      return res.status(429).json({ success: false, error: "Submission limit reached. Please try again later" });
    }
    req.body.email = email;
    return next();
  };
}

module.exports = { allowAccountEmail, requireHuman, limitPublicForm };
