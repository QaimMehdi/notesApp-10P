# Notes App Backend

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Fill in your Supabase credentials in `.env`

4. Execute the database schema in Supabase:
- Go to Supabase Dashboard
- Navigate to SQL Editor
- Run the SQL from `db/schema.sql`

5. Start the development server:
```bash
npm run dev
```

## Running Tests

```bash
npm test
npm run test:watch
```

## API Endpoints

Health check:
```
GET /api/health
```

## Project Structure

```
src/
├── config/          # configuration files
├── routes/          # api routes
├── controllers/     # route handlers
├── services/        # business logic
├── models/          # data models
├── middleware/      # custom middleware
└── utils/           # helper functions
db/
└── schema.sql       # database schema
```
