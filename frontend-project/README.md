# SmartPark — Frontend

React.js frontend for the Parking Space Sales Management System (PSSMS).

Built with **React 19**, **Vite**, **Tailwind CSS v4**, **React Router v7**, and **Axios**.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment (`.env`):
   ```
   VITE_API_URL=http://localhost:3001/api
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

The app will be available at `http://localhost:5173`.

## Pages

| Route | Page | Description |
|-------|------|-------------|
| /login | Login | Session-based authentication |
| /register | Register | Create new account (strong password required) |
| /reset-password | ResetPassword | Password recovery |
| /dashboard | Dashboard | Overview stats and quick actions |
| /cars | Cars | Add, edit, delete, search cars |
| /parking-slots | ParkingSlots | Add, edit, delete slots — grid & table view |
| /parking-records | ParkingRecords | Record entries, exits, view bills |
| /payments | Payments | Record, edit, delete payments, view bills |
| /reports | Reports | Daily parking payment report with bill viewer |
| /logout | Logout | Confirm and sign out |

## Features

- Session-based login with bcrypt-encrypted passwords
- Auto-calculates parking fee on exit (500 Rwf/hour, min 1 hour)
- Auto-records payment when car exits
- Bill generation with full parking details
- Daily report filtered by date
- Responsive design — works on mobile and desktop
