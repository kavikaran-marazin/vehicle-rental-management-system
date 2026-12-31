# Vehicle Rental Management System
## API Contracts

**Base URL:** `/api`  
**Backend:** Node.js + Express.js  
**Authentication:** JWT  
**Status:** Draft – Pending Team Approval

---

## 1. API Standards

### 1.1 Base URL

All backend REST APIs use the following prefix:

`/api`

### 1.2 Authentication

Protected endpoints require a valid JWT access token.

Header:

`Authorization: Bearer <token>`

### 1.3 Standard Success Response

```json
{
  "success": true,
  "message": "Vehicle created successfully",
  "data": {}
}
```

### 1.4 Standard Error Response

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

### 1.5 Suggested HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Validation error |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Resource not found |
| 409 | Conflict |
| 500 | Unexpected server error |

---

## 2. Authentication APIs

**Module owner:** Member 1 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a customer |
| POST | `/api/auth/login` | Public | User login |
| GET | `/api/auth/me` | Authenticated | Get current user |
| POST | `/api/auth/logout` | Authenticated | End client authentication state |
| DELETE | `/api/users/:id` | Admin | Delete a user |

### POST /api/auth/register

Purpose: Create a customer account.

Proposed request:

```json
{
  "name": "John",
  "email": "john@example.com",
  "password": "example123",
  "customerType": "tourist",
  "phone": "0771234567"
}
```

Response data should contain the created user's safe profile information. Never return `passwordHash`.

Registration accepts `name`, `email`, `password` (at least 8 characters), `customerType` (`tourist` or `business`) and optional `phone`. Public registration always creates a Customer account; clients cannot assign privileged roles. It returns the created safe profile and a one-day JWT in `data.token`. Passwords are stored as bcrypt hashes.

### POST /api/auth/login

Purpose: Authenticate an existing user.

Proposed request:

```json
{
  "email": "john@example.com",
  "password": "example123"
}
```

Response data:

```json
{
  "token": "<access-token>",
  "user": {
    "id": "<user-id>",
    "name": "John",
    "email": "john@example.com",
    "role": "customer"
  }
}
```

### GET /api/auth/me

Purpose: Return the authenticated user's profile.

Access: Authenticated users.

### POST /api/auth/logout

Requires a Bearer token and returns the standard success envelope. The client must remove its stored authentication state. Access tokens are stateless and remain valid until expiry; this endpoint does not revoke a copied token.

---

## 3. Users APIs

**Module owner:** Member 1 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/users` | Admin | List users |
| GET | `/api/users/:id` | Authorised user/Admin | Get user details |
| PATCH | `/api/users/:id` | Authorised user/Admin | Update user details |

Notes:
- Admin can manage user records according to the approved permission matrix.
- Customers must not access another customer's private information.
- Sensitive fields such as `passwordHash` must never be returned.
- Implemented access: Admin lists and deletes users; Admin or the matching user ID can read/update that user's `name`, `email`, `phone` and `customerType`. Role and password changes are excluded from profile updates. Staff have no user-management access unless separately approved.
- All endpoints use the standard `{ success, message, data }` response. Validation errors may include an `errors` array.

---

## 4. Vehicles APIs

**Module owner:** Member 2 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/vehicles` | Public | List vehicles |
| GET | `/api/vehicles/:id` | Public | Get vehicle details |
| POST | `/api/vehicles` | Admin/Staff | Create vehicle |
| PATCH | `/api/vehicles/:id` | Admin/Staff | Update vehicle |
| DELETE | `/api/vehicles/:id` | Admin | Deactivate/delete vehicle according to policy |

Vehicle listing may support filters such as:

- Category
- Rental price
- Rental duration

Example:

`GET /api/vehicles?category=sedan`

Exact query parameters and filtering rules must be agreed before implementation.

---

## 5. Bookings APIs

**Module owner:** Member 3 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/bookings` | Customer | Create reservation |
| GET | `/api/bookings/my` | Customer | View own bookings |
| GET | `/api/bookings/:id` | Owner/Authorised Admin/Staff | Get booking details |
| PATCH | `/api/bookings/:id/items/:itemId/status` | Authorised Admin/Staff | Approve or reject a booking item |
| POST | `/api/bookings/:id/cancel` | Customer/Authorised Staff | Request cancellation |
| GET | `/api/bookings` | Admin/Staff | View all bookings |
| PATCH | `/api/bookings/:id/items/:itemId` | Customer (owner) | Change dates of a pending item |
| DELETE | `/api/bookings/:id` | Owner/Admin | Delete a cancelled, rejected or expired booking |

### POST /api/bookings

Purpose: Submit a reservation containing one or more vehicles.

Proposed request:

```json
{
  "bookingItems": [
    {
      "vehicleId": "<vehicle-id-1>",
      "startDate": "2026-12-20T09:00:00Z",
      "endDate": "2026-12-22T09:00:00Z"
    },
    {
      "vehicleId": "<vehicle-id-2>",
      "startDate": "2026-12-20T09:00:00Z",
      "endDate": "2026-12-22T09:00:00Z"
    }
  ]
}
```

Backend responsibilities:
- Check customer eligibility.
- Check availability separately for each vehicle.
- Prevent overlapping active bookings.
- Apply the agreed temporary hold policy.
- Calculate booking amounts using the approved pricing rules.

### PATCH /api/bookings/:id/items/:itemId/status

Purpose: Update the status of an individual vehicle item.

Proposed request:

```json
{
  "status": "approved"
}
```

The backend must validate the user's permissions and the allowed status transition.

### POST /api/bookings/:id/cancel

Purpose: Submit a cancellation request.

The cancellation policy, refund rules and permitted cancellation period are still pending team confirmation.

---

## 6. Payments APIs

**Module owner:** Member 4 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/payments` | Customer/Authorised Admin | Create payment record |
| GET | `/api/payments/booking/:bookingId` | Booking owner/Authorised Admin | Retrieve booking payments |

