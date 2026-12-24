# Smart Roster Management System

A browser-based roster planning application for multi-brand operations teams. It manages employees, pods, brands, processes, resource allocations, working calendars, leave, public holidays, monthly roster generation, coverage validation, manual edits and CSV export.

## Technology

- **Backend:** Node.js 20+ and Express.js
- **Database:** SQLite using `better-sqlite3`
- **Frontend:** HTML, CSS and vanilla JavaScript
- **API:** JSON REST endpoints under `/api`

## Run locally (Windows PowerShell)

1. Install Node.js 20 or newer.
2. Extract this project and open its folder in VS Code.
3. Open Terminal → New Terminal.
4. Install dependencies:

   ```powershell
   npm install
   ```

5. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

6. Start the application:

   ```powershell
   npm start
   ```

7. Open **http://localhost:5000** in your browser.

The SQLite database (`roster.db`) and sample dataset are created automatically on first start. Do not commit the database file; it is excluded in `.gitignore`.

For development with automatic server restarts, use `npm run dev`.

## Sample dataset

The initial database seeds 36 fictional employees across five pods, ten D2C brands, and five operational processes. Eight brands use a single dedicated employee across their configured processes; two brands demonstrate multi-person process ownership and an overlapping process assignment. The remaining team members are available in the employee directory and can be allocated through the interface.

## Main features

- Dashboard with team, brand, process, pod and allocation counts.
- Create, edit and delete employees, brands, processes, pods, allocations and working rules.
- Configure minimum daily staffing separately for each brand/process pair.
- Configure Sunday and public-holiday operation independently for each process.
- Record approved or pending leave, comp-offs and public holidays.
- Generate a monthly roster using assigned resources, active status, approved absences, operating calendars and preferred weekly-off days.
- Validate coverage gaps and flag employees with multiple same-day assignments.
- Manually reassign a shift and revalidate the roster.
- Publish only when no critical coverage gaps remain.
- Export roster assignments to CSV.

## Scheduling approach and constraints

The generator is a deterministic heuristic, not a mathematical optimisation solver. It processes each date, sorts required brand/process slots by the number of assigned resources (scarcer slots first), excludes employees already allocated on that date and excludes employees with approved absences. It then prioritises candidates whose preferred weekly off does not fall on that date. If insufficient eligible staff exist, it leaves the slot uncovered; the validator reports the exact date, brand, process and staffing shortfall.

Mandatory constraints currently enforced by generation are active employee status, an explicit employee-brand-process allocation, approved absence dates, one scheduled responsibility per employee per day, and the configured process operating calendar. Preferred weekly offs are treated as a soft preference. The system deliberately reports uncovered required slots instead of silently assigning an unavailable employee.

**Important scope note:** shift duration, time-of-day overlap, employee working-hour limits, comp-off accrual rules, approval roles, authentication and automated optimisation are not implemented in this starter assessment build. Same-day multiple assignments are flagged as warnings by validation. A production deployment should add authentication/authorisation, audit logs, stronger scheduling constraints, backups and automated tests.

## REST API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/overview` | Dashboard totals |
| GET | `/api/data` | Load management data |
| POST | `/api/:kind` | Create a record |
| PUT / DELETE | `/api/:kind/:id` | Update or delete a record |
| POST | `/api/generate` | Generate a roster for `{ "month": "YYYY-MM" }` |
| GET | `/api/roster/:month` | Retrieve monthly assignments |
| GET | `/api/validate/:month` | Validate coverage and workload |
| PATCH | `/api/shift/:id` | Edit shift employee/status |
| POST | `/api/publish/:month` | Publish if critical gaps are zero |
| GET | `/api/export/:month` | Download CSV |

Supported `kind` values: `employees`, `brands`, `processes`, `pods`, `assignments`, `rules`, `absences`, `holidays`.

## Assessment approach note

See [APPROACH.md](APPROACH.md) for the system model, scheduling decisions, trade-offs and answers to the eight questions in the assessment brief.

## Deployment

The app can run on a Node.js hosting service that supports persistent disk storage. Set `PORT` through the hosting environment. **SQLite requires persistent storage**: configure `DB_PATH` to a persistent mounted directory, or use a managed database for ephemeral/container-based hosting. Do not deploy with a temporary filesystem if you need data to survive restarts.

## Before submission

- Run the application locally and test every module.
- Generate a roster for a month that includes a Sunday and add a test public holiday/absence.
- Verify that gaps are shown and publishing is blocked when critical gaps exist.
- Add your own deployment URL and LinkedIn URL to your submission email.
- Push the source code (not `node_modules`, `.env` or `roster.db`) to GitHub.
