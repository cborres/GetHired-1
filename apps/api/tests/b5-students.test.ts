import assert from "node:assert/strict"
import { test } from "node:test"
import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { PGlite } from "@electric-sql/pglite"
import { createAuthStore, type SqlClient, type SqlPool } from "../src/auth/store.js"
import { ApiError } from "../src/api/errors.js"
import type { CredentialProvider } from "../src/modules/onboarding/provider.js"
import { createStudentRepository } from "../src/modules/onboarding/students.js"
import { studentInput, studentPatch, studentQuery, passwordInput } from "../src/modules/onboarding/input.js"

const input = { firstName: "Test", lastName: "Student", email: "12345678@usc.edu.ph", course: "BS Computer Science", yearLevel: "4th Year", password: "a long starting password" } as const
async function fixture() {
  const db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, email text unique, email_confirmed_at timestamptz, banned_until timestamptz,
      confirmation_token text, recovery_token text, confirmation_sent_at timestamptz, recovery_sent_at timestamptz);
    create table auth.sessions(id uuid primary key, user_id uuid references auth.users(id), not_after timestamptz);
    create table auth.refresh_tokens(session_id uuid references auth.sessions(id) on delete cascade, revoked boolean);`)
  for (const name of ["202609290001_phase3_auth.sql", "202610050001_b2_operations.sql", "202610120001_b3_feature_foundation.sql", "202610120002_b4_companies.sql", "202610130001_b5_onboarding.sql", "202610260001_session_authorization.sql", "202611300002_admin_student_credentials.sql"])
    await db.exec(await readFile(new URL(`../../../supabase/migrations/${name}`, import.meta.url), "utf8"))
  const client = { query: async (sql: string, values?: unknown[]) => { const result = await db.query(sql, values); return { rows: result.rows, rowCount: result.affectedRows ?? 0 } }, release() {} } as SqlClient
  const pool: SqlPool = { connect: async () => client }
  const passwords = new Map<string, string>()
  let failCreate = false, failPassword = false
  async function operator<T>(work: () => Promise<T>) { await db.exec("reset role"); try { return await work() } finally { await db.exec("set role gethired_runtime") } }
  // Stands in for the Supabase Auth admin API.
  const provider: CredentialProvider = {
    async create(email, password) {
      if (failCreate) {
        // The identity is created at Supabase but the response is lost.
        failCreate = false
        await operator(() => db.query("insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())", [randomUUID(), email]))
        throw new ApiError("SERVICE_UNAVAILABLE")
      }
      return operator(async () => {
        const created = (await db.query("insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now()) on conflict(email) do nothing returning id", [randomUUID(), email])).rows.length > 0
        if (created) passwords.set(email, password)
        return created
      })
    },
    async password(userId, password) {
      if (failPassword) throw new ApiError("SERVICE_UNAVAILABLE")
      await operator(async () => { const user = (await db.query<{ email: string }>("select email from auth.users where id=$1", [userId])).rows[0]; passwords.set(user.email, password) })
    },
  }
  await db.exec("set role gethired_runtime")
  async function admin() {
    const userId = randomUUID(), accountId = randomUUID(), sessionId = randomUUID()
    await operator(async () => {
      await db.query("insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())", [userId, `${userId}@example.test`])
      await db.query("insert into gethired_private.accounts(id,auth_user_id,email,display_name,role,status) values ($1,$2,$3,'Admin','admin','active')", [accountId, userId, `${userId}@example.test`])
      await db.query("insert into auth.sessions values ($1,$2,null)", [sessionId, userId]); await db.query("insert into auth.refresh_tokens values ($1,false)", [sessionId])
    })
    return createAuthStore(pool).createSession({ userId, sessionId }, false)
  }
  async function studentSession(email = input.email) {
    const row = (await db.query<{ auth_user_id: string }>("select auth_user_id from gethired_private.accounts where email=$1", [email])).rows[0]
    const sessionId = randomUUID()
    await operator(async () => { await db.query("insert into auth.sessions values ($1,$2,null)", [sessionId, row.auth_user_id]); await db.query("insert into auth.refresh_tokens values ($1,false)", [sessionId]) })
    return createAuthStore(pool).createSession({ userId: row.auth_user_id, sessionId }, false)
  }
  return { db, pool, operator, passwords, admin, studentSession,
    repo: () => createStudentRepository(pool, provider),
    failCreate: () => { failCreate = true }, failPassword: (value: boolean) => { failPassword = value }, close: () => db.close() }
}

test("B5 strict student inputs", () => {
  assert.equal(studentInput({ ...input, email: "12345678@USC.EDU.PH" }).email, input.email)
  for (const change of [{ email: "123@usc.edu.ph" }, { role: "admin" }, { status: "active" }, { studentNumber: "99999999" }, { course: "unknown" }, { yearLevel: "6th Year" }, { password: "short" }, { password: undefined }])
    assert.throws(() => studentInput({ ...input, ...change }), { code: "VALIDATION_ERROR" })
  assert.equal(passwordInput("  twelve characters  "), "  twelve characters  ")
  assert.throws(() => studentPatch({ email: "87654321@usc.edu.ph" }))
  assert.throws(() => studentPatch({ status: "pending" }))
  assert.throws(() => studentPatch({ password: "a long starting password" }))
  for (const q of ["q=a&q=b", "status=bad", "pageSize=101", "role=admin"]) assert.throws(() => studentQuery(new URLSearchParams(q)))
})

test("B5 an admin-created student is active with the admin-set password", async () => {
  const f = await fixture()
  try {
    const actor = await f.admin(), repo = f.repo()
    const student = await repo.create(actor, randomUUID(), studentInput(input))
    assert.equal(student.status, "active"); assert.equal(student.studentNumber, "12345678")
    assert.equal(f.passwords.get(input.email), input.password)
    await assert.rejects(repo.create(actor, randomUUID(), studentInput(input)), { code: "CONFLICT" })
    const own = await f.studentSession()
    await assert.rejects(repo.list(own, studentQuery(new URLSearchParams())), { code: "FORBIDDEN" })
    await assert.rejects(repo.setPassword(own, randomUUID(), student.id, "another long password"), { code: "FORBIDDEN" })
    const persisted = JSON.stringify((await f.operator(() => f.db.query("select * from gethired_private.accounts"))).rows)
    assert.ok(!persisted.includes(input.password)) // Passwords live only in Supabase Auth.
  } finally { await f.close() }
})

test("B5 a failed create leaves the student pending and Set password recovers it", async () => {
  const f = await fixture()
  try {
    const actor = await f.admin(), repo = f.repo()
    f.failCreate()
    await assert.rejects(repo.create(actor, randomUUID(), studentInput(input)), { code: "SERVICE_UNAVAILABLE" })
    const pending = (await repo.list(actor, studentQuery(new URLSearchParams("q=12345678")))).data[0]
    assert.equal(pending.status, "pending")
    await assert.rejects(repo.patch(actor, randomUUID(), pending.id, studentPatch({ status: "active" })), { code: "CONFLICT" })
    const fixed = await repo.setPassword(actor, randomUUID(), pending.id, "a recovered password")
    assert.equal(fixed.status, "active"); assert.equal(f.passwords.get(input.email), "a recovered password")
    await f.studentSession()
  } finally { await f.close() }
})

test("B5 an admin password reset signs the student out everywhere and deactivation revokes sessions", async () => {
  const f = await fixture()
  try {
    const actor = await f.admin(), repo = f.repo(), store = createAuthStore(f.pool)
    const student = await repo.create(actor, randomUUID(), studentInput(input))
    const first = await f.studentSession(), second = await f.studentSession()
    f.failPassword(true)
    await assert.rejects(repo.setPassword(actor, randomUUID(), student.id, "new long password"), { code: "SERVICE_UNAVAILABLE" })
    // An ambiguous provider write leaves logins blocked rather than half-changed.
    const blocked = await f.operator(() => f.db.query<{ credentials_blocked: boolean }>("select credentials_blocked from gethired_private.accounts where id=$1", [student.id]))
    assert.equal(blocked.rows[0].credentials_blocked, true)
    f.failPassword(false)
    await repo.setPassword(actor, randomUUID(), student.id, "new long password")
    assert.equal(f.passwords.get(input.email), "new long password")
    for (const own of [first, second])
      await assert.rejects(store.withSession(own.session.id, own.identity, false, async () => {}), { code: "SESSION_EXPIRED" })
    const fresh = await f.studentSession()
    await repo.patch(actor, randomUUID(), student.id, studentPatch({ status: "inactive" }))
    await assert.rejects(store.withSession(fresh.session.id, fresh.identity, false, async () => {}), { code: "SESSION_EXPIRED" })
    await f.operator(async () => { assert.equal((await f.db.query("select * from gethired_private.audit_events where resource_type='student'")).rows.length, 5) })
  } finally { await f.close() }
})