Payment processing and payment gateway integration are not yet finalised.

The team must confirm:
- Payment timing.
- Supported payment methods.
- Payment status transitions.
- Whether to use record-only payments or a payment gateway.
- Refund handling.

---

## 7. Verification APIs

**Module owner:** Member 5 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/verification/documents` | Customer | Submit verification document |
| GET | `/api/verification/status` | Customer | View own verification status |
| PATCH | `/api/verification/:id/review` | Authorised Admin/Staff | Review document |

Proposed review request:

```json
{
  "status": "approved",
  "reviewNote": "Document verified"
}
```

Document upload format, file size limits and required document types must be confirmed.

---

## 8. Returns and Inspections APIs

**Module owner:** Member 5 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/inspections` | Authorised Staff | Create inspection |
| GET | `/api/inspections/booking/:bookingId` | Authorised Staff/Admin | Get booking inspections |
| PATCH | `/api/bookings/:id/return` | Authorised Staff | Record vehicle return |

The return process should update the relevant booking and vehicle records according to the agreed business rules.

Inspection fields and return conditions require team confirmation.

---

## 9. Maintenance APIs

**Module owner:** Member 6 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/maintenance` | Authorised Staff/Admin | Create maintenance record |
| GET | `/api/maintenance` | Authorised Staff/Admin | List maintenance records |
| PATCH | `/api/maintenance/:id` | Authorised Staff/Admin | Update maintenance record |

Every maintenance record must be linked to the relevant vehicle.

---

## 10. Notifications APIs

**Module owner:** Member 6 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/notifications` | Authenticated user | Get own notifications |
| PATCH | `/api/notifications/:id/read` | Notification owner | Mark notification as read |

Users must only be able to access their own notifications unless an authorised administrative operation is explicitly defined.

---

## 11. Tracking APIs

**Module owner:** Member 6 – Proposed

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/tracking/:bookingId` | Booking owner/Authorised Staff | Get tracking information |

Tracking update endpoint and data source are not finalised. The guide proposes live updates through WebSockets if tracking is in scope.

---

## 12. WebSocket Event Plan

Proposed technology: Socket.IO.

| Event | Purpose |
|---|---|
| `booking:statusUpdated` | Notify booking status changes |
| `verification:statusUpdated` | Notify verification status changes |
| `notification:new` | Deliver a new notification |
| `tracking:locationUpdated` | Deliver tracking location updates |

### WebSocket Rules

1. Authenticate Socket.IO connections where private data is involved.
2. Emit events only after the database update succeeds.
3. Use rooms/scopes to control who receives events.
4. Customers must only receive their own authorised updates.
5. Staff/Admin must receive only authorised operational updates.
6. Test with at least two connected clients.

---

## 13. Common API Security Rules

- Validate all request data on the backend.
- Require JWT authentication for protected routes.
- Enforce role-based permissions.
- Verify resource ownership before accessing private records.
- Never expose password hashes or sensitive document information.
- Do not trust frontend role checks alone.
- Return consistent error responses.

---

## 14. Team Confirmation Checklist

The following items must be agreed before implementation:

- [ ] Finalise endpoint names and HTTP methods.
- [ ] Confirm request and response fields.
- [ ] Confirm role permissions for every endpoint.
- [ ] Confirm validation rules.
- [ ] Confirm booking status transitions.
- [ ] Confirm payment workflow.
- [ ] Confirm verification document requirements.
- [ ] Confirm return and inspection workflow.
- [ ] Confirm tracking update mechanism.
- [ ] Confirm WebSocket event names and access rules.

---

## 15. Implementation Rules

1. All six members must follow this shared API contract.
2. Do not independently change endpoint names or response formats.
3. Coordinate changes to shared authentication, database models and booking logic.
4. Update this document when the team approves a contract change.
5. Test APIs before merging feature branches into `dev`.
6. Run ESLint and Jest checks before opening or merging pull requests.

**Document Version:** 0.1  
**Status:** Draft – Pending Team Review and Approval
