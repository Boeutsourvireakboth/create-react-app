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
3. Deploy the API from the repository root on a Node.js host. Use `npm install` to install workspace dependencies and `npm start` as the start command.
4. Set Vercel's `VITE_API_BASE_URL` to the deployed backend origin without `/api`, then redeploy the frontend. Configure the API host with `NODE_ENV=production`, `DATABASE_URL` (or the `DB_*` settings), `DB_SSL=true` if required, `ADMIN_USERNAME`, a unique `ADMIN_PASSWORD` of at least 12 characters, a random `JWT_SECRET` of at least 32 characters, `FRONTEND_ORIGINS` set to the frontend origin, and Cloudinary credentials with `IMAGE_STORAGE=cloudinary`.
5. For reliable admin cookies, use frontend and API hostnames under the same custom domain with `COOKIE_SAME_SITE=lax`. For cross-site hosts, use `COOKIE_SAME_SITE=none`; production cookies are Secure, but some browsers may restrict third-party cookies.

The initial admin is seeded only if that username does not already exist. Changing the environment password later will not reset an existing database account.
