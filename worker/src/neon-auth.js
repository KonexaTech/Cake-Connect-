import { createRemoteJWKSet, jwtVerify } from "jose";

/** Neon Auth JWT verification. Never trust a user ID or role from request JSON. */
const jwksCache = new Map();
export function neonJwtOptions(base) {
  const issuerUrl = new URL(base);
  if (issuerUrl.protocol !== 'https:' || issuerUrl.username || issuerUrl.password || issuerUrl.search || issuerUrl.hash)
    throw Error('Invalid pinned Auth configuration');
  // Managed Better Auth issues origin-scoped Ed25519 JWTs; audience is not
  // promised by that provider. The configured endpoint still pins its JWKS.
  return {algorithms:['EdDSA'],issuer:issuerUrl.origin,requiredClaims:['sub','iat','exp'],maxTokenAge:'15m'};
}
export async function verifiedNeonSubject(request, env) {
  const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") || "")?.[1];
  const base = (env.NEON_AUTH_URL || env.NEON_AUTH_BASE_URL || "").replace(/\/$/, "");
  if (!token || !base || !base.startsWith("https://")) return null;
  try {
    const jwksUrl = new URL(base + "/.well-known/jwks.json");
    let jwks = jwksCache.get(jwksUrl.href);
    if (!jwks) { jwks = createRemoteJWKSet(jwksUrl); jwksCache.set(jwksUrl.href, jwks); }
    const options = neonJwtOptions(base);
    const { payload } = await jwtVerify(token, jwks, options);
    if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 200 || /[\s\0]/.test(payload.sub)) return null;
    return payload.sub;
  } catch { return null; }
}
export async function isNeonAdmin(env, withDb, subject) {
  if (!subject) return false;
  return withDb(env, async db => (await db.query("SELECT 1 FROM cc_admins WHERE subject=$1", [subject])).rowCount === 1);
}
