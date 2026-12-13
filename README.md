# PocketWise — Personal Expense Tracker

PocketWise is a full-stack MERN application for recording personal income and expenses. It provides a dashboard for tracking cash flow, reviewing transactions, and understanding spending by category.

> **Assessment note:** This repository is a starter submission. Run the application and complete the manual verification checklist in this README in your own environment before submitting it. Do not describe an item as tested unless you personally verified it.

## Features

- User registration and login with JWT authentication.
- Password hashing with bcryptjs; passwords are never returned by API responses.
- Protected transaction APIs; each query is scoped to the authenticated user.
- Create, view, update, and delete income/expense transactions.
- Dashboard totals for income, expenses, and balance.
- Spending breakdown by expense category.
- Client-side transaction search and type filtering.
- API-side text search, category/type filtering, and inclusive date-range filtering.
- Input validation, centralized API error handling, loading/error states, and responsive layout.
- Health endpoint for checking API and database connection status.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Recharts, Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Token (JWT), bcryptjs |
| Testing | Node.js built-in test runner (`node:test`) |

## Project structure

```text
PocketWise-Expense-Tracker/
├── client/
│   ├── src/
│   │   ├── components/       # Layout, protected route, transaction form
│   │   ├── context/          # Authentication state
│   │   ├── pages/            # Login/register and dashboard
│   │   └── services/         # Axios API client
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── controllers/      # Request handling and business logic
│   │   ├── middleware/       # Authentication and centralized errors
│   │   ├── models/           # Mongoose User and Transaction models
│   │   ├── routes/           # REST API route definitions
│   │   └── utils/            # JWT and reusable validation helpers
│   └── tests/                # Automated validation tests
├── screenshots/              # Add your own real application screenshots here
├── .gitignore
└── README.md
```

## Architecture and request flow

```mermaid
flowchart TD
    A[React UI] -->|Axios HTTP request| B[Express API routes]
    B --> C[JWT authentication middleware]
    C --> D[Controllers and validation]
    D --> E[Mongoose models]
    E --> F[(MongoDB)]
    D --> G[JSON response]
    G --> A
```

1. A user registers or logs in through the React interface.
2. The API validates the request, hashes a new password when registering, and returns a signed JWT.
3. The client sends the JWT in the `Authorization: Bearer <token>` header for protected requests.
4. Authentication middleware verifies the token and loads the user.
5. Controllers validate input and query MongoDB through Mongoose. Transaction reads, updates, and deletes are scoped to the authenticated user's ID.
6. The API returns JSON; the React dashboard updates its view.

## Prerequisites

- Node.js 18 or later and npm.
- MongoDB Community Server running locally, or a MongoDB Atlas database.
- Git (for publishing the repository).

## Installation and setup

### 1. Get the code

```bash
git clone <your-public-github-repository-url>
cd PocketWise-Expense-Tracker
```

Or download/extract the project ZIP and open the extracted folder in VS Code.

### 2. Configure the backend

```bash
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and configure the values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/expense_tracker
JWT_SECRET=replace_with_a_random_secret_at_least_32_characters
CLIENT_URL=http://localhost:5173
```

Use a unique random JWT secret of at least 32 characters. For MongoDB Atlas, replace `MONGO_URI` with your Atlas connection string. Never commit `.env` or share its secrets.

Start the backend from the `server` directory:

```bash
npm run dev
```

The API listens on `http://localhost:5000` by default. Check `http://localhost:5000/health` to see the API and database status.

### 3. Configure and start the frontend

Open a second terminal:

```bash
cd client
npm install
```

Copy `client/.env.example` to `client/.env` if you need to override the API URL. The default API URL is `http://localhost:5000/api`.

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Production build check

From the `client` directory:

```bash
npm run build
```

This creates the production frontend bundle in `client/dist/`.

## API reference

### Seed December 2026 demo budgets

The seed script adds the December 2026 overall/category budgets and realistic expense examples for an existing account. It uses deterministic transaction keys, skips records from earlier runs, and does not change existing budgets or transactions.

```bash
docker compose exec -T backend npm run seed:december-2026 -- --email shubhamrawale123@gmail.com
```

Replace the email with the existing PocketWise account that should own the demo data. Re-running the command is safe.

All request and response bodies use JSON. Protected endpoints require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| GET | `/` | No | API information |
| GET | `/health` | No | API and database health |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Authenticate a user |
| GET | `/api/auth/me` | Yes | Get current user profile |
| GET | `/api/transactions` | Yes | List current user's transactions |
| POST | `/api/transactions` | Yes | Create a transaction |
| GET | `/api/transactions/summary` | Yes | Get income, expense, and balance totals |
| PUT | `/api/transactions/:id` | Yes | Update one of the user's transactions |
| DELETE | `/api/transactions/:id` | Yes | Delete one of the user's transactions |

### Transaction query parameters

`GET /api/transactions` supports optional query parameters:

- `type=income` or `type=expense`
- `category=Food`
- `search=groceries` (matches title, category, or description)
- `from=2026-12-01&to=2026-12-31` (inclusive date range)

Example: `GET /api/transactions?type=expense&from=2026-12-01&to=2026-12-31`

### Transaction request example

