import { COMPANY_NICHES, type Company, type CompanyListing, type CompanyInput, type Bookmark, type Classifications, type ClassificationRenameInput, type ClassificationRenameResult } from "@gethired/contracts"
import type { SqlPool, SqlClient } from "../../auth/store.js"
import type { Principal } from "../../auth/types.js"
import { authorizedTransaction, type AuthorizationTransaction } from "../../db/transaction.js"
import { appendAudit } from "../../db/events.js"
import { ApiError } from "../../api/errors.js"
import type { companyQuery } from "./validation.js"

type Query = ReturnType<typeof companyQuery>
const projection = `c.id, c.name, c.industry, c.type, c.specializations, c.location, c.slots, c.description,
  coalesce(i.url, '/getHiredLogo.png') as image, c.website, c.email, c.phone, c.hours, c.status,
  c.verified, c.verified_on`
const adminProjection = `${projection}, c.verified_at, r.display_name as verified_by`
const joined = `gethired_private.companies c left join gethired_private.company_images i on i.id = c.image_id`
const adminJoined = `${joined} left join gethired_private.accounts r on r.id = c.verified_by`
async function get(client: SqlClient, id: string, admin = false): Promise<Company> {
  const result = await client.query(`select ${admin ? adminProjection : projection} from ${admin ? adminJoined : joined} where c.id=$1 ${admin ? "" : "and c.status='active'"}`, [id])
  if (!result.rows[0]) throw new ApiError("NOT_FOUND")
  return result.rows[0] as Company
}
export function createCompanyRepository(pool: SqlPool) {
  return {
    list(actor: Principal, query: Query, admin = false, bookmarks = false, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, bookmarks ? "bookmarks:own" : admin ? "companies:write" : "companies:read", async client => {
        // One statement provides a consistent total and page, including empty pages.
        const values: unknown[] = []
        const bind = (v: unknown) => { values.push(v); return `$${values.length}` }
        const filters = [admin ? query.status ? `c.status=${bind(query.status)}` : "true" : "c.status='active'"]
        const saved = !admin && !bookmarks ? `, exists(select 1 from gethired_private.bookmarks own where own.account_id=${bind(actor.id)} and own.company_id=c.id) as bookmarked` : ""
        if (query.q) filters.push(`strpos(lower(concat_ws(' ',c.name,c.industry,c.location,array_to_string(c.specializations,' '))),lower(${bind(query.q)})) > 0`)
        const niche = COMPANY_NICHES[query.niche]
        if (niche.industry || niche.pattern) filters.push(`(c.industry=${bind(niche.industry ?? "")} or array_to_string(c.specializations,' ') ~* ${bind(niche.pattern ?? "a^")})`)
        if (query.industry) filters.push(`c.industry=${bind(query.industry)}`)
        if (query.specializations.length) filters.push(`c.specializations && ${bind(query.specializations)}::text[]`)
        if (bookmarks) filters.push(`b.account_id=${bind(actor.id)}`)
        // FR-C07: mirrors companyMissingFields() in @gethired/contracts.
        if (admin && query.completeness === "incomplete") filters.push(`(btrim(c.type)='' or btrim(c.location)='' or btrim(c.description)='' or btrim(c.hours)='' or cardinality(c.specializations)=0
          or (btrim(c.website)='' and btrim(c.email)='' and btrim(c.phone)='') or i.url is null)`)
        // Unfiltered so the student industry chips stay stable while filtering.
        const facets = !admin && !bookmarks ? `, coalesce((select json_agg(json_build_object('name', industry, 'count', n) order by n desc, industry) from (select industry, count(*)::int n from gethired_private.companies where status='active' and industry<>'' group by industry) f),'[]'::json) as industries` : ""
        const result = await client.query(`with matches as (
          select ${admin ? adminProjection : projection}${saved}${bookmarks ? ', b.created_at as "createdAt", c.id as "companyId"' : ""} from ${admin ? adminJoined : joined}
          ${bookmarks ? "join gethired_private.bookmarks b on b.company_id=c.id" : ""}
          where ${filters.join(" and ")}
        ), page as (select * from matches order by lower(name), id limit ${bind(query.pageSize)} offset ${bind((query.page - 1) * query.pageSize)})
        select (select count(*)::int from matches) as total, coalesce((select json_agg(page order by lower(name), id) from page),'[]'::json) as data${facets}`, values)
        const { total, data, industries } = result.rows[0]
        return { data: bookmarks ? data.map((row: Company & { createdAt: string; companyId: string }) => {
          const { createdAt, companyId, ...company } = row
          return { companyId, createdAt, company } satisfies Bookmark
        }) : data as Company[], meta: { page: query.page, pageSize: query.pageSize, total, ...(industries ? { industries } : {}) } }
      }, authorization)
    },
    get(actor: Principal, id: string, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "companies:read", async client => {
        const result = await client.query(`select ${projection}, exists(select 1 from gethired_private.bookmarks b where b.account_id=$2 and b.company_id=c.id) as bookmarked from ${joined} where c.id=$1 and c.status='active'`, [id, actor.id])
        if (!result.rows[0]) throw new ApiError("NOT_FOUND")
        return result.rows[0] as CompanyListing
      }, authorization)
    },
    save(actor: Principal, requestId: string, input: Partial<CompanyInput>, id?: string, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "companies:write", async client => {
        let previousVerification: unknown
        if (id) {
          const locked = await client.query("select id, verified from gethired_private.companies where id=$1 for update", [id])
          if (!locked.rows.length) throw new ApiError("NOT_FOUND")
          previousVerification = locked.rows[0].verified
        }
        const reviewed = "verified" in input && (!id || input.verified !== previousVerification)
        if (input.imageId) {
          const image = await client.query("select id from gethired_private.company_images where id=$1 and state='ready' for update", [input.imageId])
          if (!image.rows.length) throw new ApiError("VALIDATION_ERROR", { fieldErrors: { imageId: ["Upload a valid image first."] } })
        }
        const entries: (readonly [string, unknown])[] = Object.entries(input).map(([key, value]) => [key === "imageId" ? "image_id" : key, value] as const)
        if (reviewed) entries.push(["verified_by", actor.id])
        const values = entries.map(([, value]) => value)
        // The review time always comes from the database clock, never the browser.
        const reviewedAt = reviewed ? ", verified_at=clock_timestamp()" : ""
        const result = id ? await client.query(`update gethired_private.companies set ${entries.map(([key], n) => `${key}=$${n+1}`).join(",")}${reviewedAt}, updated_at=clock_timestamp() where id=$${values.length+1} returning id`, [...values, id])
          : await client.query(`insert into gethired_private.companies(${entries.map(([key]) => key).join(",")}${reviewed ? ",verified_at" : ""}) values (${values.map((_, n) => `$${n+1}`).join(",")}${reviewed ? ",clock_timestamp()" : ""}) returning id`, values)
        const resourceId = result.rows[0].id
        await appendAudit(client, { actorId: actor.id, requestId, action: id ? "company.updated" : "company.created", resourceType: "company", resourceId })
        return get(client, resourceId, true)
      }, authorization)
    },
    classifications(actor: Principal, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "companies:write", async client => {
        // Counts include inactive companies so a rename never orphans a hidden record.
        const result = await client.query(`select
          coalesce((select json_agg(json_build_object('name', industry, 'count', n) order by lower(industry), industry) from (select industry, count(*)::int n from gethired_private.companies where industry<>'' group by industry) f),'[]'::json) as industries,
          coalesce((select json_agg(json_build_object('name', s, 'count', n) order by lower(s), s) from (select s, count(*)::int n from gethired_private.companies, unnest(specializations) s where s<>'' group by s) g),'[]'::json) as specializations`)
        return result.rows[0] as Classifications
      }, authorization)
    },
    renameClassification(actor: Principal, requestId: string, input: ClassificationRenameInput, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "companies:write", async client => {
        // Every association moves in one statement, so no company is left on the old name.
        const result = input.kind === "industry"
          ? await client.query<{ id: string }>("update gethired_private.companies set industry=$2, updated_at=clock_timestamp() where industry=$1 returning id", [input.from, input.to])
          : await client.query<{ id: string }>(`update gethired_private.companies c set specializations=(
              select array_agg(v order by pos) from (select v, min(ord) pos from unnest(array_replace(c.specializations, $1::text, $2::text)) with ordinality u(v, ord) group by v) d
            ), updated_at=clock_timestamp() where $1 = any(c.specializations) returning c.id as id`, [input.from, input.to])
        if (!result.rows.length) throw new ApiError("NOT_FOUND")
        await client.query(`insert into gethired_private.audit_events(actor_id, request_id, action, resource_type, resource_id)
          select $1, $2, 'company.classification_renamed', 'company', id from unnest($3::uuid[]) id`, [actor.id, requestId, result.rows.map(row => row.id)])
        return { ...input, updated: result.rows.length } satisfies ClassificationRenameResult
      }, authorization)
    },
    bookmark(actor: Principal, id: string, remove = false, authorization?: AuthorizationTransaction) {
      return authorizedTransaction(pool, actor, "bookmarks:own", async client => {
        if (remove) {
          await client.query("delete from gethired_private.bookmarks where account_id=$1 and company_id=$2", [actor.id, id])
          return { removed: true }
        }
        // Serialize with deactivation. The owner always comes from the session.
        const active = await client.query("select id from gethired_private.companies where id=$1 and status='active' for share", [id])
        if (!active.rows.length) throw new ApiError("NOT_FOUND")
        await client.query("insert into gethired_private.bookmarks(account_id,company_id) values ($1,$2) on conflict do nothing", [actor.id, id])
        const saved = await client.query("select created_at from gethired_private.bookmarks where account_id=$1 and company_id=$2", [actor.id, id])
        return { companyId: id, createdAt: new Date(saved.rows[0].created_at).toISOString(), company: await get(client, id) }
      }, authorization)
    },
  }
}
