# Mock Interview & AI Integration Progress

**Owner:** Sybel Yadeen  
**Last reviewed:** 2026-10-29
**Scope:** Mock interview UI, MCQs, written responses, Gemini evaluation, sessions, results, persistence, and testing.

## How to use this tracker

- Mark a task `[x]` only after its behavior is implemented and verified.
- Update the status table and last-reviewed date as work progresses.
- Record relevant verification or implementation references in the progress log.
- A visible UI alone does not mean its backend functionality is complete.

## Confirmed decisions

Record explicit user decisions here; proposed defaults are not approved decisions.

| Date | Topic | Confirmed decision |
|---|---|---|
| 2026-10-27 | Working process | Present the plan and gather all outstanding questions for the upcoming task before implementation. Wait for the user's approval, and record relevant answers here for future conversations. |
| 2026-10-27 | Module scope | Sybel Yadeen owns mock interview UI, multiple-choice grading, written responses, Gemini evaluation, sessions/submission, results/persistence, and related tests/error handling. |
| 2026-10-27 | AI provider | Gemini is the requested evaluation integration. Model, evaluation rules, and scoring details remain to be decided before that task. |
| 2026-10-27 | Approved milestone | Apply the response-definition migration, integrate question CRUD/admin editing and student answer controls, test them, and update this tracker. Grading, saved attempts, and Gemini evaluation remain subsequent tasks. |
| 2026-10-27 | MCQ rules | Two to six choices, exactly one correct answer. No MCQ explanations: neither an administrator explanation field nor a student written-explanation input. |
| 2026-10-27 | Allowed formats | Technical, Situational, and Coding support written and MCQ formats. Introduction, Behavioral, Motivational, Design Challenge, and Candidate Questions remain written. Coding MCQs cover tracing/debugging; written Coding covers more complex solutions and reasoning. |
| 2026-10-27 | Selection | Keep existing phase counts and randomly select eligible questions without a fixed written/MCQ ratio. Supporting both Coding formats does not guarantee both appear in each interview. |
| 2026-10-27 | Written rubrics | A written question needs evaluation criteria before it can be active. Inactive written drafts may have blank rubrics. |
| 2026-10-27 | Database rollout | Approved proceeding with the plan's migration after verifying the configured target. Configuration matches the Supabase project documented as staging in `docs/backend-b2-staging.md`; credentials are never recorded here. |

| 2026-10-28 | Approved session milestone | Implement persistent attempts, automatic draft saving, resume, saved history, MCQ grading and per-question Gemini evaluation together; apply the new migration directly to staging after verification. |
| 2026-10-28 | Submission flow | Remove Record response. Autosave drafts; Next question submits for evaluation; show score/feedback before Continue. Failed evaluations preserve answers and block advancement until retry succeeds. |
| 2026-10-28 | Scoring | MCQ 100/0, written 0?100 against the private rubric; overall equal-weight mean including Candidate Questions. No answer revisions after feedback. Submission locks the answer, including evaluation retries. |
| 2026-10-28 | Continuity and efficiency | One unfinished attempt per student/category. Resume automatically; Start over abandons the old attempt. Update drafts in place, debounce written saves, skip unchanged writes and paginate saved history. |
| 2026-10-28 | Gemini configuration | Gemini Flash with free-tier priority. User supplied the server-local key. Live verification selected gemini-3-flash-preview after newer endpoints returned unavailable; no automatic paid fallback. |

## Current progress

2026-10-29 hosted acceptance approved: use the user-supplied administrator and student accounts to create synthetic staging questions and test attempts, then deactivate the test category. Credentials are not recorded in repository files or reports. Hosted HTTP acceptance passed; browser automation is unavailable in this session, so browser interaction checks remain pending.

Current repository: persistent interview sessions, autosaved drafts, submission, immediate MCQ grading, per-question Gemini evaluation and saved results are implemented and locally verified. The new migration is applied to staging. Real authenticated HTTP acceptance through Vercel, Render, PostgreSQL and Gemini passed on 2026-10-29. Staging contains one inactive synthetic category with six questions and one completed test attempt. Visual browser acceptance and multi-connection/load verification remain pending.

