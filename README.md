# Notes App - 10 Pearls Full-Stack Project

A full-stack Notes application built with **Node.js + Express** (backend), **React + Vite** (frontend), and **Supabase PostgreSQL** (database), featuring user authentication, real-time note management, and comprehensive logging.

---

## 📋 Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [SonarQube Analysis](#sonarqube-analysis)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Logging](#logging)
- [Troubleshooting](#troubleshooting)

---

## ✨ Features

### User Authentication & Authorization
- **Supabase Auth**: Sign up, sign in, sign out with email/password
- **Email Verification**: Automatic confirmation link sent to registered email
- **Session Management**: Access token stored securely in localStorage
- **Row-Level Security (RLS)**: Database policies ensure users only access their own data

### Note Management
- **CRUD Operations**: Create, read, update, delete notes
- **Rich Formatting**: Simple HTML editor for note content
- **Pin & Archive**: Organize notes with pinning and archival
- **Search & Filter**: Find notes by title or content
- **Pagination**: Load notes with limit/offset controls

### Application Quality
- **Logging**: Comprehensive request/response logs using Pino
- **Error Handling**: Global middleware for graceful error responses
- **Exception Management**: Structured error logging and user feedback
- **Unit Testing**: Mocha/Chai (backend) and Jest (frontend) coverage
- **Code Analysis**: SonarQube integration for code quality metrics

---

## 🛠 Technology Stack

### Backend
- **Node.js** v18+
- **Express.js** - Web framework
- **Supabase** - PostgreSQL database & auth
- **Pino** - Structured logging
- **Mocha + Chai** - Unit testing
- **Babel** - ES6+ transpilation

### Frontend
- **React** 18.2+
- **Vite** - Build tool & dev server
- **Supabase JS Client** - Auth & database integration
- **Jest** - Unit testing
- **CSS** - Brutalist design styling

### DevOps & Quality
- **SonarQube** - Code quality analysis
- **Git** - Version control
- **GitHub Actions** - CI/CD (optional)

---

## 📁 Project Structure

```
notesApp-10P/
├── backend/
│   ├── src/
│   │   ├── config/          # Supabase, logger, environment
│   │   ├── controllers/     # Auth and notes endpoints
│   │   ├── middleware/      # Auth, logging, error handling
│   │   ├── routes/          # Route definitions
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Helpers (validation, password hashing)
│   │   └── index.js         # Express app entry
│   ├── test/                # Mocha/Chai tests
│   ├── db/
│   │   └── schema.sql       # Database schema & RLS policies
│   ├── .env                 # Backend environment variables
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── services/        # Auth & notes API clients
│   │   ├── utils/           # Supabase client config
│   │   ├── tests/           # Jest tests
│   │   ├── App.jsx          # Main component
│   │   ├── App.css          # Global styles
│   │   └── main.jsx         # React entry
│   ├── .env                 # Frontend environment variables
│   └── package.json
│
├── sonar-project.properties # SonarQube config
├── README.md                # This file
└── .gitignore
```

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js v18+ and npm
- Supabase account (free tier available)
- Git

### 1. Clone Repository
```bash
git clone https://github.com/QaimMehdi/notesApp-10P.git
cd notesApp-10P
```

### 2. Backend Setup
```bash
cd backend
npm install
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

---

## 🔐 Environment Configuration

### Backend (`.env`)
```env
PORT=3001
NODE_ENV=development

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

JWT_SECRET=your-jwt-secret-key
JWT_EXPIRY=7d
```

**How to get Supabase keys:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Project Settings** → **API**
4. Copy `URL`, `anon key`, and `service_role key`

### Frontend (`.env`)
```env
VITE_API_BASE_URL=http://localhost:3001/api
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=eyJhbGciOiJIUzI1NiIs...
```

---

## 🎯 Running the Application

### Start Backend (Terminal 1)
```bash
cd backend
npm run dev
```
Expected output:
```
[timestamp] INFO: supabase connection successful
[timestamp] INFO: server started on port 3001
```

### Start Frontend (Terminal 2)
```bash
cd frontend
npm run dev
```
Expected output:
```
Local: http://localhost:5173
```

### Access Application
Open browser and navigate to: **http://localhost:5173**

---

## 🧪 Testing

### Run Backend Tests
```bash
cd backend
npm test
```

### Run Frontend Tests
```bash
cd frontend
npm test
```

### Test Coverage
```bash
# Backend with coverage
npm run test:coverage

# Frontend with coverage
npm run test:coverage
```

### Manual Testing Checklist
1. **Sign Up**
   - Register with valid email/password
   - Should see "Check your email"
   - Check spam folder for confirmation link

2. **Sign In**
   - Login with registered credentials
   - Should redirect to dashboard
   - Should see notes list (empty initially)

3. **Create Note**
   - Click "New Note"
   - Enter title and content
   - Click Save
   - Note should appear in list

4. **Edit Note**
   - Click on a note
   - Modify title/content
   - Click Save
   - Changes should persist

5. **Delete Note**
   - Click delete icon
   - Confirm deletion
   - Note should disappear from list

6. **Pin/Archive**
   - Pin a note (should move to top)
   - Archive a note (should move to Archive tab)

---

## 📊 SonarQube Analysis

### Setup SonarQube Locally
```bash
# Using Docker (recommended)
docker run -d --name sonarqube \
  -p 9000:9000 \
  sonarqube:latest
```

### Run Code Analysis
```bash
# From project root
sonar-scanner \
  -Dsonar.projectKey=notesapp-10p \
  -Dsonar.sources=backend/src,frontend/src \
  -Dsonar.host.url=http://localhost:9000 \
  -Dsonar.login=your-sonar-token
```

### View Results
Open: **http://localhost:9000** → Log in → View "notesapp-10p" project

### Quality Gates
- Minimum code coverage: 60%
- Maximum code smells: 10
- No critical bugs allowed

---

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(255),
  auth_user_id UUID UNIQUE,
  password_hash VARCHAR(255),
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

### Notes Table
```sql
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  pinned BOOLEAN DEFAULT false,
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

### Row-Level Security (RLS)
- Users can only read/update their own rows
- Users can only create/read/update/delete their own notes
- Trigger auto-links Supabase auth users to app users

---

## 📡 API Documentation

### Authentication Endpoints

#### Sign Up
```
POST /api/auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "fullName": "John Doe"
}

Response: { success: true, data: { user, token } }
```

#### Sign In
```
POST /api/auth/signin
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}

Response: { success: true, data: { user, token } }
```

#### Get Current User
```
GET /api/auth/me
Authorization: Bearer <access_token>

Response: { success: true, data: { id, email, fullName } }
```

#### Sign Out
```
POST /api/auth/signout
Authorization: Bearer <access_token>

Response: { success: true }
```

### Notes Endpoints (All require Bearer token)

#### List Notes
```
GET /api/notes?limit=50&offset=0&sortBy=created_at&sortOrder=desc
Authorization: Bearer <access_token>

Response: { 
  success: true, 
  data: [...notes],
  pagination: { total, offset, limit, returned }
}
```

#### Create Note
```
POST /api/notes
Content-Type: application/json
Authorization: Bearer <access_token>

{
  "title": "My Note",
  "content": "<p>Content here</p>"
}

Response: { success: true, data: { note } }
```

#### Get Note
```
GET /api/notes/:id
Authorization: Bearer <access_token>

Response: { success: true, data: { note } }
```

#### Update Note
```
PUT /api/notes/:id
Content-Type: application/json
Authorization: Bearer <access_token>

{
  "title": "Updated Title",
  "content": "<p>Updated content</p>",
  "pinned": true,
  "archived": false
}

Response: { success: true, data: { note } }
```

#### Delete Note
```
DELETE /api/notes/:id
Authorization: Bearer <access_token>

Response: { success: true, message: "note deleted successfully" }
```

---

## 📝 Logging

### Request Logging
All HTTP requests are logged with:
- Method (GET, POST, PUT, DELETE)
- Path (/api/auth/signin, /api/notes, etc.)
- Status Code (200, 401, 404, 500)
- Response Time (ms)

Example log:
```json
{
  "level": "INFO",
  "time": "2026-05-09T08:43:30.974+05:00",
  "method": "POST",
  "path": "/api/auth/signin",
  "statusCode": 200,
  "duration": "245ms"
}
```

### Error Logging
Application errors are logged with:
- Error message
- Stack trace
- Request context
- User info (if authenticated)

Example error log:
```json
{
  "level": "ERROR",
  "time": "2026-05-09T08:44:00.000+05:00",
  "error": "failed to create note",
  "userId": "uuid-here",
  "stack": "..."
}
```

### View Logs
```bash
# Backend logs are output to stdout during development
cd backend && npm run dev

# For production, pipe to file
npm run start > app.log 2>&1
```

---

## 🐛 Troubleshooting

### Issue: "Failed to fetch" or 401 errors
**Cause**: Auth token missing or invalid
**Fix**: 
- Verify token is stored in localStorage
- Clear browser storage and login again
- Check backend is running and accessible

### Issue: Database connection failed
**Cause**: Invalid Supabase credentials
**Fix**:
- Verify `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env`
- Ensure Supabase project is active and not deleted
- Check network connectivity to Supabase

### Issue: Email verification not sending
**Cause**: SMTP not configured in Supabase
**Fix**:
- Go to Supabase Dashboard → Authentication → Providers
- Enable Email provider and configure SMTP
- Test with a valid email address

### Issue: Notes not appearing in dashboard
**Cause**: RLS policy blocking queries
**Fix**:
- Verify user is authenticated (check /api/auth/me response)
- Check Supabase logs for RLS denial
- Ensure user has correct auth_user_id link

### Issue: Port already in use
**Cause**: Process already running on port 3001 or 5173
**Fix**:
```bash
# Kill process on port 3001 (backend)
npx kill-port 3001

# Kill process on port 5173 (frontend)
npx kill-port 5173
```

---

## 📄 License

This project is part of 10 Pearls training program.

---

## 👥 Contributors

- **Qaim Mehdi** - Full-stack implementation

---

## 📞 Support

For issues, questions, or feature requests, please open an GitHub issue or contact the development team.
