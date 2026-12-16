# TeamSync Build Log

## Phase 1: Auth & Project Setup
Sets up the MERN stack with Vite/Tailwind v4. Implements JWT authentication, securely storing refresh tokens in `httpOnly` cookies.

### Files
| File | Purpose |
|------|---------|
| `server/controllers/auth.controller.js` | Handles register, login, refresh, and logout logic |
| `server/routes/auth.routes.js` | Defines auth endpoints |
| `server/validators/auth.validator.js` | Zod schemas for validating auth requests |
| `server/middleware/auth.middleware.js` | Protects routes by validating JWT access tokens |
| `client/src/store/authStore.js` | Zustand store managing client auth state |
| `client/src/pages/Login.jsx` & `Register.jsx` | UI forms for user authentication |

### How to test manually
1. Start both servers (`npm run dev`)
2. Go to `localhost:5173/register` and create an account
3. Check devtools for the `refreshToken` cookie

---

## Phase 2: Workspaces & RBAC
Implements workspace creation, member invitations, and Role-Based Access Control (RBAC).

### Files
| File | Purpose |
|------|---------|
| `server/models/Workspace.js` | Mongoose schema with embedded member roles |
| `server/controllers/workspace.controller.js` | CRUD for workspaces |
| `server/controllers/workspace-members.controller.js` | Inviting, changing roles, removing members |
| `server/middleware/rbac.middleware.js` | Reusable middleware verifying roles |
| `client/src/pages/Workspaces.jsx` | Dashboard showing user's workspaces and creation form |
| `client/src/pages/WorkspaceSettings.jsx` | UI for managing members and permissions |
| `client/src/hooks/usePermissions.js` | Frontend helper hiding restricted buttons |

### How RBAC works
1. The user logs in and requests an action on a workspace.
2. The `requireWorkspaceRole` middleware intercepts the request.
3. It fetches the workspace and checks if the logged-in user is in the `members` array. If not, it returns 404.
4. It checks if the user's assigned role is included in the allowed roles for that route. If not, it returns 403.
5. If allowed, it attaches the workspace and role to the `req` object and proceeds.
6. The frontend `usePermissions` hook mimics this logic purely to hide unauthorized UI buttons.

### How to test manually
1. Log in and create a workspace. You are the Admin.
2. Click on the workspace to view Settings.
3. Create a second account in another tab. Invite that email from the Admin account.
4. Refresh the second tab. Click the workspace. You will see the Member badge and the invite/remove controls will be hidden.

### Interview Questions
**Q: Why do RBAC checks on the server if the UI hides the buttons?**
A: Because users can bypass the UI and make direct API requests using tools like Postman. The server must be the ultimate source of truth for security.

**Q: Why store roles inside the workspace document instead of the user document?**
A: Because a user can be an Admin in one workspace and a Member in another. The role is contextual to the workspace.

---

## Phase 4: Real-Time Sync with Socket.io
Implements live Kanban board synchronization across connected workspace members using Socket.io rooms, JWT handshake authentication, echo suppression, and automatic reconnection with board refetch.

### Files
| File | Purpose |
|------|---------|
| `server/sockets/index.js` | Authenticates socket handshakes via JWT and verifies workspace membership on room join |
| `server/controllers/task.controller.js` | Emits `task:created`, `task:updated`, `task:moved`, and `task:deleted` with `actorId` after DB save |
| `client/src/services/socket.js` | Configures auto-reconnecting Socket.io client and keeps auth token synchronized |
| `client/src/hooks/useBoardSocket.js` | Joins workspace room, applies live task events (ignoring own echo), and refetches after reconnect |
| `client/src/components/TaskCard.jsx` | Renders task card with permission-gated `Start`, `Done`, and `Back` move buttons |
| `client/src/pages/Board.jsx` | Displays board error/retry states, `Live` indicator dot, and optimistic task moves |
| `server/tests/socket.test.js` | Verifies JWT socket handshake and proves non-members cannot join workspace rooms |

