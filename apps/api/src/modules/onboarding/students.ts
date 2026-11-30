import type { Student, StudentCreateInput } from "@gethired/contracts"
import type { QueryResultRow } from "pg"
import { ApiError } from "../../api/errors.js"
import type { SqlPool } from "../../auth/store.js"
import type { Principal } from "../../auth/types.js"
import { authorizedTransaction, type AuthorizationTransaction } from "../../db/transaction.js"
import { appendAudit } from "../../db/events.js"
import type { studentPatch, studentQuery } from "./input.js"
import type { CredentialProvider } from "./provider.js"

const select = `select a.id, a.email, a.status, p.student_number, p.first_name, p.last_name, p.course, p.year_level
  from gethired_private.accounts a join gethired_private.student_profiles p on p.account_id = a.id`
const project = (r: QueryResultRow): Student => ({ id: r.id, email: r.email, status: r.status, studentNumber: r.student_number,
  firstName: r.first_name, lastName: r.last_name, course: r.course, yearLevel: r.year_level })
export function createStudentRepository(pool: SqlPool, provider?: CredentialProvider) {
  const credentials = () => { if (!provider) throw new ApiError("SERVICE_UNAVAILABLE"); return provider }
  return {
    list(actor: Principal, query: ReturnType<typeof studentQuery>, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "students:manage", async c => {
        const where = ` where a.role = 'student' and ($1 = '' or position(lower($1) in lower(a.email || ' ' || p.first_name || ' ' || p.last_name)) > 0)
          and ($2::text is null or p.course = $2) and ($3::text is null or a.status = $3)`
        const values = [query.q, query.course ?? null, query.status ?? null]
        const count = await c.query(`select count(*)::integer as total from gethired_private.accounts a join gethired_private.student_profiles p on p.account_id = a.id${where}`, values)
        const rows = await c.query(`${select}${where} order by p.last_name, p.first_name, a.id limit $4 offset $5`, [...values, query.pageSize, (query.page - 1) * query.pageSize])
        return { data: rows.rows.map(project), meta: { page: query.page, pageSize: query.pageSize, total: count.rows[0].total } }
      }, authorization)
    },
    async create(actor: Principal, requestId: string, input: StudentCreateInput, authorization?: AuthorizationTransaction) {
      const { password, ...profile } = input
      const created = await authorizedTransaction(pool, actor, "students:manage", async c => {
        await c.query("select pg_advisory_xact_lock(hashtextextended($1, 5))", [input.email])
        if ((await c.query("select id from gethired_private.accounts where lower(email) = $1", [input.email])).rows.length) throw new ApiError("CONFLICT")
        const result = await c.query("select gethired_private.create_pending_student($1,$2,$3,$4,$5) as id", [profile.email, profile.firstName, profile.lastName, profile.course, profile.yearLevel])
        const id = result.rows[0].id
        await appendAudit(c, { actorId: actor.id, requestId, action: "student.created", resourceType: "student", resourceId: id })
        return id as string
      }, authorization)
      // If this step fails the student stays "pending"; the admin can retry with Set password.
      return this.setPassword(actor, requestId, created, password)
    },
    /** Sets a student's password: creates and activates the login for a pending student,
     * or replaces it for an existing one (signing them out everywhere). */
    async setPassword(actor: Principal, requestId: string, id: string, password: string, authorization?: AuthorizationTransaction) {
      const account = await authorizedTransaction(pool, actor, "students:manage", async c => {
        const row = (await c.query("select id, email, status, auth_user_id from gethired_private.accounts where id = $1 and role = 'student'", [id])).rows[0]
        if (!row) throw new ApiError("NOT_FOUND")
        await c.query("select pg_advisory_xact_lock(hashtextextended($1, 5))", [row.email])
        if (row.status !== "pending") {
          // Block logins and end every session before the password changes.
          await c.query("select gethired_private.lock_account($1, true)", [id])
          await c.query("update gethired_private.accounts set credentials_blocked = true where id = $1", [id])
          await c.query("update gethired_private.sessions set revoked_at = coalesce(revoked_at, clock_timestamp()) where account_id = $1", [id])
          await c.query(`insert into gethired_private.provider_cleanup(session_id,auth_user_id)
            select s.id,a.auth_user_id from gethired_private.sessions s join gethired_private.accounts a on a.id = s.account_id
            where a.id = $1 on conflict do nothing`, [id])
        }
        const identity = row.auth_user_id ?? (await c.query("select gethired_private.student_auth_user($1) as id", [id])).rows[0].id
        await appendAudit(c, { actorId: actor.id, requestId, action: "student.password_set", resourceType: "student", resourceId: id })
        return { email: row.email as string, pending: row.status === "pending", identity: identity as string | null }
      }, authorization)
      let identity = account.identity
      if (!identity && !await credentials().create(account.email, password)) {
        identity = await authorizedTransaction(pool, actor, "students:manage", async c =>
          (await c.query("select gethired_private.student_auth_user($1) as id", [id])).rows[0].id)
        if (!identity) throw new ApiError("CONFLICT")
      }
      if (identity) await credentials().password(identity, password)
      return authorizedTransaction(pool, actor, "students:manage", async c => {
        if (account.pending) await c.query("select gethired_private.activate_student_identity($1)", [id])
        else await c.query("update gethired_private.accounts set credentials_blocked = false where id = $1", [id])
        return project((await c.query(`${select} where a.id = $1`, [id])).rows[0])
      })
    },
    patch(actor: Principal, requestId: string, id: string, input: ReturnType<typeof studentPatch>, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "students:manage", async c => {
        const email = (await c.query("select email from gethired_private.accounts where id = $1 and role = 'student'", [id])).rows[0]?.email
        if (!email) throw new ApiError("NOT_FOUND")
        await c.query("select pg_advisory_xact_lock(hashtextextended($1, 5))", [email])
        const account = (await c.query("select * from gethired_private.accounts where id = $1 and role = 'student' for update", [id])).rows[0]
        if (!account) throw new ApiError("NOT_FOUND")
        // Only provisioned accounts can be reactivated. Pending students need a password first.
        if (input.status && (account.status === "pending" || !account.auth_user_id)) throw new ApiError("CONFLICT")
        await c.query(`update gethired_private.student_profiles set first_name = coalesce($2,first_name), last_name = coalesce($3,last_name),
          course = coalesce($4,course), year_level = coalesce($5,year_level) where account_id = $1`,
        [id, input.firstName ?? null, input.lastName ?? null, input.course ?? null, input.yearLevel ?? null])
        await c.query(`update gethired_private.accounts a set display_name = p.first_name || ' ' || p.last_name, status = coalesce($2, a.status)
          from gethired_private.student_profiles p where a.id = $1 and p.account_id = a.id`, [id, input.status ?? null])
        if (input.status) await c.query(`update gethired_private.onboarding_operations set state = 'superseded', profile = null, provider_credential = null
          where account_id = $1 and state not in ('completed','superseded')`, [id])
        await appendAudit(c, { actorId: actor.id, requestId, action: "student.updated", resourceType: "student", resourceId: id })
        return project((await c.query(`${select} where a.id = $1`, [id])).rows[0])
      }, authorization)
    },
  }
}
