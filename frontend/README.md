# Notes App Frontend

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Fill in your Supabase and API credentials in `.env`

4. Start the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Building for Production

```bash
npm run build
npm run preview
```

## Running Tests

```bash
npm test
npm run test:watch
```

## Project Structure

```
src/
├── components/      # reusable react components
├── pages/           # page components
├── services/        # api and business logic
├── hooks/           # custom react hooks
├── utils/           # helper functions
├── App.jsx          # main app component
└── main.jsx         # entry point
```
