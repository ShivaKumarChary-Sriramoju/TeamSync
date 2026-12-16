# TeamSync

TeamSync is a collaborative workspace and project tracking platform built with the MERN stack (MongoDB, Express, React, Node.js) designed for agile teams to organize tasks and manage workspace memberships seamlessly with granular Role-Based Access Control (RBAC).

## Features
- **Authentication & Secure Sessions**: User registration and login with bcrypt password hashing, short-lived JWT access tokens (15m), and long-lived JWT refresh tokens (7d) stored in secure `httpOnly` cookies with cross-site protection.
- **Granular RBAC (Admin, Manager, Member)**: Strict role enforcement verified on the server for all routes and reflected on the frontend via permission hooks.
- **Workspace Management**: Create workspaces, view memberships, invite members by email with assigned roles, change roles, and remove members.
- **Last Admin Protection**: Server logic prevents demoting or removing the final admin of a workspace.
- **Board & Column Management**: Create and manage Kanban boards with structured columns (`To Do`, `In Progress`, `Done`).
- **Task Management**: Create, assign, prioritize, and reorder tasks across columns.
- **Role-Guarded Task Movement**: Members can update and move their assigned tasks; Managers and Admins can create, update, reassign, and delete any task across columns.
- **Health Monitoring**: Dedicated production `/health` endpoint returning server status for zero-downtime monitoring.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, Zustand, Axios, Lucide React, React Router v7
- **Backend**: Node.js (ESM), Express 5, MongoDB, Mongoose 9, Socket.io, JSON Web Tokens (JWT), Zod, Helmet, Cookie-Parser, Express Rate Limit, CORS
- **Testing & Tooling**: Jest, Supertest, ESLint 10, Oxlint, GitHub Actions CI

## Architecture Diagram

```mermaid
graph TD
  Client["React 19 Frontend<br/>(Vite + Tailwind v4 + Zustand)"]
  Proxy["Reverse Proxy / SSL<br/>(Vercel / Render / Cloudflare)"]
  Server["Express 5 REST API<br/>(Node.js ESM)"]
  DB[("MongoDB Atlas Database<br/>(Mongoose 9)")]
  WS["Socket.io Real-time Gateway"]

  Client -- "HTTPS / REST (JWT + Cookie)" --> Proxy
  Client -. "WSS / Socket.io" .-> WS
  Proxy --> Server
  Server --> DB
  WS --> Server
```

## Request Flow Diagram

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Browser as React Client (Zustand / Axios)
  participant Server as Express Server
  participant RBAC as Auth & RBAC Middleware
  participant DB as MongoDB Atlas

  User->>Browser: Perform Action (e.g. Move Task / Invite)
  Browser->>Server: Request with Bearer Token + Refresh Cookie
  Server->>RBAC: Verify JWT Access Token
  alt Token Valid & Role Authorized
    RBAC->>DB: Query Workspace & Verify Member Role
    DB-->>RBAC: Role Confirmed
    RBAC->>Server: Execute Controller Action
    Server->>DB: Update Task / Workspace Document
    DB-->>Server: Result Saved
    Server-->>Browser: 200 OK + Updated Data
    Browser-->>User: Update UI
  else Access Token Expired
    Server-->>Browser: 401 Unauthorized
    Browser->>Server: POST /api/auth/refresh (httpOnly Cookie)
    Server->>DB: Validate Refresh Token & User
    Server-->>Browser: 200 OK + New Access Token
    Browser->>Server: Retry Original Request
  else Unauthorized Role
    RBAC-->>Browser: 403 Forbidden
    Browser-->>User: Show Error Banner
  end
```

## Setup Steps

### Prerequisites
- Node.js 20+
- MongoDB instance (local or MongoDB Atlas connection string)

### 1. Clone & Install
```bash
git clone https://github.com/ShivaKumarChary-Sriramoju/TeamSync.git
cd TeamSync
```

### 2. Configure & Run Server
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and JWT secrets
npm run seed     # Populate demo accounts and starter workspace
npm run dev      # Starts server on http://localhost:5000
```

### 3. Configure & Run Client
```bash
cd ../client
npm install
cp .env.example .env
npm run dev      # Starts Vite client on http://localhost:5173
```

### 4. Running Tests & Linting
```bash
# Server tests & linting
cd server
npm run lint
npm test

# Client linting & build verification
cd ../client
npm run lint
npm run build
```

## Environment Variables

### Server (`server/.env`)
| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server listening port | `5000` |
| `MONGODB_URI` | MongoDB connection URI | `mongodb+srv://<user>:<pwd>@cluster.mongodb.net/teamsync` |
| `JWT_SECRET` | Secret key for access tokens (15m expiry) | `supersecretjwtkey` |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens (7d expiry) | `supersecretrefreshkey` |
| `CLIENT_URL` | Frontend origin for CORS and cookie trust | `http://localhost:5173` |

### Client (`client/.env`)
| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend server URL | `http://localhost:5000` |

