# GetHired - Next.js App

React 19 + Next.js App Router + Tailwind CSS v4 project.

## Development Server

Start the development server with:

```bash
npm run dev
```

- Local URL: `http://localhost:3000`
- Hot reload: Changes to source files are reflected immediately

## Project Structure

- `src/app/layout.tsx` - Root layout with fonts, metadata, and global styles
- `src/app/globals.css` - Global CSS entrypoint with Tailwind CSS v4 theme customization
- `src/app/page.tsx` - Landing page route (`/`)
- `src/app/login/page.tsx` - Login page route (`/login`). There is no signup or password-reset page; admins create accounts and set passwords.
- `src/app/dashboard/page.tsx` - Student dashboard page route (`/dashboard`)
- `src/app/admin/page.tsx` - Administrator dashboard route (`/admin`)
- `src/app/api/[[...path]]/route.ts` - Same-origin gateway that forwards `/api/*` to the Express API (`src/server/proxy/`)
- `src/components/` - View components:
  - `Landing.tsx` - Public landing page view
  - `Login.tsx` - Sign-in form
  - `Dashboard.tsx` - Student workspace: company directory, bookmarks, compare
  - `CompanyResults.tsx`, `CompareModal.tsx` - Paginated company lists and side-by-side comparison
  - `InterviewWorkspace.tsx` - Mock interviews with saved attempts, MCQ scoring, Gemini feedback and history
  - `AdminDashboard.tsx` - Admin console: companies (with verification reviewer/time), students, question bank
  - `StudentRegistry.tsx` - Admin student records; admins set starting and replacement passwords
  - `PipelineEditor.tsx`, `QuestionResponseEditor.tsx` - Question bank editors
  - `CompanyCard.tsx`, `CategoryCard.tsx` - Reusable cards
  - `SessionProvider.tsx`, `ProtectedPage.tsx`, `SessionRecovery.tsx` - Session state and route protection
- `src/lib/` - Browser API client and view helpers
- `apps/api/` - Express API (auth, companies, students, question bank, interview attempts); run with `npm run dev:api`
- `packages/contracts/` - Shared TypeScript request/response types
- `supabase/migrations/` - Database migrations, applied in filename order
- `public/` - Static assets:
  - `getHiredLogo.png` - App brand logo
  - `loginPageDesign.png` - Login screen illustration
- `next.config.ts` - Next.js configuration with remote Unsplash images support
- `postcss.config.mjs` - PostCSS configuration with `@tailwindcss/postcss`
- `tsconfig.json` - TypeScript configuration with `@/*` path aliases

## Dependencies

- Runtime: Next.js 16 (App Router), React 19, React DOM 19
- Styling: Tailwind CSS v4 with `@tailwindcss/postcss` and `postcss`
- Formatting: oxfmt

## Code Quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
