

University of San Carlos

Department of Computer Information, Sciences, and Mathematics

Application Development and Emerging Technologies

**GetHired**

**Software Requirements Specification**

Submitted By: 

Aquilla, Sybel Yadeen

Borres, Patrick Charles

Bactasa, Alicia Kate

Montero, Lloyd Anton

October 2026

| DOCUMENT CONTROL | VALUE |
| :---- | :---- |
| Version / date | Draft v1.0 • 27 October 2026 |
| Document status | For team and instructor review |
| Primary audience | Developers, testers, project team, instructor |
| Baseline | Implementation snapshot: 26 October 2026 |
| Planning source | GetHired Project Plan: September 2026 |
| Scope | Current functionality \+ planned increments; differences are labeled |

 

**Reading note.** “API-backed” means implemented in source, not proof of a working production deployment. “Proposed” items require team approval before they become binding acceptance targets.

 

# 

# 

# 

# 

# 

# 

# 

# 

# **Document map**

| SECTION | WHAT TO FIND |
| :---- | :---- |
| 1\. Overview | Problem, users, objectives, scope, assumptions, limitations |
| 2\. Solution and architecture | Current request flow, components, integrations |
| 3\. Functional requirements | Unique IDs, expected behavior, status and verification |
| 4\. Non-functional requirements | Measurable quality and security targets |
| 5\. User stories | Small backlog-ready stories and acceptance criteria |
| 6\. Data and business rules | Entities, validation, failures and retention |
| 7\. Interfaces and workflows | Screens, external systems and diagrams |
| 8\. Verification and traceability | Test cases linked to objectives and requirement IDs |
| 9\. Agile delivery | Priorities, dependencies, risks and decisions |
| Appendices | Glossary, source basis and review checklist |

 

| LABEL | MEANING |
| :---- | :---- |
| API-backed | Implemented in the codebase; still needs working environment and acceptance tests |
| UI prototype | Visible client-side interaction, but not saved or enforced by the API |
| Planned | Intended requirement not yet implemented in the current snapshot |
| Unavailable | Explicitly blocked or without a working flow at the snapshot date |

 

# 

# 

# 

# **Project Overview and Scope**

## **1.1 Purpose and problem**

GetHired is a web application for University of San Carlos DCISM students preparing for OJT/practicum. Students need a consistent way to find industry partners, compare options, save promising companies, and prepare for interviews. The existing company information is difficult to explore by interest, location, and specialization, and interview preparation is not centralized.

## **1.2 Users and stakeholders**

| ACTOR | DESCRIPTION | NEED / PERMISSION |
| :---- | :---- | :---- |
| Student | DCISM students preparing for OJT or practicum. | Search and view companies, manage own saved companies, compare options, and practice interviews. |
| OJT Coordinator | Authorized DCISM personnel responsible for managing the platform. | Manage company profiles, student records, company categories, and interview questions. Monitor company information and maintain the accuracy of platform content. |
| DCISM Department | The academic department overseeing the OJT/practicum process. | Serves as the primary institutional stakeholder and benefits from a centralized platform for company information and student preparation.  |
| Development team | The project team responsible for building and maintaining GetHired. | Configure services, apply migrations, monitor health, run jobs, restore service and review failures. |

The system uses role-based access control (RBAC) with two roles: Student and Administrator. Students can access their own account features and interview activities, while administrators can access management functions. DCISM faculty members and OJT coordinators do not require a separate role because their responsibilities fall under the existing Administrator permissions.

## **1.3 Project objectives**

* OBJ-01 — Make industry partner information easy for students to find and review.  
* OBJ-02 — Let students maintain a personal shortlist of companies.  
* OBJ-03 — Give administrators controlled tools to keep partner data accurate.  
* OBJ-04 — Provide category-based interview practice and useful performance feedback.  
* OBJ-05 — Protect student information and administrative operations through verified access controls.

## **1.4 In scope and out of scope**

| IN SCOPE (TARGET PRODUCT) | OUT OF SCOPE / NOT CLAIMED |
| :---- | :---- |
| Company listings, profile details, search, filters, comparisons and bookmarks | Internship applications, job placement, employer recruitment portal or interview scheduling |
| Admin management of company records, images, classifications and completeness | Bulk CSV company import (removed from scope); permanent company deletion; current design uses activation/deactivation |
| Student accounts, sessions, permissions and proposed self-service account flows | Unrestricted public administrative access |
| Mock interviews with MCQ, essay answers, results and planned Gemini feedback | Executing arbitrary student code or automatic real-world hiring decisions |
| Logs, basic maintenance, validation, deployment and recovery procedures | Confirmed production SLA or verified hosting before acceptance checks |

 

