# Local development (without Docker)

This workflow runs the existing Vite frontend and Express API directly with npm.

## Requirements

- Node.js and npm
- MongoDB running locally, or a reachable MongoDB instance configured with `MONGO_URI` in `backend/.env`
- Clerk keys configured in `frontend/.env.local` and `backend/.env`

The frontend publishable key is not a substitute for the backend Clerk secret key. Keep `backend/.env` local and never put a secret in a `VITE_` variable.

## Start

From the project root, run:

```powershell
.\dev\start.ps1
```

The script opens the API and frontend in separate PowerShell windows. The frontend is available at `http://localhost:5173`; the API listens on port `5000`.
