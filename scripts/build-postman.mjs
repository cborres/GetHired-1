import fs from "node:fs";
import { createRoutes } from "../apps/api/src/routes.ts";

const folders = [];
let folder;
const group = (name, description) => { folder = { name, description, item: [] }; folders.push(folder); };
const capture = (key, expression = "data.id") => `if (pm.response.code < 300 && ${expression} !== undefined) pm.collectionVariables.set(${JSON.stringify(key)}, ${expression});`;
function add(method, path, label, role, body, status = 200, extra = [], description = "") {
  const header = [{ key: "Accept", value: "application/json" }, { key: "Origin", value: "{{origin}}" }];
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) header.push({ key: "X-CSRF-Token", value: "{{csrfToken}}" });
  const request = { method, header, url: `{{baseUrl}}${path}`, description: `Access: ${role}. ${description}` };
  if (body !== undefined) {
    header.push({ key: "Content-Type", value: "application/json" });
    request.body = { mode: "raw", raw: JSON.stringify(body, null, 2), options: { raw: { language: "json" } } };
  }
  const tests = [`pm.test("Expected HTTP ${status}", () => pm.response.to.have.status(${status}));`,
    "const envelope = pm.response.json(); const data = envelope.data;",
    "pm.test('Response includes request ID', () => pm.expect(envelope.requestId).to.be.a('string'));",
    "pm.test('Successful response includes data', () => pm.expect(envelope).to.have.property('data'));", ...extra];
  const item = { name: `${method} ${path.replace(/\{\{(\w+)\}\}/g, ':$1')} — ${label} [${role}]`, request,
    event: [{ listen: "test", script: { type: "text/javascript", exec: tests } }] };
  folder.item.push(item);
  return item;
}
group("01 · Health", "Read-only service checks; no login required.");
add("GET", "/health/live", "API liveness", "Public");
add("GET", "/health/ready", "Database and authentication readiness", "Public");
group("02 · Session authentication", "Set identifier/password locally. Login, then use business folders. Cookies must stay enabled. Mutations automatically fetch fresh CSRF; logout is normally run last.");
add("GET", "/auth/csrf", "Get browser binding and CSRF token", "Public", undefined, 200, [capture("csrfToken", "data.csrfToken")]);
add("POST", "/auth/login", "Log in as student or administrator", "Public", { identifier: "{{identifier}}", password: "{{password}}", rememberMe: false });
add("GET", "/auth/me", "Current account and session", "Student/Admin");
add("POST", "/auth/refresh", "Refresh session cookies", "Authenticated", {});
add("POST", "/auth/logout", "Log out and clear session", "Public", {});
const profile = { firstName: "Postman", lastName: "Test", email: "{{studentEmail}}", course: "BS Information Technology", yearLevel: "3rd Year" };
group("03 · Signup and account recovery", "Run each flow separately. Email requests send real email. Use a test mailbox. Enter codes/token hashes locally. Passwords must be 12–128 characters. Verification/completion changes account credentials; run manually.");
add("POST", "/auth/signup", "Begin student signup (sends email)", "Public", { ...profile, password: "{{newPassword}}" }, 202, [capture("signupChallengeId", "data.challengeId")]);
add("POST", "/auth/signup/resend", "Resend signup code", "Public", { challengeId: "{{signupChallengeId}}" }, 202, [capture("signupChallengeId", "data.challengeId")]);
add("POST", "/auth/signup/verify", "Verify signup and set password", "Public", { challengeId: "{{signupChallengeId}}", code: "{{otpCode}}", newPassword: "{{newPassword}}" });
add("POST", "/auth/password-reset/request", "Request password reset (sends email)", "Public", { email: "{{recoveryEmail}}" }, 202, [capture("recoveryChallengeId", "data.challengeId")]);
add("POST", "/auth/password-reset/verify", "Verify reset code", "Public", { challengeId: "{{recoveryChallengeId}}", code: "{{otpCode}}" });
add("POST", "/auth/password-reset/complete", "Set replacement password", "Public", { newPassword: "{{newPassword}}" });
add("POST", "/auth/invitations/accept", "Accept student invitation and set password", "Public", { tokenHash: "{{invitationTokenHash}}", newPassword: "{{newPassword}}" });
group("04 · Company directory", "Authenticated student or admin reads. List supports page, pageSize, q, niche, and repeated specialization parameters.");
add("GET", "/companies", "List and search active companies", "Student/Admin");
add("GET", "/companies/{{companyId}}", "Company details", "Student/Admin");
group("05 · My bookmarks", "Student session only. Set companyId to an active company UUID. List supports page and pageSize.");
add("GET", "/me/bookmarks", "List my bookmarked companies", "Student");
add("PUT", "/me/bookmarks/{{companyId}}", "Bookmark a company", "Student", {});
add("DELETE", "/me/bookmarks/{{companyId}}", "Remove my bookmark", "Student");
group("06 · Interview categories", "Student or admin reads. List supports page and pageSize. Pipeline takes no query parameters.");
add("GET", "/categories", "List active categories", "Student/Admin");
add("GET", "/categories/{{categoryId}}/pipeline", "Preview category question pipeline", "Student/Admin");
group("07 · My interview attempts", "Student session only. Start captures attemptId, the next unevaluated attemptQuestionId and its revision. Answer IDs are attempt snapshot IDs, not question-bank IDs. Complete only after all questions are evaluated. Written submissions require configured Gemini and may use provider quota.");
const attemptCapture = [capture("attemptId"), "if (pm.response.code === 200) { const q = data.questions?.find(q => q.saved.status !== 'evaluated'); if (q) { pm.collectionVariables.set('attemptQuestionId', q.id); pm.collectionVariables.set('answerRevision', q.saved.revision); } }"];
add("GET", "/me/interview-attempts", "List my attempts", "Student");
add("POST", "/me/interview-attempts", "Start or resume attempt", "Student", { categoryId: "{{categoryId}}" }, 200, attemptCapture, "Optional restartAttemptId restarts an existing attempt.");
add("GET", "/me/interview-attempts/{{attemptId}}", "Read attempt and select next question", "Student", undefined, 200, attemptCapture);
for (const [method, suffix, label] of [["PUT", "", "Save answer draft"], ["POST", "/submit", "Submit answer for evaluation"]]) {
  const item = add(method, `/me/interview-attempts/{{attemptId}}/answers/{{attemptQuestionId}}${suffix}`, label, "Student", { answer: "{{answer}}", revision: "{{answerRevision}}" }, 200, [capture("answerRevision", "data.revision")], "For multiple choice, answer is an option ID. Written final answers usually require at least 20 characters. revision must match the saved answer revision.");
  item.request.body.raw = item.request.body.raw.replace('"{{answerRevision}}"', '{{answerRevision}}');
}
add("POST", "/me/interview-attempts/{{attemptId}}/complete", "Complete evaluated attempt", "Student", {});
group("08 · Admin — Companies and images", "Admin only. Creates/updates records. List also supports status=active|inactive. Set companyId deliberately before editing.");
add("GET", "/admin/companies", "List all companies", "Admin");
add("POST", "/admin/companies", "Create test company", "Admin", { name: "Postman Test Company", industry: "Information Technology", type: "Software Company", location: "Cebu City", description: "API testing record", website: "https://example.com", email: "", phone: "", hours: "", slots: 1, specializations: ["Web Development"], status: "active" }, 201, [capture("companyId")]);
add("PATCH", "/admin/companies/{{companyId}}", "Update company", "Admin", { description: "Updated through Postman" });
const upload = add("POST", "/admin/company-images", "Upload company image", "Admin", undefined, 201, [capture("imageId")], "Choose a JPEG/PNG/WebP in form-data field file, at most 4096 pixels per side. Set imageId in a company create/update payload to attach it.");
upload.request.body = { mode: "formdata", formdata: [{ key: "file", type: "file", src: [], description: "Select a local test image" }] };
group("09 · Admin — Student registry", "Admin only. Creating a registry entry and sending an invitation are separate actions. studentEmail must be an eight-digit USC email. List supports q, course, status, page, pageSize.");
add("GET", "/admin/students", "List student records", "Admin");
add("POST", "/admin/students", "Create pending student record", "Admin", profile, 201, [capture("studentId")]);
add("PATCH", "/admin/students/{{studentId}}", "Update student profile", "Admin", { yearLevel: "4th Year" });
add("POST", "/admin/students/{{studentId}}/invitations", "Send invitation to pending student", "Admin", {}, 202);
group("10 · Admin — Categories and question bank", "Admin only. Create category then question; IDs are captured automatically. Lists support page, pageSize and status. Question rubric is private. Category with one Introduction question provides a small test pipeline.");
add("GET", "/admin/categories", "List all categories", "Admin");
add("POST", "/admin/categories", "Create test category", "Admin", { name: "Postman Test Interview", description: "API test category", color: "#112233", bg: "#ffffff", status: "active", phases: [{ id: "intro", label: "Introduction", shortLabel: "Intro", types: ["Introduction"], count: 1 }] }, 201, [capture("categoryId")]);
add("PATCH", "/admin/categories/{{categoryId}}", "Update category", "Admin", { description: "Updated through Postman" });
add("GET", "/admin/categories/{{categoryId}}/questions", "List category questions", "Admin");
add("POST", "/admin/categories/{{categoryId}}/questions", "Create written question", "Admin", { question: "Introduce yourself and describe a project you built.", type: "Introduction", hint: "Describe your role and what you learned.", feedback: "Assess clarity, relevant experience, and specific examples.", responseDefinition: { format: "written" }, status: "active" }, 201, [capture("questionId")]);
add("PATCH", "/admin/questions/{{questionId}}", "Update question", "Admin", { hint: "Include a concrete project example." });