## **1.5 Assumptions, constraints and limitations**

* Industry-partner information is supplied or approved by authorized DCISM personnel; accuracy depends on that source.  
* Users require a modern browser and network access for API-backed features.  
* Current source uses one Next.js application for student and admin routes, a separate Express API, and a shared TypeScript contracts package.  
* Authentication, PostgreSQL, and image storage depend on configured Supabase services and applied migrations.  
* Hosted service operation and final Vercel/Render topology are not confirmed by the October 26 source snapshot.  
* Student registry, question administration and interview scoring are currently prototypes; there is no live Gemini scoring or saved interview history.  
* Exact production usage volume, data retention period, campus account policy and recovery targets await stakeholder approval.

# **Solution and System Architecture**

## **2.1 Current logical architecture**

The browser opens a student or administrator page in Next.js. Browser requests to /api/\* reach the Next.js same-origin gateway, which forwards trusted requests to Express. Express performs authentication, permission checks, validation and data operations. Private application records are stored in Supabase PostgreSQL. Supabase Auth handles identity; Supabase Storage holds company images.

![][image1]

Figure 1\. Current conceptual architecture.

## **2.2 Request and security sequence**

1. User clicks an action in the React interface; the browser calls a same-origin /api/\* endpoint.  
2. The Next.js gateway forwards the request to Express with a trusted server-side gateway secret.  
3. Express checks request method, origin/CSRF where needed, authenticated session, role/ownership and submitted data.  
4. The backend reads or writes PostgreSQL using SQL transactions; image operations additionally use Supabase Storage.  
5. Express returns a consistent success or error result, and Next.js relays it to the browser.

## **2.3 Implementation and deployment boundaries**

| AREA | CURRENT SOURCE / EXPECTED OPERATION |
| :---- | :---- |
| Repository | npm workspaces: Next.js app (root/src), Express API (apps/api), shared contracts (packages/contracts). |
| Local runtime | Next.js commonly at localhost:3000; Express at localhost:4000; browser normally calls Next.js /api/\*. |
| Database access | Backend uses PostgreSQL through pg and SQL migrations; browser does not access private tables. |
| Deployment configuration | Vercel Next.js config and Render staging/cron blueprint exist; actual provisioning and hosted acceptance remain open. |
| Background jobs | Separate maintenance and unattached-image cleanup tasks access database and storage. |
| AI integration | Gemini is planned for essay evaluation; no active AI evaluation endpoint in current API. |

 

# 

# **Functional Requirements**

Requirement status is based on the 26 October 2026 code review. “Planned” is a specification goal, not a statement that its endpoint or database table already exists. Verification is the minimum demonstration or test expected for acceptance.

## **3.1 Accounts and access**

| FR-A01 Must API-backed | Sign in — The system shall accept valid user credentials and start an authenticated session with the backend-assigned student or admin role. Verify: Valid credentials reach the assigned workspace; invalid credentials do not create a session. |
| :---- | :---- |

 

| FR-A02 Must API-backed | Session and profile — The system shall return the authenticated account and enforce active, unexpired, non-revoked sessions for protected requests. Verify: /auth/me returns the correct user while signed in; rejected after session expiry/revocation. |
| :---- | :---- |

 

| FR-A03 Must API-backed | Logout — The system shall revoke the active session on logout and clear its browser credentials. Verify: A subsequent /auth/me request returns 401\. |
| :---- | :---- |

 

| FR-A04 Must API-backed | Permission enforcement — The backend shall restrict administrator changes to admin accounts and personal bookmark operations to their owning student. Verify: Student admin write attempt returns 403; another student cannot access a peer’s bookmarks. |
| :---- | :---- |

 

| FR-A05 Should Unavailable | Student registration and verification — The target system shall provide approved student signup and account verification once registration policy is confirmed. Verify: A verified eligible user can create an account; unverified or ineligible inputs cannot activate access. |
| :---- | :---- |

 

| FR-A06 Should Unavailable | Password recovery — The target system shall provide a secure password reset flow after identity and eligibility rules are approved. Verify: Valid reset enables a new password; expired or used reset attempts fail. |
| :---- | :---- |

 

