# Notes App - MERN Stack

Full-stack notes application with authentication, rich text editing, and database persistence.

## Project Structure

```
notes-app/
├── backend/         # Express.js + Node.js server
├── frontend/        # React + Vite client
└── README.md
```

## Getting Started

### Backend Setup

1. Navigate to backend folder:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file with Supabase credentials (see `.env.example`)

4. Run the database schema in Supabase SQL editor (see `db/schema.sql`)

5. Start development server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to frontend folder:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file with Supabase and API credentials (see `.env.example`)

4. Start development server:
```bash
npm run dev
```

## Tech Stack

- **Backend**: Node.js, Express.js, Supabase, Pino Logger
- **Frontend**: React 18, Vite, Axios
- **Database**: PostgreSQL (via Supabase)
- **Testing**: Mocha/Chai (backend), Jest (frontend)
- **Authentication**: JWT + Supabase Auth

## Features

- user authentication and authorization
- create, read, update, delete notes
- rich text editing
- comprehensive logging
- global exception handling
- unit testing setup
- responsive design

## Development

Both frontend and backend run in parallel:

- Frontend: http://localhost:5173
- Backend: http://localhost:3001

## Git Workflow

- create feature branches for each task
- write meaningful commit messages
- submit PRs for code review before merging to develop
