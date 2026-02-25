# Team-Based 4-Role Performance Dashboard (MERN)

Production-ready MERN SaaS architecture for role-driven team execution tracking.

## Stack

- Frontend: React + TypeScript + TailwindCSS + Recharts + Axios
- Backend: Node.js + Express + MongoDB + Mongoose + JWT + bcrypt + express-validator
- Security: Helmet, rate limiting, centralized error handling, role-based middleware
- Architecture: MVC + Service Layer

## Roles

- Developer
- Strategist (Market Strategist)
- Analyzer (Market Analyzer)
- Presenter
- Admin

## Key Capabilities

- JWT auth (`/api/auth/register`, `/api/auth/login`)
- User UID based collaboration workflow (`USR-XXXXXX`)
- Collaboration APIs:
- `GET /api/collaboration/me`
- `POST /api/collaboration/invite`
- `PATCH /api/collaboration/invite/:id/respond`
- Team management (`POST /api/team`, `GET /api/team`, `GET /api/team/:id`)
- Role-based progress logging (`POST /api/progress`, `GET /api/progress/:teamId`)
- Analytics engine (`GET /api/analytics/overview/teams`, `GET /api/analytics/team/:teamId`, `GET /api/analytics/user/:userId`)
- Weight controls (`PATCH /api/team/:id/weights`)
- Project assignment controls (`PATCH /api/team/:id/project-assignment`)
- Team member removal control (`DELETE /api/team/:id/member/:role`)
- Soft delete progress entries (`DELETE /api/progress/:id`)
- Audit logs
- Team leaderboard and role ranking
- PDF export (`GET /api/analytics/team/:teamId/export`)
- Weekly summary + risk email notification job scaffold

## Database

MongoDB URI (required):

`mongodb://localhost:27017/team_dashboard`

## Project Structure

```
Dashboard/
  backend/
    src/
      config/
      constants/
      controllers/
      jobs/
      middlewares/
      models/
      routes/
      services/
      utils/
      validators/
  frontend/
    src/
      api/
      components/
      context/
      pages/
      types/
      utils/
```

## Setup

### 1. Install dependencies

```bash
npm install
npm run install:all
```

### 2. Configure environment files

Backend:

```bash
cp backend/.env.example backend/.env
```

Frontend:

```bash
cp frontend/.env.example frontend/.env
```

Set backend `.env` values (minimum):

- `MONGODB_URI=mongodb://localhost:27017/team_dashboard`
- `JWT_SECRET=<strong-random-secret>`
- `FRONTEND_ORIGIN=http://localhost:5173`

Optional email fields for weekly summary notifications:

- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USER`
- `EMAIL_PASS`
- `EMAIL_FROM`

### 3. Run in development

```bash
npm run dev
```

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5173`

### 4. Production build

```bash
npm run build
npm run start
```

## Analytics Logic Implemented

### Individual

- Average progress
- Weekly trend
- Velocity
- Consistency score (std deviation based)
- Contribution percentage

### Team

- Weighted team score using configurable role weights
- Risk detection (`actualVelocity < requiredVelocity`)
- Estimated completion using moving average of last 7 entries per role
- Role vs role comparison
- Weekly productivity comparison
- Contribution pie chart
- Burn-down chart

## Security and Validation

- JWT auth middleware
- RBAC middleware
- express-validator on all critical write routes
- Duplicate entry prevention (unique index: `userId + entryDate` with soft-delete support)
- Helmet headers
- API/auth rate limiting
- Centralized error handler

## Notes

- Frontend expects backend at `VITE_API_BASE_URL`.
- Default admin is auto-created/synchronized at startup:
- `email: 25505a0523@pvpsit.ac.in`
- `password: Saiteja@1982`
- Every user gets a required unique `userUid` (`USR-XXXXXX`).
- Every team has a required unique `teamUid` (`TEAM-XXXXXX`).
- Team capacity is fixed to 4 members (Developer, Strategist, Analyzer, Presenter).
- Non-admin users collaborate by sharing user UID in the Collaboration panel.
- On invite acceptance, the platform auto-generates a team with unique team UID.
- Admin assigns projects to generated teams from the Project Assignment panel.
- Admin has a separate `Project Assignment` panel in the UI.
- Admin dashboard supports creating teams and adjusting role weights.
- Admin dashboard includes cross-team overall performance summary.
- Analyzer can attach optional data insights while submitting progress.
- Weekly email summary job is scheduled for Mondays at 08:00 server time.
