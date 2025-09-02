import crypto from "crypto";

const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_URL || "dev-secret";

/**
 * Sign userId into token: base64(userId:hex-hmac)
 */
export function signUser(userId: string) {
  const h = crypto.createHmac("sha256", KEY).update(userId).digest("hex");
  const payload = `${userId}:${h}`;
  return Buffer.from(payload).toString("base64url");
}

/**
 * Verify token and return userId or null
 */
export function verifyUserToken(token: string): string | null {
  try {
    const payload = Buffer.from(token, "base64url").toString("utf8");
    const [userId, sig] = payload.split(":");
    if (!userId || !sig) return null;
    const expected = crypto.createHmac("sha256", KEY).update(userId).digest("hex");
    return expected === sig ? userId : null;
  } catch {
    return null;
  }
}
