# Reusable implementation workflow

Use this workflow for each task. Start a new cycle only after reporting the previous task's outcome. Reading this file does not authorize implementation.

Reusable prompt:

> Follow `steps.md`. Read `MOCK_INTERVIEW_PROGRESS.md`, identify the next pending task, analyze the implementation, and present the plan and outstanding questions. Wait for my approval before implementing. After approval, implement, verify, update the tracker, list any manual actions, and recommend a commit message.

## 1. Select the next task

- Read `AGENTS.md` and `MOCK_INTERVIEW_PROGRESS.md`, including confirmed decisions, remaining work, dependencies, blockers, and the latest progress log.
- Identify the next unchecked or partially complete task according to priority and dependencies. Check the actual code and relevant documentation before assuming the tracker is current.
- State the selected task, its current behavior, and what remains. If the user explicitly selects another task, follow that scope and explain relevant dependencies.
- Do not restart completed work or silently expand into other pending tasks.

## 2. Plan: analyze before changing

- Inspect relevant code, contracts, configuration examples, tests, and repository status. Preserve unrelated user changes.
- Describe the proposed behavior, implementation steps, affected files or components, dependencies, and any migration or deployment needs.
- Define concrete acceptance criteria and appropriate verification: focused tests, type checks, builds, and UI or integration checks where relevant.
- Identify risks, missing information, assumptions, and actions requiring external access or user intervention.
- Keep this phase read-only; do not implement, change configuration, apply migrations, or deploy before approval.

## 3. Ask: obtain approval and resolve questions

- Present one consolidated plan with all currently known questions and proposed defaults.
- Explicitly request approval to implement the stated scope. Wait for the user's response; silence is not approval.
- Clarify unresolved decisions that affect correctness before implementing dependent work. Do not repeatedly ask about decisions already approved in this session or recorded in the tracker.
- Record relevant approved decisions in the tracker when implementation begins. If a material scope change becomes necessary, explain the revised plan and obtain approval for that change.

## 4. Implement and verify after approval

- Implement the approved scope and follow repository conventions.
- Run the planned checks, investigate failures, fix task-related issues, and rerun affected checks. Review the final diff for unintended changes and exposed secrets.
- Verify acceptance criteria and relevant error paths. Testing reduces risk; do not claim that passing checks guarantees no bugs.
- Report exact checks and outcomes. Distinguish local tests, mocked fixtures, real integrations, and hosted acceptance. If a check cannot run, state why and what remains unverified.
- Do not commit, push, or deploy unless those actions are authorized.

## 5. List manual or blocked actions

If Codex cannot perform an action with available access, tools, or credentials, provide an actionable checklist. Do not assume all environment changes require manual work; determine what is actually possible and authorized.

For each action, include:

- **Action and owner:** what the user or administrator must do.
- **Location:** exact service, project, environment, settings page, or local file.
- **Required configuration:** variable names and where to obtain values securely; never print secret values or commit them.
- **Timing and dependencies:** whether this blocks testing, deployment, or completion; mention restart or redeployment when required.
- **Verification:** how to confirm the action succeeded.

Examples include adding a server secret in Render or Vercel, supplying a missing value in `.env.local`, or granting deployment access. Use the hosting platform actually configured for this project. If no manual actions remain, explicitly say "None."

## 6. Update progress and hand off

- Update `MOCK_INTERVIEW_PROGRESS.md`: relevant checkboxes, status table, confirmed decisions, last-reviewed date, blockers, and progress log with verification evidence.
- Mark a task complete only when its acceptance criteria are verified. Keep hosted rollout or manual verification pending when it has not happened.
- End with the implemented result, verification outcomes and limits, manual actions, and the next pending task.
- Provide one recommended Conventional Commits-style message reflecting the actual changes, for example `feat(interviews): persist interview attempts`. Recommend only; do not create the commit without authorization.
- Wait for approval of the next task's plan before beginning its implementation.

## Task response template

Before implementation:

```text
Next pending task:
Current behavior and missing work:
Implementation plan and affected files:
Acceptance criteria and checks:
Dependencies, risks, and manual actions:
Questions and proposed defaults:
Approval requested: May I implement this plan?
```

After implementation:

```text
Implemented:
Verification performed and results:
Unverified behavior or remaining blockers:
Manual actions (or None):
Progress tracker updates:
Recommended commit message:
Next pending task:
```
