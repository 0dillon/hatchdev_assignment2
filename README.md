# TaskFlow — Full-Stack Todo App (Docker + Render + Vercel)

A full-stack Todo application with:
- **Backend**: Node.js + Express REST API (`backend/`) with JSON file persistence, CORS, validation, and `node:test` integration tests.
- **Frontend**: React + Vite (`frontend/`) with priority badges, status dropdowns, due dates, search/filtering, and live summary counts.
- **Docker**: `backend/Dockerfile`, `frontend/Dockerfile` (Nginx), and `docker-compose.yml` for containerized builds and local orchestration.

## Run with Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- Health check: `http://localhost:5000/health`

Or build images individually:

```bash
docker build -t todo-backend ./backend
docker build -t todo-frontend --build-arg VITE_API_URL=http://localhost:5000 ./frontend
```

## Deploy Backend to Render (Docker)

1. Push this repository to GitHub.
2. In **Render**, click **New +** -> **Blueprint** (to use `render.yaml`) or **Web Service**.
3. If creating a Web Service manually:
   - **Root Directory**: `backend`
   - **Runtime**: `Docker`
   - **Health Check Path**: `/health`
   - **Environment Variables**:
     - `PORT=5000`
     - `FRONTEND_URL=https://your-vercel-app.vercel.app`
4. Copy your deployed Render URL (e.g., `https://todo-app-backend.onrender.com`).

## Deploy Frontend to Vercel

1. In **Vercel**, import your GitHub repository (or run `npx vercel` inside `frontend/`).
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_URL=https://your-render-backend.onrender.com`
4. Deploy! Then copy your Vercel URL and set it as `FRONTEND_URL` on Render.
