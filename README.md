# QueueSync

QueueSync is a MERN queue-management MVP for customers, staff, and administrators. Customers can book and track tokens with live position estimates and QR passes. Staff can create walk-ins, call the next customer, start and complete service, and verify a token. Administrators can set up organizations, branches, services, staff accounts, and view daily queue metrics.

## Requirements

- Node.js 20 or newer
- MongoDB (local or hosted)

## Start the backend

```powershell
cd backend
Copy-Item .env.example .env
```

Set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and the initial administrator name, email, and password in `backend/.env`. The initial admin password must be at least 12 characters. Keep `.env` private; it is ignored by Git.

Then run:

```powershell
npm install
npm run dev
```

The API and Socket.IO server listen on port `5000` by default.

## Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). Sign in as the bootstrapped administrator to create an organization, add its services, and create staff accounts. Customers can then register themselves and book tokens.

## Pages and project structure

- Authentication: `/login` and `/register`
- Customer: `/user`, `/services`, and `/tokens`
- Staff: `/tokens` for the live queue, walk-ins, and QR verification
- Administrator: `/admin`, `/services`, and `/tokens`

The backend keeps authentication middleware, route files, controllers, and Mongoose models in separate files under `backend/`. Protected frontend routes restrict pages by user role.

## Queue behavior

- Token counters are incremented atomically in MongoDB for each service.
- Queue positions and estimated waits are recalculated from active waiting tokens.
- Socket.IO broadcasts queue changes to authenticated customers with a token for the affected service and to authorized staff.
- QR passes are signed, time-limited QueueSync tokens. Staff can verify a pass by entering its verification code.
- Staff accounts are restricted to their assigned organization; customer accounts can only book and view their own tokens.

This is a focused project MVP. It does not include camera-based QR scanning, cancellation, multi-branch staff assignments, or production deployment configuration.