| Feature / Task | Status | Current behavior / Missing work |
|---|---|---|
| Persistent categories and question bank | Complete | Existing B6 admin CRUD and student bank APIs; six reviewed synthetic questions persisted through hosted admin APIs. Test category deactivated after verification. |
| Category selection and question rendering | Complete | Server selection snapshots active questions and private grading definitions; written and MCQ controls. |
| Interview flow | Complete | Start/resume, autosave, submit/evaluate, feedback, Continue, transactional completion and explicit restart. |
| Multiple-choice questions and grading | Complete | Server answer-key grading 100/0, idempotent results, no explanation inputs or answer-key exposure. |
| Essay/written responses | Complete | Draft persistence, server validation, locked submission and per-question rubric evaluation. |
| Gemini integration | Verified through hosted HTTP | Four authenticated written submissions returned real persisted Gemini scores/feedback through the Vercel proxy and Render API. Browser interaction and hosted provider-failure injection remain unverified. |
| Sessions and answer submission | Complete | Student ownership, revision conflicts, evaluation leases, one unfinished attempt/category and immutable completed results. |
| Results and scoring | Complete | Saved per-question score/feedback and equal-weight overall score, including Candidate Questions. |
| Results persistence | Complete | Paginated saved history and own-attempt retrieval. |
| Question-bank connection | Complete | Immutable snapshots survive bank edits/deactivation. |
| Testing and error handling | Partial | Regression suite, browser fixtures, hosted authenticated HTTP acceptance and real multi-connection PostgreSQL races/load passed. Visual hosted browser checks remain pending; local load results do not establish hosted capacity. |

Statuses: **Complete** = implemented and verified end to end; **Partial** = some real functionality exists; **Prototype** = local UI or simulated behavior; **Not Started** = no functional implementation found.

## P0 — Essential for a functional system

### Question data and loading

- [x] Add persistent interview categories and questions. Existing B6 implementation verified locally on 2026-10-27.
- [x] Define question response formats, MCQ choices/correct answers, and written-answer evaluation criteria. See [response definitions](docs/interview-response-definitions.md); this completes the data definition, not live MCQ support or scoring criteria/weights.
- [x] Connect the student interview to the question API. Existing category/pipeline integration verified in current code.
- [x] Exclude inactive categories and questions from new interviews. Current practice pipelines enforce this; preserve the rule when implementing persisted attempts.
- [x] Apply `202610270001_question_response_definitions.sql` and `202610270002_question_response_rules.sql` to the documented staging Supabase database. Verified both applied; bank contained zero questions.
- [x] Wire response definitions into question CRUD and the administrator editor; validate the whole configuration on updates. Includes type/status-only PATCHes and format changes.
- [x] Include only student-safe response definitions in question payloads and connect them to the answer UI. Written rubrics and MCQ answer keys stay private.

### Sessions, submission, and persistence

- [x] Implement authenticated APIs to start an attempt, submit answers, and finish an interview.
- [x] Save assigned questions, answers, evaluation status, scores, and feedback under the student's account.
- [x] Validate submitted answers on the server.
- [x] Enforce attempt ownership.
- [x] Prevent duplicate submissions and changes to completed attempts.

### Multiple-choice questions

- [x] Render selectable answer options. Technical, Situational, and Coding allow MCQs; choice IDs are retained and choice text is displayed. No explanation input.
- [x] Grade MCQ answers on the server.
- [x] Keep correct answers out of student question responses before grading. Verified through repository projections and student browser fixtures.

### Written responses and Gemini

- [x] Implement server-side Gemini evaluation with protected credentials.
- [x] Define evaluation prompts and scoring criteria for written responses.
- [x] Validate and process Gemini scores and feedback before accepting an evaluation.

### Results

- [x] Add actual evaluations to the current unscored practice summary. Random scores were already removed in B6.
- [x] Calculate and persist the overall result from evaluated answers.

### Errors and submission safety

- [x] Add loading/submission states that prevent repeated actions while requests are pending.
- [x] Handle network failures, Gemini timeouts, rate limits, and unusable AI responses with recoverable errors.
- [x] Preserve answers when submission or evaluation fails.

## P1 — Complete the planned module

### Question-bank integration

- [x] Persist admin category/question changes and make them available to student interviews. Includes response definitions; active written questions require rubrics and MCQs prohibit explanations.

### Session continuity and saved results

- [x] Restore saved interview progress after refresh or navigation.
- [x] Let students retrieve completed results with their answers and feedback.

### Testing

- [x] Verify category selection through local practice completion for written/MCQ controls. Persistent completion is now covered by repository tests and HTTP browser fixtures.
- [x] Verify retry/restart behavior. Submitted answers are now locked; failed evaluations retry the same answer. Starting over creates a fresh attempt with empty drafts; repository tests verify restart and replay behavior.
- [x] Verify MCQ grading and overall score calculation.
- [x] Verify attempt ownership restrictions.
- [x] Verify duplicate submissions and incomplete-attempt handling.
- [x] Verify answer/result persistence and retrieval.
- [x] Verify Gemini failure recovery.

### Edge cases

- [x] Handle empty question sets and unsupported question formats.
- [x] Handle blank and oversized answers.
- [x] Handle expired login sessions during an interview.

