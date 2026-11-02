# TradeConnect

TradeConnect is a trading journal with a React/Vite frontend, an Express API, and MongoDB.

## Local setup

1. Create a Clerk application and copy its **Publishable key** and **Secret key** from the Clerk Dashboard.
2. Set `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env.local` and set `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `FRONTEND_URL=http://localhost:5173` in `backend/.env`. Use the examples in each package as a template. Never put the secret key in a `VITE_` variable or commit it.
3. Configure the Clerk application to allow your frontend origin. Enable the sign-in methods you want to offer (email verification, Google, GitHub, etc.) in Clerk; the UI reflects those dashboard settings.
4. Start MongoDB locally, then run `.\dev\start.ps1` from the project root to launch the API and frontend in separate PowerShell windows. This local workflow does not use Docker. Alternatively, run `npm run dev` separately from `backend/` and `frontend/`.

For Docker Compose, copy the root `.env.example` to `.env`, provide all three Clerk keys and the public frontend origin, then run `docker compose up --build`. The frontend publishable key is embedded in the static frontend bundle; the Clerk secret key is only passed to the backend container.

## Authentication and account data

- Clerk owns sign-up, sign-in, email verification, and sessions. The frontend obtains a fresh Clerk session token for API requests; it does not persist a TradeConnect JWT in `localStorage`.
- Express verifies session tokens with Clerk and restricts authorized parties to `FRONTEND_URL`. API routes use the validated Clerk identity, then map it to the internal MongoDB user ID used by existing trades.
- Existing TradeConnect users are linked only when Clerk reports the matching primary email as verified. An email already linked to a different Clerk account is not merged automatically.
- Credit purchases are not enabled. The API does not accept a client-supplied credit amount; enable a server-verified payment flow before offering paid packs.

Use HTTPS and production Clerk keys in production. Keep `.env` files and all secret keys out of source control and logs.
