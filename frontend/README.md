# QueueSync frontend

The React/Vite client provides customer registration and login, online token booking, QR passes, live queue tracking, staff queue controls, and administrator setup and analytics.

## Run locally

1. Install dependencies with `npm install`.
2. Start the backend on port `5000`.
3. Run `npm run dev` and open the URL printed by Vite.

Vite proxies `/api` requests to `http://localhost:5000`. Set `VITE_API_URL` or `VITE_SOCKET_URL` when the API or Socket.IO server is hosted elsewhere.