## **3.2 Company discovery and student tools**

| FR-D01 Must API-backed | Company directory — The system shall list companies available to the requesting role. Student results shall exclude inactive companies. Verify: GET /companies returns active student-visible entries and appropriate empty state. |
| :---- | :---- |

 

| FR-D02 Must API-backed | Search and filters — The system shall search company name, industry, location and specializations and apply supported filters. Verify: A matching query returns expected records; unrelated records are excluded. |
| :---- | :---- |

 

| FR-D03 Must API-backed | Company detail — The system shall display available company details including name, description, location, type/industry, opportunities and attached image when present. Verify: Selecting a company displays the matching company record. |
| :---- | :---- |

 

| FR-D04 Must API-backed | Pagination and sorting — The company list shall support stable pagination and sorting without duplicating or dropping records across pages. Verify: Repeated searches return stable order; page/pageSize inputs follow API limits (max 100). |
| :---- | :---- |

 

| FR-D05 Should UI prototype | Compare companies — Students shall be able to select multiple companies and view available attributes side by side. Persistence of comparison selections is not required until separately approved. Verify: Two selected companies appear side by side with clearly labeled missing values. |
| :---- | :---- |

 

| FR-B01 Must API-backed | Add bookmark — A student shall be able to save an active company to the student-owned bookmark list; saving twice shall not create duplicates. Verify: PUT /me/bookmarks/:companyId results in one bookmark record. |
| :---- | :---- |

 

| FR-B02 Must API-backed | List bookmarks — A student shall be able to view the student’s own bookmarked, student-visible companies. Verify: GET /me/bookmarks returns only bookmarks belonging to current student. |
| :---- | :---- |

 

| FR-B03 Must API-backed | Remove bookmark — A student shall be able to remove an existing bookmark without affecting other accounts. Verify: DELETE removes it; subsequent GET does not show it. |
| :---- | :---- |

 

## **3.3 Administrator company management**

| FR-C01 Must API-backed | Create company — Admins shall create company records with validated name, industry/type, location, description and supported optional fields. Verify: Valid POST /admin/companies returns 201 and saved UUID; missing/invalid required values fail. |
| :---- | :---- |

 

| FR-C02 Must API-backed | Edit company — Admins shall update supported company attributes and see the committed changes in subsequent reads. Verify: PATCH succeeds for valid changes; invalid negative slot count returns a validation error. |
| :---- | :---- |

 

| FR-C03 Must API-backed | Activate or deactivate — Admins shall mark companies active/inactive without a permanent delete route; inactive records are excluded from student results. Verify: Deactivated company is absent from student listing and appears in admin inactive filter. |
| :---- | :---- |

 

| FR-C04 Must API-backed | Company images — Admins shall upload and attach supported company image files through the backend; upload validation and safe processing are required. Verify: JPEG/PNG/WebP up to 2 MiB accepted when valid; oversized or invalid files rejected. |
| :---- | :---- |

 

| FR-C05 Should API-backed | Classification maintenance — Admins shall maintain approved company categories/roles/industries/specializations without breaking existing associations. Verify: New or edited classification becomes available in subsequent directory filtering. |
| :---- | :---- |

 

| FR-C07 Should API-backed | Data completeness and verification — Admins shall see missing company fields and maintain a verified/not-yet-verified status with reviewer and timestamp. Verify: Missing required profile data is flagged and only authorized verification changes succeed. |
| :---- | :---- |

 

| FR-C08 Should UI prototype | Student registry management — If authorized by DCISM, admins shall manage approved student profile records through persistent backend endpoints. Prototype edits must not be presented as account creation. Verify: Approved edits persist after refresh and are checked for role and uniqueness. |
| :---- | :---- |

 

## **3.4 Interview preparation and question bank**

| FR-I01 Should UI prototype | Category selection — Students shall choose an interview practice category and see the relevant interview introduction and questions. Verify: Chosen category produces its corresponding question sequence. |
| :---- | :---- |

 

| FR-I02 Should UI prototype | Interview workflow — The practice flow shall present multiple-choice and written questions by phase, with clear navigation and completion state. Verify: Student can answer/advance/finish without skipping required answers silently. |
| :---- | :---- |

 

| FR-I03 Should Planned | Multiple-choice scoring — The backend shall score supported MCQ questions using stored answer keys once persistent interviews are delivered. Verify: Known answer key yields deterministic correct/incorrect results. |
| :---- | :---- |

 

