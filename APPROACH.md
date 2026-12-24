# Solution approach

## Architecture

The application uses a small Express REST API, a SQLite relational database and a vanilla JavaScript single-page interface. Employees, pods, brands and processes are separate entities. The `assignments` table models the many-to-many relationship between employees and brand/process pairs. A `rules` row defines the operating calendar and minimum staffing for each brand/process pair. Absences and holidays are stored separately from operating rules so a client's calendar is not confused with an employee's availability.

## Roster generation and validation

The generator works day by day. For each date it identifies process requirements that are active under the relevant Sunday and holiday rules, then schedules the scarcest resource pools first. Candidates must be active, assigned to that brand/process, not already scheduled that day and not on approved absence. Preferred weekly offs are a soft preference. If the candidate pool cannot meet minimum staffing, the generator leaves a visible gap. Validation independently counts scheduled staff against each active requirement and reports critical coverage gaps plus same-day workload warnings.

This is a deterministic greedy heuristic chosen because it is understandable, fast for the assessment's sample scale and easy to explain. It is not guaranteed to find a globally optimal roster. A constraint solver such as Google OR-Tools would be a sensible next step for larger teams and more complex shift rules.

## Assessment questions

1. **How are employees, brands, processes, pods and relationships modelled?** Employees belong to pods; brands and processes are independent reference entities; assignments connect an employee to a specific brand/process pair. Rules connect a brand/process pair to its calendar and minimum staffing.
2. **How does generation determine whether constraints are satisfied?** It schedules active requirements using eligible allocated employees, then a separate validator compares scheduled distinct employees with the minimum staffing requirement for every required date and process.
3. **How are single-resource and multi-employee brands handled?** Both use the same assignment model. A single-resource brand has one employee linked to its processes; a multi-person brand has different employees linked to different processes and can include overlapping process allocations.
4. **What if the only employee for a brand is unavailable?** Approved absence removes that employee from the eligible pool. The required slot remains uncovered and is reported as a critical gap with its date, brand and process. The manager can allocate a backup resource and regenerate or manually edit the roster.
5. **How are conflicting requirements or insufficient staffing handled?** The generator does not silently violate approved leave or double-book an employee in the same day. It leaves the slot open and the validator reports the shortage. Same-day multiple responsibilities are flagged for review.
6. **What is automated and what remains under human control?** Calendar evaluation, candidate selection, roster generation and validation are automated. Managers retain control of resource allocations, leave approval/status, manual reassignment and publishing. Publishing is blocked while critical coverage gaps remain.
7. **What changes if the company doubles in size?** I would add indexes and query profiling, move to PostgreSQL, introduce a formal scheduling/constraint-optimisation service, add role-based access and audit trails, and run generation asynchronously for larger planning horizons.
8. **What would I improve with one more week?** I would add automated unit/integration tests for scheduling edge cases, then implement shift durations and working-hour/rest constraints, backup recommendations, a proper approval workflow and a more advanced optimisation engine.

## Assumptions and limitations

- One roster assignment represents one employee's responsibility for one brand/process on one calendar day; time-of-day shifts are outside the current model.
- Preferred weekly off is a soft preference, not a guaranteed weekly-off quota.
- Public holidays are configured centrally by the manager.
- Only absences with `Approved` status affect generation.
- A process is active every day unless its Sunday or public-holiday flag disables that day.
- Authentication, authorisation, audit logging, notification delivery and multi-tenant isolation are future production requirements.
