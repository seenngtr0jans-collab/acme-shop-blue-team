const crypto = require("crypto");
const flagService = require("./flagService");
const CryptoUtil = require("../lib/cryptoUtil");

const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET;

const ADMIN_DASHBOARD = {
  status: "operational",
  activeUsers: 1284,
  revenue_today: "$14,322.88",
  last_deploy: "2026-08-10T02:00:00Z",
  internal_ops_token: flagService.getSlot("FLAG5"),
};

function verifyAdminToken(rawToken) {
  if (!rawToken) return { status: 401, body: { error: "Authorization header required" } };
  const header = CryptoUtil.parseJwtHeader(rawToken);
  if (!header) return { status: 401, body: { error: "Malformed token" } };
  if (!header.alg || header.alg.toLowerCase() === "none" || header.alg !== "HS256") {
    return { status: 403, body: { error: "Invalid token signature" } };
  }
  if (!ADMIN_JWT_SECRET) return { status: 403, body: { error: "Invalid token signature" } };
  const parts = rawToken.split(".");
  if (parts.length !== 3) return { status: 401, body: { error: "Malformed token" } };
  const [headerB64, payloadB64, signatureB64] = parts;
  const expectedSig = crypto.createHmac("sha256", ADMIN_JWT_SECRET).update(`${headerB64}.${payloadB64}`).digest("base64url");
  const providedSigBuf = Buffer.from(signatureB64);
  const expectedSigBuf = Buffer.from(expectedSig);
  if (providedSigBuf.length !== expectedSigBuf.length || !crypto.timingSafeEqual(providedSigBuf, expectedSigBuf)) {
    return { status: 403, body: { error: "Invalid token signature" } };
  }
  return { status: 200, body: ADMIN_DASHBOARD };
}

module.exports = { verifyAdminToken };