| FR-I04 Should Planned | Essay response capture — The backend shall accept and securely store a student’s written response for an active interview question. Verify: Saved response belongs to that student and session; invalid or duplicate submission handled. |
| :---- | :---- |

 

| FR-I05 Should Planned | Gemini essay feedback — The backend shall send eligible essay responses to Gemini and return feedback on strengths and improvements; the browser shall not hold the provider secret. Verify: A valid essay receives linked feedback; provider error produces a safe retry/failure state. |
| :---- | :---- |

 

| FR-I06 Should UI prototype | Interview summary — After completion, the system shall show per-question results and overall summary combining MCQ results and essay feedback. Verify: Summary reflects actual completed answers; no random score presented as real grading. |
| :---- | :---- |

 

| FR-I07 Should Planned | Persist attempts — Students shall be able to view their own previously completed interview sessions and results. Verify: Completed attempt reloads after logout/login; another student cannot access it. |
| :---- | :---- |

 

| FR-I08 Should UI prototype | Manage question bank — Admins shall add, edit, organize and deactivate question content, including options and correct answers when applicable. Verify: Saved changes persist and affect only appropriate future sessions. |
| :---- | :---- |

 

| FR-I09 Could UI prototype | Coding/practical prompts — The practice interface may display coding challenges as question content without claiming to execute or auto-grade code. Verify: Prompts render; UI clearly identifies any manual/practice-only feedback. |
| :---- | :---- |

 

## **3.5 Reliability, response handling and maintenance**

| FR-O01 Must API-backed | Consistent API responses — The API shall use consistent success/error structures, clear status codes and request IDs for troubleshooting. Verify: Supported API errors contain a stable error code and request identifier. |
| :---- | :---- |

 

| FR-O02 Must API-backed | Health checks — The API shall expose liveness and readiness checks; readiness shall check required database/schema dependencies. Verify: Healthy setup returns 200 for both; a broken dependency affects readiness. |
| :---- | :---- |

 

| FR-O03 Must API-backed | Audit changes — Administrative company mutations shall append audit records within the same transaction as the change. Verify: Successful change has audit record; rolled-back change has no committed mutation. |
| :---- | :---- |

 

| FR-O04 Must API-backed | Unattached image cleanup — Background maintenance shall remove expired unattached company images while preserving images attached to active records. Verify: Expired unattached image removed after configured period; attached image retained. |
| :---- | :---- |

 

# 

# 

# 

# 

# **Non-functional Requirements**

The thresholds below are suggested acceptance targets, not measurements of the current system. Confirm them with the instructor/team before final sign-off. Existing protections are noted only where the snapshot supports them.

| ID / AREA | REQUIREMENT AND CHECK | PRIORITY |
| :---- | :---- | :---- |
| NFR-01 Performance | Proposed: At least 95% of directory/detail reads shall respond within 2 seconds under a 30-user staging load. Verify by load test. | Should |
| NFR-02 Write speed | Proposed: At least 95% of ordinary company/bookmark writes shall complete within 3 seconds under the same load, excluding image processing. | Should |
| NFR-03 Security | Protect credentials with HttpOnly/Secure production cookies; check origin/CSRF for mutations; authorize every protected endpoint; do not expose server secrets. Verify HTTP and security tests. | Must |
| NFR-04 Privacy | Collect only needed student/profile data; restrict private records by role and ownership; publish a reviewed retention/deletion policy before production. | Must |
| NFR-05 Input limits | Reject invalid JSON, unsupported HTTP methods and unsafe/oversized upload bodies. Company image acceptance: JPEG/PNG/WebP, \<= 2 MiB and \<= 4096 px/side. | Must |
| NFR-06 Reliability | Return useful error/empty/recovery states for API or database outages; avoid silently losing saved writes. Verify simulated outage tests. | Must |
| NFR-07 Availability | Proposed production target: \>= 99% monthly service availability excluding announced maintenance; not yet measured or committed. | Should |
| NFR-08 Backup and recovery | Proposed: Daily database backups, recovery point \<= 24 hours and restoration \<= 24 hours; verify actual Supabase plan and a restore drill before committing. | Should |
| NFR-09 Responsiveness | Required screens shall work at 360px mobile width and common tablet/desktop widths without horizontal overflow in main flows. | Must |
| NFR-10 Accessibility | Proposed: Meet WCAG 2.2 AA for main journeys; test keyboard navigation, accessible labels, focus order and contrast. | Should |
| NFR-11 Browser compatibility | Proposed: Support current and previous stable Chrome, Edge and Firefox releases and current Safari; run smoke tests. | Should |
| NFR-12 Maintainability | Separate UI, gateway, backend modules and shared contracts; retain TypeScript typechecks, meaningful test coverage and documented migrations. | Must |
| NFR-13 Observability | Provide request IDs, structured logs and health endpoints; exclude passwords, raw tokens and confidential data from logs. | Must |
| NFR-14 AI safety/continuity | Planned: AI failures or timeouts shall not erase student responses; show a non-misleading ungraded/pending result when evaluation is unavailable. | Should |

 

