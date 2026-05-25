# SmartPark — Backend

Node.js + Express.js REST API for the Parking Space Sales Management System (PSSMS).

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables in `.env`:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=PSSMS
   PORT=3001
   SESSION_SECRET=smartpark_session_secret_2025
   ```

3. Initialize the database:
   ```bash
   npm run init-db
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3001`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/session | Check session |
| GET | /api/auth/me | Get current user |
| POST | /api/auth/reset-password | Reset password |
| GET | /api/cars | Get all cars |
| POST | /api/cars | Add car |
| PUT | /api/cars/:plateNumber | Update car |
| DELETE | /api/cars/:plateNumber | Delete car |
| GET | /api/parking-slots | Get all slots |
| GET | /api/parking-slots/available | Get available slots |
| POST | /api/parking-slots | Add slot |
| PUT | /api/parking-slots/:slotNumber | Update slot |
| DELETE | /api/parking-slots/:slotNumber | Delete slot |
| GET | /api/parking-records | Get all records |
| GET | /api/parking-records/active | Get active records |
| POST | /api/parking-records | Create record (entry) |
| PUT | /api/parking-records/:id | Update record (exit or edit) |
| DELETE | /api/parking-records/:id | Delete record |
| GET | /api/payments | Get all payments |
| GET | /api/payments/report/daily | Daily report |
| POST | /api/payments | Record payment |
| PUT | /api/payments/:id | Update payment |
| DELETE | /api/payments/:id | Delete payment |

## Parking Fee Calculation

- Rate: **500 Rwf per hour**
- Minimum charge: **1 hour** (even if parked less than 1 hour)
- Duration is rounded up to the nearest hour
