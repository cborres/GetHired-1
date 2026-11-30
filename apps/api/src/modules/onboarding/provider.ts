import { ApiError } from "../../api/errors.js"
import type { AuthConfig } from "../../auth/config.js"
import { UUID } from "../../auth/types.js"

/** Supabase Auth admin calls. Only the API holds the secret key; it never reaches the browser. */
export function createCredentialProvider(auth: AuthConfig, adminKey: string, fetcher: typeof fetch = fetch) {
  async function call(path: string, body: object, method: string) {
    let response: Response
    try {
      response = await fetcher(`${auth.supabaseUrl}/auth/v1/${path}`, { method,
        headers: { apikey: adminKey, "Content-Type": "application/json",
          ...(adminKey.startsWith("eyJ") ? { Authorization: `Bearer ${adminKey}` } : {}) },
        body: JSON.stringify(body), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) })
    } catch { throw new ApiError("SERVICE_UNAVAILABLE") }
    if (response.status === 429) throw new ApiError("RATE_LIMITED", { retryAfter: 60 })
    // An identity with this email already exists (e.g. a retried create). The caller looks it up.
    if (method === "POST" && response.status === 422) return null
    if (!response.ok) throw new ApiError("SERVICE_UNAVAILABLE")
    try { return await response.json() } catch { throw new ApiError("SERVICE_UNAVAILABLE") }
  }
  return {
    /** Creates a confirmed identity. Returns false when one already exists for the email. */
    async create(email: string, password: string) {
      return (await call("admin/users", { email, password, email_confirm: true }, "POST")) !== null
    },
    async password(userId: string, password: string) {
      if (!UUID.test(userId)) throw new ApiError("SERVICE_UNAVAILABLE")
      await call(`admin/users/${userId}`, { password }, "PUT")
    },
  }
}
export type CredentialProvider = ReturnType<typeof createCredentialProvider>

export function adminKey(env = process.env) {
  const key = env.SUPABASE_AUTH_SECRET_KEY ?? ""
  if (!key || /\s/.test(key)) throw new ApiError("SERVICE_UNAVAILABLE")
  return key
}