## P2 — Refinements

- [x] Warn before abandoning unsaved input.
- [x] Remove false claims of completed AI evaluation. Already done in the current practice UI; preserve this when integrating Gemini.

## Remaining rollout verification

- [x] Configure Gemini on Render and deploy matching frontend/API revisions. User confirmed Render variables and latest matching deployments on 2026-10-29 in response to the `50abd7b` revision question. Correct frontend is `https://gethired-1.vercel.app`; login and proxied live/ready return 200. Revision identity is user-confirmed, not independently inspected in hosting dashboards; hosted Gemini acceptance remains separate below.
- [ ] Add reviewed staging question content, then verify authenticated student attempts through the hosted frontend/API/database/Gemini flow. Content and real authenticated HTTP acceptance passed on 2026-10-29; visual browser interaction remains pending. See [acceptance checklist](docs/hosted-interview-acceptance.md) and [sanitized evidence](docs/hosted-interview-acceptance-2026-10-29.json).
- [x] Verify concurrent start/save/submit/complete requests with multiple real PostgreSQL connections and measure production-like load. On 2026-10-29 PostgreSQL 17.11 audit passed eight correctness cases with five independently blocked backends per race. Final bounded local load: 240 full flows across 1/2/5 workers, zero failures. Gemini was simulated; hosted capacity was not measured. See [verification](docs/interview-concurrency-verification.md).

## Dependencies / Blockers

No local implementation blocker remains. Staging migration `202610280001` is applied. Hosted acceptance created six reviewed synthetic questions and one completed student attempt; the test category is deactivated and results retained. Real browser verification is blocked by unavailable computer/browser access in this session. A user can perform the documented browser checklist or reconnect browser access. No additional environment variables or migration are needed for that check.

Hosting configuration and matching deployment are user-confirmed. The user confirmed on 2026-10-29 that `https://gethired-1.vercel.app` and its backing services are isolated staging, and approved starting Docker and the disposable local concurrency/load audit. That audit is complete. Remaining required rollout work is visual hosted browser acceptance: temporarily reactivate the test category, exercise autosave/refresh/feedback/completion/history through the UI, then deactivate it again. This is within the approved acceptance scope. Any hosted capacity study must retain the distinction from the completed bounded local load audit. See [B7 behavior, contracts and rollout](docs/backend-b7-interviews.md).

## Current code references

- `src/components/InterviewWorkspace.tsx`: persistent student flow, autosave/recovery, scores and history; mounted by `Dashboard.tsx`.
- `apps/api/src/modules/interviews/attempt-repository.ts`, `attempt-routes.ts`, `attempt-validation.ts`, `evaluation.ts`: persistence, ownership, grading and Gemini.
- `supabase/migrations/202610280001_interview_attempts.sql`: attempts, snapshots, current answers and bounded evaluation budget.
- `apps/api/tests/interview-attempts.test.ts` and `tests/session-browser-smoke.mjs`: repository/evaluation and browser verification.
- `src/components/AdminDashboard.tsx`: API-backed category/question management.
- `apps/api/src/modules/interviews/`: question-bank APIs/repository and new response-definition validation/projection.
- `packages/contracts/src/question-responses.ts`: written and MCQ response types.
- `apps/api/content/` and `supabase/seeds/b6_question_bank.sql`: server-side teaching content and seed.
- `apps/api/src/authorization/policy.ts`: interview permission groundwork.
- `apps/api/src/api/errors.ts`: submission conflicts, evaluation failures and quota errors.
- `supabase/migrations/202610140001_b6_question_bank.sql`: persistent category/question tables.
- `supabase/migrations/202610270001_question_response_definitions.sql` and `202610270002_question_response_rules.sql`: response storage and approved content rules, applied to staging.
- `src/components/QuestionResponseEditor.tsx`: administrator format/option/answer-key controls.
- `src/lib/interview-answers.ts`: local practice selection validation and answer display.
- `apps/api/tests/b6-question-bank.test.ts` and `apps/api/tests/question-response-definitions.test.ts`: focused bank and definition tests.

## Progress log

2026-10-29 PostgreSQL concurrency/load verification: started Docker and a disposable loopback-only PostgreSQL 17 container. Added `tests/interview-postgres-audit.ts` and `npm run test:interviews:postgres`. Final audit passed eight correctness cases, with five distinct waiting PostgreSQL backends observed in each of nine lock races. Verified single start/restart, revision conflict handling, one evaluation claim/budget increment, lease recovery, stale-result rejection, duplicate MCQ replay, immutable completion and completion racing the final submission. Final load completed 30/60/150 flows at 1/2/5 independent-student workers with zero failures. Generated databases were removed by the audit. No hosted data or Gemini requests were used; no application code fix was necessary. Evidence: `docs/performance/interview-postgres-1793262113916.json`; preliminary seven-case evidence is retained separately.