# 

# 

# 

# **User Stories and Acceptance Criteria**

Stories are grouped into small deliverables. Story IDs link to the functional requirement IDs and later test cases. “Given / When / Then” statements describe the minimum accepted outcome.

* **US-01: As a student, I want to sign in so I can access my saved information securely.**  
  **Links:** FR-A01, FR-A02, FR-A04   \|   **Acceptance:** Given valid student credentials, when I log in, then I reach the student workspace; invalid credentials remain unauthenticated.

* **US-02: As a student, I want to search/filter partners so I can find companies relevant to my interests.**  
  **Links:** FR-D01, FR-D02, FR-D04   \|   **Acceptance:** Given companies in different industries, when I search or filter, then only matching active results appear with working pagination.

* **US-03: As a student, I want to save and remove companies so I can keep a private shortlist.**  
  **Links:** FR-B01–B03   \|   **Acceptance:** Given an active company, when I save it twice, then one bookmark exists; when I remove it, it disappears only from my list.

* **US-04: As a administrator, I want to create and change a company so I can maintain correct information.**  
  **Links:** FR-C01–C03, FR-O03   \|   **Acceptance:** Given admin access, when I create/edit/deactivate a company, then the change persists and student visibility follows active status.

* **US-05: As a administrator, I want to upload a company image so I can make profiles easier to recognize.**  
  **Links:** FR-C04, FR-O04   \|   **Acceptance:** Given a valid supported image, when I upload and attach it, then it is displayed; invalid media is rejected.

* **US-06: As a student, I want to compare selected companies so I can decide which options fit me.**  
  **Links:** FR-D05   \|   **Acceptance:** Given two selected companies, when I open comparison, then available attributes appear side by side with clear missing values.

* **US-08: As a administrator, I want to review company completeness so I can identify profiles needing updates.**  
  **Links:** FR-C07   \|   **Acceptance:** Given incomplete records, when I open the review list, then missing fields are identified and verification is tracked.

* **US-09: As a student, I want to take category-based interview practice so I can prepare for company interviews.**  
  **Links:** FR-I01, FR-I02   \|   **Acceptance:** Given a category with questions, when I start practice, then the correct question phases and answer controls are shown.

* **US-10: As a student, I want to receive real interview feedback so I can know what to improve.**  
  **Links:** FR-I03–I06   \|   **Acceptance:** Given completed MCQ/essay answers, when grading ends, then MCQs use answer keys and essay feedback comes from the configured service; no random result is shown as actual scoring.

* **US-11: As a student, I want to review my earlier attempts so I can track preparation progress.**  
  **Links:** FR-I07   \|   **Acceptance:** Given a saved completed attempt, when I return after signing in, then I can view it and other users cannot.

* **US-12: As a administrator, I want to maintain interview questions so I can keep practice content relevant.**  
  **Links:** FR-I08   \|   **Acceptance:** Given valid content, when I create/edit/deactivate a question, then the change persists and respects active sessions.

# **Data Model, Business Rules, and Failures**

## **6.1 Current persisted data**

| ENTITY / TABLE | PURPOSE AND RELATION |
| :---- | :---- |
| accounts, student\_profiles | Application identity and profile; link to authentication provider identity; roles and account status. |
| sessions | Server-managed session expiry and revocation; associated with an account. |
| companies | Industry-partner records identified by UUID; active/inactive status controls visibility. |
| company\_images | Managed image metadata and association with a company; bytes stored in Supabase Storage. |
| bookmarks | Student-to-company relationship; belongs to the authenticated student, not a global company saved flag. |
| audit\_events | Append-only events for sensitive company changes. |
| schema\_versions, auth\_limits, provider\_cleanup, outbox | Migration readiness, auth limits, maintenance coordination and groundwork for jobs. |

 