### How real-time sync works
1. When a user signs in or refreshes their session, the client sets the Socket.io `auth.token` to the current JWT access token.
2. `server/sockets/index.js` validates `socket.handshake.auth.token` during the handshake and attaches `socket.userId`.
3. On `workspace:join`, the server verifies in MongoDB that `socket.userId` belongs to `workspace.members` before calling `socket.join(wsId)`.
4. After each task write (`createTask`, `editTask`, `moveTask`, `deleteTask`), the controller broadcasts the event with `actorId` to `io.to(workspaceId)`.
5. `useBoardSocket` ignores events whose `actorId` matches the current user (preventing duplicate echoes), updates local state for peers' changes, and triggers a full board refetch when the socket reconnects after a drop.

### How to test manually
1. Open the same board in two browser windows logged in as two workspace members (e.g. Shiva and Ravi).
2. Confirm the green `Live` dot appears in both board headers.
3. Click `Start` or `Done` on a task in Window 1 and verify it moves immediately in Window 2 without refreshing.
4. Temporarily stop the backend server (`Live` changes to `Offline`), restart it, and verify the board reconnects and refetches automatically.

### Interview Questions
**Q: Why verify workspace membership on `workspace:join` if the HTTP API already uses RBAC?**
A: Because a Socket.io client can emit `workspace:join` with any workspace ID directly over the WebSocket. Checking membership on the server prevents unauthorized users from eavesdropping on another workspace's task events.

**Q: Why refetch the board after a Socket.io reconnect?**
A: While disconnected, the client can miss task events broadcast to the room. Refetching from the REST API on reconnect reconciles local state with the server as the single source of truth.

---

## Phase 5: Workspace Chat & Interaction Polish
Adds real-time workspace chat with cursor pagination, unread badges, personal notification alerts, chat resilience banners/error boundary, and calm micro-interactions across cards, buttons, and form controls.

### Files
| File | Purpose |
|------|---------|
| `server/models/Message.js` | Mongoose schema for workspace messages indexed by `(workspaceId, createdAt)` |
| `server/models/ReadState.js` | Stores per-user `lastReadAt` per workspace for unread chat counts |
| `server/validators/message.validator.js` | Zod schema trimming message text and enforcing 1–1000 characters |
| `server/controllers/message.controller.js` | `GET /workspaces/:id/messages`, `POST` emitting `chat:message` & `notification:new`, and `POST /chat/read` |
| `server/sockets/index.js` | Joins `user:<id>` personal rooms and forwards `chat:typing` to workspace rooms |
| `server/config/db.js` | Configures `serverSelectionTimeoutMS` and logs MongoDB disconnect/reconnect events |
| `client/src/hooks/useWorkspaceChat.js` | Loads paginated chat, listens for live messages/typing, and tracks offline/reconnecting/retry/401 alerts |
| `client/src/components/ChatPanel.jsx` | Right-side chat drawer with Enter-to-send, auto-scroll, typing indicator, and alert banners |
| `client/src/components/ChatErrorBoundary.jsx` | Isolates chat crashes with a `Reload chat` button without breaking the board |
| `client/src/components/NotificationBell.jsx` | Accessible header bell dropdown for live chat and task assignment notifications |
| `client/src/index.css` | Global pointer/disabled cursors, `motion-safe:` button/card transitions, and focus ring styles |
| `server/tests/message.test.js` | Supertest coverage for member chat access, 404 for non-members, and unread count/read reset |

### Demo Accounts (`server/seed.js`)
All four seeded accounts belong to the `College Project` workspace with password `Demo@1234`:
- Shiva (`shiva@example.com`, Admin)
- Ravi (`ravi@example.com`, Manager)
- Sai (`sai@example.com`, Member)
- Anu (`anu@example.com`, Member)

