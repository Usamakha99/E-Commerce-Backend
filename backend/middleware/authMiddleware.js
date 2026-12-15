const db = require("../config/db");
const { isStaff, readAccess } = require("../services/authSessions");

async function protect(req, res, next) {
  const claims = readAccess(req);
  if (claims) {
    const session = await db.AuthSession.findOne({ where: { id: claims.sid, userId: claims.id } });
    if (session && session.expiresAt > new Date()) {
      const user = await db.User.findByPk(claims.id, { attributes: { exclude: ["password"] } });
      if (user?.isVerified) {
        req.user = user;
        return next();
      }
    }
  }
  return res.status(401).json({ success: false, error: "Authentication required" });
}

function admin(req, res, next) {
  if (isStaff(req.user)) return next();
  return res.status(403).json({ success: false, error: "Staff privileges required" });
}

module.exports = { protect, admin, isStaff };
