# GetHired in Postman

Import both files:

- `GetHired.postman_collection.json` — **GetHired · Complete API**, 41 requests in 10 folders.
- `GetHired.local.postman_environment.json` — **GetHired · Local**.

Select the Local environment. The target is `http://localhost:3000/api`, through the Next.js proxy. Run `npm run dev:api` and `npm run dev` in separate terminals. Both existing local environment files must be configured, with matching gateway secrets. Protected requests require enabled Supabase auth, applied database migrations, and provisioned test accounts. No gateway or Supabase secrets belong in the collection.

Enter `identifier` and `password` locally in the environment. Keep the Postman cookie jar enabled. Run Health, then Session authentication → Login, then Current account. Every mutation obtains fresh CSRF automatically; the explicit Get CSRF request is also available for inspection. Logout is normally run at the end. Switching accounts requires logout and a new login; selecting an environment alone does not switch cookie sessions.

## Workflows

- **Admin:** log in as an administrator. Create a test company/category/question/student as needed; successful creates capture their IDs in collection variables. List requests deliberately do not select a random existing record for later edits. Choose IDs explicitly when using existing records. Upload requires selecting a local image in the `file` form-data field; attach its returned `imageId` through a company create/update JSON body.
- **Student:** log in as a student. Read companies, set `companyId`, and add/list/remove a bookmark. Set `categoryId` to an active category with enough active questions, then start an interview. Start/read captures the next unevaluated attempt question and its revision. Set `answer`, save or submit, then read the attempt again to advance. Complete after all questions are evaluated. Written evaluation requires configured Gemini; multiple-choice answers use an option ID. Attempt question IDs differ from question-bank IDs.
- **Signup:** set a real test `studentEmail` matching eight digits followed by `@usc.edu.ph` and a `newPassword` of 12–128 characters. Signup captures `signupChallengeId`; enter the delivered `otpCode`, then verify. Resend captures the replacement challenge ID.
- **Recovery:** set `recoveryEmail`; request captures `recoveryChallengeId`. Enter the email code, verify, then complete using `newPassword`. Preserve cookies throughout the flow.
- **Invitations:** an administrator creates a pending student and sends an invitation. Acceptance uses the invitation's 56-character hex `invitationTokenHash` and `newPassword`.

Run requests individually or select a deliberate subset. The entire collection is an endpoint catalog, not an ordered end-to-end run: it mixes roles, logout, separate email flows and writes. Email and credential-changing requests should be executed manually with test accounts. No credentials are included in these files.

## Assertions and troubleshooting

Each request checks its exact success status, response request ID and data envelope. Errors fail the success assertion rather than being counted as passing tests. The pre-request script safely serializes string variables into JSON bodies, including passwords containing quotes.

- `401`: log in with the appropriate provisioned account.
- `403`: verify the account role and cookies; mutations also require the configured origin and CSRF binding.
- `400`: check required variables, input formats and selected resource IDs.
- `409`: check record state or refresh the interview answer revision.
- `429`: wait for the applicable rate limit.
- `503`: inspect auth/database/provider configuration and readiness.

For a local database readiness failure, run this read-only diagnostic from `apps/api`:

```sh
node scripts/with-local-env.mjs --import tsx ../../scripts/check-api-readiness.ts
```

The development launcher loads `.env.local` before starting the API child process so Node reads `NODE_EXTRA_CA_CERTS` during startup. If startup settings or the launcher change, stop and restart `npm run dev:api`; source hot reload alone is insufficient.

See [the endpoint inventory](postman-endpoints.md) for every implemented method/path. HEAD/OPTIONS and unimplemented paths are not business endpoints; unsupported methods are rejected by the shared wrapper.

Regenerate files and recheck coverage after adding routes:

```sh
node --import tsx scripts/build-postman.mjs
```

Regeneration resets exported credentials to blank. Keep local Postman values private. Generated scripts and runtime registry coverage can be checked without submitting business mutations; that does not establish live authenticated endpoint success.
