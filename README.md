# TradeConnect

TradeConnect is a trading journal with a React/Vite frontend, an Express API, and MongoDB.

## Local setup

1. Create a Clerk application and copy its **Publishable key** and **Secret key** from the Clerk Dashboard.
2. Set `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env.local` and set `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `WEBHOOK_ENCRYPTION_KEY`, and `FRONTEND_URL=http://localhost:5173` in `backend/.env`. Generate the webhook encryption key with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Use the examples in each package as a template. Never put a server secret in a `VITE_` variable or commit it.
3. Configure the Clerk application to allow your frontend origin. In the Clerk Dashboard, enable email sign-in and Google, and disable phone sign-in to offer only email and Google. The available methods are controlled by these Clerk settings.
4. Start MongoDB locally, then run `.\dev\start.ps1` from the project root to launch the API and frontend in separate PowerShell windows. This local workflow does not use Docker. Alternatively, run `npm run dev` separately from `backend/` and `frontend/`.

When the frontend is opened on `localhost` or `127.0.0.1`, API requests use the local backend on port `5000` through the Vite proxy, regardless of `VITE_API_URL`. On other hosts, set `VITE_API_URL` to the deployed API URL (for example, `https://your-backend-host/api`).

For Docker Compose, copy the root `.env.example` to `.env`, provide the three Clerk keys, a generated `WEBHOOK_ENCRYPTION_KEY`, and the public frontend origin, then run `docker compose up --build`. The frontend publishable key is embedded in the static frontend bundle; server secrets are only passed to the backend container.

## Authentication and account data

- The dashboard and trade journal can be previewed without signing in; preview rows are demo data and changes require an authenticated account.
- Clerk owns sign-up, sign-in, email verification, and sessions. The frontend obtains a fresh Clerk session token for API requests; it does not persist a TradeConnect JWT in `localStorage`.
- Successful sign-in and sign-up always redirect to `/dashboard`.
- Express verifies session tokens with Clerk and restricts authorized parties to `FRONTEND_URL`. API routes use the validated Clerk identity, then map it to the internal MongoDB user ID used by existing trades.
- Existing TradeConnect users are linked only when Clerk reports the matching primary email as verified. An email already linked to a different Clerk account is not merged automatically.
- Credit purchases are not enabled. The API does not accept a client-supplied credit amount; enable a server-verified payment flow before offering paid packs.

Use HTTPS and production Clerk keys in production. Keep `.env` files and all secret keys out of source control and logs.

## MetaTrader webhooks

- Each authenticated account creates its own random webhook secret from the broker integration page. The secret is shown once; rotating it invalidates the previous key. The backend encrypts it with AES-256-GCM using `WEBHOOK_ENCRYPTION_KEY`; keep that key stable and backed up, since losing it makes existing webhook secrets unusable.
- Send a POST to `/api/webhooks/metatrader?userId=<TradeConnect user ID>` with an `application/json` body and these headers: `X-TradeConnect-Timestamp` (Unix seconds), `X-TradeConnect-Nonce` (fresh random 32+ hex characters per request), and `X-TradeConnect-Signature` (hex HMAC-SHA256).
- Sign the exact UTF-8 request body bytes using the secret as the HMAC key and the message `timestamp + "." + nonce + "." + rawBody`. The server rejects stale timestamps (more than five minutes), invalid signatures, and previously-used nonces. EA integrations must be updated to add the signature headers before webhooks can be accepted.

## Market data

- Crypto candles use Binance Spot klines and its public WebSocket for live updates. Forex pairs and XAUUSD/XAGUSD use Finnhub's Forex candle endpoint with OANDA symbols; Finnhub candles are historical in the chart.
- Set `FINNHUB_API_KEY` in `backend/.env` or the backend deployment environment to use Forex and metals. Keep this key server-side; never add it to a `VITE_` variable. Finnhub plan access and symbol availability determine which intervals and history ranges can be returned.
- The backtest chart offers major USD Forex pairs, gold, silver, and the existing crypto pairs. Unsupported or unavailable instruments return an API error rather than simulated market prices.
- See [Finnhub Forex Candles](https://finnhub.io/docs/api/forex-candles) and [Finnhub Forex Symbols](https://finnhub.io/docs/api/forex-symbols) for provider details.