## Demo Accounts
Use the seeded credentials below (seeded via `npm run seed` in `server/`):

| Name | Email | Password | Workspace Role |
|------|-------|----------|----------------|
| Shiva | `shiva@example.com` | `Demo@1234` | Admin (Owner) |
| Ravi | `ravi@example.com` | `Demo@1234` | Manager |
| Sai | `sai@example.com` | `Demo@1234` | Member |
| Anu | `anu@example.com` | `Demo@1234` | Member |

## API Overview

| Method | Endpoint | Access / Role | Description |
|--------|----------|---------------|-------------|
| `GET` | `/health` | Public | Health and uptime status `{ status: "ok" }` |
| `POST` | `/api/auth/register` | Public | Register new user account |
| `POST` | `/api/auth/login` | Public | Login and receive access token & refresh cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Cookie | Clear refresh cookie and terminate session |
| `GET` | `/api/workspaces` | Authenticated | List all workspaces for logged-in user |
| `POST` | `/api/workspaces` | Authenticated | Create a new workspace (creator becomes Admin) |
| `GET` | `/api/workspaces/:id` | Member+ | Get workspace details and members |
| `DELETE` | `/api/workspaces/:id` | Admin | Delete workspace |
| `POST` | `/api/workspaces/:id/invite` | Admin | Invite user by email with role |
| `PATCH` | `/api/workspaces/:id/members/:uid` | Admin | Update member role (protects last admin) |
| `DELETE` | `/api/workspaces/:id/members/:uid` | Admin | Remove member from workspace (protects last admin) |
| `GET` | `/api/workspaces/:id/boards` | Member+ | List boards in workspace |
| `POST` | `/api/workspaces/:id/boards` | Manager+ | Create board with default columns |
| `DELETE` | `/api/workspaces/:id/boards/:boardId` | Manager+ | Delete board |
| `GET` | `/api/workspaces/:id/boards/:boardId/tasks` | Member+ | List all tasks on a board |
| `POST` | `/api/workspaces/:id/boards/:boardId/tasks` | Manager+ | Create a task |
| `PATCH` | `/api/workspaces/:id/boards/:boardId/tasks/:taskId` | Assignee / Manager+ | Update task details |
| `PATCH` | `/api/workspaces/:id/boards/:boardId/tasks/:taskId/move` | Assignee / Manager+ | Move task across columns or reorder |
| `DELETE` | `/api/workspaces/:id/boards/:boardId/tasks/:taskId` | Manager+ | Delete a task |

## DEPLOYMENT

### 1. MongoDB Atlas Setup
1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create an **M0 Free Tier** cluster.
2. In **Security -> Database Access**, click **Add New Database User**. Choose Password authentication and assign the `Read and write to any database` role.
3. In **Security -> Network Access**, click **Add IP Address** and select **Allow Access from Anywhere** (`0.0.0.0/0`).
4. In **Deployment -> Database**, click **Connect** -> **Drivers**, select Node.js, and copy your connection string (replace `<password>` with your user's password).

### 2. Backend Deployment on Render
1. Sign in to [Render](https://render.com) and click **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Configure service settings:
   - **Name**: `teamsync-server`
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
4. Add Environment Variables:
   - `PORT`: `5000`
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: `<Your MongoDB Atlas Connection String>`
   - `JWT_SECRET`: `<Generate strong 32+ character random string>`
   - `JWT_REFRESH_SECRET`: `<Generate strong 32+ character random string>`
   - `CLIENT_URL`: `https://<your-vercel-app>.vercel.app` (update once frontend is deployed)
5. Click **Create Web Service** and note your Render service URL (e.g., `https://teamsync-server.onrender.com`).

### 3. Frontend Deployment on Vercel
1. Sign in to [Vercel](https://vercel.com) and click **Add New...** -> **Project**.
2. Import the `TeamSync` repository.
3. Configure project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. In **Environment Variables**, add:
   - `VITE_API_URL`: `https://teamsync-server.onrender.com` (your Render service URL)
5. Click **Deploy**. Vercel will deploy the client using `client/vercel.json` to handle client-side routing rewrites for React Router.
6. Copy your Vercel production URL and update the `CLIENT_URL` environment variable in your Render dashboard.

## What I Would Improve Next
- **Real-Time Kanban Drag & Drop**: Connect `@dnd-kit` drag interactions with Socket.io room events (`task:moved`, `task:created`, `task:updated`) for instant cross-client synchronization.
- **Task Drawer & Activity Feed**: Detailed slide-over inspector for task descriptions, threaded comments, and activity audit trails.
- **Team Workspace Chat**: In-app workspace chat channel with member typing indicators and presence tracking.
- **File Attachments**: Direct uploads to AWS S3 or Cloudinary for task assets, screenshots, and logs.
- **Notifications & Email Reminders**: In-app alert dropdown and scheduled email notifications for approaching task deadlines via Nodemailer and node-cron.
- **Redis Pub/Sub Adapter**: Socket.io Redis adapter enabling stateless multi-instance backend scaling.