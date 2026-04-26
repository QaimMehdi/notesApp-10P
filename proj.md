# Notes App Project Status

## Overview
This file tracks the current implementation status of the Notes App based on the requested MERN-style feature list.

## TODO

### ✅ Completed
- User authentication / authorization flow implemented with backend JWT auth
- Sign up, sign in, and sign out flows enabled on frontend
- Notes are associated with authenticated users
- Notes CRUD API implemented on backend with ownership checks
- Frontend notes service connected to backend notes endpoints
- Dashboard fetches and displays user-specific notes
- Create, edit, and delete note actions implemented in frontend
- Search/filter by note title/content implemented
- Backend exception handling middleware present
- Backend logging with Pino configured and used in service code
- Database integration with PostgreSQL/Supabase for users and notes
- Git version control and branch-based workflow used
- Frontend token persistence added so reload can retain auth state
- Frontend auth persistence now validates stored JWT with backend `/api/auth/me`
- Note editor modal UI polished with improved dashboard styling and better modal controls
- Rich text editing added to the note editor with bold/italic/underline and list tools
- Frontend route protection improved with hash-based guarded routing
- Session expiration/unauthorized handling improved by clearing invalid JWTs and redirecting to login

### ⚠️ Partially Completed / In progress
- UI polish and additional user experience refinements remain optional

### ❌ Remaining
- Add unit tests for backend with Mocha/Chai
- Add unit tests for frontend with Jest
- Add SonarQube integration for code quality analysis
- Add user profile screen / profile data page
- Add rich text editor for note content instead of plain textarea
- Add more complete session validation for expired/invalid JWT tokens
- Add optional features: real-time updates, export/import functionality
- Add full frontend route protection and better UX for auth flow
- Add better error handling feedback in the UI
- Remove or manage unrelated repository noise (`package-lock.json`, `.gitignore` changes if not intentional)

## Notes
- The app currently uses Supabase PostgreSQL for the database layer rather than MySQL.
- The feature branch `feature/frontend/notes-integration` has been pushed and merged into `develop`.
- The current state is functional for basic auth + note CRUD, but still missing advanced polish and testing.
