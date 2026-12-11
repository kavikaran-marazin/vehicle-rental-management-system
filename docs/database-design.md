# Vehicle Rental Management System
## Database Design

**Database:** MongoDB  
**ODM:** Mongoose  
**Database Name:** `vehicle_rental_db`  
**Architecture:** Modular Monolith  
**Document Status:** Draft – Pending Team Approval

---

## 1. Introduction

This document describes the proposed MongoDB database structure for the Vehicle Rental Management System.

The system uses one shared MongoDB database for all application modules. Each module accesses the shared database through its corresponding Mongoose models and backend services.

The database design contains nine proposed collections:

1. Users
2. Vehicles
3. Bookings
4. Payments
5. VerificationDocuments
6. VehicleInspections
7. MaintenanceRecords
8. Notifications
9. DeliveryTracking

The exact schema, required fields, indexes, references and status values must be reviewed and approved by the development team before implementation.

---

## 2. Database Configuration

| Property | Value |
|---|---|
| Database name | vehicle_rental_db |
| Database type | MongoDB |
| ODM | Mongoose |
| Connection | Shared backend database connection |
| Data format | BSON documents |
| Primary identifier | ObjectId |

---

## 3. Collection Design

### 3.1 Users Collection

**Purpose:** Stores Admin, Staff and Customer account information.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique user identifier |
| name | String | User's full name |
| email | String | User email address |
| passwordHash | String | Hashed password |
| role | String | admin, staff or customer |
| customerType | String | tourist or business; applicable to customers |
| phone | String | Contact number |
| accountStatus | String | Account status |
| createdAt | Date | Account creation date |
| updatedAt | Date | Last update date |

**Proposed constraints:**
- Email must be unique.
- Password must be stored as a hash, not plain text.
- Role must be one of admin, staff or customer.
- Customer type applies only to customer accounts.
- `createdAt` and `updatedAt` should be maintained automatically.

### 3.2 Vehicles Collection

**Purpose:** Stores vehicle information and rental details.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique vehicle identifier |
| registrationNumber | String | Vehicle registration number |
| category | String | sedan, hatchback or van |
| make | String | Vehicle manufacturer |
| model | String | Vehicle model |
| year | Number | Manufacturing year |
| seats | Number | Seating capacity |
| transmission | String | Transmission type |
| fuelType | String | Fuel type |
| rentalPrices | Object | Rental pricing information |
| availabilityStatus | String | Vehicle availability/operational status |
| imageUrls | Array of String | Vehicle image references |
| createdAt | Date | Record creation date |
| updatedAt | Date | Last update date |

**Proposed constraints:**
- Registration number must be unique.
- Category must support sedan, hatchback and van.
- Vehicle specifications and pricing must be validated.
- Vehicle status must follow team-approved values.

### 3.3 Bookings Collection

**Purpose:** Stores customer reservations and their associated vehicles.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique booking identifier |
| customerId | ObjectId | Reference to Users |
| bookingItems | Array of Objects | Vehicles included in the reservation |
| overallStatus | String | Overall booking status |
| totalAmount | Number | Total booking amount |
| createdAt | Date | Booking creation date |
| updatedAt | Date | Last update date |

**Booking Item Structure**

Each booking can contain multiple vehicles. Every vehicle has its own rental dates and approval status.

| Field | Data Type | Description |
|---|---|---|
| vehicleId | ObjectId | Reference to Vehicles |
| startDate | Date | Rental start date |
| endDate | Date | Rental end date |
| rentalType | String | Rental duration type |
| itemStatus | String | Individual vehicle booking status |
| price | Number | Price snapshot for the item |
| holdExpiresAt | Date or Null | Temporary hold expiry |

**Proposed constraints:**
- A booking must reference an existing customer.
- Every booking item must reference a vehicle.
- Start date must be earlier than end date.
- Each vehicle must be checked separately for availability.
- Overlapping active reservations must be prevented.
- Partial approval must be supported.
- Price snapshots must be stored for booking items.

### 3.4 Payments Collection

**Purpose:** Stores payment records associated with customers and bookings.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique payment identifier |
| bookingId | ObjectId | Reference to Bookings |
| customerId | ObjectId | Reference to Users |
| amount | Number | Payment amount |
| currency | String | Payment currency |
| paymentMethod | String | Payment method |
| paymentStatus | String | Payment status |
| transactionReference | String | Transaction reference |
| paidAt | Date | Payment date/time |

**Proposed constraints:**
- Every payment must reference a booking.
- Every payment must reference a customer.
- Payment amount must be validated.
- Payment status values must be agreed by the team.

### 3.5 VerificationDocuments Collection

**Purpose:** Stores customer verification document information and review details.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique document identifier |
| userId | ObjectId | Reference to Users |
| documentType | String | Document category |
| fileReference | String | Stored file reference |
| verificationStatus | String | Verification status |
| reviewedBy | ObjectId | Reference to reviewing User |
| reviewNote | String | Review comments |
| submittedAt | Date | Submission date |
| reviewedAt | Date | Review date |

**Proposed constraints:**
- Each document must belong to a user.
- Reviewer must reference an authorised user.
- Document review status must follow agreed values.
- Actual files should be handled through an agreed file storage approach.

### 3.6 VehicleInspections Collection

**Purpose:** Stores vehicle inspection records, particularly after returns.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique inspection identifier |
| bookingId | ObjectId | Reference to Bookings |
| vehicleId | ObjectId | Reference to Vehicles |
| inspectedBy | ObjectId | Reference to Users |
| inspectionType | String | Inspection category |
| condition | String | Vehicle condition |
| damageNotes | String | Damage details |
| evidenceFiles | Array of String | Evidence file references |
| inspectedAt | Date | Inspection date/time |