const pre = [
  "// Serialize variable values safely inside JSON strings, including passwords with quotes.",
  "if (pm.request.body?.mode === 'raw') { let raw = pm.request.body.raw; raw = raw.replace(/\"\\{\\{(\\w+)\\}\\}\"/g, (match, key) => { const value = pm.variables.get(key); return value === undefined ? match : JSON.stringify(String(value)); }); pm.request.body.update(raw); }",
  "if (!['GET', 'HEAD', 'OPTIONS'].includes(pm.request.method)) {",
  "  const response = await pm.sendRequest({ url: pm.variables.get('baseUrl') + '/auth/csrf', method: 'GET', header: { Origin: pm.variables.get('origin') } });",
  "  if (response.code !== 200) throw new Error('CSRF bootstrap failed: HTTP ' + response.code);",
  "  const token = response.json().data.csrfToken;",
  "  pm.collectionVariables.set('csrfToken', token);",
  "  pm.request.headers.upsert({ key: 'X-CSRF-Token', value: token });",
  "}"
];
const defaults = { baseUrl: "http://localhost:3000/api", origin: "http://localhost:3000", identifier: "", password: "", newPassword: "", studentEmail: "", recoveryEmail: "", otpCode: "", invitationTokenHash: "", csrfToken: "", companyId: "", imageId: "", studentId: "", categoryId: "", questionId: "", attemptId: "", attemptQuestionId: "", answerRevision: "0", answer: "I built a web application and implemented its API, tests, and user interface.", signupChallengeId: "", recoveryChallengeId: "" };
const collection = { info: { name: "GetHired · Complete API", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json", description: "All implemented method/path combinations, verified against createRoutes(). Use the local frontend proxy with both servers running. Cookie-based auth; no bearer token or gateway secret is needed in Postman. Set credentials locally. Choose the appropriate role and run requests individually; this is an endpoint catalog, not a single sequential collection run. Signup, recovery, invitations, uploads and admin writes have side effects. See docs/postman-testing.md for workflows and prerequisites." }, auth: { type: "noauth" }, variable: Object.entries(defaults).map(([key, value]) => ({ key, value, type: "string" })), event: [{ listen: "prerequest", script: { type: "text/javascript", exec: pre } }], item: folders };
const normalize = path => path.replace(/\[\w+\]|\{\{\w+\}\}/g, ":id");
const actual = [...createRoutes()].flatMap(([path, handler]) => handler.allowedMethods.map(method => `${method} ${normalize(path)}`)).sort();
const included = folders.flatMap(f => f.item.map(i => `${i.request.method} ${normalize(i.request.url.replace('{{baseUrl}}', '/api'))}`)).sort();
if (JSON.stringify(actual) !== JSON.stringify(included)) throw new Error(`Coverage mismatch: missing ${actual.filter(x => !included.includes(x))}; extra ${included.filter(x => !actual.includes(x))}`);
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
for (const item of folders.flatMap(f => f.item)) {
  for (const event of item.event) new AsyncFunction("pm", event.script.exec.join("\n"));
}
const prepare = new AsyncFunction("pm", pre.join("\n"));
const specialPassword = 'A password with "quotes" and \\slashes';
let preparedBody, csrfHeader;
await prepare({
  request: { method: "POST", body: { mode: "raw", raw: '{"password":"{{password}}"}', update: value => { preparedBody = value; } }, headers: { upsert: value => { csrfHeader = value; } } },
  variables: { get: key => ({ password: specialPassword, baseUrl: defaults.baseUrl, origin: defaults.origin })[key] },
  collectionVariables: { set() {} },
  sendRequest: async () => ({ code: 200, json: () => ({ data: { csrfToken: "test-token" } }) }),
});
if (JSON.parse(preparedBody).password !== specialPassword || csrfHeader.value !== "test-token") throw new Error("Pre-request script verification failed");
fs.writeFileSync("docs/GetHired.postman_collection.json", JSON.stringify(collection, null, 2) + "\n");
const env = { name: "GetHired · Local", values: ["baseUrl", "origin", "identifier", "password", "newPassword", "studentEmail", "recoveryEmail", "otpCode", "invitationTokenHash"].map(key => ({ key, value: defaults[key], enabled: true, type: /password|otpCode|TokenHash/i.test(key) ? "secret" : "default" })), _postman_variable_scope: "environment" };
fs.writeFileSync("docs/GetHired.local.postman_environment.json", JSON.stringify(env, null, 2) + "\n");
fs.writeFileSync("docs/postman-endpoints.md", "# Postman endpoint coverage\n\nGenerated from the collection and checked against the runtime route registry.\n\n" + folders.map(f => `## ${f.name}\n\n| Method | Path | Description |\n| --- | --- | --- |\n` + f.item.map(i => `| ${i.request.method} | \`${i.request.url.replace('{{baseUrl}}', '/api')}\` | ${i.name.split(' — ')[1]} |`).join('\n')).join('\n\n') + '\n');
console.log(`Verified ${actual.length} method/path combinations in ${folders.length} folders; collection, environment and inventory written.`);