### **6.1.1 Key fields and relationships**

Field examples below are drawn from the current API demonstration and the reviewed implementation notes. The exact required/optional fields and SQL types must be checked against current contracts and migrations before coding; this table is a logical guide, not a replacement for the database schema.

| RECORD | KEY FIELDS / RELATION |
| :---- | :---- |
| Company | id (UUID), name, industry, type, location, description, website, email, phone, hours, slots, specializations, status; one company may have images and many student bookmarks. |
| Application account / student profile | Account and provider identity reference, role, active state; student profile includes student identifier, name, email, academic program and year level where configured. |
| Session | Account reference, lifetime/expiry and revocation status; a single account may have multiple sessions. |
| Bookmark | Student/account reference \+ company UUID; unique per student-company pair; belongs to one student and one company. |
| Company image | Image ID, storage object reference, lifecycle/attachment state; image is linked to a company once ready. |
| Planned interview | Session ID, student, category, status, question/response IDs, submitted answer, MCQ correctness, optional AI feedback and timestamps. |

 

## **6.2 Planned logical data (not current deployed tables)**

| ENTITY / RELATION | MINIMUM PLANNED INFORMATION |
| :---- | :---- |
| Categories, industries, specializations, roles, locations | ID, display name, associated companies; taxonomy/lookup rules to be confirmed. |
| InterviewQuestions, QuestionOptions | ID, category, type (MCQ/essay), text, options/answer key, active state. |
| InterviewSessions, SessionQuestions | Student, category, status, start/completion time, question order and wording snapshots. |
| InterviewResponses | Session-question, selected option or written answer, MCQ result, AI feedback, submitted time. |

 

The September project plan proposed an 18-entity ERD. The October implementation uses a different private database schema. Planned interview/taxonomy entities must be reconciled with actual migrations before implementation; do not treat the old ERD as the physical database.

## **6.3 Core business rules**

* BR-01 — Only an authenticated admin can change company records; students have read access to active companies.  
* BR-02 — Company deactivation, not deletion, removes a partner from student-facing results. Existing bookmarks remain stored but hidden while the company is inactive.  
* BR-03 — Each bookmark belongs to one student and one company; repeated saves must not create duplicates.  
* BR-04 — Company internship slots must be a non-negative integer; the API rejects negative values.  
* BR-05 — Only supported, validated image uploads can be attached; stale unattached images may be cleaned after 24 hours.  
* BR-06 — Admin changes must be auditable. Invalid requests must not commit partial company changes.  
* BR-07 — Planned interview scoring must use stored MCQ answers and actual evaluated essay feedback; client-side random values are prototype only.  
* BR-08 — New self-service accounts, enrollment eligibility and verification rights require DCISM approval before implementation.

## 

## 

## **6.4 Expected errors and alternate paths**

| SCENARIO | EXPECTED BEHAVIOR |
| :---- | :---- |
| Not logged in | Protected API returns 401; interface offers login/recovery. |
| Student calls admin route | API returns 403; no mutation is made. |
| Invalid company input | API returns 400 and useful validation error; prior data unchanged. |
| Company not found/inactive | Return suitable not-found or excluded result based on route/role; do not expose private data. |
| Expired session or invalid CSRF | Reject the modifying request; allow user to sign in/refetch CSRF and retry explicitly. |
| Storage/image upload failure | Show failure; do not attach unusable file; cleanup process can reconcile orphaned files. |
| Database or auth provider unavailable | Readiness becomes unhealthy as appropriate; affected operations give safe service-unavailable errors. |
| Gemini timeout or provider error (planned) | Do not fabricate an evaluation score; keep submitted response and show pending/retry path. |

 

## **6.5 Privacy, retention and backup decisions**

The system shall restrict access to student identity, sessions, written answers and interview feedback. Only needed data shall be collected and logged. Before production approval, the team and DCISM must document: (1) permitted use and disclosure of student/interview data; (2) retention and deletion periods; (3) approved backup frequency and restore ownership; and (4) whether essay responses may be sent to Gemini. These decisions are not established by the supplied source documents.

# **Interface and Integration Requirements**

## **7.1 Required screens**