### How workspace chat & notifications work
1. REST routes under `/api/workspaces/:id/messages` and `/chat/read` pass through `protect`, `asyncHandler`, and `requireWorkspaceRole`, returning `404` for non-members.
2. `GET /workspaces` computes `unreadCount` per workspace from `ReadState.lastReadAt` (excluding the user's own messages).
3. `POST /workspaces/:id/messages` saves the trimmed message, broadcasts `chat:message` to the workspace room, and emits `notification:new` to each teammate's `user:<id>` room.
4. `useWorkspaceChat` ignores own echoes, deduplicates by `_id`, expires `chat:typing` after 2 seconds, keeps unsent input on failure, and surfaces 4s toasts plus inline banners for reconnecting, offline, retry, and 401 expiry.

### How to test manually
1. Run `npm run seed` in `server/` and log in as Shiva and Anu in two browser windows.
2. Send a message as Shiva while Anu is on `/workspaces` or has the board chat closed; confirm Anu sees the red `#B4412F` unread badge and bell notification.
3. Open Chat as Anu (`unreadCount` clears via `/chat/read`), type to test `<name> is typing...`, and press `Enter` / `Shift+Enter`.

---

## Phase 7: Testing, CI/CD & Production Deployment
Prepares the platform for production by implementing a GitHub Actions CI pipeline, environment-based security configurations, deployment configurations, and automated health checks.

### Files
| File | Purpose |
|------|---------|
| `.github/workflows/ci.yml` | GitHub Actions workflow running linting and tests with MongoDB service on push and PR |
| `server/index.js` | Configures trust proxy, environment-based CORS, rate limiting, and `/health` route |
| `server/controllers/auth.controller.js` | Sets `secure: true` and `sameSite: "none"` cookies in production (`lax` in development) |
| `client/vercel.json` | Single-page application rewrites for React Router on Vercel |
| `client/src/services/api.js` & `socket.js` | Reads backend and socket connection URLs dynamically from `VITE_API_URL` |
| `server/.env.example` | Documents all required server environment variables |
| `server/package.json` | Adds Render `start` script and ESM Jest test runner |

### How CI/CD and Production Config work
1. **Continuous Integration**: On every push and pull request to `main`, GitHub Actions spins up an Ubuntu runner alongside an isolated MongoDB container service (`mongo:6`). It validates both client and server codebases with automated linting (`oxlint` and `eslint`), runs Vite build verification, and executes the Jest + Supertest test suite.
2. **Reverse Proxy & Trust Proxy**: When deployed behind platforms like Render or Vercel, `app.set('trust proxy', 1)` allows Express to correctly read client IP addresses through forwarded headers, ensuring accurate rate-limiting.
3. **Cross-Site Cookie Security**: In production (`NODE_ENV === 'production'`), refresh cookies are set with `secure: true` and `sameSite: "none"` to permit cross-site transmission between the Vercel frontend domain and Render backend domain over HTTPS. In development, cookies use `sameSite: "lax"`.
4. **Health Check**: `GET /health` returns `{ status: "ok" }` without authentication or rate-limit gating, allowing Render zero-downtime health monitors and uptime services to verify server status.
5. **SPA Routing**: `client/vercel.json` intercepts all incoming route requests on Vercel and rewrites them to `/index.html`, preventing 404 errors when users refresh deep links like `/workspaces/:id/settings`.

### How to test manually
1. Test health endpoint: Run `curl http://localhost:5000/health` (or open in browser) and verify it returns `{"status":"ok"}`.
2. Test client linting: Run `npm run lint` in `client/` and verify 0 errors and 0 warnings.
3. Test server linting and tests: Run `npm run lint` and `npm test` in `server/` and verify all tests pass.
4. Test production build: Run `npm run build` in `client/` and verify clean bundle compilation into `dist/`.

### Interview Questions
**Q: Why do cross-site cookies between Render and Vercel require `sameSite: "none"` and `secure: true`?**
A: Because the frontend (e.g. `teamsync.vercel.app`) and backend (e.g. `teamsync-api.onrender.com`) reside on different public domains. Modern browsers block third-party cookies unless `SameSite=None` is explicitly specified, and `SameSite=None` strictly requires `Secure: true` (HTTPS).

**Q: Why is `app.set('trust proxy', 1)` required when deploying on Render or AWS behind an ALB?**
A: Reverse proxies terminate SSL and forward requests to internal server ports. Without `trust proxy`, Express treats the proxy's internal IP as the client IP, causing rate-limiters to throttle the entire proxy instead of individual users and misreporting protocol headers (e.g., `req.secure`).

