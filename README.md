# Dwello

Dwello is a full-stack rental property marketplace for tenants and landlords. Guests can browse published listings, tenants can save properties and send enquiries, and landlords can create, edit, publish, archive, and manage listings and enquiries.

## Features

### Guest
- View the public landing page and browse or search published properties.
- View property details, galleries, amenities, pricing, and location.
- Register or sign in.

### Tenant
- Maintain a profile and location.
- Save and remove favorite properties.
- Submit enquiries and review their status.
- Change the account password.

### Landlord
- Create, edit, publish, archive, unarchive, and delete listings.
- Save listings as drafts.
- Upload, reorder, remove, and set primary property images.
- View received enquiries and update their status.

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL, Prisma 7 |
| Authentication | JWT access tokens, hashed refresh-token sessions, bcryptjs |
| Images | Cloudinary signed direct uploads |
| Validation and security | Zod, Helmet, CORS, request limits, and auth rate limiting |

## Architecture

```text
React client
    |
    | HTTP and credentials
    v
Express API
    |
    +--> PostgreSQL through Prisma
    |
    +--> Cloudinary
```

The client stores the short-lived access token in memory and uses an HTTP-only refresh-token cookie. Protected API routes enforce authentication and role checks.

## API

The API is available at `http://localhost:5000/api` by default.

| Prefix | Responsibility |
| --- | --- |
| `/api/health` | API liveness |
| `/api/health/db` | Database connectivity |
| `/api/auth` | Registration, login, refresh, logout, and password operations |
| `/api/properties` | Public listings and landlord listing and image management |
| `/api/favorites` | Tenant saved properties |
| `/api/enquiries` | Tenant and landlord enquiry management |
| `/api/users` | Authenticated profile operations |

Health endpoints:

- `GET /api/health`
- `GET /api/health/db`

Route and request details are in [`server/src/routes/`](server/src/routes/) and [`server/src/controllers/`](server/src/controllers/).

## Project Structure

```text
dwello/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── lib/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- PostgreSQL
- A Cloudinary account

### 1. Install dependencies

```powershell
cd client
npm install

cd ..\server
npm install
```

### 2. Configure the server

Create `server/.env` from the public-safe example:

```powershell
cd server
Copy-Item .env.example .env
```

Replace every placeholder with values for your local environment.

### 3. Set up PostgreSQL

```powershell
cd server
npx prisma generate
npx prisma migrate dev
```

Use `npx prisma studio` to inspect the database.

### 4. Configure the client

The client uses `/api` by default. For a separate API origin, create `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

### 5. Start development

In one terminal:

```powershell
cd server
npm run dev
```

In another terminal:

```powershell
cd client
npm run dev
```

Open `http://localhost:5173`, or the URL printed by Vite.

## Environment Variables

Never commit real values, `.env` files, database backups, access tokens, or Cloudinary credentials.

### `server/.env`

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Yes | Random secret of at least 32 characters |
| `JWT_ACCESS_EXPIRES_IN` | No | Access-token lifetime; defaults to `15m` |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | No | Refresh-session lifetime; defaults to `7` |
| `PORT` | No | API port; defaults to `5000` |
| `CLIENT_URL` | Yes in production | Exact frontend origin |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |

The example file is [`server/.env.example`](server/.env.example). It contains placeholders only.

### `client/.env`

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | No | API base URL; defaults to `/api` |

Do not place private credentials in `VITE_*` variables. Vite exposes these variables to browser code.

## Commands

### Client

```powershell
cd client
npm run dev
npm run build
npm run lint
npm run preview
```

### Server

```powershell
cd server
npm run dev
npm run build
npm start
npx prisma generate
npx prisma migrate dev
npx prisma migrate deploy
npx prisma studio
```

## Deployment

- Set all server environment variables in the hosting provider.
- Use a persistent PostgreSQL database.
- Run Prisma migrations before starting the server.
- Set `NODE_ENV=production`.
- Set `CLIENT_URL` to the exact deployed frontend origin.
- Configure HTTPS and final cookie/CORS domains.
- Build the client and serve `client/dist/`.
- Rotate credentials if a secret is ever committed or shared.

## Data Model

The Prisma schema is [`server/prisma/schema.prisma`](server/prisma/schema.prisma).

- `User`: account, role, profile, password hash, and optional avatar
- `Session`: hashed refresh-token session with expiry and revocation state
- `Property`: listing details, location, rent, deposit, availability, and status
- `PropertyImage`: Cloudinary image URL, public ID, primary flag, and sort order
- `Favorite`: unique tenant-to-property relationship
- `Enquiry`: tenant message and landlord-facing status

Property statuses are `DRAFT`, `PUBLISHED`, and `ARCHIVED`. Enquiry statuses are `PENDING`, `ACCEPTED`, `REJECTED`, and `CLOSED`.

## Security

- Passwords are stored as bcrypt hashes.
- Access tokens are short-lived and sent by bearer header.
- Refresh tokens are hashed and stored as revocable sessions.
- CORS allows only `CLIENT_URL`.
- API routes validate authentication, roles, UUID parameters, uploads, and request bodies.
- Helmet, body-size limits, and auth endpoint rate limiting are enabled.
- Cloudinary credentials remain server-side; the browser receives signed upload operations only.
- Environment files, generated Prisma output, dependencies, builds, backups, and local database dumps are ignored by Git.