```json
{
  "title": "Monthly groceries",
  "amount": 2500,
  "type": "expense",
  "category": "Food",
  "description": "Weekly grocery shopping",
  "date": "2026-12-10"
}
```

Amounts must be positive numbers. The `type` field determines whether an amount is counted as income or expense.

## Validation and error handling

- Registration requires a name, valid email address, and password of at least 8 characters.
- Transaction title, category, type, amount, description length, and date are validated before database writes.
- Mongoose schema validation provides a second validation layer.
- Duplicate email, invalid IDs, missing records, malformed JSON, oversized request bodies, and unexpected server errors receive appropriate HTTP error responses.
- A JWT is required for user-specific endpoints; database queries include the authenticated user's ID to prevent cross-account access.
- CORS allows the configured frontend origin(s), and JSON request bodies are limited to 20 KB.

## Automated tests

From the `server` directory:

```bash
npm test
npm run check
```

The current automated suite covers reusable input-validation helpers and date-range parsing. `npm run check` performs JavaScript syntax checks on key backend files. These tests do **not** replace integration testing with a running MongoDB database.

## Manual verification checklist — complete before submission

The following results have been verified in this workspace:

- [x] Run `npm --prefix server test`: 5 validation tests passed.
- [x] Run `npm --prefix server run check`: backend syntax checks passed.
- [x] Run `npm --prefix client run build`: React production build passed.
- [ ] Register a new account with valid details.
- [ ] Confirm registration rejects invalid email and a password shorter than 8 characters.
- [ ] Log out and log in with the created account; verify an incorrect password is rejected.
- [ ] Create one income and one expense; confirm the dashboard totals update correctly.
- [ ] Edit a transaction and verify the changed values persist after refreshing.
- [ ] Delete a transaction and verify it no longer appears.
- [ ] Try an invalid amount and invalid date through the API; confirm a useful 400 response.
- [ ] Call a protected endpoint without a token; confirm it returns 401.
- [ ] Create a second account and confirm it cannot see or modify the first account's transactions.
- [ ] Verify search, type filter, and date-range API parameters.
- [ ] Start MongoDB and confirm registration, login, and transaction data persist.
- [ ] Stop MongoDB and confirm the API health endpoint or startup logs report the disconnected state.
- [ ] Test the layout at desktop and mobile widths.

MongoDB and browser workflows are not marked as passed until you start MongoDB, run both applications, and personally verify them.

## Screenshots / demo

Add genuine screenshots captured from your running application to the `screenshots/` directory, then embed them here. Suggested captures:

1. `screenshots/register.png` — registration page.
2. `screenshots/dashboard.png` — dashboard with sample transactions.
3. `screenshots/transaction-form.png` — add/edit transaction form.
4. `screenshots/mobile.png` — responsive layout.

Optional: add a short screen-recording/demo link here after you upload it to a shareable location.

## AI development tool usage — Code0

Code0 extension v2.3.2 was installed through VS Code for this workspace. Do not mark these examples as completed until you have actually prompted Code0 and independently verified its suggestions.

| # | Development activity | Prompt / assistance to request | Independent verification to perform | Final outcome |
|---|---|---|---|---|
| 1 | Review backend architecture | Ask Code0 to explain routes, controllers, middleware, and the MongoDB request flow. | Trace one authenticated request from React to Mongoose. | Record only suggestions you understand and retain. |
| 2 | Review API validation | Ask Code0 to find validation gaps in registration and transaction requests. | Run the validation tests and curl/API tests for invalid requests. | Record any code changes and test results. |
| 3 | Review data isolation | Ask Code0 to audit user-scoped transaction queries. | Create two accounts and verify that neither can read or change the other's records. | Record the final security conclusion. |
| 4 | Debug full-stack integration | Ask Code0 to diagnose a real Axios or CORS error. | Inspect browser network requests and backend logs; reproduce the fix. | Record the root cause and verified resolution. |
| 5 | Review testing and quality | Ask Code0 for focused edge cases and refactoring suggestions. | Run unit tests, syntax checks, and the React build. | Record accepted, changed, or rejected suggestions. |

## Known limitations

- This project is a small assessment application, not a production financial service.
- The current automated tests focus on validation helpers; authenticated API/database integration tests and browser end-to-end tests still need to be performed.
- MongoDB Server was not available in the current development environment, so database-backed API workflows and cross-account isolation still require live manual verification.
- The dashboard currently loads a bounded list of recent transactions; server-side pagination is not implemented.
- There is no password-reset flow, email verification, recurring transaction scheduler, or multi-currency support.
- Authentication tokens are stored in browser local storage; a production deployment should evaluate a secure, HTTP-only cookie strategy and add further security controls such as rate limiting and security headers.
- Screenshots and a demo recording must be captured from the running app and added by the developer.

## Assessment submission checklist

- [ ] Complete the manual verification checklist and document real results.
- [ ] Add real screenshots and (if requested) a demo recording.
- [ ] Complete 3–5 Code0 activity records based on actual usage.
- [ ] Confirm the GitHub repository is public and the README setup steps work from a clean clone.
- [ ] Confirm `.env`, credentials, database dumps, and personal data are not committed.
- [ ] Share the public GitHub repository URL and demo link through the submission channel specified by Frigga Cloud.
