// Replaces every company in staging with the Industry Partners CSV.
// Dry run by default (everything rolls back). --apply applies migration 202611290001 if needed,
// deletes existing companies and their bookmarks and inserts the CSV in one transaction.
// Run from apps/api: node scripts/with-local-env.mjs ../../scripts/seed-industry-partners.mjs [--apply]
import { readFile } from "node:fs/promises"
import { Client } from "pg"

const apply = process.argv.includes("--apply")
if (process.argv.slice(2).some((a) => a !== "--apply"))
  throw new Error("Only --apply is supported.")
const project = "vbddvogwnyvgeejaxpgv"
if (process.env.SUPABASE_URL !== `https://${project}.supabase.co`)
  throw new Error("Unexpected staging target.")
const root = new URL("../", import.meta.url)

function parseCsv(s) {
  const rows = []
  let row = [], field = "", quoted = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ",") { row.push(field); field = "" }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = "" }
    else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}

const [header, ...data] = parseCsv(
  await readFile(new URL("Industry Partners - Industry Partners.csv", root), "utf8"),
)
const expected = "name,industry,type,specializations,location,description,website,email,phone,hours,verified,verified_on"
if (header.join(",") !== expected) throw new Error("Unexpected CSV header.")
const companies = data.map((r) => {
  const o = Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""]))
  if (!["", "yes", "partial", "no"].includes(o.verified)) throw new Error(`Bad verified value for ${o.name}`)
  return {
    ...o,
    specializations: o.specializations ? o.specializations.split("; ") : [],
    verified: o.verified || null,
    verified_on: o.verified_on || null,
  }
})

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true, ca: await readFile(new URL("apps/api/supabase-ca.crt", root), "utf8") },
  connectionTimeoutMillis: 10000,
  statement_timeout: 60000,
})
await client.connect()
try {
  const versions = (await client.query("select version from gethired_private.schema_versions")).rows.map((r) => r.version)
  const migrated = versions.includes("202611290001")
  await client.query("begin")
  // DDL is transactional, so the migration and the seed commit or roll back together.
  if (!migrated) {
    const sql = await readFile(new URL("supabase/migrations/202611290001_industry_partner_import.sql", root), "utf8")
    await client.query(sql.replace(/^begin;s*$/m, "").replace(/^commit;s*$/m, ""))
  }
  const before = (await client.query(
    "select (select count(*)::int from gethired_private.companies) companies, (select count(*)::int from gethired_private.bookmarks) bookmarks",
  )).rows[0]
  await client.query("delete from gethired_private.bookmarks")
  await client.query("delete from gethired_private.companies")
  for (const c of companies)
    await client.query(
      `insert into gethired_private.companies
        (name, industry, type, specializations, location, slots, description, website, email, phone, hours, status, verified, verified_on)
       values ($1,$2,$3,$4,$5,0,$6,$7,$8,$9,$10,'active',$11,$12)`,
      [c.name, c.industry, c.type, c.specializations, c.location, c.description, c.website, c.email, c.phone, c.hours, c.verified, c.verified_on],
    )
  const after = (await client.query(
    "select count(*)::int companies, count(*) filter (where verified='yes')::int yes, count(*) filter (where verified='partial')::int partial, count(*) filter (where verified='no')::int no, count(*) filter (where verified is null)::int unset from gethired_private.companies",
  )).rows[0]
  await client.query(apply ? "commit" : "rollback")
  console.log(JSON.stringify({ applied: apply, migrationApplied: !migrated, deleted: before, inserted: after }))
} catch (error) {
  await client.query("rollback").catch(() => {})
  throw error
} finally {
  await client.end()
}
