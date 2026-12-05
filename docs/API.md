# SakayTime API Documentation
## Overview
- **Base URL:** `http://localhost:5000/api`
- **Backend:** Node.js and Express
- **Database:** SQLite3
- **Authentication:** JSON Web Token (JWT)
- **Roles:** `commuter`, `staff`, `admin`
Protected endpoints require:
`Authorization: Bearer <token>`
## Access Levels
| Access | Description |
|---|---|
| Public | No login required |
| Authenticated | Any authenticated account |
| Staff | Authenticated staff account only |
| Admin | Authenticated administrator account only |
Public registration creates commuter accounts. Staff and admin accounts are managed separately.
## 1. API Health
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/test` | Public | Check API status |
| GET | `/db-test` | Public | Check database connectivity |
## 2. Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a commuter |
| POST | `/auth/login` | Public | Log in and obtain a token |
| GET | `/auth/me` | Authenticated | Retrieve current user profile |
| PUT | `/auth/me` | Authenticated | Update current user profile |
## 3. Saved Routes
All Saved Routes endpoints require an authenticated account.
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/saved-routes` | Authenticated | Retrieve the current commuter's saved routes |
| POST | `/saved-routes/:routeId` | Authenticated | Save an active route |
| DELETE | `/saved-routes/:routeId` | Authenticated | Remove a saved route |
Saved routes are private to each commuter. Duplicate saves are rejected.
The existing SQLite `favorites` table is retained as the internal storage
table for this feature; it is not a separate user-facing Favorites feature.

## 4. Transportation Information
### Public endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/transportation/towns` | Public | Retrieve towns |
| GET | `/transportation/terminals` | Public | Retrieve terminals |
| GET | `/transportation/routes` | Public | Retrieve routes |
| GET | `/transportation/routes/:id` | Public | Retrieve a route |
| GET | `/transportation/vehicles` | Public | Retrieve vehicles |
| GET | `/transportation/schedules` | Public | Retrieve schedules |
| GET | `/transportation/schedules/:id` | Public | Retrieve a schedule |
### Administrator endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/transportation/towns` | Admin | Create a town |
| PUT | `/transportation/towns/:id` | Admin | Update a town |
| DELETE | `/transportation/towns/:id` | Admin | Delete a town |
| POST | `/transportation/terminals` | Admin | Create a terminal |
| PUT | `/transportation/terminals/:id` | Admin | Update a terminal |
| DELETE | `/transportation/terminals/:id` | Admin | Delete a terminal |
| POST | `/transportation/routes` | Admin | Create a route |
| PUT | `/transportation/routes/:id` | Admin | Update a route |
| DELETE | `/transportation/routes/:id` | Admin | Deactivate a route |
| POST | `/transportation/vehicles` | Admin | Create a vehicle |
| PUT | `/transportation/vehicles/:id` | Admin | Update a vehicle |
| DELETE | `/transportation/vehicles/:id` | Admin | Deactivate a vehicle |
| POST | `/transportation/schedules` | Admin | Create a schedule |
| PUT | `/transportation/schedules/:id` | Admin | Update a schedule |
| DELETE | `/transportation/schedules/:id` | Admin | Deactivate a schedule |
## 5. Route Options and Fares
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/transportation/routes/:id/options` | Public | Retrieve route transport options |
| POST | `/transportation/routes/:id/options` | Admin | Create a route option |
| PUT | `/transportation/route-options/:id` | Admin | Update a route option |
| DELETE | `/transportation/route-options/:id` | Admin | Deactivate a route option |
| GET | `/transportation/routes/:id/fares` | Public | Retrieve route fares |
| POST | `/transportation/routes/:id/fare-quote` | Public | Calculate passenger fares and discounts |
| GET | `/transportation/admin/fare-configurations` | Admin | Retrieve all active route fare configurations, including unconfigured options |
| PUT | `/transportation/route-options/:id/fare` | Admin | Save or update a fare |
| DELETE | `/transportation/route-options/:id/fare` | Admin | Delete a fare |
## 6. Announcements
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/announcements` | Public | Retrieve public announcements |
| GET | `/announcements/admin` | Admin | Retrieve announcements for administration |
| POST | `/announcements` | Admin | Create an announcement |
| PUT | `/announcements/:id` | Admin | Update an announcement |
| DELETE | `/announcements/:id` | Admin | Deactivate an announcement |
## 7. Staff Management
### Staff endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/staff/assignments` | Staff | Retrieve assigned routes |
| GET | `/staff/schedules` | Staff | Retrieve schedules for assigned routes |
| POST | `/staff/trip-updates` | Staff | Submit a trip status update |

**Accepted trip-update status values:**
- `on_time` - Vehicle is operating on schedule.
- `delayed` - Trip departure or arrival is delayed.
- `cancelled` - Trip has been cancelled.

The `status` field must contain one of these exact values.
### Administrator endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/staff/admin/assignments` | Admin | Retrieve staff assignments |
| POST | `/staff/admin/assignments` | Admin | Assign a route to staff |
| DELETE | `/staff/admin/assignments/:id` | Admin | Remove a staff assignment |
| GET | `/staff/admin/trip-updates` | Admin | Retrieve trip updates |
## 8. HTTP Status Codes
| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or invalid credentials/token |
| 403 | Insufficient role permissions |
| 404 | Resource or endpoint not found |
| 500 | Internal server error |
## 9. Role Authorization Test Results
Tests were performed using a separate temporary SQLite database.
| Account role | Staff endpoints | Admin endpoints |
|---|---:|---:|
| Staff | 200 | 403 |
| Admin | 403 | 200 |
| Commuter | 403 | 403 |
**Result: 12 out of 12 authorization checks passed.**
The temporary test database and server were removed after testing. The original database was not modified.
## 10. Project Scope
- Public transportation information is accessible without signing in.
- Staff and administrator operations require the appropriate account role.
- Supported transportation types include buses and vans.
- The system does not provide trip booking or online payment.
- Commuters can save and manage their frequently used routes through authenticated Saved Routes endpoints.


### Fare Quote

Request JSON: `{ route_option_id: 1, passengers: { regular: 2, senior_citizen: 1, student: 1, pwd: 0 } }`

Passenger quantities must be non-negative integers, and at least one passenger is required. Accepted types: regular, senior_citizen, student, pwd.

Fare formula: `base_fare + (distance_km * rate_per_km)`. Regular passengers receive no discount. Senior citizens, students, and PWD passengers receive a 20% discount.

The response includes passenger breakdown, total discount, and grand total. The route, route option, and fare configuration must be active. Administrators maintain fare configurations.
