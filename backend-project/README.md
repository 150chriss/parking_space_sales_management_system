# SmartPark — Backend

Node.js + Express.js REST API for the Parking Space Sales Management System (PSSMS).
Database: **MongoDB** via Mongoose.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Make sure MongoDB is running locally (default: `mongodb://localhost:27017`).

3. Configure `.env`:
   ```
   PORT=3001
   SESSION_SECRET=smartpark_session_secret_2025
   JWT_SECRET=smartpark_secret_key_2025
   MONGO_URI=mongodb://localhost:27017/PSSMS
   ```

4. Seed the database (creates indexes + sample parking slots):
   ```bash
   npm run init-db
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3001`.

## Collections (MongoDB)

| Collection | Description |
|------------|-------------|
| users | Login accounts (bcrypt-hashed passwords) |
| cars | Registered vehicles |
| parkingslots | Parking slot availability |
| parkingrecords | Car entry/exit records |
| payments | Payment records |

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
| GET | /api/parking-slots | Get all slots (auto-repairs stuck slots) |
| GET | /api/parking-slots/available | Get available slots |
| POST | /api/parking-slots | Add slot |
| PUT | /api/parking-slots/:slotNumber | Update slot status |
| DELETE | /api/parking-slots/:slotNumber | Delete slot |
| GET | /api/parking-records | Get all records |
| GET | /api/parking-records/active | Get active (parked) records |
| POST | /api/parking-records | Create record (car entry) |
| PUT | /api/parking-records/:id | Update record (exit or edit) |
| DELETE | /api/parking-records/:id | Delete record |
| GET | /api/payments | Get all payments |
| GET | /api/payments/report/daily | Daily report (filter by ?date=YYYY-MM-DD) |
| POST | /api/payments | Record payment |
| PUT | /api/payments/:id | Update payment |
| DELETE | /api/payments/:id | Delete payment |

## Parking Fee Calculation

- Rate: **500 Rwf per hour**
- Minimum charge: **1 hour**
- Duration rounded up to nearest hour
