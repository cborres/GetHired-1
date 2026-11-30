// Replaces the staging interview question bank with apps/api/content/interview-bank.ts.
// Dry run by default (everything rolls back); --apply commits. Only attempts on
// "Staging acceptance ..." test categories may be deleted; any other attempt blocks the run.
// Run from apps/api: node scripts/with-local-env.mjs --import tsx ../../scripts/seed-interview-bank.ts [--apply]
import { readFile } from "node:fs/promises"
import pg from "pg"
import { MCQ_QUESTION_TYPES, QUESTION_OPTION_LIMITS, type QuestionResponseDefinition } from "@gethired/contracts"
import { BANK, phasesFor, sharedQuestions, type BankQuestion } from "../apps/api/content/interview-bank.js"

const apply = process.argv.includes("--apply")
if (process.argv.slice(2).some((a) => a !== "--apply")) throw new Error("Only --apply is supported.")
const project = "vbddvogwnyvgeejaxpgv"
if (process.env.SUPABASE_URL !== `https://${project}.supabase.co`) throw new Error("Unexpected staging target.")

// Deterministic shuffle so the correct option is not always first, and reruns are stable.
function responseFor(q: BankQuestion, seed: number): QuestionResponseDefinition {
  if (!q.choices) return { format: "written" }
  const ids = ["a", "b", "c", "d", "e", "f"]
  const order = q.choices.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]]
  }
  const options = order.map((choice, position) => ({ id: ids[position], text: q.choices![choice] }))
  return { format: "multiple_choice", options, correctOptionId: ids[order.indexOf(0)] }
}

const rows = BANK.map((cat) => {
  const phases = phasesFor(cat.practical)
  const questions = [...sharedQuestions(cat.name), ...cat.technical, ...cat.practicalQuestions].map((q, i) => {
    const responseDefinition = responseFor(q, cat.name.length * 997 + i)
    if (responseDefinition.format === "multiple_choice") {
      if (!(MCQ_QUESTION_TYPES as readonly string[]).includes(q.type)) throw new Error(`${cat.name}: MCQ not allowed for ${q.type}`)
      const n = responseDefinition.options.length
      if (n < QUESTION_OPTION_LIMITS.min || n > QUESTION_OPTION_LIMITS.max) throw new Error(`${cat.name}: bad option count`)
      if (new Set(responseDefinition.options.map((o) => o.text.trim().toLowerCase())).size !== n) throw new Error(`${cat.name}: duplicate options`)
    } else if (!q.rubric?.trim()) throw new Error(`${cat.name}: written question without rubric: ${q.question}`)
    return { ...q, feedback: q.choices ? "" : q.rubric!, responseDefinition }
  })
  // Every phase needs enough distinct questions to fill it, or the category is unusable.
  const used = new Set<BankQuestion>()
  for (const phase of phases) {
    const available = questions.filter((q) => phase.types.includes(q.type) && !used.has(q))
    if (available.length < phase.count) throw new Error(`${cat.name}: phase ${phase.id} needs ${phase.count}, has ${available.length}`)
    available.slice(0, phase.count).forEach((q) => used.add(q))
  }
  return { ...cat, phases, questions }
})

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true, ca: await readFile(new URL("../apps/api/supabase-ca.crt", import.meta.url), "utf8") },
  connectionTimeoutMillis: 10000,
  statement_timeout: 60000,
})
await client.connect()
try {
  await client.query("begin")
  // Only automated acceptance-test attempts may be removed; real student history blocks the run.
  const testCategories = "select id from gethired_private.categories where name like 'Staging acceptance %'"
  const real = (await client.query(`select count(*)::int n from gethired_private.interview_attempts where category_id not in (${testCategories})`)).rows[0].n
  if (real > 0) throw new Error(`Refusing to replace the bank: ${real} real interview attempts exist.`)
  const before = (await client.query(
    "select (select count(*)::int from gethired_private.categories) categories, (select count(*)::int from gethired_private.questions) questions, (select count(*)::int from gethired_private.interview_attempts) test_attempts",
  )).rows[0]
  await client.query("delete from gethired_private.attempt_answers where question_id in (select id from gethired_private.attempt_questions)")
  await client.query("delete from gethired_private.attempt_questions")
  await client.query("update gethired_private.interview_attempts set restarted_from = null")
  await client.query("delete from gethired_private.interview_attempts")
  await client.query("delete from gethired_private.questions")
  await client.query("delete from gethired_private.categories")
  for (const cat of rows) {
    const id = (await client.query(
      "insert into gethired_private.categories(name, description, color, bg, phases) values ($1,$2,$3,$4,$5) returning id",
      [cat.name, cat.description, cat.color, cat.bg, JSON.stringify(cat.phases)],
    )).rows[0].id
    for (const q of cat.questions)
      await client.query(
        "insert into gethired_private.questions(category_id, question, type, hint, feedback, response_definition) values ($1,$2,$3,$4,$5,$6)",
        [id, q.question, q.type, q.hint, q.feedback, JSON.stringify(q.responseDefinition)],
      )
  }
  const after = (await client.query(
    `select count(distinct c.id)::int categories, count(q.id)::int questions,
       count(q.id) filter (where q.response_definition->>'format'='multiple_choice')::int multiple_choice
     from gethired_private.categories c join gethired_private.questions q on q.category_id=c.id`,
  )).rows[0]
  await client.query(apply ? "commit" : "rollback")
  console.log(JSON.stringify({ applied: apply, deleted: before, inserted: after }))
} catch (error) {
  await client.query("rollback").catch(() => {})
  throw error
} finally {
  await client.end()
}