| SCREEN / ROUTE | FUNCTION / STATE |
| :---- | :---- |
| Landing page / | Public product description and navigation — implemented. |
| Login /login | Sign-in, validation messages, error/outage feedback — API-backed. |
| Student dashboard /dashboard | Directory, company detail, bookmarks; compare and interview prototype sections. |
| Admin workspace /admin | Company management and images API-backed; students and question sections remain prototypes. |
| Signup /signup | Unavailable information, not functional registration. |
| Future practice/result pages | Interview question flow, per-question status, feedback and saved history when backend delivered. |

 

## **7.2 Major screen navigation**

* **Student**: Landing → Login → Student Dashboard → Search/List → Company Detail → Save/Remove → Bookmarks → Logout.  
* **Admin**: Login → Admin Workspace → Company List → Create/Edit/Deactivate → Verify result → Logout.  
* **Interview**: Student Dashboard → Category → Question Phases → Submit → Scoring/Feedback → Saved Result.  
* **Error paths**: Login rejected → Display error; API unavailable → Display retry/recovery state; unauthorized request → Access denied.

## **7.3 External interfaces and technical constraints**

| SERVICE / INTERFACE | EXPECTED INTERACTION |
| :---- | :---- |
| Next.js same-origin API gateway | Browser uses /api/\*; gateway proxies authorized transport to Express with protected internal credentials. |
| Express / PostgreSQL | Backend performs SQL reads and writes using TLS and configured database permissions. |
| Supabase Auth | Identity verification; JWT signature and application session checked by backend. |
| Supabase Storage | Admin images uploaded using backend credentials; public image URLs can be used to display approved assets. |
| Google Gemini (planned) | Backend-only essay evaluation and safe error handling; API key never included in browser code. |
| Hosting | Vercel/Render artifacts present but hosted provisioning and acceptance to be verified. |

 

UI quality requirements: visible field labels, accessible error messages, loading/empty states, keyboard focus indication, no horizontal overflow on mobile, and consistent navigation. Attach current annotated screenshots or Figma/mockup exports before final submission; they were not included in the supplied implementation summary.

# **Verification and Traceability**

## **8.1 Acceptance test register**

| TEST ID | TEST DESCRIPTION | REQUIREMENTS / OBJECTIVES |
| :---- | :---- | :---- |
| TC-01 | Valid admin/student login; current role; logout and expired access | FR-A01–A04 \| OBJ-05 |
| TC-02 | Student cannot create/edit a company; admin can | FR-A04, FR-C01, FR-C02 \| OBJ-03, 05 |
| TC-03 | Directory query/search/filter/pagination and detail | FR-D01–D04 \| OBJ-01 |
| TC-04 | Save twice, list only own bookmarks, then remove | FR-B01–B03 \| OBJ-02, 05 |
| TC-05 | Admin create/update/deactivate; student visibility changes | FR-C01–C03 \| OBJ-03 |
| TC-06 | Reject negative slots; no partial mutation | FR-C02, FR-O01 \| OBJ-03, 05 |
| TC-07 | Valid and invalid image upload; orphan cleanup | FR-C04, FR-O04 \| OBJ-03 |
| TC-08 | Liveness/readiness under healthy and broken DB states | FR-O02 \| OBJ-05 |
| TC-09 | Company edit produces audit event in same transaction | FR-O03 \| OBJ-03, 05 |
| TC-10 | Compare two companies with missing attributes | FR-D05 \| OBJ-01 |
| TC-12 | Category, question flow, deterministic MCQ result | FR-I01–I03 \| OBJ-04 |
| TC-13 | Essay feedback works; Gemini failure is safe | FR-I04–I06 \| OBJ-04, 05 |
| TC-14 | Own persisted interview history; cross-user deny | FR-I07 \| OBJ-04, 05 |
| TC-15 | Question edits persist and do not alter active snapshots | FR-I08 \| OBJ-04 |
| TC-16 | Measure latency, mobile layout, browser/accessibility checks | NFR-01,02,09–11 \| OBJ-01, 04 |
| TC-17 | Test signup/password recovery after approval | FR-A05–A06 \| OBJ-05 |
| TC-18 | Data verification and student registry permissions | FR-C07–C08 \| OBJ-03, 05 |

 

## **8.2 Objective traceability**

