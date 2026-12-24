# Smart Roster Management System

A web-based roster management application designed to help managers plan monthly employee schedules across multiple brands, processes and pods.

The system generates monthly rosters, checks staffing coverage, identifies scheduling conflicts, supports manual reassignment and prevents publishing while critical coverage gaps remain.

## 1. Technology Stack

- **Backend:** Node.js, Express.js
- **Database:** SQLite with better-sqlite3
- **Frontend:** HTML, CSS, Vanilla JavaScript
- **API:** REST API using JSON
- **Runtime:** Node.js 20+

## 2. Features

- Dashboard showing employees, brands, processes, pods and allocation information.
- Employee management, including employee details, roles, pods and weekly offs.
- Brand and process management.
- Employee-to-brand/process allocations.
- Configurable minimum daily staffing requirements.
- Sunday and public-holiday operating rules.
- Leave, absence and public-holiday management.
- Monthly roster generation.
- Automated coverage and conflict validation.
- Manual roster reassignment.
- Revalidation after roster changes.
- Publishing protection when critical coverage gaps exist.
- CSV roster export.

## 3. Sample Data

The application starts with fictional sample data:

| Data | Quantity |
|---|---:|
| Employees | 36 |
| Pods | 5 |
| Brands | 10 |
| Processes | 5 |
| Employee allocations | 28 |

The sample dataset includes single-resource brands, multi-employee brands and overlapping process allocations.

All sample data is fictional and is intended for demonstrating roster planning and validation.

## 4. Installation and Setup

### Prerequisites

- Node.js 20 or later
- npm
- Visual Studio Code (recommended)

### Run locally on Windows PowerShell

1. Open the project folder in Visual Studio Code.
2. Open the terminal.
3. Install dependencies:

   ```powershell
   npm install
   ```

4. Create the environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Start the application:

   ```powershell
   npm start
   ```

6. Open the application in your browser:

   `http://localhost:5000`

The SQLite database (`roster.db`) and initial sample data are created automatically when the application starts for the first time.

To run in development mode, use:

```powershell
npm run dev
```

The local database is excluded from Git so that each installation can create its own sample database.

## 5. System Architecture

The application uses three main layers:

- **Frontend:** A single-page interface built with HTML, CSS and Vanilla JavaScript.
- **Backend:** An Express REST API that handles application logic, roster generation and validation.
- **Database:** SQLite stores employees, pods, brands, processes, allocations, rules, absences, holidays and roster data.

### Data Model

- Employees belong to pods.
- Brands and processes are stored as separate entities.
- Assignments connect employees to specific brand/process combinations.
- Rules define the operating calendar and minimum staffing requirements for each brand/process combination.
- Absences and holidays are stored separately from operating rules.

This structure supports multiple employees working across different brands and processes while keeping employee availability separate from client operating requirements.

## 6. Roster Generation Approach

The application uses a deterministic greedy scheduling heuristic.

The generation process works as follows:

1. Read the selected month and identify the dates requiring coverage.
2. Evaluate the operating calendar for each brand/process requirement.
3. Apply Sunday and public-holiday rules.
4. Identify eligible employees allocated to the relevant brand/process.
5. Exclude inactive employees, employees on approved absence and employees already assigned another responsibility that day.
6. Schedule the scarcest resource pools first.
7. Leave a requirement uncovered if the available employee pool cannot meet the minimum staffing level.
8. Run validation to identify critical coverage gaps and scheduling warnings.

Preferred weekly offs are treated as a soft preference rather than a guaranteed weekly-off quota.

The algorithm prioritises understandable and predictable scheduling. It is not a mathematical optimisation algorithm and does not guarantee a globally optimal roster.

## 7. Assessment Questions and Design Decisions

### 1. How are employees, brands, processes, pods and their relationships modelled?

Employees, pods, brands and processes are stored as separate entities.

Employees belong to pods. Brands and processes are independent reference entities. The assignments table connects employees to specific brand/process combinations.

Rules connect each brand/process combination to its operating calendar and minimum staffing requirement.

This relational structure makes it possible to support employees working across multiple brands and processes.

### 2. How does the roster generator determine whether scheduling constraints are satisfied?

The generator identifies active requirements for each date and schedules eligible employees against them.

Employees must be active, allocated to the required brand/process, available and not already scheduled for another responsibility that day.

A separate validation process compares the number of scheduled employees with the minimum staffing requirement for every active date and process.

Any shortage is reported as a critical coverage gap.

### 3. How are single-resource and multi-employee brands handled?

Both types use the same employee-to-brand/process assignment model.

A single-resource brand can have one employee allocated to its processes.

A multi-employee brand can have different employees allocated to different processes, including overlapping process allocations.

