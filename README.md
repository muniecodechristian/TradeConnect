# TradeConnect

TradeConnect is a trading journal with a React/Vite frontend, an Express API, and MongoDB.

## Local setup

1. Create a Clerk application and copy its **Publishable key** and **Secret key** from the Clerk Dashboard.
2. Set `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env.local` and configure the matching Clerk **development** keys in `backend/.env`. For local development, set `MONGO_URI=mongodb://127.0.0.1:27017/tradeconnect` and `FRONTEND_URL=http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`. Generate the webhook encryption key with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Use the examples in each package as a template. Never put a server secret in a `VITE_` variable or commit it.
3. Configure the Clerk application to allow your frontend origin. In the Clerk Dashboard, enable email sign-in and Google, and disable phone sign-in to offer only email and Google. The available methods are controlled by these Clerk settings.
4. Start MongoDB locally (or run `docker compose up -d mongodb` after starting Docker Desktop), then run `.\dev\start.ps1` from the project root to launch the API and frontend in separate PowerShell windows. Alternatively, run `npm run dev` separately from `backend/` and `frontend/`.

When the frontend is opened on `localhost` or `127.0.0.1`, API requests use the local backend on port `5000` through the Vite proxy, regardless of `VITE_API_URL`. Other hosts use `https://tradeconnect-89v1.onrender.com/api` by default; set `VITE_API_URL` at build time to override it for another backend. The backend's `FRONTEND_URL` must match the deployed frontend origin.

For Docker Compose, copy the root `.env.example` to `.env`, provide the three Clerk keys, a generated `WEBHOOK_ENCRYPTION_KEY`, and the public frontend origin, then run `docker compose up --build`. The frontend publishable key is embedded in the static frontend bundle; server secrets are only passed to the backend container.

## Authentication and account data

- The dashboard and trade journal can be previewed without signing in; preview rows are demo data and changes require an authenticated account.
- Clerk owns sign-up, sign-in, email verification, and sessions. The frontend obtains a fresh Clerk session token for API requests; it does not persist a TradeConnect JWT in `localStorage`.
- On sign-in, the frontend calls `/api/auth/me`. The API verifies the Clerk session, synchronizes the verified primary email and display name into MongoDB, and links the local record by Clerk user ID. This is request-driven synchronization, not a Clerk webhook.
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
- The backtest uses the `subscribeBars()`-style interface in `frontend/src/lib/binanceDatafeed.ts` to subscribe and unsubscribe live Binance bars while retaining Lightweight Charts. Do not treat Forex or metals as live: they remain historical until a genuine provider stream is integrated.
- Set `FINNHUB_API_KEY` in `backend/.env` or the backend deployment environment to use Forex and metals. Keep this key server-side; never add it to a `VITE_` variable. Finnhub plan access and symbol availability determine which intervals and history ranges can be returned.
- The backtest chart offers major USD Forex pairs, gold, silver, and the existing crypto pairs. Unsupported or unavailable instruments return an API error rather than simulated market prices.
- See [Finnhub Forex Candles](https://finnhub.io/docs/api/forex-candles) and [Finnhub Forex Symbols](https://finnhub.io/docs/api/forex-symbols) for provider details.

The web client caches backtest session lists and session details with TanStack Query. Cache keys are scoped to the signed-in user; lists are fresh for 15 seconds and details for 30 seconds, with unused entries collected after 5 minutes. Create, delete, and order actions update the relevant cached session data; failed deletes roll back the optimistic list update. Signing out or changing Clerk identity removes the backtest cache. Replay controls remain local UI state, and paginated market candles are fetched separately so session caching does not make chart history stale.

## Manual trade entry

- Create trades from the journal or the global create button; the form opens as a modal and uses React Hook Form with Zod validation before sending data. The API independently validates the request and verifies portfolio ownership.
- Trade entry records execution prices and dates, direction, portfolio, contract size, lots, commission, swap, stop loss, take profit, strategy, setup, timeframe, and trade type.
- The API recalculates gross P&L from `(exit - entry) × lots × contract size` with the direction applied, then adds commission and swap for net P&L. Risk/reward is derived from entry, stop loss, and take profit. Slippage is only calculated when an expected entry price is provided; a positive result means an adverse fill.
- The form defaults to a standard 100,000-unit Forex contract. Adjust the contract size for the instrument and broker before relying on the estimate; cross-currency P&L is expressed in the symbol's quote currency.

## Portfolios

- The onboarding flow creates a portfolio with broker, account number, account type, platform, currency, market, initial/current balance, equity, margin, leverage, profit target, and drawdown limits.
- `GET /api/portfolios` and `POST /api/portfolios` are authenticated and scoped to the current user. Portfolio creation is validated with Zod on the API and React Hook Form/Zod in the UI.
- The first successful Clerk sync provisions a USD 10,000 demo portfolio if the user has none. It counts as the one free portfolio; Pro plans can add more.
- Selecting “Ajouter un portefeuille” at the free limit opens the offer modal. It explains the Pro option, but checkout is not active and no payment is taken.

## Backend structure

The backend uses a conventional Express MVC layout: `routes` map endpoints, `controllers` handle HTTP requests, `services` hold business logic, and `models` define MongoDB/domain data. Persistence lives in `repositories`, third-party integrations in `providers`, and shared request handling in `middlewares`. The previous `application`, `domain`, and `infrastructure` directory layers have been removed without changing the public API routes.

## LangChain development agent

The backend exposes a conventional Express `routes → controller → service` module at `/api/agent`. It uses LangChain `createAgent`, the LangGraph runtime, and Google's Gemini model. Set `GEMINI_API_KEY` in `backend/.env` to enable `/api/agent/chat`; the key stays on the server.

- `POST /api/agent/chat` accepts `{ "message": "..." }` and requires a valid Clerk session.
- In local development, `POST /api/agent/test` sends a prompt to Gemini and returns the answer plus the number of tools executed. It is restricted to loopback requests, rate limited, and requires `GEMINI_API_KEY`.
- In local development, `POST /api/agent/test-tool` directly executes the side-effect-free `test_echo` tool without calling Gemini. It is also restricted to loopback requests and rate limited.

Start the backend with `npm run dev` from `backend/`. To test the model and ask it to call `test_echo` from PowerShell:

```powershell
curl.exe -X POST http://127.0.0.1:5000/api/agent/test -H "Content-Type: application/json" --data-raw '{"message":"Utilise test_echo avec ce texte exact : probe-123, puis indique le resultat."}'
```

The response contains `answer` and `toolExecutions`; a successful tool call should report at least one execution. The deterministic tool-only check is available at `/api/agent/test-tool` with the same JSON body. These local test routes are disabled in production and when `ENABLE_GUEST_ASSISTANT_PREVIEW=false`.
