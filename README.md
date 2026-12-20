# The F&B Restaurant

A full-stack restaurant site organized as an npm-workspaces monorepo.

## Project structure

```text
the-fb-restaurant/
├── backend/
│   ├── data/                 # Legacy menu data imported into MySQL
│   ├── public/uploads/       # Local development uploads
│   ├── src/
│   │   ├── config/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── config/
│   │   └── pages/
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json
│   └── package.json
├── shared/                   # Shared frontend/backend modules
├── package.json              # Workspace commands and tooling
└── .env.example
```

## Local setup (Windows + WampServer)

1. Start MySQL from WampServer.
2. In phpMyAdmin, create `fb_restaurant` with `utf8mb4` (for example: `CREATE DATABASE fb_restaurant CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`).
3. Copy `.env.example` to `.env` and set your MySQL password if needed.
4. From the repository root, install and start both projects:

   ```powershell
   npm install
   npm run dev
   ```

The API creates the schema and imports `backend/data/menu.json` only when the products table is empty. The source JSON remains unchanged. The local-only fallback admin is `admin` / `123`; change `ADMIN_USERNAME` and `ADMIN_PASSWORD` before exposing the app.

- Customer website: `http://localhost:5173`
- Admin dashboard: `http://localhost:5173/admin`
- API health: `http://localhost:3001/api/health`

## Workspace commands

- `npm run dev` — API and frontend together
- `npm run dev:frontend` — Vite frontend only
- `npm run dev:api` — API only
- `npm start` — start the API
- `npm run build` — build the frontend into `frontend/dist`
- `npm run lint` — lint frontend and backend source

## API and storage

The Express API is in `backend/src`; it manages menu items, categories, labels, website content, activity, image uploads, and admin sessions. Admin sessions use signed HttpOnly cookies and passwords are bcrypt-hashed. Shared content definitions live in `shared/`.

Local uploads are stored in `backend/public/uploads`. For production, set `IMAGE_STORAGE=cloudinary` and configure Cloudinary credentials so uploaded images persist across deployments. Keep `.env` and production credentials out of source control.

## Deployment

1. Push the repository to GitHub.
2. On Vercel, use the repository root as the project root. The root `vercel.json` builds the frontend workspace into `frontend/dist` and rewrites client-side routes such as `/admin` to the app. Alternatively, set the project root to `frontend`, use `npm run build` and `dist`, and retain `frontend/vercel.json` for route rewrites.
3. For a free API + MySQL setup, create a MySQL-compatible TiDB Cloud Starter instance and a Render web service from this repository. Render detects `render.yaml`; enter the TiDB `DATABASE_URL` and your chosen admin username/password in Render's environment-variable prompts. The blueprint generates `JWT_SECRET` and configures the API for the Vercel website.
4. In Vercel, set `VITE_API_BASE_URL` to the Render API origin without `/api`, then redeploy the frontend. Configure the API host with `DB_SSL=true` for TiDB. A fresh database seeds the admin credentials from Render; changing the environment password later does not reset an existing database account.
5. Free services have usage limits and may sleep when idle. Production image uploads also need persistent storage: set up Cloudinary and configure `IMAGE_STORAGE=cloudinary` plus its credentials on the API host.

The initial admin is seeded only if that username does not already exist. Changing the environment password later will not reset an existing database account.

### Contact and reservation email notifications

The public contact and reservation forms send notifications through Resend's HTTPS API, which works on Render's Free plan. Create a Resend account, verify a sending domain, and create an API key. In the Render API service's environment variables, set:

- `RESEND_API_KEY` — a secret API key from Resend.
- `RESEND_FROM_EMAIL` — an email address on the domain you verified in Resend.
- `RESTAURANT_NOTIFY_EMAIL` — the restaurant inbox that should receive submissions.

Keep the API key private and enter it only in Render. The recipient can be a Gmail address. The API returns an error to the visitor if email delivery is not configured or fails; it does not display a false success message.