| OBJECTIVE | KEY REQUIREMENTS | TESTS |
| :---- | :---- | :---- |
| OBJ-01 Company discovery | FR-D01–D05 | TC-03, TC-10, TC-16 |
| OBJ-02 Personal shortlist | FR-B01–B03 | TC-04 |
| OBJ-03 Accurate admin data | FR-C01–C08, FR-O03–O04 | TC-02, TC-05–07, TC-09, TC-18 |
| OBJ-04 Interview preparation | FR-I01–I09 | TC-12–15 |
| OBJ-05 Secure access/reliability | FR-A01–A06, FR-O01–O02, NFR-03–08 | TC-01–02, TC-06, TC-08, TC-13–14, TC-17 |

 

## 

## 

## **8.3 Definition of done**

* Each accepted requirement has passing functional and failure-path tests linked to its ID.  
* Backend features are demonstrated against a configured database, not only browser mock state.  
* Security checks use both student and admin accounts and verify denied actions are not committed.  
* UI has loading, empty, error and mobile states; important keyboard paths are tested.  
* Database changes use reviewed migrations; deployment, restore, monitoring and integration steps are documented.  
* Known limitations are updated in this SRS and not described as completed functionality.

# **9\. Agile delivery and development readiness**

## **9.1 Suggested implementation increments**

| INCREMENT | REQUIREMENTS / OUTPUT | DEPENDENCIES |
| :---- | :---- | :---- |
| I1 — Core platform | Auth, permission checks, companies, detail/search, bookmarks, images, response handling (API-backed baseline). | Supabase config, migrations, admin/student test users. |
| I2 — Data administration | Taxonomy maintenance, completeness/verification and durable student registry (if approved). | Partner source data, role decisions. |
| I3 — Interview persistence | Question bank API, categories, sessions, answer storage, deterministic MCQ grading. | Interview DB schema, question format/content approval. |
| I4 — AI evaluation | Gemini integration, essay feedback, results, history, provider failure handling. | Consent/privacy decision, provider budget, scoring rubric. |
| I5 — Release readiness | Security/QA, accessibility, performance targets, backups, production and deployment acceptance. | Staging environment, approved NFR thresholds, restore procedures. |

 

## **9.2 Risks and dependencies**

| RISK / ISSUE | IMPACT AND NEXT ACTION |
| :---- | :---- |
| Old plan differs from code | Architecture/ERD drift → adopt October implementation baseline; approve revised diagrams and planned logical additions. |
| Hosted services not verified | API-backed \!= production-ready → run staging migration/deployment, smoke, auth and storage tests. |
| Interview prototype uses random scores | Misleading results → label demonstration only until deterministic and AI feedback is delivered. |
| Student registry is local state | Changes do not create accounts or survive refresh → approve role policy and build real endpoints. |
| Registration/reset not available | Users cannot self-service → approve DCISM eligibility and recovery policy. |
| Gemini privacy and cost unknown | External disclosure and budget risk → approve consent, provider limits and failure strategy. |
| Retention, backup, NFR targets undecided | Cannot sign off production acceptance → set measurable policies with stakeholders. |

 

## 

## **9.3 Open decisions and change control**

| OPEN ID | DECISION NEEDED | OWNER / TARGET |
| :---- | :---- | :---- |
| OD-01 | Will students self-register, or must accounts be school-approved? Is email verification required? | DCISM / team — before FR-A05 |
| OD-02 | Are faculty coordinators a separate role? What records can they see? | Stakeholders — before permission changes |
| OD-03 | Should comparisons or search preferences persist across sessions? | Team — before FR-D05 completion |
| OD-05 | Interview rubric, question count, time rules and overall grading formula? | Interview lead/instructor — before FR-I03–I06 |
| OD-06 | May written responses be sent to Gemini, for how long are they retained? | DCISM/privacy owner — before FR-I05 |
| OD-07 | Which hosting arrangement, load targets, backup/restore plan and support window are approved? | Infrastructure lead — before release |

 

# **Appendix A — Glossary**

| TERM | MEANING |
| :---- | :---- |
| SRS | Software Requirements Specification: expected behavior and how to verify it. |
| API | Interface used by the frontend to request backend operations. |
| Gateway | Next.js server-side layer that forwards browser API requests to Express. |
| JWT | Signed token used to verify identity information. |
| CSRF | Protection against unauthorized browser requests made using a valid session. |
| DTO / contract | Shared definition of a request or response data structure. |
| RBAC | Role-based access control; permission rules for students and admins. |
| Persistence | Saving data outside browser-only state, such as in PostgreSQL. |
| Acceptance criterion | A testable condition showing a requirement is met. |

 

[image1]: <data:image/png;base64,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>