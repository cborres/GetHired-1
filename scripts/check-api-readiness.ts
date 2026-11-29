import { checkReadiness, closeAuthService } from "../apps/api/src/auth/runtime.js"
import { getAuthConfig } from "../apps/api/src/auth/config.js"

// Uses the same read-only probe as GET /api/health/ready. Never prints secrets.
try {
  const config = getAuthConfig()
  if (!config.enabled) {
    console.error("Authentication is disabled (AUTH_ENABLED must be true).")
    process.exitCode = 1
  } else {
    await checkReadiness()
    console.log("API readiness passed: database, schema, provider bridge, and runtime access.")
  }
} catch {
  console.error("API readiness failed. See the safe stage/reason above; if absent, check authentication configuration.")
  process.exitCode = 1
} finally {
  await closeAuthService()
}