**Proposed constraints:**
- Inspection must reference a booking and vehicle.
- Inspector must reference a user.
- Inspection fields and condition categories require team confirmation.

### 3.7 MaintenanceRecords Collection

**Purpose:** Stores vehicle maintenance activities and their status.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique maintenance identifier |
| vehicleId | ObjectId | Reference to Vehicles |
| reportedBy | ObjectId | Reference to Users |
| maintenanceType | String | Maintenance category |
| description | String | Maintenance details |
| status | String | Maintenance status |
| startDate | Date | Maintenance start date |
| completionDate | Date | Maintenance completion date |
| cost | Number | Maintenance cost |

**Proposed constraints:**
- Every maintenance record must reference a vehicle.
- Reporting user must reference Users.
- Maintenance status values must be agreed by the team.

### 3.8 Notifications Collection

**Purpose:** Stores in-app notifications for system users.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique notification identifier |
| userId | ObjectId | Reference to Users |
| type | String | Notification type |
| title | String | Notification title |
| message | String | Notification message |
| relatedEntityType | String | Related record type |
| relatedEntityId | ObjectId | Related record identifier |
| isRead | Boolean | Read/unread indicator |
| createdAt | Date | Notification creation date |

**Proposed constraints:**
- Every notification must reference a user.
- Notification read status is represented by a Boolean.
- Notification event types must be agreed by the team.

### 3.9 DeliveryTracking Collection

**Purpose:** Stores vehicle delivery and tracking updates.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Unique tracking identifier |
| bookingId | ObjectId | Reference to Bookings |
| vehicleId | ObjectId | Reference to Vehicles |
| latitude | Number | Latitude coordinate |
| longitude | Number | Longitude coordinate |
| status | String | Tracking status |
| updatedAt | Date | Last update date/time |
| updatedBy | ObjectId | Reference to Users |

**Proposed constraints:**
- Tracking records must reference a booking and vehicle.
- Coordinates must be validated.
- Tracking source and update frequency require team confirmation.

---

## 4. Collection Relationships

The following relationships describe how the collections are connected.

| Main Collection | Related Collection | Relationship |
|---|---|---|
| Users | Bookings | One-to-Many |
| Users | Payments | One-to-Many |
| Users | VerificationDocuments | One-to-Many |
| Users | Notifications | One-to-Many |
| Bookings | Payments | One-to-Many |
| Bookings | VehicleInspections | One-to-Many |
| Bookings | DeliveryTracking | One-to-Many |
| Vehicles | VehicleInspections | One-to-Many |
| Vehicles | MaintenanceRecords | One-to-Many |
| Vehicles | DeliveryTracking | One-to-Many |
| Vehicles | Bookings | Referenced through bookingItems |

### Relationship explanation

- One user can create multiple bookings.
- One user can have multiple payment records.
- One user can submit multiple verification documents.
- One user can receive multiple notifications.
- One booking can have multiple payment records.
- One booking can contain multiple vehicles.
- One vehicle can appear in multiple booking items over time.
- One vehicle can have multiple inspection and maintenance records.

---

## 5. Indexing Strategy

The following indexes are proposed.

| Collection | Field | Index Type | Purpose |
|---|---|---|---|
| Users | email | Unique | Prevent duplicate email addresses |
| Vehicles | registrationNumber | Unique | Prevent duplicate vehicle registration |
| Vehicles | category | Regular | Support category filtering |
| Bookings | customerId | Regular | Retrieve customer bookings |
| Bookings | bookingItems.vehicleId | Regular | Retrieve vehicle booking records |
| Bookings | overallStatus | Regular | Filter bookings by status |
| Payments | bookingId | Regular | Retrieve booking payments |
| VerificationDocuments | userId | Regular | Retrieve customer documents |
| MaintenanceRecords | vehicleId | Regular | Retrieve vehicle maintenance history |
| Notifications | userId | Regular | Retrieve user notifications |

Additional indexes for date-range availability checks should be evaluated against actual query patterns.

---

## 6. Data Integrity and Security

- Use Mongoose ObjectId references consistently.
- Validate required fields and supported values.
- Hash passwords before storage.
- Do not store plain-text passwords.
- Protect sensitive customer documents.
- Apply role-based authorization in the backend.
- Prevent overlapping active bookings through backend business logic.
- Store price snapshots in booking items.
- Coordinate shared schema changes with the team.

---

## 7. Important Database Design Decisions

The following items still require team confirmation:

1. Exact account status values.
2. Exact vehicle operational and availability status values.
3. Rental pricing periods and partial-period calculations.
4. Booking approval workflow and hold expiry.
5. Booking cancellation and refund rules.
6. Payment status and payment integration approach.
7. Required customer verification documents.
8. Inspection condition categories.
9. Maintenance status values.
10. Notification event types.
11. Tracking source and update frequency.
12. Exact field validation and additional indexes.

These decisions must be recorded before dependent module implementation.

---

## 8. Implementation Approach

After team approval:

1. Create Mongoose models for the approved collections.
2. Define field validation and enums.
3. Define ObjectId references.
4. Add unique and query indexes.
5. Test model validation.
6. Test relationships and data persistence.
7. Integrate models with their respective backend modules.

All modules must use the same shared MongoDB database and agreed schema.

---

**Document Version:** 0.1  
**Status:** Draft – Pending Team Review and Approval  
**Database:** MongoDB  
**ODM:** Mongoose