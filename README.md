# Mail

Role-based training tracker built with Next.js, Express, Prisma, PostgreSQL, Docker, and Google Authenticator MFA.

## Features

- Role-aware dashboards for developers, team leads, and HR
- Google Authenticator MFA during login
- Profile management with training status tracking
- Task assignment and controlled task-status workflow
- External and internal feedback visibility rules
- Notifications and audit log history
- Docker Compose setup for database, backend, and frontend

## Tech Stack

- Frontend: Next.js 16 + TypeScript
- Backend: Express + TypeScript
- Database: PostgreSQL + Prisma

## Project Structure

```text
training-tracker/
|-- backend/
|-- frontend/
`-- docker-compose.yml
```

## Environment

Backend `.env`

```env
PORT=4000
DATABASE_URL=postgresql://trainer:securepassword@localhost:5433/training_tracker
JWT_SECRET=supersecretkey
FRONTEND_URL=http://localhost:3000
SMTP_USER=your-sender@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=Mail <your-sender@gmail.com>
SEED_HR_NAME=Admin HR
SEED_HR_EMAIL=admin@example.com
SEED_HR_PASSWORD=change-me
SEED_HR_ROLE=HR
SEED_HR_DEPARTMENT=HR
```

Frontend `.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

If you do not create `frontend/.env.local`, the frontend now falls back to `http://localhost:4000/api` automatically for local development.

## Local Setup

1. Start backend + database with Docker when you want to run the frontend locally on port `3000`:

```bash
docker compose up --build
```

This starts:
- PostgreSQL on `5433`
- Backend API on `4000`

The backend container waits for PostgreSQL, runs Prisma migrations, seeds the configured HR user, and then starts the API.

2. Start the full stack with Docker, including the frontend on port `3000`, only when you do not plan to run `npm run dev` locally:

```bash
docker compose --profile fullstack up --build
```

3. Install and run the backend locally instead:

```bash
cd backend
npm install
npx prisma migrate dev
npm run dev
```

4. Install and run the frontend locally:

```bash
cd frontend
npm install
npm run dev
```

5. Open `http://localhost:3000`

Important:
- Local frontend and Docker frontend cannot both use `3000` at the same time.
- If you want local frontend on `3000`, use `docker compose up --build` and then `npm run dev` inside `frontend`.
- If you want Docker frontend on `3000`, use `docker compose --profile fullstack up --build` and do not run local `npm run dev`.

5. Recommended demo accounts:
   - Seed one `HR` user in `backend/.env` to manage roles, statuses, and audit visibility.
   - Create a `TEAM_LEAD` user to assign tasks and add internal feedback.
   - Create a `SENIOR_DEV` or `JUNIOR_DEV` user to test the developer workflow.

## Demo Flow

1. Register a user.
2. Log in with that account and complete the Google Authenticator step.
3. Complete the setup profile flow.
4. Use HR or Team Lead roles to assign tasks and update statuses.
5. Use Senior Dev, Team Lead, or HR roles to add external feedback.
6. Use Team Lead or HR roles to add internal feedback and view audit logs.

## Main API Routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify-totp`
- `GET /api/auth/me`
- `POST /api/profile/setup`
- `GET /api/profile/profiles`
- `GET /api/profile/:id`
- `PATCH /api/profile/:id/status`
- `POST /api/tasks/assign`
- `GET /api/tasks`
- `GET /api/tasks/:developerId`
- `PATCH /api/tasks/:id/status`
- `POST /api/feedback`
- `GET /api/feedback/:developerId`
- `GET /api/notifications`
- `GET /api/audit-logs`

## Verification

Backend checks:

```bash
cd backend
npx tsc --noEmit
```

Frontend checks:

```bash
cd frontend
npx tsc --noEmit
npm run lint
```