2026-10-29 authenticated hosted acceptance: both approved accounts logged in through the Vercel proxy. Initial bank was empty. Created six reviewed synthetic questions in category `30415f51-8292-445d-8e5d-78807af89b8c`, then completed attempt `3fabc726-fce3-4c3a-bc31-7a8c7765a06a`. Four real written evaluations scored 100; MCQs scored 100 and 0; verified persisted equal-weight overall score 83.33. Verified draft retrieval, unchanged saves, stale-write rejection, blank submission rejection, answer locking, replay, incomplete completion rejection, immutable completion, history, and student-safe projections. Administrator access to the student attempt was denied. Category deactivation and result retention verified; both test sessions logged out. Harness setup errors were corrected before attempt creation; no application defect was observed. Visual browser checks, cross-student live ownership testing, hosted provider-failure injection and multi-connection load were not performed. See `docs/hosted-interview-acceptance-2026-10-29.json` for sanitized evidence.

2026-10-29 rollout follow-up: User supplied the corrected frontend URL `https://gethired-1.vercel.app` and confirmed the latest commit deployed to both hosts in response to the `50abd7b` question. Independently verified login 200, frontend proxy live/ready 200, unauthenticated me 401, and direct Render readiness 200. Corrected the staging resource documentation. Hosting revision identity and secret configuration remain user-reported evidence; these checks do not prove hosted Gemini evaluation. The earlier outdated-domain blocker below is resolved. No manual configuration action remains for this rollout checkpoint.

2026-10-29 rollout checkpoint: User approved staging configuration/deployment and confirmed all Render environment variables added. Added Gemini configuration declarations to the API service in `render.yaml`. Typecheck, full regression suite, frontend build and API build passed; tests required an approved run outside the sandbox after Windows user lookup failed before test execution. Render live/ready returned 200. Vercel login and proxy readiness returned 404; response identifies `DEPLOYMENT_NOT_FOUND`. No deployment was triggered, and hosted Gemini evaluation and matching revisions are unverified. Manual handoff: confirm the current Vercel project/domain, deploy frontend and Render API from revision `50abd7b` (or a matching approved successor), then verify frontend login and proxied readiness. Existing local application revision is `50abd7b`.

| Date | Update | Verification |
|---|---|---|
| 2026-10-27 | Created tracker from read-only repository review. Existing UI is a prototype; scores are random and feedback is static. | Inspected frontend, API routes/modules, migrations, contracts, and tests. Live services were not tested. |
| 2026-10-27 | Rechecked current checkout and superseded the original baseline: B6 persistence, admin/student integration, inactive filtering, and removal of fake scoring already exist. | Existing B6 persistence/validation tests passed; current frontend/API wiring inspected. |
| 2026-10-27 | Added written/MCQ data definitions, private answer-key projection, SQL constraints, and migration tests. Live CRUD/UI integration is the next task. | All four focused tests passed; full TypeScript check passed. New migration not applied to hosted Supabase. |
| 2026-10-27 | Kept the local CA certificate at the root, ignored it in Git, configured local API trust, and started the backend. | `/api/health/live` and `/api/health/ready` returned HTTP 200 on port 5050. |
| 2026-10-28 | Completed the approved response-format milestone after recording the user's decisions. Integrated question CRUD, administrator editing, written/MCQ practice, rubric requirements, and the prohibition on MCQ explanations. | Seven focused tests, the full regression suite, typecheck, and frontend/API production builds passed. Hidden Chrome acceptance covered written responses, Coding MCQ selection/retry/completion, and administrator option/key persistence using isolated HTTP fixtures. |
| 2026-10-28 | Applied both response migrations to documented staging and updated readiness to require `202610270002`. | Verified migrations through TLS and operator connection; zero existing questions. Local API liveness/readiness returned HTTP 200. Hosted authenticated UI flows were not exercised. |

| 2026-10-28 | Implemented the approved persistent interview milestone: autosave/resume/history, private snapshots, revision conflicts, immutable submission/completion, MCQ grading, per-question Gemini scoring and failure recovery. | Full regression suite, focused repository tests and browser fixtures pass; live gemini-3-flash-preview returned structured score/feedback in ~3 seconds. See B7 documentation for verification limits. |
| 2026-10-28 | Verified both prior migrations were already present; applied `202610280001_interview_attempts.sql` directly to staging with verified TLS. | Four new tables verified; current backend readiness passed. Bank remains empty. Frontend/API hosting not deployed in this task. |