The generator uses the available eligible employees and reports a coverage gap when the required staffing level cannot be achieved.

### 4. What happens if the only employee for a brand is unavailable on a required day?

An employee with an approved absence is excluded from the eligible scheduling pool.

If no alternative allocated employee is available, the required slot remains uncovered.

The validator reports the gap with its date, brand and process.

A manager can allocate a backup employee and regenerate the roster or manually update the roster.

### 5. How are conflicting requirements or insufficient staffing handled?

The generator avoids silently violating approved leave or assigning an employee to multiple responsibilities on the same day.

If staffing is insufficient, the requirement remains uncovered and the validator reports the shortage.

Same-day multiple responsibilities are also flagged as warnings for review, including situations introduced through manual roster changes.

The system does not hide staffing problems by making invalid assignments.

### 6. What is automated and what remains under human control?

**Automated:**

- Operating-calendar evaluation.
- Eligible employee selection.
- Monthly roster generation.
- Staffing coverage validation.
- Conflict and workload warning detection.

**Human-controlled:**

- Employee and resource allocation management.
- Leave and absence status management.
- Manual roster reassignment.
- Reviewing validation results.
- Publishing the roster.

Publishing is blocked while critical coverage gaps remain so that managers can review and resolve them first.

### 7. What would change if the company doubled its employees and brands?

I would improve the system by:

- Adding database indexes and query profiling.
- Moving from SQLite to PostgreSQL.
- Introducing a dedicated scheduling and constraint-optimisation service.
- Adding role-based access control and audit trails.
- Running roster generation asynchronously for larger planning periods.

For more complex scheduling requirements, a constraint solver such as Google OR-Tools would be a suitable next step.

### 8. What would be improved with one additional week?

I would prioritise:

1. Automated unit and integration tests for scheduling edge cases.
2. Shift-duration and working-hour constraints.
3. Rest-period validation.
4. Backup employee recommendations.
5. A more complete leave and approval workflow.
6. A more advanced scheduling optimisation engine.

These improvements would make the application more suitable for larger operational teams and more complex scheduling rules.

## 8. Assumptions and Limitations

- One roster assignment represents one employee's responsibility for one brand/process on one calendar day.
- Time-of-day shifts and overlapping shift durations are outside the current model.
- Preferred weekly off is a soft preference, not a guaranteed weekly-off quota.
- Public holidays are configured centrally by the manager.
- Only absences with `Approved` status affect roster generation.
- A process is active every day unless its Sunday or public-holiday rule disables that day.
- Authentication, authorisation, audit logging, notification delivery and multi-tenant isolation are future production requirements.
- The current greedy algorithm is not guaranteed to find a globally optimal schedule.

The application prioritises transparent scheduling decisions and clear identification of staffing gaps over silently generating an invalid roster.

## 9. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/overview` | Dashboard information |
| GET | `/api/data` | Retrieve application data |
| POST | `/api/:kind` | Create a record |
| PUT | `/api/:kind/:id` | Update a record |
| DELETE | `/api/:kind/:id` | Delete a record |
| POST | `/api/generate` | Generate a monthly roster |
| GET | `/api/roster/:month` | Retrieve a monthly roster |
| GET | `/api/validate/:month` | Validate roster coverage |
| PATCH | `/api/shift/:id` | Update a roster assignment |
| POST | `/api/publish/:month` | Publish a validated roster |
| GET | `/api/export/:month` | Export roster data |

The generation endpoint accepts a month in `YYYY-MM` format:

```json
{
  "month": "2026-12"
}
```

Supported resource kinds include employees, brands, processes, pods, assignments, rules, absences and holidays.

## 10. Deployment Notes

The application can be deployed to a Node.js hosting provider that supports persistent storage.

Configure the following as required:

- `PORT` for the application port.
- `DB_PATH` for the SQLite database location.

The database must be stored on persistent storage so that application data survives restarts and redeployments.

For production deployment, a managed database such as PostgreSQL would be preferable.

## 11. Project Structure

```text
smart-roster-system/
│
├── server.js
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
├── README.md
├── APPROACH.md
│
└── static/
    ├── index.html
    ├── app.js
    └── style.css
```

## 12. Before Submission

- Verify employee, brand and process data.
- Test roster generation for the selected month.
- Review validation results and resolve critical coverage gaps.
- Confirm that publishing is blocked when critical gaps remain.
- Test manual reassignment and revalidation.
- Verify CSV export.
- Add the deployed application URL and LinkedIn profile to the submission email.

---

**GitHub Repository:** https://github.com/abdullashaikh0908-ai/smart-roster-management-system

**Developer:** Shaikh Abdulla Shaikh Sherfoddin