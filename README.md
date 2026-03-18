# HITL Dashboard

A standalone Human-in-the-Loop (HITL) dashboard for managing Botpress conversations using the `@botpress/hitl-client` SDK.

## Features

- Username/password authentication with SQLite user database
- Real-time conversation updates via Server-Sent Events (SSE)
- Filter conversations by assignment (My Inbox, Unassigned, All)
- Filter by status (Open, Closed)
- Assign conversations to yourself
- Send messages with optimistic updates
- Close/resolve conversations
- View conversation details and metadata

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express, SQLite
- **State**: Zustand, TanStack React Query
- **HITL**: @botpress/hitl-client

## Project Structure

```
hitl-dashboard/
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/       # UI components
│   │   ├── hooks/            # Custom hooks
│   │   ├── pages/            # Page components
│   │   └── stores/           # Zustand stores
│   └── package.json
├── backend/                  # Express backend
│   ├── src/
│   │   ├── db/               # SQLite operations
│   │   ├── middleware/       # JWT auth middleware
│   │   └── routes/           # API routes
│   └── package.json
└── README.md
```

## Setup

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)
- A Botpress bot with HITL enabled
- Botpress Personal Access Token (PAT)
- HITL Webhook ID from your bot configuration

### 1. Build the HITL Client (if not already built)

The frontend depends on the `@botpress/hitl-client` package from the genisys monorepo. Ensure it's built:

```bash
cd genisys/packages/hitl-client
pnpm install
pnpm build
```

### 2. Install Dependencies

```bash
# Backend
cd hitl-dashboard/backend
pnpm install

# Frontend
cd ../frontend
pnpm install
```

### 3. Configure User Database

Edit `backend/src/db/seed.ts` with your credentials:

```typescript
const seedUser = {
  username: 'agent1',
  password: 'your-secure-password',
  botpress_pat: 'bp_pat_xxxxx',           // Your Botpress PAT
  webhook_id: 'xxxxxxxx-xxxx-xxxx-xxxx',  // HITL webhook ID (UUID) from bot config
  bot_id: 'xxxxxxxx-xxxx-xxxx-xxxx',      // Bot ID for fetching user details
  workspace_member_id: 'wm_xxxxx',        // Your workspace member ID (optional)
}
```

Then run the seed script:

```bash
cd backend
pnpm run seed
```

### 4. Start the Backend

```bash
cd backend
pnpm run dev
```

The backend runs on `http://localhost:3001`.

### 5. Start the Frontend

```bash
cd frontend
pnpm run dev
```

The frontend runs on `http://localhost:5173`.

### 6. Login

Navigate to `http://localhost:5173` and login with your configured credentials.

## Adding Users

To add a new agent user, you can either:

### Option 1: Edit the seed script

Modify `backend/src/db/seed.ts` and run `pnpm run seed`.

### Option 2: Direct SQL

```sql
-- Generate password hash using bcrypt (cost 10)
INSERT INTO users (username, password_hash, botpress_pat, webhook_id, workspace_member_id)
VALUES (
  'agent2',
  '$2b$10$...', -- bcrypt hash of password
  'bp_pat_xxxxx',
  'whk_xxxxx',
  'wm_xxxxx'
);
```

## Environment Variables

### Backend

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3001 | Server port |
| `JWT_SECRET` | (built-in) | JWT signing secret (change in production!) |
| `FRONTEND_URL` | http://localhost:5173 | CORS origin |

### Frontend

The frontend uses Vite's proxy to forward `/api` requests to the backend.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with username/password |
| POST | `/api/auth/logout` | Logout (clears token client-side) |
| GET | `/api/auth/me` | Get current user and Botpress credentials |

### Botpress

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/botpress/users/:userId` | Fetch user details from Botpress API |

## User Name Display

The dashboard fetches user names from the Botpress API. When a conversation is escalated to HITL, Botpress creates a new user for the HITL session. The original user ID is stored in the `hitl#upstream` tag of the conversation.

The dashboard automatically:
1. Checks for the `hitl#upstream` tag on each conversation
2. Uses the original user ID to fetch the user's name from Botpress
3. Falls back to tags, requester name, or "User" if unavailable

To ensure user names display correctly, set the user's name in your bot before escalation:
```javascript
// In your bot, before calling startHitl
await client.updateUser({
  id: event.userId,
  name: userName // from webchat or your user system
})
```

## Troubleshooting

### "Connection Failed" Error

1. Verify your Botpress PAT is valid and not expired
2. Check the webhook ID is correct (found in bot HITL configuration)
3. Ensure the PAT has HITL permissions

### Conversations Not Loading

1. Check that HITL is enabled on your bot
2. Verify the webhook is configured correctly
3. Test the HITL API directly using the PAT

### Real-time Updates Not Working

The HITL client uses Server-Sent Events (SSE). Ensure:
1. Your network allows long-lived connections
2. No proxy is terminating the SSE connection

## Security Notes

1. **Change JWT_SECRET** in production
2. Store passwords as bcrypt hashes (cost 10+)
3. Never commit `.env` files or database files
4. The SQLite database contains sensitive credentials - protect it accordingly
5. Consider using environment variables for PATs instead of storing in database

## License

MIT
