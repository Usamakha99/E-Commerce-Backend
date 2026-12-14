const { createHash, randomBytes, randomUUID } = require("node:crypto");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const sessionMs = 7 * 24 * 60 * 60 * 1000;
const accessMs = 15 * 60 * 1000;
const accessCookie = "crm_access";
const refreshCookie = "crm_refresh";
const adminRoles = new Set(["admin", "superadmin", "boss"]);

const isStaff = user => adminRoles.has(user?.role);
const hash = token => createHash("sha256").update(token).digest("hex");
const newRefreshToken = () => randomBytes(32).toString("hex");
const validRefresh = token => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

function tokensFor(session, refreshToken, user) {
  return {
    accessToken: jwt.sign({
      id: session.userId, sid: session.id, email: user.email, role: user.role
    }, process.env.JWT_SECRET, {
      algorithm: "HS256",
      audience: "crm-api",
      expiresIn: Math.floor(accessMs / 1000)
    }),
    refreshToken
  };
}

async function createSession(user, transaction) {
  await db.AuthSession.destroy({
    where: { userId: user.id, expiresAt: { [db.Sequelize.Op.lte]: new Date() } },
    transaction
  });
  const refreshToken = newRefreshToken();
  const session = await db.AuthSession.create({
    id: randomUUID(),
    userId: user.id,
    refreshHash: hash(refreshToken),
    expiresAt: new Date(Date.now() + sessionMs)
  }, { transaction });
  return tokensFor(session, refreshToken, user);
}

function rotateSession(token) {
  if (!validRefresh(token)) return null;
  return db.sequelize.transaction(async transaction => {
    const session = await db.AuthSession.findOne({
      where: { refreshHash: hash(token) },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!session || session.expiresAt <= new Date()) return null;
    const user = await db.User.findByPk(session.userId, { transaction });
    if (!user?.isVerified) return null;
    const refreshToken = newRefreshToken();
    await session.update({ refreshHash: hash(refreshToken) }, { transaction });
    return { ...tokensFor(session, refreshToken, user), remainingMs: session.expiresAt.getTime() - Date.now() };
  });
}

const cookieOptions = path => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.CRM_COOKIE_SAME_SITE === "none" && process.env.NODE_ENV === "production"
    ? "none"
    : "lax",
  path
});

function sendSession(req, res, tokens) {
  if (req.get("x-crm-session") !== "browser") {
    return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
  }
  res.cookie(accessCookie, tokens.accessToken, { ...cookieOptions("/api"), maxAge: accessMs });
  res.cookie(refreshCookie, tokens.refreshToken, {
    ...cookieOptions("/api/users"),
    maxAge: Math.max(0, tokens.remainingMs ?? sessionMs)
  });
  return {};
}

function readAccess(req) {
  const bearer = /^Bearer ([^\s]+)$/i.exec(req.get("authorization") || "");
  const token = bearer?.[1] || req.cookies?.[accessCookie];
  if (!token) return null;
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      audience: "crm-api"
    });
    return Number.isSafeInteger(claims.id) && typeof claims.sid === "string" ? claims : null;
  } catch {
    return null;
  }
}

async function revokeSession(req, res) {
  const access = readAccess(req);
  const refresh = req.cookies?.[refreshCookie] || req.body?.refreshToken;
  if (access) await db.AuthSession.destroy({ where: { id: access.sid, userId: access.id } });
  else if (validRefresh(refresh)) await db.AuthSession.destroy({ where: { refreshHash: hash(refresh) } });
  res.clearCookie(accessCookie, cookieOptions("/api"));
  res.clearCookie(refreshCookie, cookieOptions("/api/users"));
}

module.exports = {
  accessCookie, refreshCookie, isStaff, createSession, rotateSession, sendSession, readAccess, revokeSession
};
