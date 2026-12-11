# Vehicle Rental Management System
## Team Module Allocation

**Team Size:** 6 Members  
**Status:** Proposed – Pending Team Confirmation

### 1. Module Allocation

| Member | Assigned Module | Main Responsibilities |
|---|---|---|
| Member 1 | Authentication + Users | Registration, login, JWT authentication, user CRUD and role permissions |
| Member 2 | Vehicles | Vehicle CRUD, search, filtering and availability display |
| Member 3 | Bookings | Booking CRUD, customer eligibility, availability checking, item-level approval and cancellation |
| Member 4 | Payments | Payment records, payment status and booking-payment relationships |
| Member 5 | Verification + Returns/Inspections | Document upload/review, vehicle returns and inspection CRUD |
| Member 6 | Maintenance + Notifications/Tracking Support | Maintenance CRUD, notifications and related live updates |

### 2. Module Ownership

Each member is responsible for their assigned module end-to-end where practical.

Responsibilities include:

- Backend Mongoose models
- Backend routes and controllers
- Business logic and validation
- Frontend screens and components
- API integration
- Module testing
- Documentation

### 3. Shared Responsibilities

All members must coordinate on:

- Shared database design
- API contracts
- Authentication middleware
- Common error handling
- Shared frontend components
- Socket.IO event names
- Git workflow and code reviews

### 4. Git Branch Strategy

- `main` – Stable project foundation
- `dev` – Integration branch
- `feature/auth-users` – Member 1
- `feature/vehicles` – Member 2
- `feature/bookings` – Member 3
- `feature/payments` – Member 4
- `feature/verification-returns` – Member 5
- `feature/maintenance-notifications` – Member 6

### 5. Development Workflow

1. Confirm member names and module allocation.
2. Create individual feature branches from `dev`.
3. Develop assigned modules.
4. Run ESLint and Jest tests.
5. Push changes to GitHub.
6. Create Pull Requests targeting `dev`.
7. Review and resolve conflicts.
8. Merge and test integrated functionality.

**Important:** This allocation is based on the project guide and must be confirmed by the six team members before it becomes final.